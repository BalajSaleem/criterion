/**
 * Retrieval eval for embedding models.
 *
 * Embeds the local corpus (data/en.sahih.txt + hadith JSON) with each model
 * via AI Gateway, runs the labeled queries in scripts/eval/retrieval-set.json
 * with exact (brute-force) cosine search, and prints Recall / nDCG / MRR.
 * No database needed. Corpus vectors are cached in .cache/embeddings/.
 *
 * Usage:
 *   pnpm eval:embeddings                                  # all models, both corpora
 *   pnpm eval:embeddings --models gemini-001,voyage-4-large --corpus quran
 *   pnpm eval:embeddings --rerank cohere/rerank-v5-pro    # also rerank top 50
 *   pnpm eval:embeddings --models lexical                 # offline sanity check
 *
 * Requires AI_GATEWAY_API_KEY (in .env.local) for every model except "lexical".
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { gateway } from "@ai-sdk/gateway";
import { embedMany } from "ai";
import { config } from "dotenv";

config({ path: ".env.local" });

type Doc = { key: string; text: string };
type EvalItem = { q: string; lang?: string; rel: string[] | string };
type Opts = Record<string, Record<string, unknown>>;

type ModelConfig = {
  id: string; // gateway model id, or "lexical"
  dims?: number; // truncate + renormalize client-side (Matryoshka models)
  query?: (t: string) => string;
  doc?: (t: string) => string;
  queryOptions?: Opts;
  docOptions?: Opts;
};

// Candidate models. `gemini-001-prod` is exactly what production does today
// (RETRIEVAL_QUERY for both queries and stored documents).
const MODELS: Record<string, ModelConfig> = {
  "gemini-001-prod": {
    id: "google/gemini-embedding-001",
    queryOptions: {
      google: { taskType: "RETRIEVAL_QUERY", outputDimensionality: 768 },
    },
    docOptions: {
      google: { taskType: "RETRIEVAL_QUERY", outputDimensionality: 768 },
    },
  },
  "gemini-001": {
    id: "google/gemini-embedding-001",
    queryOptions: {
      google: { taskType: "RETRIEVAL_QUERY", outputDimensionality: 768 },
    },
    docOptions: {
      google: { taskType: "RETRIEVAL_DOCUMENT", outputDimensionality: 768 },
    },
  },
  "gemini-2": {
    // gemini-embedding-2 ignores taskType; it uses text prefixes instead.
    id: "google/gemini-embedding-2",
    query: (t) => `task: search result | query: ${t}`,
    doc: (t) => `title: none | text: ${t}`,
    queryOptions: { google: { outputDimensionality: 1536 } },
    docOptions: { google: { outputDimensionality: 1536 } },
  },
  "gemini-2-768": {
    // Same as gemini-2 at the current schema's vector(768).
    id: "google/gemini-embedding-2",
    query: (t) => `task: search result | query: ${t}`,
    doc: (t) => `title: none | text: ${t}`,
    queryOptions: { google: { outputDimensionality: 768 } },
    docOptions: { google: { outputDimensionality: 768 } },
  },
  "voyage-4-large": {
    id: "voyage/voyage-4-large",
    queryOptions: { voyage: { inputType: "query", outputDimension: 1024 } },
    docOptions: { voyage: { inputType: "document", outputDimension: 1024 } },
  },
  "voyage-4": {
    id: "voyage/voyage-4",
    queryOptions: { voyage: { inputType: "query", outputDimension: 1024 } },
    docOptions: { voyage: { inputType: "document", outputDimension: 1024 } },
  },
  "cohere-embed-5-pro": {
    id: "cohere/embed-v5.0-pro",
    dims: 1536,
    queryOptions: { cohere: { inputType: "search_query" } },
    docOptions: { cohere: { inputType: "search_document" } },
  },
  "qwen3-8b": {
    id: "alibaba/qwen3-embedding-8b",
    dims: 1536,
    query: (t) =>
      `Instruct: Given a question about Islam, retrieve Quran verses or hadith that answer it\nQuery: ${t}`,
  },
  "openai-3-large": {
    id: "openai/text-embedding-3-large",
    queryOptions: { openai: { dimensions: 1536 } },
    docOptions: { openai: { dimensions: 1536 } },
  },
  lexical: { id: "lexical" }, // hashed bag-of-words, a floor any model should beat
};

const DEFAULT_MODELS = Object.keys(MODELS).filter((m) => m !== "lexical");
const CACHE_DIR = path.join(process.cwd(), ".cache", "embeddings");
const DATA_DIR = path.join(process.cwd(), "data");
const BATCH = 96;
const CONCURRENCY = 4;
const RERANK_DEPTH = 50;
const DIGITS = /^\d+$/;
const WORDS = /\p{L}{3,}/gu;

// ---------------------------------------------------------------- corpus

function loadQuran(): Doc[] {
  return fs
    .readFileSync(path.join(DATA_DIR, "en.sahih.txt"), "utf-8")
    .split("\n")
    .map((l) => l.split("|"))
    .filter((p) => p.length >= 3 && DIGITS.test(p[0]))
    .map(([s, a, ...t]) => ({ key: `${s}:${a}`, text: t.join("|").trim() }));
}

const HADITH_FILES = [
  "bukhari",
  "muslim",
  "abudawud",
  "tirmidhi",
  "nawawi40",
  "riyadussalihin",
];

function loadHadith(): Doc[] {
  return HADITH_FILES.flatMap((f) => {
    const data = JSON.parse(
      fs.readFileSync(path.join(DATA_DIR, `${f}-full.json`), "utf-8")
    );
    return data.hadiths
      .filter((h: { english_text?: string }) => h.english_text?.trim())
      .map((h: { reference: string; english_text: string }, i: number) => ({
        key: `${f}#${i}|${h.reference}`,
        text: h.english_text.trim(),
      }));
  });
}

function expandRefs(refs: string[]): Set<string> {
  const out = new Set<string>();
  for (const r of refs) {
    const [s, a] = r.split(":");
    const [from, to = from] = a.split("-").map(Number);
    for (let i = from; i <= to; i++) {
      out.add(`${s}:${i}`);
    }
  }
  return out;
}

// ---------------------------------------------------------------- embedding

function normalize(v: Float32Array): Float32Array {
  let n = 0;
  for (const x of v) {
    n += x * x;
  }
  n = Math.sqrt(n) || 1;
  return v.map((x) => x / n);
}

function lexicalEmbed(texts: string[]): Float32Array[] {
  const D = 8192;
  return texts.map((t) => {
    const v = new Float32Array(D);
    for (const w of t.toLowerCase().match(WORDS) ?? []) {
      v[
        Number.parseInt(
          createHash("md5").update(w).digest("hex").slice(0, 8),
          16
        ) % D
      ] += 1;
    }
    return normalize(v.map((x) => (x > 0 ? 1 + Math.log(x) : 0)));
  });
}

async function embedBatch(cfg: ModelConfig, texts: string[], opts?: Opts) {
  for (let attempt = 0; ; attempt++) {
    try {
      const { embeddings } = await embedMany({
        model: gateway.embeddingModel(cfg.id),
        values: texts,
        maxParallelCalls: 1,
        ...(opts ? { providerOptions: opts as never } : {}),
      });
      return embeddings.map((e) => {
        const v = Float32Array.from(cfg.dims ? e.slice(0, cfg.dims) : e);
        return normalize(v);
      });
    } catch (err) {
      if (attempt >= 4) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 2000 * 2 ** attempt));
    }
  }
}

async function embedAll(
  cfg: ModelConfig,
  texts: string[],
  role: "query" | "doc",
  onProgress?: (done: number) => void
): Promise<Float32Array[]> {
  if (cfg.id === "lexical") {
    return lexicalEmbed(texts);
  }
  const fmt = role === "query" ? cfg.query : cfg.doc;
  const opts = role === "query" ? cfg.queryOptions : cfg.docOptions;
  const inputs = texts.map((t) => (fmt ? fmt(t) : t).replaceAll("\n", " "));
  const out: Float32Array[] = new Array(inputs.length);
  let next = 0;
  let done = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < inputs.length) {
        const start = next;
        next += BATCH;
        const vecs = await embedBatch(
          cfg,
          inputs.slice(start, start + BATCH),
          opts
        );
        vecs.forEach((v, i) => {
          out[start + i] = v;
        });
        done += vecs.length;
        onProgress?.(done);
      }
    })
  );
  return out;
}

// Corpus vectors are cached on disk keyed by model config + corpus content.
async function corpusVectors(
  name: string,
  cfg: ModelConfig,
  corpus: string,
  docs: Doc[]
) {
  const hash = createHash("sha256")
    .update(
      JSON.stringify({ ...cfg, doc: cfg.doc?.toString(), query: undefined })
    )
    .update(docs.map((d) => d.text).join("\n"))
    .digest("hex")
    .slice(0, 12);
  const file = path.join(CACHE_DIR, `${name}-${corpus}-${hash}.bin`);
  if (fs.existsSync(file)) {
    const buf = fs.readFileSync(file);
    const dims = buf.readUInt32LE(0);
    const all = new Float32Array(
      buf.buffer.slice(buf.byteOffset + 4, buf.byteOffset + buf.length)
    );
    return Array.from({ length: docs.length }, (_, i) =>
      all.subarray(i * dims, (i + 1) * dims)
    );
  }
  const t0 = Date.now();
  const vecs = await embedAll(
    cfg,
    docs.map((d) => d.text),
    "doc",
    (n) =>
      process.stdout.write(
        `\r   embedding ${corpus} with ${name}: ${n}/${docs.length}`
      )
  );
  process.stdout.write(`  (${((Date.now() - t0) / 1000).toFixed(0)}s)\n`);
  const dims = vecs[0].length;
  const buf = Buffer.alloc(4 + docs.length * dims * 4);
  buf.writeUInt32LE(dims, 0);
  for (const [i, v] of vecs.entries()) {
    Buffer.from(v.buffer, v.byteOffset, v.byteLength).copy(
      buf,
      4 + i * dims * 4
    );
  }
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(file, buf);
  return vecs;
}

// ---------------------------------------------------------------- search + metrics

function topK(q: Float32Array, docs: Float32Array[], k: number) {
  const scores = docs.map((d, i) => {
    let s = 0;
    for (let j = 0; j < d.length; j++) {
      s += d[j] * q[j];
    }
    return { i, s };
  });
  return scores.sort((a, b) => b.s - a.s).slice(0, k);
}

async function rerank(model: string, query: string, documents: string[]) {
  const res = await fetch("https://ai-gateway.vercel.sh/v2/rerank", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.AI_GATEWAY_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model, query, documents }),
  });
  if (!res.ok) {
    throw new Error(`rerank ${res.status}: ${await res.text()}`);
  }
  const json = (await res.json()) as {
    results: { index: number; relevance_score: number }[];
  };
  return json.results.map((r) => r.index);
}

type Row = {
  recall7: number;
  recall20: number;
  ndcg10: number;
  mrr: number;
  hit3: number;
};

function score(ranked: boolean[], totalRelevant: number): Row {
  const firstHit = ranked.indexOf(true);
  const hits = (k: number) => ranked.slice(0, k).filter(Boolean).length;
  let dcg = 0;
  let idcg = 0;
  let counted = 0;
  for (let i = 0; i < 10; i++) {
    if (ranked[i] && counted++ < totalRelevant) {
      dcg += 1 / Math.log2(i + 2);
    }
    if (i < totalRelevant) {
      idcg += 1 / Math.log2(i + 2);
    }
  }
  return {
    // For hadith, relevance sets are duplicate narrations of one hadith, so
    // "recall" is capped at 1 hit: did we surface the narration at all?
    recall7: Math.min(hits(7), totalRelevant) / Math.min(7, totalRelevant),
    recall20: Math.min(hits(20), totalRelevant) / Math.min(20, totalRelevant),
    ndcg10: idcg ? dcg / idcg : 0,
    mrr: firstHit >= 0 ? 1 / (firstHit + 1) : 0,
    hit3: hits(3) > 0 ? 1 : 0,
  };
}

const mean = (rows: Row[], k: keyof Row) =>
  rows.reduce((s, r) => s + r[k], 0) / (rows.length || 1);
const median = (xs: number[]) =>
  [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const pct = (x: number) => `${(x * 100).toFixed(1)}`.padStart(6);

// ---------------------------------------------------------------- main

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const modelNames = (arg("models") ?? DEFAULT_MODELS.join(",")).split(",");
  const corpora = (arg("corpus") ?? "quran,hadith").split(",");
  const rerankModel = arg("rerank");
  const set = JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), "scripts/eval/retrieval-set.json"),
      "utf-8"
    )
  ) as Record<string, EvalItem[]>;

  const needsKey =
    modelNames.some((m) => MODELS[m]?.id !== "lexical") || rerankModel;
  if (needsKey && !process.env.AI_GATEWAY_API_KEY) {
    throw new Error("AI_GATEWAY_API_KEY is not set");
  }
  for (const m of modelNames) {
    if (!MODELS[m]) {
      throw new Error(`Unknown model "${m}"`);
    }
  }

  for (const corpus of corpora) {
    const docs = corpus === "quran" ? loadQuran() : loadHadith();
    const items = set[corpus];
    const relevance = items.map((it) => {
      const isRel = Array.isArray(it.rel)
        ? (
            (s) => (d: Doc) =>
              s.has(d.key)
          )(expandRefs(it.rel))
        : (
            (rx) => (d: Doc) =>
              rx.test(d.text)
          )(new RegExp(it.rel, "i"));
      const rel = new Set(docs.flatMap((d, i) => (isRel(d) ? [i] : [])));
      // Hadith labels match every duplicate narration; one hit is the goal.
      return { rel, total: corpus === "hadith" ? 1 : rel.size };
    });
    const chars = docs.reduce((s, d) => s + d.text.length, 0);
    console.log(
      `\n=== ${corpus}: ${docs.length} docs (~${Math.round(chars / 4 / 1000)}k tokens), ${items.length} queries ===`
    );

    const results: {
      name: string;
      all: Row[];
      en: Row[];
      xl: Row[];
      extra: string;
    }[] = [];
    for (const name of modelNames) {
      const cfg = MODELS[name];
      try {
        const docVecs = await corpusVectors(name, cfg, corpus, docs);
        const t0 = Date.now();
        const qVecs = await embedAll(
          cfg,
          items.map((i) => i.q),
          "query"
        );
        const qMs = (Date.now() - t0) / Math.ceil(items.length / BATCH);

        // Check that query/document options actually change the vector.
        const asymmetric =
          cfg.query !== cfg.doc ||
          JSON.stringify(cfg.queryOptions) !== JSON.stringify(cfg.docOptions);
        if (cfg.id !== "lexical" && asymmetric) {
          const [asQuery] = await embedAll(cfg, [docs[0].text], "query");
          let dot = 0;
          for (let j = 0; j < asQuery.length; j++) {
            dot += asQuery[j] * docVecs[0][j];
          }
          if (dot > 0.9999) {
            console.warn(`   ⚠️  ${name}: query and document vectors identical`);
          }
        }

        const rows: Row[] = [];
        const top1: number[] = [];
        const at20: number[] = [];
        for (const [qi, it] of items.entries()) {
          let hits = topK(qVecs[qi], docVecs, rerankModel ? RERANK_DEPTH : 20);
          top1.push(hits[0].s);
          at20.push(hits[19]?.s ?? 0);
          if (rerankModel) {
            const order = await rerank(
              rerankModel,
              it.q,
              hits.map((h) => docs[h.i].text)
            );
            hits = order.map((o) => hits[o]);
          }
          rows.push(
            score(
              hits.map((h) => relevance[qi].rel.has(h.i)),
              relevance[qi].total
            )
          );
        }
        results.push({
          name: rerankModel ? `${name} + rerank` : name,
          all: rows,
          en: rows.filter((_, i) => !items[i].lang),
          xl: rows.filter((_, i) => items[i].lang),
          extra: `dims ${docVecs[0].length}, cos top1 ${median(top1).toFixed(2)} / @20 ${median(at20).toFixed(2)}, query batch ${qMs.toFixed(0)}ms`,
        });
      } catch (err) {
        console.error(`   ❌ ${name}: ${(err as Error).message}`);
      }
    }

    console.log(
      `\n${"model".padEnd(28)}${"R@7".padStart(6)}${"R@20".padStart(6)}${"nDCG10".padStart(7)}${"MRR".padStart(6)}${"Hit@3".padStart(6)}${"EN R@7".padStart(7)}${"XL R@7".padStart(7)}`
    );
    for (const r of results) {
      console.log(
        `${r.name.padEnd(28)}${pct(mean(r.all, "recall7"))}${pct(mean(r.all, "recall20"))}${pct(mean(r.all, "ndcg10")).padStart(7)}${pct(mean(r.all, "mrr"))}${pct(mean(r.all, "hit3"))}${pct(mean(r.en, "recall7")).padStart(7)}${pct(mean(r.xl, "recall7")).padStart(7)}   ${r.extra}`
      );
    }
  }
  console.log(
    "\nEN = English queries, XL = non-English queries. cos = median cosine (for threshold tuning)."
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
