/**
 * Load Tafsir Ibn Kathir passages into TafsirEntry.
 * Re-running replaces the existing rows for that source.
 *
 * Data: data/tafsir-ibn-kathir-en.json (built by scripts/convert-tafsir.py)
 * Run with: pnpm ingest:tafsir
 * `pnpm build` runs it with --if-missing, so deploys load the data once.
 */
import fs from "node:fs";
import path from "node:path";
import { config } from "dotenv";
import { count, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { type TafsirBlock, tafsirEntry } from "@/lib/db/schema";

config({
  path: ".env.local",
});

type TafsirFile = {
  source: string;
  name: string;
  total_entries: number;
  entries: {
    surah: number;
    fromAyah: number;
    toAyah: number;
    wordCount: number;
    blocks: TafsirBlock[];
  }[];
};

const BATCH_SIZE = 200;

async function ingestTafsir() {
  if (!process.env.POSTGRES_URL) {
    throw new Error("POSTGRES_URL is not defined");
  }

  const filePath = path.join(
    process.cwd(),
    "data",
    "tafsir-ibn-kathir-en.json"
  );
  const data = JSON.parse(fs.readFileSync(filePath, "utf-8")) as TafsirFile;
  console.log(`📖 Loaded ${data.total_entries} passages of ${data.name}`);

  // biome-ignore lint: Forbidden non-null assertion.
  const client = postgres(process.env.POSTGRES_URL!);
  const db = drizzle(client);

  // --if-missing (used by `pnpm build`): skip when the data is already loaded
  if (process.argv.includes("--if-missing")) {
    const [{ value }] = await db
      .select({ value: count() })
      .from(tafsirEntry)
      .where(eq(tafsirEntry.source, data.source));
    if (value === data.total_entries) {
      console.log(`✓ ${value} tafsir passages already loaded, skipping`);
      await client.end();
      return;
    }
  }

  await db.transaction(async (tx) => {
    await tx.delete(tafsirEntry).where(eq(tafsirEntry.source, data.source));

    for (let i = 0; i < data.entries.length; i += BATCH_SIZE) {
      const batch = data.entries.slice(i, i + BATCH_SIZE);
      await tx.insert(tafsirEntry).values(
        batch.map((e) => ({
          source: data.source,
          surahNumber: e.surah,
          fromAyah: e.fromAyah,
          toAyah: e.toAyah,
          blocks: e.blocks,
          wordCount: e.wordCount,
        }))
      );
      console.log(
        `   ✓ ${Math.min(i + BATCH_SIZE, data.entries.length)}/${data.entries.length}`
      );
    }
  });

  await client.end();
  console.log("🎉 Tafsir ingestion complete");
}

ingestTafsir()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("\n❌ Error:", err);
    process.exit(1);
  });
