"use client";

import { sendGAEvent } from "@next/third-parties/google";
import { ShareIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type ShareVerseProps = {
  surahNumber: number;
  ayahNumber: number;
  /** e.g. "Ash-Sharh 94:5" */
  reference: string;
  text: string;
  translator?: string;
  className?: string;
};

/**
 * Shares the verse, its source and a link to its page. Nothing from the
 * person's chat is included.
 */
export function ShareVerse({
  surahNumber,
  ayahNumber,
  reference,
  text,
  translator = "Sahih International",
  className,
}: ShareVerseProps) {
  const handleShare = async () => {
    const url = `${window.location.origin}/quran/${surahNumber}/${ayahNumber}`;
    const quote = `“${text}”\n\nQuran, ${reference} (${translator})`;

    sendGAEvent("event", "share_verse");

    // The share sheet suits phones; on desktop, copying is quicker.
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (isTouch && navigator.share) {
      try {
        await navigator.share({ text: quote, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(`${quote}\n${url}`);
      toast.success("Verse copied");
    } catch {
      toast.error("Couldn't copy the verse");
    }
  };

  return (
    <button
      aria-label={`Share ${reference}`}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 text-muted-foreground text-xs transition-colors hover:text-foreground",
        className
      )}
      onClick={handleShare}
      type="button"
    >
      <ShareIcon aria-hidden="true" className="size-3.5" />
      Share
    </button>
  );
}
