import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import { getVerseBySurahAndAyah } from "@/lib/db/queries";

export const alt = "A verse from the Quran, with its reference";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Longer verses don't fit legibly. They show the reference alone, because a
// verse should never be cut short.
const MAX_VERSE_LENGTH = 700;

function getFontSize(length: number) {
  if (length <= 120) {
    return 60;
  }
  if (length <= 260) {
    return 46;
  }
  return length <= 450 ? 36 : 29;
}

export default async function Image({
  params,
}: {
  params: Promise<{ surahNumber: string; ayahNumber: string }>;
}) {
  const { surahNumber, ayahNumber } = await params;
  const surah = Number(surahNumber);
  const ayah = Number(ayahNumber);

  if (!(Number.isInteger(surah) && Number.isInteger(ayah))) {
    notFound();
  }

  const verse = await getVerseBySurahAndAyah({
    surahNumber: surah,
    ayahNumber: ayah,
  });

  if (!verse) {
    notFound();
  }

  const reference = `${verse.surahNameEnglish} ${surah}:${ayah}`;
  const text = verse.textEnglish.trim();
  const showText = text.length <= MAX_VERSE_LENGTH;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        background: "#fafaf9",
        color: "#1c1917",
      }}
    >
      <div style={{ display: "flex", flex: 1, alignItems: "center" }}>
        <div
          style={{
            display: "flex",
            fontSize: showText ? getFontSize(text.length) : 84,
            lineHeight: 1.4,
          }}
        >
          {showText ? text : `Quran, ${reference}`}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 28,
          color: "#78716c",
        }}
      >
        <span>
          {showText ? `Quran, ${reference} · Sahih International` : ""}
        </span>
        <span>criterion.life</span>
      </div>
    </div>,
    size
  );
}
