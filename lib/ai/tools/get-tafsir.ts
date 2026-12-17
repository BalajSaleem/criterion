import { tool } from "ai";
import { z } from "zod";
import { getTafsirPassages } from "@/lib/db/queries";
import type { TafsirBlock } from "@/lib/db/schema";
import { getSurahMetadata } from "@/lib/quran-metadata";
import {
  parseQuranReference,
  REFERENCE_FORMAT_HINT,
  validateReference,
} from "@/lib/quran-reference-parser";
import {
  buildTafsirExcerpt,
  passageRange,
  TAFSIR_NAME,
  tafsirUrl,
} from "@/lib/tafsir";
import { replaceAynBackticks } from "@/lib/utils";

const MAX_PASSAGES = 3;

type TafsirPassage = {
  reference: string;
  requestedReference: string;
  range: string;
  sourceUrl: string;
  headings: string[];
  excerpt: string;
  truncated: boolean;
  totalWords: number;
  blocks: TafsirBlock[]; // full passage, for the UI only (not sent to the model)
};

export const getTafsir = tool({
  description: `Read ${TAFSIR_NAME} (classical commentary) on specific Quran verses.
Use it whenever an answer calls for detail on a verse: questions likely from a Muslim seeking deeper understanding, what a verse means, how the early scholars explained it, its context or reasons of revelation, or a verse that is easily misread.
Call it after you have the verse (from queryQuran or getQuranByReference). It is a scholar's explanation, not revelation, so never use it as the only source.
Example input: {"references": ["2:255"]}`,

  inputSchema: z.object({
    references: z
      .array(z.string())
      .min(1)
      .max(3)
      .describe(
        'List of 1-3 verse references, each "surah:ayah" or "surah:start-end" using numbers. Examples: ["2:255"], ["4:34", "24:31"].'
      ),
  }),

  execute: async ({ references }) => {
    const passages: TafsirPassage[] = [];
    const errors: { reference: string; error: string }[] = [];
    const seen = new Set<string>();
    let skipped = 0;

    for (const ref of references) {
      const parsed = parseQuranReference(ref);
      if (!parsed) {
        errors.push({
          reference: ref,
          error: `Could not read "${ref}". ${REFERENCE_FORMAT_HINT}`,
        });
        continue;
      }
      const validation = validateReference(parsed);
      if (!validation.valid) {
        errors.push({ reference: ref, error: validation.error ?? "Invalid" });
        continue;
      }

      const rows = await getTafsirPassages({
        surahNumber: parsed.surahNumber,
        startAyah: parsed.startAyah,
        endAyah: parsed.endAyah,
      });
      if (rows.length === 0) {
        errors.push({
          reference: ref,
          error: "No tafsir found for this verse.",
        });
        continue;
      }

      const surahName = getSurahMetadata(parsed.surahNumber)?.transliteration;
      for (const row of rows) {
        if (seen.has(row.id)) {
          continue;
        }
        seen.add(row.id);
        if (passages.length >= MAX_PASSAGES) {
          skipped++;
          continue;
        }
        const range = passageRange(row.surahNumber, row.fromAyah, row.toAyah);
        const excerpt = buildTafsirExcerpt(row.blocks);
        passages.push({
          reference: `${TAFSIR_NAME} on ${surahName} ${range}`,
          requestedReference: ref,
          range,
          sourceUrl: tafsirUrl(row.surahNumber, row.fromAyah),
          headings: excerpt.headings,
          excerpt: excerpt.text,
          truncated: excerpt.truncated,
          totalWords: excerpt.totalWords,
          blocks: row.blocks,
        });
      }
    }

    if (passages.length === 0) {
      return {
        success: false as const,
        message: `No tafsir passages fetched. Fix the references and retry once. ${REFERENCE_FORMAT_HINT}`,
        errors,
        passages,
      };
    }

    return {
      success: true as const,
      source: TAFSIR_NAME,
      passages,
      ...(skipped > 0 && {
        note: `${skipped} more passage(s) not shown. Ask for narrower references if needed.`,
      }),
      ...(errors.length > 0 && { errors }),
    };
  },

  // The model gets the capped excerpt; the full passage stays in the UI output only
  toModelOutput: ({ output }) => ({
    type: "json",
    value: {
      ...output,
      passages: output.passages.map(({ blocks: _blocks, ...p }) => ({
        ...p,
        headings: p.headings.map(replaceAynBackticks),
        excerpt: replaceAynBackticks(p.excerpt),
        ...(p.truncated && {
          truncationNote: `Showing the start and end of a ${p.totalWords}-word passage. The headings list every section.`,
        }),
      })),
    },
  }),
});
