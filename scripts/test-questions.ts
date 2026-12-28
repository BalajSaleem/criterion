/**
 * Checks that every quote on the question pages exists in data/ and that each
 * excerpt matches its source word for word.
 * Run with: pnpm test:questions
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseQuoteRef, QUESTIONS } from "../lib/questions";
import { getTopicBySlug } from "../lib/topics";

const ACCEPTED_GRADE = /^(Sahih|Hasan)/;

const verses = new Map(
  readFileSync("data/en.sahih.txt", "utf8")
    .split("\n")
    .map((line) => line.trim().split("|"))
    .filter((parts) => parts.length === 3)
    .map(([surah, ayah, text]) => [`${surah}:${ayah}`, text])
);

type Hadith = { hadith_number: number; english_text: string; grade: string };
const collections = new Map<string, Hadith[]>();

function sourceText(ref: string): string {
  const parsed = parseQuoteRef(ref);

  if (parsed.type === "quran") {
    const texts: string[] = [];
    for (let ayah = parsed.start; ayah <= parsed.end; ayah++) {
      const text = verses.get(`${parsed.surah}:${ayah}`);
      assert(text, `${ref}: verse ${ayah} not found`);
      texts.push(text);
    }
    return texts.join(" ");
  }

  const { collection, number } = parsed;
  let hadiths = collections.get(collection);
  if (!hadiths) {
    hadiths = JSON.parse(readFileSync(`data/${collection}-full.json`, "utf8"))
      .hadiths as Hadith[];
    collections.set(collection, hadiths);
  }
  const hadith = hadiths.find((h) => h.hadith_number === number);
  assert(hadith, `${ref}: hadith not found`);
  assert.match(hadith.grade, ACCEPTED_GRADE, `${ref}: graded ${hadith.grade}`);
  return hadith.english_text;
}

let count = 0;
for (const { slug, sections, relatedTopics } of QUESTIONS) {
  for (const block of sections.flatMap((section) => section.content)) {
    if (typeof block !== "string" && "ref" in block) {
      const text = sourceText(block.ref);
      assert(
        !block.excerpt || text.includes(block.excerpt),
        `${slug}: excerpt of ${block.ref} does not match the source`
      );
      count++;
    }
  }
  for (const topic of relatedTopics) {
    assert(getTopicBySlug(topic), `${slug}: unknown topic ${topic}`);
  }
}

console.log(`✓ ${count} quotes match their sources`);
