/**
 * Quran and hadith text exported to files at build time
 * (scripts/export-scripture.ts). Reading pages from these files means crawlers
 * walking the ~40k scripture pages never wake the database.
 *
 * Each loader returns null when there is no snapshot (e.g. `next dev`), and the
 * caller falls back to the database.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { HadithText, QuranTranslation, QuranVerse } from "./db/schema";

export const SNAPSHOT_DIR = ".scripture";

export type QuranSnapshot = {
  // Ordered by surah, then ayah
  verses: QuranVerse[];
  // language -> verseId -> default translation
  translations: Record<
    string,
    Record<
      string,
      Pick<
        QuranTranslation,
        | "text"
        | "surahNameTranslated"
        | "surahNameTransliterated"
        | "translatorName"
      >
    >
  >;
};

const COLLECTION_SLUG = /^[a-z0-9-]+$/;
const files = new Map<string, Promise<unknown>>();

function load<T>(file: string): Promise<T | null> {
  let cached = files.get(file);

  if (!cached) {
    cached = readFile(path.join(process.cwd(), SNAPSHOT_DIR, file), "utf8")
      .then((json) =>
        JSON.parse(json, (key, value) =>
          key === "createdAt" ? new Date(value) : value
        )
      )
      .catch((error) => {
        if (error.code !== "ENOENT") {
          throw error;
        }
        if (process.env.VERCEL) {
          console.warn(`Scripture snapshot missing: ${file}`);
        }
        return null;
      });
    files.set(file, cached);
  }

  return cached as Promise<T | null>;
}

export function loadQuranSnapshot() {
  return load<QuranSnapshot>("quran.json");
}

// Ordered by hadith number
export async function loadHadithSnapshot(collection: string) {
  // The collection name can come from a URL and is used in a file path
  if (!COLLECTION_SLUG.test(collection)) {
    return null;
  }
  return await load<HadithText[]>(`hadith-${collection}.json`);
}

export function versesInRange(
  { verses, translations }: QuranSnapshot,
  {
    surahNumber,
    startAyah,
    endAyah,
    language,
  }: {
    surahNumber: number;
    startAyah: number;
    endAyah: number;
    language: string;
  }
) {
  return verses
    .filter(
      (v) =>
        v.surahNumber === surahNumber &&
        v.ayahNumber >= startAyah &&
        v.ayahNumber <= endAyah
    )
    .map((v) => {
      const translated =
        language === "en" ? undefined : translations[language]?.[v.id];

      // Fall back to English if there is no translation
      return {
        ...v,
        translation: translated?.text || v.textEnglish,
        surahNameTranslated:
          translated?.surahNameTranslated || v.surahNameEnglish,
        surahNameTransliterated: translated?.surahNameTransliterated,
        translatorName: translated?.translatorName ?? null,
      };
    });
}
