/* Offline tests for Bible Commentary v1.3.0 (incl. word search).
   Proves verse/commentary lookup works from the BUNDLED assets only:
   this file reads assets/data/<source>/<BOOK>/<chapter>.json.z from
   disk and gunzips it exactly like MainActivity serves it. It makes
   NO network requests. Run: node tests/test.js
   (Generate assets first: python3 tools/build_offline_data.py) */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const app = require('../assets/app.js');
let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS', name); }
  else { fail++; console.log('FAIL', name, extra || ''); }
}

const DATA = path.join(__dirname, '..', 'assets', 'data');
function loadChapter(source, bookId, chapter) {
  const rel = app.localChapterPath(source, bookId, chapter); // data/.../N.json
  const file = path.join(__dirname, '..', 'assets', rel + '.z');
  if (!fs.existsSync(file)) return null;
  const compact = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString('utf8'));
  return app.expandChapter(compact, chapter);
}
function lookup(refText) {
  const ref = app.parseReference(refText);
  if (ref.error) return {ref};
  return {
    ref,
    mal: loadChapter('mal_bsi1910', ref.book.id, ref.chapter),
    eng: loadChapter('BSB', ref.book.id, ref.chapter),
    comms: app.COMMENTARIES.map(c => ({
      meta: c,
      json: loadChapter(c.id, ref.book.id, ref.chapter),
    })),
  };
}
function maxVerse(json) {
  return Math.max(...app.chapterVerses(json).map(v => v.number));
}

/* --- parser --- */
let r = app.parseReference('John 3:16');
check('John 3:16', r.book && r.book.id === 'JHN' && r.chapter === 3 && r.verseStart === 16, JSON.stringify(r));
r = app.parseReference('യോഹന്നാൻ 3:16');
check('Malayalam John 3:16', r.book && r.book.id === 'JHN' && r.verseStart === 16, JSON.stringify(r));
r = app.parseReference('യോഹന്നാന്‍ 3:16');
check('Malayalam chillu John', r.book && r.book.id === 'JHN', JSON.stringify(r));
r = app.parseReference('Psalm 23');
check('Psalm 23 chapter only', r.book.id === 'PSA' && r.chapter === 23 && r.verseStart === null);
r = app.parseReference('Genesis 1:1-3');
check('Genesis 1:1-3 range', r.book.id === 'GEN' && r.verseStart === 1 && r.verseEnd === 3);
r = app.parseReference('Jn 3.16');
check('Jn 3.16 abbreviation', r.book.id === 'JHN' && r.verseStart === 16);
r = app.parseReference('Jude 5');
check('Jude 5 = Jude 1:5', r.book.id === 'JUD' && r.chapter === 1 && r.verseStart === 5);
r = app.parseReference('John 99:1');
check('John 99 invalid chapter', !!r.error, JSON.stringify(r));

/* --- bundled data manifest: all 22 sources present --- */
const manifest = JSON.parse(fs.readFileSync(path.join(DATA, 'manifest.json'), 'utf8'));
check('manifest has mal_bsi1910 + BSB, no IRV', !!(manifest.sources.mal_bsi1910 && manifest.sources.BSB && !manifest.sources.mal_irv));
check('manifest Malayalam complete (66 books, 1189 chapters)',
  manifest.sources.mal_bsi1910.books === 66 && manifest.sources.mal_bsi1910.chapters === 1189 && manifest.sources.mal_bsi1910.entries === 31098,
  JSON.stringify(manifest.sources.mal_bsi1910));
check('manifest BSB complete (66 books, 1189 chapters)',
  manifest.sources.BSB.books === 66 && manifest.sources.BSB.chapters === 1189);
for (const c of app.COMMENTARIES) {
  const m = manifest.sources[c.id];
  check('bundled commentary present: ' + c.id,
    !!m && m.chapters > 0 && m.entries > 0 && m.bundledBytes > 0,
    JSON.stringify(m));
}

/* --- offline lookup: John 3:16 English + Malayalam --- */
for (const refText of ['John 3:16', 'യോഹന്നാൻ 3:16']) {
  const {ref, mal, eng, comms} = lookup(refText);
  const mv = app.chapterVerses(mal).find(v => v.number === 16);
  check(refText + ' Malayalam Sathyavedapusthakam 1910 verse offline',
      !!mv && mv.text.includes('ഏകജാതനായ പുത്രനിൽ വിശ്വസിക്കുന്ന ഏവനും') && mv.text.includes('ലോകത്തെ സ്നേഹിച്ചു'), mv && mv.text);
  const ev = app.chapterVerses(eng).find(v => v.number === 16);
  check(refText + ' English BSB verse offline', !!ev && ev.text.includes('God so loved'), ev && ev.text);
  const tyndale = comms.find(c => c.meta.id === 'tyndale');
  let e = app.selectEntries(tyndale.json, 16, 16);
  check(refText + ' Tyndale note offline', e.length >= 1 && e[0].text.includes('3:16'),
        e[0] && e[0].text.slice(0, 80));
  const henry = comms.find(c => c.meta.id === 'matthew-henry');
  e = app.selectEntries(henry.json, 16, 16);
  check(refText + ' Matthew Henry section offline', e.length === 1 && e[0].text.length > 500,
        e[0] && ('verse ' + e[0].number + ' len ' + e[0].text.length));
  const shown = comms.filter(c => c.json &&
    (app.selectEntries(c.json, ref.verseStart, ref.verseEnd).length ||
     (c.json.chapter.introduction || '').trim()));
  check(refText + ' many commentaries show offline (' + shown.length + ')', shown.length >= 12,
        shown.map(c => c.meta.id).join(','));
}

