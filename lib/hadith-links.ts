// The model writes the hadith number in the link text but often guesses the
// address (sunnah.com/bukhari/60/3443), which opens a different hadith or no
// page at all. The link text is what the reader sees as the claim, so the
// address is rebuilt from it: sunnah.com/<collection>:<number>.

const SUNNAH_LINK =
  /\[([^\]\n]+)\]\((https?:\/\/(?:www\.)?sunnah\.com\/([a-z0-9]+)[^)\s]*)\)/gi;

const COLLECTION_NAMES: [RegExp, string][] = [
  [/riyad|رياض/i, "riyadussalihin"],
  [/adab|الأدب/i, "adab"],
  [/shama|شمائل/i, "shamail"],
  [/nawawi|نووي/i, "nawawi40"],
  [/bukh|بخاري/i, "bukhari"],
  [/muslim|مسلم/i, "muslim"],
  [/tirmi[dz]h?i|ترمذي/i, "tirmidhi"],
  [/d[aā]w[uū]?[uo]?d|داود/i, "abudawud"],
  [/nas[aā].?[iī]|نسائي/i, "nasai"],
  [/m[aā]jah?|ماج/i, "ibnmajah"],
];

// "40 Hadith an-Nawawi 13": the 40 belongs to the title
const NAWAWI_TITLE =
  /\b40\s+hadiths?\b|\bnawawi(?:'s)?\s*40\b(?=\D*\d)|الأربعون/gi;

function hadithNumber(label: string): string | null {
  const text = label
    .replace(NAWAWI_TITLE, " ")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x06_60))
    // A range links to its first hadith
    .replace(/(\d+[a-z]?)\s*[-–]\s*\d+[a-z]?/gi, "$1");
  const numbers = text.match(/\d+(?:\s?[a-z]\b)?/gi) ?? [];
  // Several numbers (volume, book, hadith) are ambiguous, so leave those alone
  return numbers.length === 1
    ? numbers[0].replace(/\s/g, "").toLowerCase()
    : null;
}

/** Reads "Sahih al-Bukhari 6069" or "bukhari:6069"; null when ambiguous. */
export function parseHadithReference(
  text: string
): { collection: string; number: string } | null {
  // Naming two collections ("Muslim via Tirmidhi") is ambiguous
  const collections = COLLECTION_NAMES.filter(([name]) => name.test(text));
  const number = hadithNumber(text);
  return collections.length === 1 && number
    ? { collection: collections[0][1], number }
    : null;
}

export function fixHadithLinks(markdown: string): string {
  return markdown.replace(SUNNAH_LINK, (link, label: string) => {
    const parsed = parseHadithReference(label);
    return parsed
      ? `[${label}](https://sunnah.com/${parsed.collection}:${parsed.number})`
      : link;
  });
}
