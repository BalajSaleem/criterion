/**
 * Checks that hadith links open the hadith named in the link text.
 * Run with: pnpm test:hadith-links
 */
import assert from "node:assert/strict";
import { fixHadithLinks, parseHadithReference } from "../lib/hadith-links";
import { HADITH_COLLECTIONS } from "../lib/hadith-metadata";

const url = (label: string, href: string) =>
  /\]\((.*)\)$/.exec(fixHadithLinks(`[${label}](${href})`))?.[1];
const S = "https://sunnah.com";

// Guessed addresses seen in real answers
assert.equal(url("Sahih al-Bukhari 3443", `${S}/bukhari/60/3443`), `${S}/bukhari:3443`);
assert.equal(url("Sahih al-Bukhari 3254", `${S}/bukhari:52/54`), `${S}/bukhari:3254`);
assert.equal(url("Sahih al-Bukhari 5223", `${S}/bukhari/5223`), `${S}/bukhari:5223`);
assert.equal(url("Riyad as-Salihin 1880", `${S}/riyadussalihin:428`), `${S}/riyadussalihin:1880`);
assert.equal(url("Jamiʿ at-Tirmidhi 1598", `${S}/tirmidhi:45/2`), `${S}/tirmidhi:1598`);
assert.equal(url("Sahih Muslim 2768a", `${S}/muslim/50/1`), `${S}/muslim:2768a`);
assert.equal(url("Sahih al-Bukhari 5641-5642", `${S}/bukhari/75/2`), `${S}/bukhari:5641`);
assert.equal(url("Sunan an-Nasa'i 5365", `${S}/nasai/48/1`), `${S}/nasai:5365`);
assert.equal(url("Sunan Abi Dawud 4398", `${S}/abudawud/40/48`), `${S}/abudawud:4398`);
assert.equal(url("Sunan Ibn Majah 2340", `${S}/ibnmajah/13/33`), `${S}/ibnmajah:2340`);
assert.equal(url("Hadith 13, 40 Hadith an-Nawawi", `${S}/nawawi40/1`), `${S}/nawawi40:13`);
assert.equal(url("Nawawi 40", `${S}/nawawi40/40`), `${S}/nawawi40:40`);
assert.equal(url("الأربعون النووية 6", `${S}/nawawi40/6`), `${S}/nawawi40:6`);
assert.equal(url("صحيح البخاري ٦٠٦٩", `${S}/bukhari/78/99`), `${S}/bukhari:6069`);

// Nothing to rebuild from, or ambiguous: left as written
for (const link of [
  `[Sahih al-Bukhari](${S}/bukhari)`,
  `[Musnad Ahmad 23074](${S}/ahmad:23074)`,
  `[Sahih Muslim via Tirmidhi 3408](${S}/tirmidhi:3408)`,
  `[Bukhari Vol. 8, Book 75, Hadith 352](${S}/bukhari/80/37)`,
  "[Al-Baqarah 2:153](https://quran.com/2/153)",
  `[Sahih al-Bukhari 3443](${S}/bukhari/60`,
]) {
  assert.equal(fixHadithLinks(link), link);
}

// References the assistant passes to getHadithByReference
const parsed = (text: string) => {
  const ref = parseHadithReference(text);
  return ref && `${ref.collection}:${ref.number}`;
};
for (const collection of HADITH_COLLECTIONS) {
  assert.equal(parsed(`${collection}:13`), `${collection}:13`);
}
assert.equal(parsed("muslim:2768a"), "muslim:2768a");
assert.equal(parsed("Jamiʿ at-Tirmidhi 3095"), "tirmidhi:3095");
assert.equal(parsed("ahmad:23074"), null);
assert.equal(parsed("bukhari"), null);

console.log("Hadith link checks passed");
