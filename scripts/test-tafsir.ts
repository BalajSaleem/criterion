/**
 * Checks the reference parser and the tafsir excerpt rule against the data file.
 * Run with: pnpm test:tafsir
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { TafsirBlock } from "../lib/db/schema";
import {
  parseQuranReference,
  validateReference,
} from "../lib/quran-reference-parser";
import { buildTafsirExcerpt, TAFSIR_WORD_LIMIT } from "../lib/tafsir";

const ref = (input: string) => {
  const p = parseQuranReference(input);
  return p && [p.surahNumber, p.startAyah, p.endAyah];
};

// Reference formats models send
assert.deepEqual(ref("2:255"), [2, 255, 255]);
assert.deepEqual(ref(" 2 : 255 "), [2, 255, 255]);
assert.deepEqual(ref("2.255"), [2, 255, 255]);
assert.deepEqual(ref("2:255-257"), [2, 255, 257]);
assert.deepEqual(ref("2:255–257"), [2, 255, 257]);
assert.deepEqual(ref("2:255-2:257"), [2, 255, 257]);
assert.deepEqual(ref("Al-Baqarah 2:255"), [2, 255, 255]);
assert.deepEqual(ref("Surah Al-Baqarah (2:255)"), [2, 255, 255]);
assert.deepEqual(ref("Surah 2, verse 255"), [2, 255, 255]);
assert.deepEqual(ref("surah 18 ayah 10-20"), [18, 10, 20]);
assert.deepEqual(ref("Al-Baqarah 255"), [2, 255, 255]);
assert.deepEqual(ref("Al-Ikhlas:1-4"), [112, 1, 4]);
assert.deepEqual(ref("112:1"), [112, 1, 1]);
assert.equal(ref("2-255"), null);
assert.equal(ref("patience"), null);
const bad = parseQuranReference("2:300");
assert.ok(bad && !validateReference(bad).valid);
console.log("✓ reference parser");

// Excerpt rule on the real data
const file = path.join(process.cwd(), "data", "tafsir-ibn-kathir-en.json");
const { entries } = JSON.parse(fs.readFileSync(file, "utf-8")) as {
  entries: {
    surah: number;
    fromAyah: number;
    toAyah: number;
    blocks: TafsirBlock[];
  }[];
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

let truncated = 0;
for (const e of entries) {
  const ex = buildTafsirExcerpt(e.blocks);
  const bodyWords = words(
    ex.text.replace(/^## /gm, "").replace("[… middle section omitted …]", "")
  );
  assert.ok(
    bodyWords <= TAFSIR_WORD_LIMIT,
    `${e.surah}:${e.fromAyah} has ${bodyWords} words`
  );
  assert.ok(bodyWords > 0, `${e.surah}:${e.fromAyah} is empty`);
  assert.equal(ex.truncated, ex.totalWords > TAFSIR_WORD_LIMIT);
  if (ex.truncated) {
    truncated++;
    assert.ok(ex.text.includes("middle section omitted"));
  }
}
console.log(
  `✓ excerpts: ${entries.length} passages, ${truncated} cut to start + end`
);

const longest = entries.reduce((a, b) =>
  buildTafsirExcerpt(a.blocks).totalWords >
  buildTafsirExcerpt(b.blocks).totalWords
    ? a
    : b
);
const sample = buildTafsirExcerpt(longest.blocks);
console.log(
  `  longest ${longest.surah}:${longest.fromAyah}-${longest.toAyah}: ${sample.totalWords} words -> ${words(sample.text)}`
);
