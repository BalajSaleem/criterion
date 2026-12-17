"use client";

import { ExternalLinkIcon, LibraryIcon } from "lucide-react";
import type { TafsirBlock } from "@/lib/db/schema";
import { cn } from "@/lib/utils";

type TafsirPassage = {
  reference: string;
  range: string;
  sourceUrl: string;
  blocks: TafsirBlock[];
};

type TafsirCommentaryOutput =
  | { success: true; source: string; passages: TafsirPassage[] }
  | { success: false; message: string };

const blockClass: Record<TafsirBlock["t"], string> = {
  h: "pt-2 font-semibold text-foreground",
  v: "italic text-foreground",
  ar: "font-arabic text-right text-base leading-loose",
  p: "",
};

export const TafsirCommentary = ({
  output,
}: {
  output: TafsirCommentaryOutput;
}) => {
  if (!output.success || output.passages.length === 0) {
    return (
      <div className="rounded-lg border border-violet-200 bg-violet-50 p-4 text-sm text-violet-800 dark:border-violet-800 dark:bg-violet-950/30 dark:text-violet-200">
        {output.success ? "No tafsir found." : output.message}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {output.passages.map((passage) => (
        <div
          className="rounded-lg border border-border/50 bg-background p-4"
          key={passage.range}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 font-medium text-sm">
              <LibraryIcon className="size-4 shrink-0 text-violet-600 dark:text-violet-400" />
              <span className="truncate">{passage.reference}</span>
            </div>
            <a
              className="flex shrink-0 items-center gap-1 text-muted-foreground text-xs hover:text-foreground"
              href={passage.sourceUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              quran.com
              <ExternalLinkIcon className="size-3" />
            </a>
          </div>
          <div className="max-h-96 space-y-2 overflow-y-auto pr-1 text-muted-foreground text-sm leading-relaxed">
            {passage.blocks.map((block, index) => (
              <p
                className={cn(blockClass[block.t])}
                dir={block.t === "ar" ? "rtl" : undefined}
                // biome-ignore lint/suspicious/noArrayIndexKey: static content, never reordered
                key={index}
                lang={block.t === "ar" ? "ar" : undefined}
              >
                {block.x}
              </p>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
