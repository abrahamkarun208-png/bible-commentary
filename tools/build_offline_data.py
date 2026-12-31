#!/usr/bin/env python3
"""Build the bundled offline data assets for Bible Commentary.

Downloads each commentary/BSB source's complete.simple.json from the
Free Use Bible API (https://bible.helloao.org/api, no key) and the
Malayalam Sathyavedapusthakam 1910 USFM from eBible.org (mal2015)
into a local cache, then transforms them into compact per-chapter
assets:

    assets/data/<source>/<BOOK>/<chapter>.json.z   (gzip, mtime=0)

Compact chapter shape: {"v": [[verseNumber, text], ...], "i": intro}
("i" = chapter introduction, only when present). Verse/entry text is
kept complete. Book introductions and Tyndale profiles are not bundled
(the app never displayed them; chapter introductions are kept because
some commentaries put verse notes there, e.g. JFB on Psalm 23:1).

Sources: Malayalam Sathyavedapusthakam (Bible Society of India /
British and Foreign Bible Society, 1910; public-domain text,
digitized in contemporary orthography by The Free Bible Foundation,
(c) 2015, CC BY-SA 4.0, eBible.org mal2015) + BSB (public domain)
verse text; Tyndale Open Study Notes (CC BY-SA 4.0) + 19
public-domain commentaries. Copyrighted modern commentaries are
never bundled. The BSI Common/Contemporary Language (CL) text is
copyrighted and is NOT used.

Usage: python3 tools/build_offline_data.py [--cache DIR]
Cache defaults to tools/.cache (gitignored). Set BC_RAW_CACHE to reuse
an existing download directory containing <source>.json files.
"""
import gzip, io, json, os, re, shutil, sys, urllib.request, zipfile

MALAYALAM_ID = "mal_bsi1910"
MALAYALAM_USFM_URL = "https://ebible.org/Scriptures/mal2015_usfm.zip"

