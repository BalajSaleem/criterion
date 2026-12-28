/**
 * Daily Ramadan reflection on the homepage: one short line that links to its
 * verse. It shows itself on START_DATE and hides itself once the month is over,
 * in the visitor's own timezone. `pnpm test:ramadan` checks the entries and dates.
 */

// Expected dates. Confirm both once the moon has been sighted.
const START_DATE = "2027-02-08";
const LENGTH_IN_DAYS = 30;

const MS_PER_DAY = 86_400_000;

export type RamadanReflection = {
  surahNumber: number;
  ayahNumber: number;
  // Our words, not the verse's. Keep it to two short lines on a phone.
  text: string;
};

export const MAX_REFLECTION_LENGTH = 90;

// One per day, in order. A day without an entry shows nothing.
export const RAMADAN_REFLECTIONS: RamadanReflection[] = [
  {
    surahNumber: 2,
    ayahNumber: 152,
    text: "Remember Allah in one quiet moment today. He promises to remember you.",
  },
  {
    surahNumber: 2,
    ayahNumber: 186,
    text: "Allah is near. You don't need perfect words to tell Him what you're carrying.",
  },
  {
    surahNumber: 54,
    ayahNumber: 17,
    text: "If the Quran feels far away, start with one verse and stay with it a while.",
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
