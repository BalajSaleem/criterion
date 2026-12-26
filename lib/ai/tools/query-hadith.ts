import { tool } from "ai";
import { z } from "zod";
import { findRelevantHadiths } from "../embeddings";
import { getCollectionName, HADITH_COLLECTIONS } from "@/lib/hadith-metadata";
import type { HadithText } from "@/lib/db/schema";
import { replaceAynBackticks } from "@/lib/utils";

// The source text spells ayn with a backtick, which the model would copy into
// markdown, so swap it for ʿ first.
export const formatHadith = (
  h: Pick<
    HadithText,
    | "reference"
    | "collectionName"
    | "englishText"
    | "arabicText"
    | "grade"
    | "narratorChain"
    | "bookName"
    | "chapterName"
    | "sourceUrl"
  >
) => ({
  reference: replaceAynBackticks(h.reference),
  collection: replaceAynBackticks(h.collectionName),

  english: replaceAynBackticks(h.englishText),
  arabic: h.arabicText,

  grade: h.grade || "Unknown",
  narrator: replaceAynBackticks(h.narratorChain || "Not specified"),

  book: replaceAynBackticks(h.bookName || "Not specified"),
  chapter: replaceAynBackticks(h.chapterName || "Not specified"),

  sourceUrl: h.sourceUrl || "",
});

export const queryHadith = tool({
  description: `Search authentic Hadith (sayings and actions of Prophet Muhammad ﷺ) for Islamic guidance.
  Uses semantic vector search to find the most relevant hadiths.
  Returns top most relevant hadiths from major collections (Bukhari, Muslim, Tirmidhi, Abu Dawud, an-Nasa'i, Ibn Majah, Al-Adab al-Mufrad, Shama'il, Nawawi40, Riyadussalihin).
  Defaults to Sahih (authentic) hadiths only - the most reliable narrations.
  Use this tool when users ask about the Prophet's teachings, specific Islamic practices, or hadith references.`,

  inputSchema: z.object({
    question: z
      .string()
      .describe("The user's question to search hadiths for"),
    collections: z
      .array(
        z.enum(HADITH_COLLECTIONS)
      )
      .optional()
      .describe(
        `Specific hadith collections to search. Available options: ${HADITH_COLLECTIONS.join(", ")}. Leave empty to search all collections.`
      ),
    gradePreference: z
      .enum(["sahih-only", "sahih-and-hasan", "all"])
      .optional()
      .default("sahih-only")
      .describe(
        "Authenticity filter: 'sahih-only' (most authentic, default), 'sahih-and-hasan' (reliable), or 'all' (include weak hadiths)"
      ),
  }),

  execute: async ({ question, collections, gradePreference }) => {
    const hadiths = await findRelevantHadiths(question, {
      collections,
      gradePreference,
    });

    if (hadiths.length === 0) {
      return {
        success: false,
        message: "No relevant hadiths found for this query.",
      };
    }

    // Determine which collections were searched
    const collectionsSearched = collections
      ? collections.map((c) => replaceAynBackticks(getCollectionName(c)))
      : ["All collections"];

    return {
      success: true,
      totalHadiths: hadiths.length,
      collectionsSearched,
      gradeFilter: gradePreference,
      hadiths: hadiths.map(formatHadith),
    };
  },
});
