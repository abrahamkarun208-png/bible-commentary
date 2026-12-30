# Third-party notices

Bible text and commentary text are **bundled in the APK** for fully
offline use (v1.1.0+), as per-chapter gzipped JSON assets generated
by `tools/build_offline_data.py`: Malayalam from the eBible.org
mal2015 USFM, English/commentaries from the Free Use Bible API
(https://bible.helloao.org/api) `complete.simple.json` exports.
Verse/entry text and chapter introductions are kept complete;
book introductions and Tyndale profiles are not bundled.
Format was changed (compact JSON, gzip) — text content was not edited.

## Verse text (bundled)

- Malayalam സത്യവേദപുസ്തകം (Sathyavedapusthakam), Bible Society of
  India / British and Foreign Bible Society 1910 edition — the 1910
  text is public domain. Bundled edition: "Malayalam 1910 Edition in
  Contemporary Orthography", digitized/revised by volunteers of The
  Free Bible Foundation, © 2015 The Free Bible Foundation, licensed
  CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/).
  Source: https://ebible.org/details.php?id=mal2015 (USFM:
  https://ebible.org/Scriptures/mal2015_usfm.zip). Changes: format
  converted USFM → compact per-chapter gzipped JSON; cross-reference
  and footnote notes dropped; psalm titles shown with verse 1; no
  verse wording edited. Attribution is shown under the verse text
  in the app and in About. The BSI Common/Contemporary Language
  (CL, 2013) text is copyrighted and is NOT used.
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
