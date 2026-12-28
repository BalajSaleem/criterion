/** Checks the Ramadan verses against the source text, and the dates they show on. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getRamadanDay, RAMADAN_VERSES } from "../lib/ramadan";

function load(file: string) {
  const verses = new Map<string, string>();
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const [surah, ayah, ...text] = line.split("|");
    verses.set(`${surah}:${ayah}`, text.join("|").trim());
  }
  return verses;
}

const english = load("data/en.sahih.txt");
const arabic = load("data/quran-arabic.txt");
const seen = new Set<string>();

for (const verse of RAMADAN_VERSES) {
  const ref = `${verse.surahNumber}:${verse.ayahNumber}`;
  assert.equal(verse.textEnglish, english.get(ref), `English text of ${ref}`);
  assert.equal(verse.textArabic, arabic.get(ref), `Arabic text of ${ref}`);
  assert.ok(!seen.has(ref), `${ref} is used twice`);
  seen.add(ref);
}

const day = (iso: string, timeZone?: string) =>
  getRamadanDay(new Date(iso), timeZone);

assert.equal(day("2027-02-07T23:59:00Z"), null);
assert.equal(day("2027-02-08T00:00:00Z"), 1);
assert.equal(day("2027-03-09T23:59:00Z"), 30);
assert.equal(day("2027-03-10T00:00:00Z"), null);
// The same moment is already day 1 in Karachi but not yet in New York
assert.equal(day("2027-02-07T20:00:00Z", "Asia/Karachi"), 1);
assert.equal(day("2027-02-07T20:00:00Z", "America/New_York"), null);
// Daylight saving must not skip or repeat a day
assert.equal(day("2027-03-09T12:00:00Z", "America/New_York"), 30);
assert.equal(day("2027-02-08T12:00:00Z", "Not/AZone"), 1);

console.log(`${RAMADAN_VERSES.length} Ramadan verses match the source text`);
