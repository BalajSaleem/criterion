/**
 * Re-embed every Quran verse and hadith with the model in lib/ai/embeddings.ts,
 * without breaking live search.
 *
 *   pnpm reembed prepare   # embed into *_staging tables (resumable, live tables untouched)
 *   pnpm reembed apply     # swap staging into the live tables, one transaction each
 *
 * Run `apply` right as the code with the new model goes live, so queries and
 * stored vectors always come from the same model.
 */
import { config } from "dotenv";
import postgres from "postgres";
import { generateEmbeddings } from "../lib/ai/embeddings";

config({ path: ".env.local" });

const BATCH = 100;
const CONCURRENCY = 4;

const TABLES = [
  {
    live: "QuranEmbedding",
    staging: "QuranEmbedding_staging",
    key: "verseId",
    source: `select id, "textEnglish" as text from "QuranVerse"`,
  },
  {
    live: "HadithEmbedding",
    staging: "HadithEmbedding_staging",
    key: "hadithId",
    source: `select id, "englishText" as text from "HadithText"`,
  },
];

async function embedWithRetry(texts: string[]) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await generateEmbeddings(texts);
    } catch (err) {
      if (attempt >= 4) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 2000 * 2 ** attempt));
    }
  }
}

async function prepare(sql: postgres.Sql) {
  for (const t of TABLES) {
    await sql.unsafe(
      `create table if not exists "${t.staging}" ("${t.key}" uuid primary key, "embedding" vector(768) not null, "content" text not null)`
    );
    const items = await sql.unsafe<{ id: string; text: string }[]>(t.source);
    const done = new Set(
      (await sql.unsafe<{ id: string }[]>(`select "${t.key}" as id from "${t.staging}"`)).map(
        (r) => r.id
      )
    );
    const todo = items.filter((i) => i.text?.trim() && !done.has(i.id));
    console.log(`${t.live}: ${items.length} rows, ${todo.length} to embed`);

    let next = 0;
    let finished = 0;
    await Promise.all(
      Array.from({ length: CONCURRENCY }, async () => {
        while (next < todo.length) {
          const batch = todo.slice(next, next + BATCH);
          next += BATCH;
          const vectors = await embedWithRetry(batch.map((b) => b.text));
          const rows = batch.map((b, i) => ({
            id: b.id,
            e: JSON.stringify(vectors[i].embedding),
            c: b.text,
          }));
          await sql.unsafe(
            `insert into "${t.staging}" ("${t.key}", "embedding", "content")
             select id, e::vector, c from json_to_recordset($1::json) as x(id uuid, e text, c text)
             on conflict do nothing`,
            [JSON.stringify(rows)]
          );
          finished += batch.length;
          process.stdout.write(`\r   ${finished}/${todo.length}`);
        }
      })
    );
    process.stdout.write("\n");
  }
  console.log("✅ Staging ready. Next: pnpm reembed apply");
}

async function apply(sql: postgres.Sql) {
  for (const t of TABLES) {
    const t0 = Date.now();
    await sql.begin(async (tx) => {
      await tx.unsafe(`delete from "${t.live}"`);
      await tx.unsafe(
        `insert into "${t.live}" ("${t.key}", "embedding", "content")
         select "${t.key}", "embedding", "content" from "${t.staging}"`
      );
    });
    await sql.unsafe(`drop table "${t.staging}"`);
    console.log(`✅ ${t.live} swapped in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
}

async function main() {
  const phase = process.argv[2];
  if (phase !== "prepare" && phase !== "apply") {
    throw new Error("Usage: pnpm reembed prepare|apply");
  }
  if (!process.env.POSTGRES_URL) {
    throw new Error("POSTGRES_URL is not defined");
  }
  if (phase === "prepare" && !process.env.AI_GATEWAY_API_KEY) {
    throw new Error("AI_GATEWAY_API_KEY is not defined");
  }
  const sql = postgres(process.env.POSTGRES_URL, { max: 1 });
  await (phase === "prepare" ? prepare(sql) : apply(sql));
  await sql.end();
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("\n❌ Error:", err);
    process.exit(1);
  });
