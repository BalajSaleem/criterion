import { tool } from "ai";
import { z } from "zod";
import {
  getVerseBySurahAndAyah,
  getVerseRange,
  getVerseWithContext,
} from "@/lib/db/queries";
import {
  calculateContextWindow,
  parseQuranReference,
  REFERENCE_FORMAT_HINT,
  validateReference,
} from "@/lib/quran-reference-parser";
import { getSurahMetadata } from "@/lib/quran-metadata";

export const getQuranByReference = tool({
  description: `Fetch specific Quran verses by exact reference (surah:ayah).
Use it when you know the reference: a verse the user named, a famous verse (e.g. 2:255), or a passage around a verse found by queryQuran.
Do NOT use it for topic search; use queryQuran for that.
Example input: {"references": ["2:255", "18:10-20"], "contextVerses": 0}`,

  inputSchema: z.object({
    references: z
      .array(z.string())
      .min(1)
      .max(10)
      .describe(
        'List of 1-10 references, each "surah:ayah" or "surah:start-end" using numbers. Examples: ["2:255"], ["18:10-20", "67:2"].'
      ),
    contextVerses: z
      .number()
      .int()
      .min(0)
      .max(10)
      .describe(
        "How many surrounding verses to add before and after each single-verse reference. Use 0 for none, 3-5 to understand the passage. Ignored for ranges."
      ),
  }),

  execute: async ({ references, contextVerses }) => {
    const refArray = references;
    const contextWindow = contextVerses;
    const includeContext = contextVerses > 0;

    if (refArray.length === 0) {
      return {
        success: false,
        error: "No references provided.",
      };
    }

    // Process all references
    const results = [];
    const errors = [];

    for (const ref of refArray) {
      // Parse reference
      const parsed = parseQuranReference(ref);
      if (!parsed) {
        errors.push({
          reference: ref,
          error: `Could not read "${ref}". ${REFERENCE_FORMAT_HINT}`,
        });
        continue;
      }

      // Validate reference
      const validation = validateReference(parsed);
      if (!validation.valid) {
        errors.push({
          reference: ref,
          error: validation.error,
        });
        continue;
      }

      try {
        let verses;

        if (includeContext && !parsed.isRange) {
          // Single verse with context
          const { startAyah, endAyah } = calculateContextWindow(
            parsed.surahNumber,
            parsed.startAyah,
            contextWindow || 5
          );

          const verseData = await getVerseWithContext({
            surahNumber: parsed.surahNumber,
            ayahNumber: parsed.startAyah,
            contextWindow: contextWindow || 5,
            language: "en",
          });

          if (!verseData) {
            errors.push({
              reference: ref,
              error: "Verse not found in database.",
            });
            continue;
          }

          verses = [
            ...verseData.contextBefore.map((v) => ({
              ...v,
              isTarget: false,
              isContext: true,
            })),
            {
              ...verseData.target,
              isTarget: true,
              isContext: false,
            },
            ...verseData.contextAfter.map((v) => ({
              ...v,
              isTarget: false,
              isContext: true,
            })),
          ];
        } else if (parsed.isRange) {
          // Verse range
          const rangeVerses = await getVerseRange({
            surahNumber: parsed.surahNumber,
            startAyah: parsed.startAyah,
            endAyah: parsed.endAyah,
            language: "en",
          });

          verses = rangeVerses.map((v) => ({
            ...v,
            isTarget: true,
            isContext: false,
          }));
        } else {
          // Single verse without context
          const verse = await getVerseBySurahAndAyah({
            surahNumber: parsed.surahNumber,
            ayahNumber: parsed.startAyah,
            language: "en",
          });

          if (!verse) {
            errors.push({
              reference: ref,
              error: "Verse not found in database.",
            });
            continue;
          }

          verses = [
            {
              ...verse,
              isTarget: true,
              isContext: false,
            },
          ];
        }

        // Get Surah metadata
        const surahMeta = getSurahMetadata(parsed.surahNumber);

        // Format reference string
        const refString = parsed.isRange
          ? `${surahMeta?.transliteration} ${parsed.surahNumber}:${parsed.startAyah}-${parsed.endAyah}`
          : `${surahMeta?.transliteration} ${parsed.surahNumber}:${parsed.startAyah}`;

        results.push({
          requestedReference: ref,
          reference: refString,
          surahNumber: parsed.surahNumber,
          surahNameArabic: verses[0]?.surahNameArabic,
          surahNameEnglish: verses[0]?.surahNameEnglish,
          verses: verses.map((v) => ({
            ayahNumber: v.ayahNumber,
            textArabic: v.textArabic,
            textEnglish: v.translation || v.textEnglish,
            isTarget: v.isTarget,
            isContext: v.isContext,
          })),
          metadata: {
            surahTransliteration: surahMeta?.transliteration,
            surahTranslation: surahMeta?.translation,
            surahType: surahMeta?.type,
            totalVersesInSurah: surahMeta?.verses,
            verseCount: verses.length,
            hasContext: includeContext && !parsed.isRange,
            isRange: parsed.isRange,
          },
        });
      } catch (error) {
        errors.push({
          reference: ref,
          error:
            error instanceof Error
              ? error.message
              : "Unknown error occurred while fetching verse.",
        });
      }
    }

    // Return results
    if (results.length === 0 && errors.length > 0) {
      return {
        success: false,
        errors,
        message: `Failed to fetch any references. See errors, fix the references and retry once. ${REFERENCE_FORMAT_HINT}`,
      };
    }

    return {
      success: true,
      totalRequested: refArray.length,
      successfulFetches: results.length,
      failedFetches: errors.length,
      results,
      ...(errors.length > 0 && { errors }),
    };
  },
});
