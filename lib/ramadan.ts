/**
 * Daily Ramadan verse on the homepage. It shows itself on START_DATE and hides
 * itself once the month is over, in the visitor's own timezone.
 *
 * Verse text must match data/en.sahih.txt and data/quran-arabic.txt exactly;
 * `pnpm test:ramadan` checks it.
 */

// Expected dates. Confirm both once the moon has been sighted.
const START_DATE = "2027-02-08";
const LENGTH_IN_DAYS = 30;

const MS_PER_DAY = 86_400_000;

export type RamadanVerse = {
  surahNumber: number;
  ayahNumber: number;
  surahName: string;
  textArabic: string;
  textEnglish: string;
  reflection: string;
};

// One per day, in order. A day without an entry shows nothing.
export const RAMADAN_VERSES: RamadanVerse[] = [
  {
    surahNumber: 2,
    ayahNumber: 152,
    surahName: "Al-Baqarah",
    textArabic: "فَاذكُروني أَذكُركُم وَاشكُروا لي وَلا تَكفُرونِ",
    textEnglish:
      "So remember Me; I will remember you. And be grateful to Me and do not deny Me.",
    reflection:
      "You may feel too small to be noticed, yet Allah promises to remember you when you remember Him. It can begin quietly, with a word of thanks on the way to work or before you sleep.",
  },
  {
    surahNumber: 2,
    ayahNumber: 186,
    surahName: "Al-Baqarah",
    textArabic:
      "وَإِذا سَأَلَكَ عِبادي عَنّي فَإِنّي قَريبٌ ۖ أُجيبُ دَعوَةَ الدّاعِ إِذا دَعانِ ۖ فَليَستَجيبوا لي وَليُؤمِنوا بي لَعَلَّهُم يَرشُدونَ",
    textEnglish:
      "And when My servants ask you, [O Muhammad], concerning Me - indeed I am near. I respond to the invocation of the supplicant when he calls upon Me. So let them respond to Me [by obedience] and believe in Me that they may be [rightly] guided.",
    reflection:
      "In the Quran, this verse comes right between the verses about fasting. Allah says He is near, so you don't have to find perfect words first. Tell Him about the thing you have been carrying.",
  },
  {
    surahNumber: 54,
    ayahNumber: 17,
    surahName: "Al-Qamar",
    textArabic: "وَلَقَد يَسَّرنَا القُرآنَ لِلذِّكرِ فَهَل مِن مُدَّكِرٍ",
    textEnglish:
      "And We have certainly made the Qur'an easy for remembrance, so is there any who will remember?",
    reflection:
      "Allah asks this question four times in one surah. If the Quran has felt far away or too difficult, start with a single verse today and stay with it for a while.",
  },
];

/** Day of Ramadan (1-based) in the given timezone, or null outside the month. */
export function getRamadanDay(now: Date, timeZone = "UTC"): number | null {
  let today: string;
  try {
    // en-CA formats dates as YYYY-MM-DD
    today = new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
  } catch {
    return getRamadanDay(now); // unknown timezone
  }

  const day = (Date.parse(today) - Date.parse(START_DATE)) / MS_PER_DAY + 1;
  return day >= 1 && day <= LENGTH_IN_DAYS ? day : null;
}
