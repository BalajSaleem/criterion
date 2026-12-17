import { getSurahMetadata } from "./quran-metadata";

/**
 * Parsed reference for a single verse or verse range
 */
export interface ParsedReference {
  surahNumber: number;
  startAyah: number;
  endAyah: number;
  isRange: boolean;
  originalInput: string;
}

/** Example shown to models when a reference can't be parsed */
export const REFERENCE_FORMAT_HINT =
  'Use "surah:ayah" or "surah:start-end" with numbers, e.g. "2:255" or "2:255-257".';

// "2:255", "2 : 255", "2.255", "Al-Baqarah 2:255", "2:255-257", "2:255-2:257"
const NUMERIC_REF =
  /(\d{1,3})\s*[:.]\s*(\d{1,3})(?:\s*-\s*(?:\d{1,3}\s*[:.]\s*)?(\d{1,3}))?\s*\)?$/;
// "Surah 2, verse 255", "surah 2 ayah 255-257"
const WORDED_REF =
  /(\d{1,3})\D*?\b(?:ayahs?|ayat|aya|verses?|v)\.?\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?\s*$/i;
// "Al-Baqarah 255", "Al-Baqarah:255-257"
const NAMED_REF =
  /^(.*?[a-z'].*?)\s*[\s:.]\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?\s*$/i;

const DASHES = /[\u2010-\u2015\u2212]/g;

const SURAH_WORD = /\b(surah|surat|sura)\b/g;
const NON_LETTER = /[^a-z]/g;
const ARTICLE = /^(al|an|ar|as|at|ad|adh|az|ash)(?=[a-z]{3,})/;

const normalizeSurahName = (name: string) =>
  name
    .toLowerCase()
    .replace(SURAH_WORD, "")
    .replace(NON_LETTER, "")
    .replace(ARTICLE, "");

let surahNameIndex: Map<string, number> | null = null;

function findSurahByName(name: string): number | null {
  if (!surahNameIndex) {
    surahNameIndex = new Map();
    for (let n = 1; n <= 114; n++) {
      const meta = getSurahMetadata(n);
      if (meta) {
        surahNameIndex.set(normalizeSurahName(meta.transliteration), n);
        surahNameIndex.set(normalizeSurahName(meta.translation), n);
      }
    }
  }
  const key = normalizeSurahName(name);
  return key ? (surahNameIndex.get(key) ?? null) : null;
}

/**
 * Parse a Quran reference string into structured data.
 * Forgiving about the formats models send:
 * - "2:255", "2 : 255", "2.255", "2:255-257", "2:255–2:257"
 * - "Al-Baqarah 2:255", "Surah 2, verse 255", "Al-Baqarah 255"
 */
export function parseQuranReference(reference: string): ParsedReference | null {
  const trimmed = reference.trim().replace(DASHES, "-");

  let surahNumber: number | null = null;
  let start: string | undefined;
  let end: string | undefined;

  const numeric = trimmed.match(NUMERIC_REF);
  const worded = numeric ? null : trimmed.match(WORDED_REF);
  if (numeric || worded) {
    const m = (numeric ?? worded) as RegExpMatchArray;
    surahNumber = Number.parseInt(m[1], 10);
    start = m[2];
    end = m[3];
  } else {
    const named = trimmed.match(NAMED_REF);
    if (named) {
      surahNumber = findSurahByName(named[1]);
      start = named[2];
      end = named[3];
    }
  }

  if (surahNumber === null || start === undefined) {
    return null;
  }

  const startAyah = Number.parseInt(start, 10);
  const endAyah = end ? Number.parseInt(end, 10) : startAyah;

  return {
    surahNumber,
    startAyah,
    endAyah,
    isRange: endAyah !== startAyah,
    originalInput: reference,
  };
}

/**
 * Validate a parsed reference against Quran metadata
 */
export function validateReference(parsed: ParsedReference): {
  valid: boolean;
  error?: string;
} {
  // Validate Surah number
  if (parsed.surahNumber < 1 || parsed.surahNumber > 114) {
    return {
      valid: false,
      error: `Invalid Surah number: ${parsed.surahNumber}. Must be between 1 and 114.`,
    };
  }

  const surahMeta = getSurahMetadata(parsed.surahNumber);
  if (!surahMeta) {
    return {
      valid: false,
      error: `Surah metadata not found for Surah ${parsed.surahNumber}.`,
    };
  }

  // Validate Ayah numbers
  if (parsed.startAyah < 1 || parsed.startAyah > surahMeta.verses) {
    return {
      valid: false,
      error: `Invalid Ayah number: ${parsed.startAyah}. Surah ${surahMeta.transliteration} has ${surahMeta.verses} verses.`,
    };
  }

  if (parsed.endAyah < 1 || parsed.endAyah > surahMeta.verses) {
    return {
      valid: false,
      error: `Invalid Ayah number: ${parsed.endAyah}. Surah ${surahMeta.transliteration} has ${surahMeta.verses} verses.`,
    };
  }

  // Validate range order
  if (parsed.isRange && parsed.startAyah > parsed.endAyah) {
    return {
      valid: false,
      error: `Invalid range: ${parsed.startAyah}-${parsed.endAyah}. Start ayah must be less than or equal to end ayah.`,
    };
  }

  return { valid: true };
}

/**
 * Calculate context window boundaries respecting Surah limits
 */
export function calculateContextWindow(
  surahNumber: number,
  ayahNumber: number,
  contextWindow: number
): { startAyah: number; endAyah: number } {
  const surahMeta = getSurahMetadata(surahNumber);
  if (!surahMeta) {
    return { startAyah: ayahNumber, endAyah: ayahNumber };
  }

  const startAyah = Math.max(1, ayahNumber - contextWindow);
  const endAyah = Math.min(surahMeta.verses, ayahNumber + contextWindow);

  return { startAyah, endAyah };
}
