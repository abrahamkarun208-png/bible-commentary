#!/usr/bin/env python3
"""Build the offline word-search indexes from the bundled chapter data.

Reads assets/data/<source>/<BOOK>/<chapter>.json.z (written by
tools/build_offline_data.py) for the two translations and writes one
compact gzipped index per translation:

  assets/data/search-mal.json.z   Malayalam Sathyavedapusthakam 1910
  assets/data/search-eng.json.z   English BSB

Index shape: {"GEN": [[verseText, ...], ...], ...}
  - outer key: book id; value: chapters in order (index+1 = chapter)
  - chapter: verse texts in order (index+1 = verse number);
    null where a verse number is absent in that translation
    (a few BSB chapters skip numbers).

The app fetches data/search-mal.json / data/search-eng.json and
MainActivity serves the .json.z gunzipped, same as chapter files.
The text is the same bundled translation text (Malayalam eBible
mal2015 CC BY-SA 4.0, BSB public domain); no new sources.
Generated assets/data/ is gitignored; run this after
build_offline_data.py. build_offline_data.py also calls this at the
end of a full regeneration.
"""
import gzip
import json
import os
import sys

PROJ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(PROJ, "assets", "data")
INDEXES = [("mal_bsi1910", "search-mal.json.z"), ("BSB", "search-eng.json.z")]


def build_index(source):
    src_dir = os.path.join(DATA, source)
    if not os.path.isdir(src_dir):
        raise SystemExit("missing %s - run tools/build_offline_data.py first" % src_dir)
    index = {}
    verses = 0
    for book in sorted(os.listdir(src_dir)):
        book_dir = os.path.join(src_dir, book)
        if not os.path.isdir(book_dir):
            continue
        chapter_files = {}
        for name in os.listdir(book_dir):
            if name.endswith(".json.z"):
                chapter_files[int(name.split(".")[0])] = os.path.join(book_dir, name)
        chapters = []
        for chapter in range(1, max(chapter_files) + 1):
            path = chapter_files.get(chapter)
            if not path:
                chapters.append([])
                continue
            with gzip.open(path, "rt", encoding="utf-8") as f:
                compact = json.load(f)
            pairs = compact.get("v") or []
            arr = [None] * (max(n for n, _ in pairs) if pairs else 0)
            for number, text in pairs:
                arr[number - 1] = text
                verses += 1
            chapters.append(arr)
        index[book] = chapters
    return index, verses


def main():
    for source, out_name in INDEXES:
        index, verses = build_index(source)
        payload = json.dumps(index, ensure_ascii=False,
                             separators=(",", ":")).encode("utf-8")
        blob = gzip.compress(payload, compresslevel=9, mtime=0)
        out_path = os.path.join(DATA, out_name)
        with open(out_path, "wb") as f:
            f.write(blob)
        print("%-22s books=%d verses=%d index=%.2f MB (raw %.2f MB)"
              % (out_name, len(index), verses, len(blob) / 1e6, len(payload) / 1e6))


if __name__ == "__main__":
    main()
