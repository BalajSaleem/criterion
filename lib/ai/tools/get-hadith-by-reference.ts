import { tool } from "ai";
import { z } from "zod";
import { getHadithByCollectionAndNumber } from "@/lib/db/queries";
import { parseHadithReference } from "@/lib/hadith-links";
import { HADITH_COLLECTIONS } from "@/lib/hadith-metadata";
import { formatHadith } from "./query-hadith";

export const getHadithByReference = tool({
  description: `Fetch specific hadiths by exact reference (collection:number).
Use it when the user names a hadith number, or to check a hadith you remember before you cite it. Read the returned text: if it is not the hadith you meant, your number was wrong, so do not cite it.
Do NOT use it for topic search; use queryHadith for that.
Example input: {"references": ["bukhari:6069", "muslim:2768"]}`,

  inputSchema: z.object({
    references: z
      .array(z.string())
      .min(1)
      .max(5)
      .describe(
        `List of 1-5 references, each "collection:number". Collections: ${HADITH_COLLECTIONS.join(", ")}.`
      ),
  }),

  execute: async ({ references }) => {
    const found = await Promise.all(
      references.map(async (reference) => {
        const parsed = parseHadithReference(reference);
        return parsed
          ? await getHadithByCollectionAndNumber({
              collection: parsed.collection,
              hadithNumber: Number.parseInt(parsed.number, 10),
            })
          : null;
      })
    );

    const hadiths = found.filter((h) => h !== null).map(formatHadith);
    const notFound = references.filter((_, i) => !found[i]);

    if (hadiths.length === 0) {
      return {
        success: false as const,
        message: `No hadith found for ${notFound.join(", ")}. Do not cite it. Use "collection:number", or queryHadith to search by meaning.`,
      };
    }

    return {
      success: true as const,
      totalHadiths: hadiths.length,
      collectionsSearched: [...new Set(hadiths.map((h) => h.collection))],
      hadiths,
      ...(notFound.length > 0 && { notFound }),
    };
  },
});
