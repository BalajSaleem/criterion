"""
Convert the QUL Tafsir Ibn Kathir (English, abridged) SQLite export into
data/tafsir-ibn-kathir-en.json, ready for `pnpm ingest:tafsir`.

Source: https://qul.tarteel.ai/resources/tafsir/tafsir-ibn-kathir-english
Usage: python3 scripts/convert-tafsir.py path/to/en-tafisr-ibn-kathir.db

The export has one row per ayah. Only the first ayah of each passage carries the
HTML; the other rows point to it through group_ayah_key. We keep one entry per
passage, with its HTML flattened into simple blocks:
  h  = section heading
  v  = the verse translation being explained
  ar = Arabic quote (verse or hadith)
  p  = commentary paragraph
"""

import html
import json
import re
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

BLOCK_RE = re.compile(r"<(p|h2|h3)\b([^>]*)>(.*?)</\1>", re.S)
TAG_RE = re.compile(r"<[^>]+>")


def clean(fragment: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(TAG_RE.sub("", fragment))).strip()


def to_blocks(raw: str) -> list[dict]:
    blocks = []
    for tag, attrs, inner in BLOCK_RE.findall(raw):
        text = clean(inner)
        if not text:
            continue
        if tag in ("h2", "h3"):
            kind = "h"
        elif "qpc-hafs" in attrs:
            kind = "ar"
        elif "translation" in attrs:
            kind = "v"
        else:
            kind = "p"
        blocks.append({"t": kind, "x": text})
    return blocks


def ayah(key: str) -> tuple[int, int]:
    surah, number = key.split(":")
    return int(surah), int(number)


def main(db_path: str) -> None:
    conn = sqlite3.connect(db_path)
    rows = conn.execute(
        "SELECT group_ayah_key, from_ayah, to_ayah, text FROM tafsir WHERE text != ''"
    ).fetchall()

    entries = []
    for group_key, from_key, to_key, raw in rows:
        surah, from_ayah = ayah(from_key)
        to_surah, to_ayah = ayah(to_key)
        if to_surah != surah:
            raise ValueError(f"Passage {group_key} spans surahs")
        blocks = to_blocks(raw)
        words = sum(len(b["x"].split()) for b in blocks if b["t"] != "ar")
        entries.append(
            {
                "surah": surah,
                "fromAyah": from_ayah,
                "toAyah": to_ayah,
                "wordCount": words,
                "blocks": blocks,
            }
        )

    entries.sort(key=lambda e: (e["surah"], e["fromAyah"]))
    out = {
        "source": "ibn-kathir-en",
        "name": "Tafsir Ibn Kathir (abridged, English)",
        "origin": "https://qul.tarteel.ai/resources/tafsir/tafsir-ibn-kathir-english",
        "export_date": datetime.now(timezone.utc).date().isoformat(),
        "total_entries": len(entries),
        "entries": entries,
    }
    out_path = Path(__file__).resolve().parent.parent / "data" / "tafsir-ibn-kathir-en.json"
    out_path.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    print(f"Wrote {len(entries)} passages to {out_path}")


if __name__ == "__main__":
    main(sys.argv[1])
