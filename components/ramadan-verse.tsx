"use client";

import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { RamadanVerse as Verse } from "@/lib/ramadan";
import { cn } from "@/lib/utils";

export function RamadanVerse({
  verse,
  onAsk,
}: {
  verse: Verse;
  onAsk: (question: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const reference = `${verse.surahNumber}:${verse.ayahNumber}`;

  return (
    <motion.section
      animate={{ opacity: 1 }}
      aria-label="Ramadan verse of the day"
      className="-mt-6 w-full max-w-lg text-center"
      initial={{ opacity: 0 }}
      transition={{ delay: 0.7 }}
    >
      <button
        aria-controls="ramadan-reflection"
        aria-expanded={open}
        className="group w-full rounded-lg px-2 py-1"
        onClick={() => setOpen(!open)}
        type="button"
      >
        <span className="block text-pretty text-foreground/80 text-sm leading-relaxed md:text-base">
          {verse.textEnglish}
        </span>
        <span className="mt-2 inline-flex items-center gap-1.5 text-muted-foreground text-xs transition-colors group-hover:text-foreground">
          Ramadan <span aria-hidden="true">·</span> {verse.surahName}{" "}
          {reference}
          <ChevronDown
            aria-hidden="true"
            className={cn("size-3 transition-transform", open && "rotate-180")}
          />
        </span>
      </button>

      <div className="px-2 pt-4" hidden={!open} id="ramadan-reflection">
        <p className="font-arabic text-xl leading-loose" dir="rtl" lang="ar">
          {verse.textArabic}
        </p>
        <p className="mt-3 text-pretty text-muted-foreground text-sm leading-relaxed">
          {verse.reflection}
        </p>
        <div className="mt-3 flex justify-center gap-5 text-xs">
          <button
            className="py-1 underline-offset-4 hover:underline"
            onClick={() =>
              onAsk(
                `What does Quran ${reference} mean, and how can I live by it?`
              )
            }
            type="button"
          >
            Ask about this verse
          </button>
          <Link
            className="py-1 text-muted-foreground underline-offset-4 hover:underline"
            href={`/quran/${verse.surahNumber}/${verse.ayahNumber}`}
          >
            Read in the Quran
          </Link>
        </div>
      </div>
    </motion.section>
  );
}
