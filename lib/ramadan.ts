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
    ayahNumber: 183,
    text: "Fasting is more than an empty stomach. Let it make your heart more mindful of Allah.",
  },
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
  {
    surahNumber: 2,
    ayahNumber: 153,
    text: "When today feels long, lean on patience and prayer. Allah is with the patient.",
  },
  {
    surahNumber: 39,
    ayahNumber: 53,
    text: "Whatever you have done, don't give up on Allah's mercy. The way back to Him is open.",
  },
  {
    surahNumber: 14,
    ayahNumber: 7,
    text: "Name one blessing you had stopped noticing, and thank Allah for it today.",
  },
  {
    surahNumber: 3,
    ayahNumber: 134,
    text: "Someone may test your patience today. Pardon them. Allah loves those who do good.",
  },
  {
    surahNumber: 17,
    ayahNumber: 24,
    text: "Be gentle with your parents today, even in the small things. Allah asks this of us.",
  },
  {
    surahNumber: 99,
    ayahNumber: 7,
    text: "Not even an atom's weight of good is lost. Do one small kindness today.",
  },
  {
    surahNumber: 4,
    ayahNumber: 110,
    text: "If you slipped today, turn back today. You will find Allah Forgiving and Merciful.",
  },
  {
    surahNumber: 11,
    ayahNumber: 114,
    text: "After a mistake, follow it with something good. Good deeds wipe away bad ones.",
  },
  {
    surahNumber: 57,
    ayahNumber: 4,
    text: "Wherever today takes you, Allah is with you. He sees the good that nobody else does.",
  },
  {
    surahNumber: 2,
    ayahNumber: 263,
    text: "If you have little to give, give a kind word. It is better than a gift that hurts.",
  },
  {
    surahNumber: 2,
    ayahNumber: 286,
    text: "Allah does not ask more of you than you can bear. Do what you can today, sincerely.",
  },
  {
    surahNumber: 12,
    ayahNumber: 87,
    text: "Some answers take years. Yaqub waited a long time and never lost hope in Allah.",
  },
  {
    surahNumber: 41,
    ayahNumber: 34,
    text: "Answer one harsh word with a better one today. It can turn an enemy into a friend.",
  },
  {
    surahNumber: 49,
    ayahNumber: 12,
    text: "Step away from talk about someone who isn't in the room. Protect their name today.",
  },
  {
    surahNumber: 13,
    ayahNumber: 28,
    text: "When your mind won't settle, remember Allah. That is where hearts find rest.",
  },
  {
    surahNumber: 97,
    ayahNumber: 3,
    text: "One of the coming nights is better than a thousand months. Give some of it to Allah.",
  },
  {
    surahNumber: 51,
    ayahNumber: 18,
    text: "Before dawn, while the house is quiet, ask Allah to forgive you. Once is a start.",
  },
  {
    surahNumber: 66,
    ayahNumber: 8,
    text: "Sincere repentance can start with honesty. Tell Allah the truth about where you are.",
  },
  {
    surahNumber: 76,
    ayahNumber: 9,
    text: "Do one good thing today that nobody will thank you for. Let it be only for Allah.",
  },
  {
    surahNumber: 20,
    ayahNumber: 114,
    text: 'The Prophet (pbuh) was taught to say, "My Lord, increase me in knowledge." Ask it too.',
  },
  {
    surahNumber: 21,
    ayahNumber: 87,
    text: "Yunus called on Allah from inside the fish. No place is too dark to call from.",
  },
  {
    surahNumber: 3,
    ayahNumber: 92,
    text: "Give away something you love today, not only what you can spare. Allah knows of it.",
  },
  {
    surahNumber: 7,
    ayahNumber: 55,
    text: "Make one quiet dua tonight that nobody else will ever hear. Allah hears it.",
  },
  {
    surahNumber: 65,
    ayahNumber: 3,
    text: "Do your part, then leave the rest with Allah. He is enough for all who rely on Him.",
  },
  {
    surahNumber: 2,
    ayahNumber: 127,
    text: "Even while building the Kaaba, Ibrahim asked Allah to accept it. Ask for your month too.",
  },
  {
    surahNumber: 2,
    ayahNumber: 185,
    text: "Allah wants ease for you, not hardship. Thank Him for what this month gave you.",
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
