/** Checks the Ramadan reflections and the dates they show on. */
import assert from "node:assert/strict";
import { getSurahMetadata } from "../lib/quran-metadata";
import {
  getRamadanDay,
  MAX_REFLECTION_LENGTH,
  RAMADAN_REFLECTIONS,
} from "../lib/ramadan";

const seen = new Set<string>();

for (const { surahNumber, ayahNumber, text } of RAMADAN_REFLECTIONS) {
  const ref = `${surahNumber}:${ayahNumber}`;
  const verses = getSurahMetadata(surahNumber)?.verses ?? 0;
  assert.ok(ayahNumber >= 1 && ayahNumber <= verses, `${ref} does not exist`);
  assert.ok(text.length <= MAX_REFLECTION_LENGTH, `${ref} is too long`);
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

console.log(`${RAMADAN_REFLECTIONS.length} Ramadan reflections and the dates are fine`);
