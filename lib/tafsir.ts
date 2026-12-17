import type { TafsirBlock } from "@/lib/db/schema";

export const TAFSIR_NAME = "Tafsir Ibn Kathir";
export const TAFSIR_SOURCE = "ibn-kathir-en";

/** Most words of one passage sent to the model; longer passages keep their start and end */
export const TAFSIR_WORD_LIMIT = 1000;
const HEAD_WORDS = 650;
const OMITTED_MARKER = "[… middle section omitted …]";

export const tafsirUrl = (surah: number, ayah: number) =>
  `https://quran.com/${surah}:${ayah}/tafsirs/en-tafisr-ibn-kathir`;

export const passageRange = (
  surah: number,
  fromAyah: number,
  toAyah: number
) =>
  fromAyah === toAyah
    ? `${surah}:${fromAyah}`
    : `${surah}:${fromAyah}-${toAyah}`;

const WHITESPACE = /\s+/;

const countWords = (text: string) =>
  text.split(WHITESPACE).filter(Boolean).length;

const truncateWords = (text: string, limit: number, fromEnd: boolean) => {
  const words = text.split(WHITESPACE).filter(Boolean);
  return fromEnd
    ? `…${words.slice(-limit).join(" ")}`
    : `${words.slice(0, limit).join(" ")}…`;
};

const renderBlock = (b: TafsirBlock) => (b.t === "h" ? `## ${b.x}` : b.x);

/** Take whole blocks until the word budget runs out; cut the first block if it alone is too long */
function takeBlocks(blocks: TafsirBlock[], budget: number, fromEnd: boolean) {
  const ordered = fromEnd ? [...blocks].reverse() : blocks;
  const taken: string[] = [];
  let used = 0;
  let count = 0;

  for (const block of ordered) {
    const words = countWords(block.x);
    if (used + words > budget) {
      if (taken.length === 0) {
        taken.push(truncateWords(renderBlock(block), budget, fromEnd));
        count = 1;
      }
      break;
    }
    taken.push(renderBlock(block));
    used += words;
    count++;
  }

  return { text: (fromEnd ? taken.reverse() : taken).join("\n\n"), count };
}

/**
 * Commentary the model reads: English only (Arabic quotes are followed by their
 * English meaning in the text), verse translation dropped (the model has the verse),
 * capped at TAFSIR_WORD_LIMIT words by keeping the start and the end.
 */
export function buildTafsirExcerpt(blocks: TafsirBlock[]) {
  const commentary = blocks.filter((b) => b.t === "h" || b.t === "p");
  // A few passages are only the verse with a short note folded in
  const english =
    commentary.length > 0 ? commentary : blocks.filter((b) => b.t === "v");
  const totalWords = english.reduce((sum, b) => sum + countWords(b.x), 0);
  const headings = english.filter((b) => b.t === "h").map((b) => b.x);

  if (totalWords <= TAFSIR_WORD_LIMIT) {
    return {
      text: english.map(renderBlock).join("\n\n"),
      headings,
      totalWords,
      truncated: false,
    };
  }

  const head = takeBlocks(english, HEAD_WORDS, false);
  const rest = english.slice(head.count);
  const tail = takeBlocks(rest, TAFSIR_WORD_LIMIT - HEAD_WORDS, true);

  return {
    text: `${head.text}\n\n${OMITTED_MARKER}\n\n${tail.text}`,
    headings,
    totalWords,
    truncated: true,
  };
}
