"""
Convert the sunnah.com SQL dump (HadithTable.sql.gz) into data/<collection>-full.json,
in the same format as the other hadith files, ready for `pnpm ingest:hadith`.

Usage: python3 scripts/convert-sunnah-dump.py path/to/HadithTable.sql.gz nasai ibnmajah
"""

import gzip
import html
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

NAMES = {
    "nasai": "Sunan an-Nasa'i",
    "ibnmajah": "Sunan Ibn Majah",
    "malik": "Muwatta Malik",
    "adab": "Al-Adab Al-Mufrad",
    "shamail": "Shama'il Muhammadiyah",
}
GRADED_BY = {"nasai": "Darussalam", "ibnmajah": "Darussalam"}

COLS = [
    "collection", "bookNumber", "babID", "englishBabNumber", "arabicBabNumber",
    "hadithNumber", "ourHadithNumber", "arabicURN", "arabicBabName", "arabicText",
    "arabicgrade1", "englishURN", "englishBabName", "englishText", "englishgrade1",
    "last_updated", "xrefs",
]
ESC = {"n": "\n", "r": "\r", "t": "\t", "0": "\0", "Z": "\x1a"}


def dump_rows(path):
    """Yield rows of the MariaDB `INSERT ... VALUES (...),(...)` lines as dicts."""
    with gzip.open(path, "rt", encoding="utf-8") as f:
        for line in f:
            if line.startswith("("):
                yield from parse_values(line)


def parse_values(s):
    i = 0
    while i < len(s):
        if s[i] != "(":
            i += 1
            continue
        i += 1
        vals = []
        while True:
            if s[i] == "'":
                i += 1
                buf = []
                while s[i] != "'" or s[i + 1] == "'":
                    if s[i] == "\\":
                        buf.append(ESC.get(s[i + 1], s[i + 1]))
                        i += 2
                    elif s[i] == "'":  # doubled quote
                        buf.append("'")
                        i += 2
                    else:
                        buf.append(s[i])
                        i += 1
                i += 1
                vals.append("".join(buf))
            else:
                j = i
                while s[j] not in ",)":
                    j += 1
                tok = s[i:j].strip()
                vals.append(None if tok == "NULL" else tok)
                i = j
            i += 1
            if s[i - 1] == ")":
                break
        yield dict(zip(COLS, vals))


def clean_english(text):
    text = re.sub(r"<[^>]+>", " ", text or "")
    text = html.unescape(text)
    return re.sub(r"[ \t\r\f\v]+", " ", re.sub(r"\s*\n\s*", "\n", text)).strip()


def clean_arabic(text):
    text = re.sub(r"\[/?[a-z]+[^\]]*\]", "", text or "")  # [narrator ...], [matn], ...
    return re.sub(r"\s+", " ", html.unescape(text)).strip()


def normalize_grade(raw):
    g = (raw or "").lower().replace("’", "'").replace("`", "'")
    if not g.strip():
        return ""
    m = re.search(r"wal-?had[iī]th (\w+)", g)  # "Sanad Da'if wal-Hadith Hasan"
    if m:
        g = m.group(1)
    if "maudu" in g or "fabricated" in g:
        return "Maudu'"
    if re.search(r"da.?if", g):
        return "Da'if"
    if "hasan" in g:
        return "Hasan"
    if "sahih" in g:
        return "Sahih"
    return raw.strip()


def split_narrator(text):
    """Move a leading 'X narrated that:' / 'Narrated X:' line into narrator_chain."""
    first, _, rest = text.partition("\n")
    if rest and first.endswith(":") and len(first) < 150:
        return first, rest.strip()
    return "", text


def to_int(value, default=0):
    m = re.match(r"\d+", (value or "").strip())
    return int(m.group()) if m else default


def convert(rows, collection):
    now = datetime.now(timezone.utc).isoformat()
    name = NAMES[collection]
    out = []
    for r in rows:
        number = (r["hadithNumber"] or "").strip()
        english = clean_english(r["englishText"])
        if not number or not english:
            continue
        narrator, english = split_narrator(english)
        english = re.sub(r"\s*\n\s*", " ", english)  # undo hard line wraps
        url_number = number.split(",")[0].replace(" ", "")
        chapter = clean_english(r["englishBabName"])
        out.append({
            "collection": collection,
            "collection_name": name,
            "hadith_number": to_int(number),
            "hadith_number_in_book": None,
            "reference": f"{name} {number}",
            "english_text": english,
            "arabic_text": clean_arabic(r["arabicText"]),
            "book_number": to_int(r["bookNumber"]),
            "book_name": "",
            "chapter_number": to_int(r["englishBabNumber"]),
            "chapter_name": chapter,
            "grade": normalize_grade(r["englishgrade1"]),
            "graded_by": GRADED_BY.get(collection, ""),
            "narrator_chain": narrator,
            "primary_narrator": "",
            "book_topic": "",
            "chapter_topic": chapter,
            "keywords": [],
            "source_url": f"https://sunnah.com/{collection}:{url_number}",
            "scrape_date": now,
            "notes": "From the sunnah.com HadithTable SQL dump",
            "related_quran_verses": [],
            "related_hadiths": [],
        })
    return {
        "collection": collection,
        "collection_name": name,
        "total_hadiths": len(out),
        "export_date": now,
        "hadiths": out,
    }


def main():
    dump, *collections = sys.argv[1:]
    data_dir = Path(__file__).resolve().parent.parent / "data"
    by_collection = {c: [] for c in collections}
    for row in dump_rows(dump):
        if row["collection"] in by_collection:
            by_collection[row["collection"]].append(row)
    for collection, rows in by_collection.items():
        if not rows:
            print(f"✗ {collection}: not in dump")
            continue
        data = convert(rows, collection)
        path = data_dir / f"{collection}-full.json"
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"✓ {collection}: {data['total_hadiths']} hadiths → {path.name}")


if __name__ == "__main__":
    main()