SOURCES = [
    # (id, kind, url) -- Malayalam is built separately from USFM below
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


# --- Malayalam Sathyavedapusthakam 1910 (eBible mal2015 USFM) ---
_DROP_MARKERS = {"id", "h", "toc1", "toc2", "toc3", "mt1", "mt2", "mt3",
                 "s1", "s2", "qa", "ms1", "ms2", "r", "rem", "cl", "cp"}
_NOTE_RE = re.compile(r"\\(x|f|fig)\b.*?\\\1\*", re.S)
_MARKER_RE = re.compile(r"\\(\+?[a-z]+[0-9]*)(\*)?[ \t]?")


def _clean_usfm_text(text):
    text = _NOTE_RE.sub(" ", text)
    return text


def parse_usfm_book(raw):
    """Return {chapter: [[verseNumber, text], ...]} from one USFM book.

    Cross-reference/footnote/figure notes are dropped; character
    markers (e.g. words of Jesus) keep their text; psalm titles (\\d)
    are prepended to verse 1 as printed. Verse numbering is the 1910
    text's own (a few chapters differ from BSB/KJV versification,
    e.g. Deuteronomy 13:19, 3 John 1:15); numbering is sequential
    within every chapter, so ranges/chapter-only lookup just work.
    """
    raw = _clean_usfm_text(raw.lstrip("\ufeff"))
    chapters = {}
    chapter = None
    verse_no = None
    buf = []
    pending_title = ""

    def flush():
        nonlocal verse_no, buf, pending_title
        if chapter is not None and verse_no is not None:
            text = re.sub(r"\s+", " ", " ".join(buf)).strip()
            if pending_title:
                text = (pending_title + " " + text).strip()
                pending_title = ""
            if text:
                chapters.setdefault(chapter, []).append([verse_no, text])
        verse_no = None
        buf = []

    tokens = _MARKER_RE.split(raw)
    # tokens: [pre, marker, star, text, marker, star, text, ...]
    for i in range(1, len(tokens) - 2, 3):
        marker = tokens[i].lstrip("+")
        text = tokens[i + 2]
        if marker == "c":
            flush()
            m = re.match(r"\s*(\d+)", text)
            chapter = int(m.group(1)) if m else None
            verse_no = None
            buf = []
        elif marker == "v":
            flush()
            m = re.match(r"\s*(\d+)\s*(.*)", text, re.S)
            if m:
                verse_no = int(m.group(1))
                buf = [m.group(2)]
        elif marker == "d":
            pending_title = re.sub(r"\s+", " ", text).strip()
        elif marker in _DROP_MARKERS:
            continue
        elif verse_no is not None:
            # Paragraph/poetry/character markers: text continues the
            # current verse. Strip \w word attributes (word|lemma).
            buf.append(text.split("|")[0] if marker == "w" else text)
    flush()
    return chapters


def build_malayalam(cache, out_root):
    """Download (cached) mal2015 USFM zip and write mal_bsi1910 assets."""
    zip_path = os.path.join(cache, "mal2015_usfm.zip")
    if not os.path.exists(zip_path) or os.path.getsize(zip_path) == 0:
        print("downloading", MALAYALAM_ID, MALAYALAM_USFM_URL)
        req = urllib.request.Request(MALAYALAM_USFM_URL,
                                     headers={"User-Agent": "BibleCommentary-build"})
        with urllib.request.urlopen(req) as r, open(zip_path + ".part", "wb") as f:
            shutil.copyfileobj(r, f)
        os.rename(zip_path + ".part", zip_path)
    dest_root = os.path.join(out_root, MALAYALAM_ID)
    shutil.rmtree(dest_root, ignore_errors=True)
    # Remove the replaced IRV data so it can never ship again.
    shutil.rmtree(os.path.join(out_root, "mal_irv"), ignore_errors=True)
    n_books = n_chapters = n_entries = n_bytes = 0
    with zipfile.ZipFile(zip_path) as z:
        names = [n for n in z.namelist() if n.endswith(".usfm")]
        for name in sorted(names):
            raw = z.read(name).decode("utf-8-sig")
            m = re.search(r"\\id\s+([A-Z0-9]{3})", raw)
            if not m:
                raise SystemExit("no \\id in " + name)
            book_id = m.group(1)
            chapters = parse_usfm_book(raw)
            if not chapters:
                raise SystemExit("no chapters parsed from " + name)
            for ch_no in sorted(chapters):
                verses = chapters[ch_no]
                payload = json.dumps({"v": verses}, ensure_ascii=False,
                                     separators=(",", ":")).encode("utf-8")
                blob = gzip.compress(payload, compresslevel=9, mtime=0)
                dest_dir = os.path.join(dest_root, book_id)
                os.makedirs(dest_dir, exist_ok=True)
                with open(os.path.join(dest_dir, "%d.json.z" % ch_no), "wb") as f:
                    f.write(blob)
                n_chapters += 1
                n_entries += len(verses)
                n_bytes += len(blob)
            n_books += 1
    if n_books != 66 or n_chapters != 1189:
        raise SystemExit("Malayalam incomplete: %d books %d chapters"
                         % (n_books, n_chapters))
    print("%-26s books=%2d chapters=%4d entries=%6d bundled=%.2f MB"
          % (MALAYALAM_ID, n_books, n_chapters, n_entries, n_bytes / 1e6))
    return {
        "kind": "translation", "books": n_books, "chapters": n_chapters,
        "entries": n_entries, "bundledBytes": n_bytes,
        "rawBytes": os.path.getsize(zip_path),
        "source": "eBible.org mal2015 USFM (Sathyavedapusthakam 1910, "
                  "contemporary orthography)",
        "license": "CC BY-SA 4.0, (c) 2015 The Free Bible Foundation; "
                   "1910 text public domain",
    }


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
    mal = build_malayalam(cache, out_root)
    manifest["sources"][MALAYALAM_ID] = mal
    grand_bytes += mal["bundledBytes"]
    for sid, kind, url in SOURCES:
        shutil.rmtree(os.path.join(out_root, sid), ignore_errors=True)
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
    print("TOTAL bundled %.2f MB across %d sources" % (grand_bytes / 1e6, len(SOURCES) + 1))
    # Word-search indexes are derived from the chapter data just written.
    import subprocess
    subprocess.run([sys.executable,
                    os.path.join(PROJ, "tools", "build_search_index.py")],
                   check=True)


if __name__ == "__main__":
    main()