/* --- invalid verse John 3:37 from bundled data --- */
{
  const {eng, mal} = lookup('John 3:37');
  check('bundled John 3 has 36 verses (3:37 invalid)',
    maxVerse(eng) === 36 && maxVerse(mal) === 36,
    'eng=' + maxVerse(eng) + ' mal=' + maxVerse(mal));
}

/* --- Genesis 1:1 Keil-Delitzsch offline; NT chapter absent handled --- */
{
  const {comms} = lookup('Genesis 1:1');
  const keil = comms.find(c => c.meta.id === 'keil-delitzsch');
  const e = app.selectEntries(keil.json, 1, 1);
  check('Keil-Delitzsch Genesis 1:1 offline', e.length >= 1 && e[0].text.length > 100,
        e[0] && e[0].text.slice(0, 80));
  check('Keil-Delitzsch John 3 absent offline (null, handled)',
    loadChapter('keil-delitzsch', 'JHN', 3) === null);
}

/* --- Psalm 23:1 Malayalam + JFB offline --- */
{
  const {mal, comms} = lookup('Psalm 23:1');
  const pv = app.chapterVerses(mal).find(v => v.number === 1);
  check('Malayalam Psalm 23:1 Sathyavedapusthakam offline',
    !!pv && pv.text.includes('യഹോവ എന്റെ ഇടയനാകുന്നു; എനിക്കു മുട്ടുണ്ടാകയില്ല'), pv && pv.text);
  const jfb = comms.find(c => c.meta.id === 'jamieson-fausset-brown');
  check('JFB Psalm 23 introduction covers v1 offline',
    !!(jfb.json.chapter.introduction && jfb.json.chapter.introduction.includes('23:1-6')),
    jfb.json.chapter.introduction && jfb.json.chapter.introduction.slice(0, 80));
  const e = app.selectEntries(jfb.json, 2, 2);
  check('JFB Psalm 23:2 offline', e.length >= 1 && e[0].text.length > 20,
        e[0] && e[0].text.slice(0, 80));
}

/* --- every commentary has at least one real bundled chapter file --- */
for (const c of app.COMMENTARIES) {
  const j = loadChapter(c.id, 'JHN', 3) || loadChapter(c.id, 'GEN', 1) ||
            loadChapter(c.id, 'PSA', 23) || loadChapter(c.id, 'MAT', 5);
  check('bundled chapter readable: ' + c.id, !!j && app.chapterVerses(j).length > 0);
}

/* --- online links unchanged (needs internet section) --- */
const links = app.onlineLinks(app.parseReference('John 3:16'));
check('Enduring Word link', links[0].url === 'https://enduringword.com/bible-commentary/john-3/', links[0].url);
check('BibleRef link', links.some(l => l.url === 'https://www.bibleref.com/John/3/John-3-16.html'));

/* --- no network in app.js core path --- */
const appSrc = fs.readFileSync(path.join(__dirname, '..', 'assets', 'app.js'), 'utf8');
check('app.js has no API fetch URL', !appSrc.includes("fetchChapter(API") &&
  !appSrc.includes('bible.helloao.org/api/'));

/* --- word search over bundled indexes (zero network) --- */
function loadIndex(name) {
  const file = path.join(DATA, name + '.json.z');
  return JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString('utf8'));
}
const malIndex = loadIndex('search-mal');
const engIndex = loadIndex('search-eng');
check('search indexes have 66 books each',
  Object.keys(malIndex).length === 66 && Object.keys(engIndex).length === 66);
function hasHit(hits, book, chapter, verse) {
  return hits.some(h => h.book.id === book && h.chapter === chapter && h.verse === verse);
}
const wordCases = [
  [malIndex, 'സ്നേഹം', 407],
  [malIndex, 'സ്നേഹ', 407],
  [malIndex, 'യഹോവ', 5809],
  [engIndex, 'love', 583],
  [engIndex, 'LOVE', 583],
  [engIndex, 'eternal life', 43],
  [engIndex, 'God', 4148],
];
for (const [index, q, expected] of wordCases) {
  const hits = app.searchVerses(index, q);
  check('word search "' + q + '" = ' + expected + ' verses',
    hits.length === expected, 'got ' + hits.length);
  if (q !== 'യഹോവ') {
    check('word search "' + q + '" finds John 3:16', hasHit(hits, 'JHN', 3, 16));
  }
}
check('word search nonsense Malayalam = 0',
  app.searchVerses(malIndex, 'ക്സ്ക്സ്ക്സ്').length === 0);
check('word search nonsense English = 0',
  app.searchVerses(engIndex, 'zzzzqq').length === 0);
check('word search too-short query = 0', app.searchVerses(engIndex, 'a').length === 0);
check('Malayalam script detection',
  app.isMalayalamText('സ്നേഹം') && !app.isMalayalamText('love'));
const jhn316mal = malIndex.JHN[2][15];
check('highlight Malayalam stem in John 3:16',
  app.highlightMatches(jhn316mal, 'സ്നേഹം').includes('<mark>സ്നേഹ</mark>ിച്ചു'),
  app.highlightMatches(jhn316mal, 'സ്നേഹം'));
check('highlight English phrase case-insensitive',
  app.highlightMatches(engIndex.JHN[2][15], 'eternal life')
    .includes('<mark>eternal life</mark>'));
check('highlight escapes HTML', !app.highlightMatches('<b>love</b>', 'love').includes('<b>'));

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
