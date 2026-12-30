# Third-party notices

Bible text and commentary text are **bundled in the APK** for fully
offline use (v1.1.0+), as per-chapter gzipped JSON assets generated
by `tools/build_offline_data.py` from the Free Use Bible API
(https://bible.helloao.org/api) `complete.simple.json` exports.
Verse/entry text and chapter introductions are kept complete;
book introductions and Tyndale profiles are not bundled.
Format was changed (compact JSON, gzip) — text content was not edited.

## Verse text (bundled)

- Malayalam Indian Revised Version (IRV) — Creative Commons
  Attribution-ShareAlike. Attribution is shown under the verse text
  in the app. Source: https://ebible.org/Scriptures/details.php?id=mal
- Berean Standard Bible (BSB), English — public domain.
  https://berean.bible/

## Commentaries bundled in the app

- Tyndale Open Study Notes — CC BY-SA 4.0
  (https://creativecommons.org/licenses/by-sa/4.0/),
  tyndaleopenresources.com. Attribution shown in the app.
  Changes: format converted to JSON by the Free Use Bible API, then
  to compact per-chapter gzipped JSON by this project. No text edits.
- Public domain: Matthew Henry; Jamieson, Fausset & Brown;
  Adam Clarke; John Gill; Keil & Delitzsch; Albert Barnes;
  John Calvin; Scofield Notes (1917); Darby Notes; Geneva Bible
  Notes (1599); Family Bible Notes; Burkitt; Abbott; People's New
  Testament; Catena Aurea (Thomas Aquinas); Lightfoot; Martin
  Luther; The Fourfold Gospel; Treasury of Scripture Knowledge.

## Linked online only (not copied into the app)

Enduring Word (David Guzik), BibleRef, NET Bible notes, Free Bible
Commentary (Bob Utley), Easy English Bible Commentary. These remain
under their owners' copyright, are read on their own websites, and
need internet. The "Open online" section in the app is labelled
"needs internet".

## Bundled

- Noto Sans Malayalam font — SIL Open Font License 1.1,
  see `assets/licenses/noto-sans-malayalam-OFL.txt`.
- Bundled data manifest with per-source book/chapter/entry counts
  and sizes: `assets/data/manifest.json` (inside the APK).
