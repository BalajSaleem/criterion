/**
 * Writes the Quran and hadith text to .scripture/ so pages can be served without
 * querying the database. Runs during `pnpm build`, after data ingestion.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { config } from "dotenv";
import { asc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { hadithText, quranTranslation, quranVerse } from "../lib/db/schema";
import { type QuranSnapshot, SNAPSHOT_DIR } from "../lib/scripture-snapshot";

config({ path: ".env.local" });

async function main() {
  if (!process.env.POSTGRES_URL) {
    throw new Error("POSTGRES_URL is not defined");
  }

  const client = postgres(process.env.POSTGRES_URL, { max: 1 });
  const db = drizzle(client);
  const write = (file: string, data: unknown) =>
    writeFile(path.join(SNAPSHOT_DIR, file), JSON.stringify(data));

  try {
    await mkdir(SNAPSHOT_DIR, { recursive: true });

    const verses = await db
      .select()
      .from(quranVerse)
      .orderBy(asc(quranVerse.surahNumber), asc(quranVerse.ayahNumber));

    const translations: QuranSnapshot["translations"] = {};
    const rows = await db
      .select()
      .from(quranTranslation)
      .where(eq(quranTranslation.isDefault, true));
    for (const row of rows) {
      translations[row.language] ??= {};
      translations[row.language][row.verseId] = {
        text: row.text,
        surahNameTranslated: row.surahNameTranslated,
        surahNameTransliterated: row.surahNameTransliterated,
        translatorName: row.translatorName,
      };
    }

    // An empty snapshot would turn every page into a 404
    if (verses.length > 0) {
      await write("quran.json", { verses, translations });
    }

    const collections = await db
      .selectDistinct({ collection: hadithText.collection })
      .from(hadithText);

    let hadithCount = 0;
    for (const { collection } of collections) {
      const hadiths = await db
        .select()
        .from(hadithText)
        .where(eq(hadithText.collection, collection))
        .orderBy(asc(hadithText.hadithNumber));
      await write(`hadith-${collection}.json`, hadiths);
      hadithCount += hadiths.length;
    }

    console.log(
      `Exported ${verses.length} verses and ${hadithCount} hadiths to ${SNAPSHOT_DIR}/`
    );
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
