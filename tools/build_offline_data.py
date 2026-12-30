#!/usr/bin/env python3
"""Build the bundled offline data assets for Bible Commentary.

Downloads each source's complete.simple.json from the Free Use Bible
API (https://bible.helloao.org/api, no key) into a local cache, then
transforms it into compact per-chapter assets:

    assets/data/<source>/<BOOK>/<chapter>.json.z   (gzip, mtime=0)

Compact chapter shape: {"v": [[verseNumber, text], ...], "i": intro}
("i" = chapter introduction, only when present). Verse/entry text is
kept complete. Book introductions and Tyndale profiles are not bundled
(the app never displayed them; chapter introductions are kept because
some commentaries put verse notes there, e.g. JFB on Psalm 23:1).

Sources: Malayalam IRV (CC BY-SA) + BSB (public domain) verse text;
Tyndale Open Study Notes (CC BY-SA 4.0) + 19 public-domain
commentaries. Copyrighted modern commentaries are never bundled.

Usage: python3 tools/build_offline_data.py [--cache DIR]
Cache defaults to tools/.cache (gitignored). Set BC_RAW_CACHE to reuse
an existing download directory containing <source>.json files.
"""
import gzip, json, os, sys, urllib.request

SOURCES = [
    # (id, kind, url)
    ("mal_irv", "translation", "https://bible.helloao.org/api/mal_irv/complete.simple.json"),
    ("BSB", "translation", "https://bible.helloao.org/api/BSB/complete.simple.json"),
] + [
    (cid, "commentary", "https://bible.helloao.org/api/c/%s/complete.simple.json" % cid)
    for cid in [
        "tyndale", "matthew-henry", "jamieson-fausset-brown", "adam-clarke",
        "john-gill", "keil-delitzsch", "barnes", "john-calvin", "scofield",
        "dtn", "geneva", "family", "burkitt", "abbott", "pnt", "catena",
        "lightfoot", "luther", "tfg", "tsk",
    ]
]

PROJ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def fetch(cache, sid, url):
    path = os.path.join(cache, sid + ".json")
    if not os.path.exists(path) or os.path.getsize(path) == 0:
        print("downloading", sid, url)
        req = urllib.request.Request(url, headers={"User-Agent": "BibleCommentary-build"})
        with urllib.request.urlopen(req) as r, open(path + ".part", "wb") as f:
            while True:
                chunk = r.read(1 << 20)
                if not chunk:
                    break
                f.write(chunk)
        os.rename(path + ".part", path)
    return path


def main():
    cache = os.environ.get("BC_RAW_CACHE")
    if "--cache" in sys.argv:
        cache = sys.argv[sys.argv.index("--cache") + 1]
    if not cache:
        cache = os.path.join(PROJ, "tools", ".cache")
    os.makedirs(cache, exist_ok=True)
    out_root = os.path.join(PROJ, "assets", "data")
    manifest = {"sources": {}}
    grand_bytes = 0
    for sid, kind, url in SOURCES:
        raw_path = fetch(cache, sid, url)
        with open(raw_path, encoding="utf-8") as f:
            data = json.load(f)
        books = data.get("books") or []
        if not books:
            raise SystemExit("no books in %s" % sid)
        n_books = n_chapters = n_entries = n_bytes = 0
        book_intro_chars = 0
        for book in books:
            book_intro_chars += len(book.get("introduction") or "")
            wrote_book = False
            for ch_entry in book.get("chapters") or []:
                ch = ch_entry.get("chapter") or {}
                verses = [
                    [item["number"], item.get("text") or ""]
                    for item in ch.get("content") or []
                    if item.get("type") == "verse" and (item.get("text") or "").strip()
                ]
                intro = (ch.get("introduction") or "").strip()
                if not verses and not intro:
                    continue
                obj = {"v": verses}
                if intro:
                    obj["i"] = intro
                payload = json.dumps(obj, ensure_ascii=False,
                                     separators=(",", ":")).encode("utf-8")
                blob = gzip.compress(payload, compresslevel=9, mtime=0)
                dest_dir = os.path.join(out_root, sid, book["id"])
                os.makedirs(dest_dir, exist_ok=True)
                dest = os.path.join(dest_dir, "%s.json.z" % ch.get("number"))
                with open(dest, "wb") as f:
                    f.write(blob)
                n_chapters += 1
                n_entries += len(verses)
                n_bytes += len(blob)
                wrote_book = True
            if wrote_book:
                n_books += 1
        if n_chapters == 0 or n_entries == 0:
            raise SystemExit("empty source %s" % sid)
        manifest["sources"][sid] = {
            "kind": kind, "books": n_books, "chapters": n_chapters,
            "entries": n_entries, "bundledBytes": n_bytes,
            "rawBytes": os.path.getsize(raw_path),
            "bookIntroductionCharsDropped": book_intro_chars,
        }
        grand_bytes += n_bytes
        print("%-26s books=%2d chapters=%4d entries=%6d bundled=%.2f MB"
              % (sid, n_books, n_chapters, n_entries, n_bytes / 1e6))
    manifest["totalBundledBytes"] = grand_bytes
    with open(os.path.join(out_root, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=1)
    print("TOTAL bundled %.2f MB across %d sources" % (grand_bytes / 1e6, len(SOURCES)))


if __name__ == "__main__":
    main()
