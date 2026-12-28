import Link from "next/link";
import type { RamadanReflection as Reflection } from "@/lib/ramadan";

export function RamadanReflection({
  surahNumber,
  ayahNumber,
  text,
}: Reflection) {
  return (
    <Link
      className="-mt-6 block max-w-md text-balance px-2 text-center text-muted-foreground text-sm transition-colors hover:text-foreground"
      href={`/quran/${surahNumber}/${ayahNumber}`}
    >
      {text}
      <span className="mt-1 block text-xs opacity-80">
        Ramadan reflection on Quran {surahNumber}:{ayahNumber}
      </span>
    </Link>
  );
}
