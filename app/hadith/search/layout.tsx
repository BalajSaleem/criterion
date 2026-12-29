import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Search Authentic Hadith",
  description:
    "Search 33,339 authentic hadiths from 10 major collections including Bukhari, Muslim, Tirmidhi, Abu Dawud, an-Nasa'i, Ibn Majah, Al-Adab al-Mufrad, Shama'il, Nawawi40, and Riyadussalihin. Find hadiths about any topic using semantic search.",
  keywords: [
    "hadith search",
    "search hadith",
    "authentic hadith",
    "Bukhari hadith",
    "Muslim hadith",
    "Islamic hadith",
    "Prophet Muhammad sayings",
    "Sunnah search",
  ],
  alternates: { canonical: "/hadith/search" },
  openGraph: {
    title: "Search Authentic Hadith - Criterion",
    description:
      "Search 33,339 authentic hadiths from 10 major collections. Find hadiths about any topic.",
    type: "website",
  },
};

export default function HadithSearchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
