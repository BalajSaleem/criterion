import Link from "next/link";
import { ShareVerse } from "@/components/quran/shared/share-verse";
import {
  getHadithByCollectionAndNumber,
  getVerseRange,
} from "@/lib/db/queries";
import { getAuthenticityDisplay } from "@/lib/hadith-metadata";
import {
  applyExcerpt,
  parseQuoteRef,
  type QuestionQuote,
} from "@/lib/questions";

async function loadQuote({ ref, excerpt }: QuestionQuote) {
  const parsed = parseQuoteRef(ref);

  if (parsed.type === "quran") {
    const { surah, start, end } = parsed;
    const verses = await getVerseRange({
      surahNumber: surah,
      startAyah: start,
      endAyah: end,
    });
    if (verses.length !== end - start + 1) {
      throw new Error(`Quote not found: ${ref}`);
    }
    return {
      label: `Quran ${ref}`,
      detail: `Surah ${verses[0].surahNameEnglish}`,
      intro: null,
      // The Arabic would not match a shortened translation
      arabic: excerpt ? null : verses.map((v) => v.textArabic).join(" ۝ "),
      english: applyExcerpt(
        verses.map((v) => v.textEnglish).join(" "),
        excerpt
      ),
      href: `/quran/${surah}/${start}`,
      share:
        excerpt || start !== end
          ? null
          : {
              surahNumber: surah,
              ayahNumber: start,
              reference: `${verses[0].surahNameEnglish} ${ref}`,
              text: verses[0].textEnglish,
            },
      source: {
        name: "Quran.com",
        href: `https://quran.com/${surah}/${start === end ? start : `${start}-${end}`}`,
      },
    };
  }

  const { collection, number } = parsed;
  const hadith = await getHadithByCollectionAndNumber({
    collection,
    hadithNumber: number,
  });
  if (!hadith) {
    throw new Error(`Quote not found: ${ref}`);
  }
  return {
    label: hadith.reference,
    detail: getAuthenticityDisplay(hadith.grade ?? "").label,
    intro: excerpt ? null : hadith.narratorChain,
    arabic: null,
    english: applyExcerpt(hadith.englishText, excerpt),
    href: `/hadith/${collection}/${number}`,
    share: null,
    source: {
      name: "Sunnah.com",
      href: hadith.sourceUrl ?? `https://sunnah.com/${ref}`,
    },
  };
}

/** A Quran or hadith quote, worded exactly as in Criterion's own data. */
export async function SourceQuote({ quote }: { quote: QuestionQuote }) {
  const { label, detail, intro, arabic, english, href, share, source } =
    await loadQuote(quote);

  return (
    <figure className="rounded-lg border bg-muted/30 p-5">
      {arabic && (
        <p
          className="mb-4 text-right font-arabic text-2xl leading-loose"
          dir="rtl"
          lang="ar"
        >
          {arabic}
        </p>
      )}
      {intro && <p className="mb-2 text-muted-foreground text-sm">{intro}</p>}
      <blockquote className="leading-relaxed">{english}</blockquote>
      <figcaption className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-sm">
        <Link
          className="font-medium text-foreground hover:underline"
          href={href}
        >
          {label}
        </Link>
        <span>{detail}</span>
        <span className="ml-auto flex items-center gap-4">
          {share && <ShareVerse {...share} />}
          <a
            className="hover:text-foreground"
            href={source.href}
            rel="noopener noreferrer"
            target="_blank"
          >
            {source.name} ↗
          </a>
        </span>
      </figcaption>
    </figure>
  );
}
