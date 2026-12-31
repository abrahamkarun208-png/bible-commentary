/* Bible Commentary - simple verse reference app for the tutor.
   OFFLINE: verse text + all in-app commentaries are bundled in the APK
   as per-chapter assets (assets/data/<source>/<BOOK>/<chapter>.json.z,
   served gunzipped by MainActivity). Source data: Free Use Bible API
   (https://bible.helloao.org/api) complete.simple.json exports, see
   tools/build_offline_data.py.
   Verse text: Malayalam Sathyavedapusthakam (Bible Society of India,
   1910; eBible mal2015, CC BY-SA 4.0, attribution shown) + BSB.
   Commentaries: Tyndale Open Study Notes (CC BY-SA 4.0, attribution shown)
   and public-domain classics. Copyrighted modern commentaries are NOT
   copied; they are linked online only (that section needs internet). */
(function () {
'use strict';

/* [id, English, Malayalam, chapters, abbreviations, enduringword-slug, bibleref-name] */
var BOOKS = [
['GEN','Genesis','ഉല്പത്തി',50,'gen gn','genesis','Genesis'],
['EXO','Exodus','പുറപ്പാട്',40,'ex exod','exodus','Exodus'],
['LEV','Leviticus','ലേവ്യപുസ്തകം',27,'lev lv','leviticus','Leviticus'],
['NUM','Numbers','സംഖ്യാപുസ്തകം',36,'num nm','numbers','Numbers'],
['DEU','Deuteronomy','ആവർത്തനപുസ്തകം',34,'deut dt','deuteronomy','Deuteronomy'],
['JOS','Joshua','യോശുവ',24,'josh jos','joshua','Joshua'],
['JDG','Judges','ന്യായാധിപന്മാർ',21,'judg jdg','judges','Judges'],
['RUT','Ruth','രൂത്ത്',4,'ruth ru','ruth','Ruth'],
['1SA','1 Samuel','1 ശമൂവേൽ',31,'1sam 1sa isamuel','1-samuel','1-Samuel'],
['2SA','2 Samuel','2 ശമൂവേൽ',24,'2sam 2sa iisamuel','2-samuel','2-Samuel'],
['1KI','1 Kings','1 രാജാക്കന്മാർ',22,'1kgs 1ki ikings','1-kings','1-Kings'],
['2KI','2 Kings','2 രാജാക്കന്മാർ',25,'2kgs 2ki iikings','2-kings','2-Kings'],
['1CH','1 Chronicles','1 ദിനവൃത്താന്തം',29,'1chr 1ch ichronicles','1-chronicles','1-Chronicles'],
['2CH','2 Chronicles','2 ദിനവൃത്താന്തം',36,'2chr 2ch iichronicles','2-chronicles','2-Chronicles'],
['EZR','Ezra','എസ്രാ',10,'ezra ezr','ezra','Ezra'],
['NEH','Nehemiah','നെഹെമ്യാവ്',13,'neh','nehemiah','Nehemiah'],
['EST','Esther','എസ്ഥേർ',10,'esth est','esther','Esther'],
['JOB','Job','ഇയ്യോബ്',42,'job','job','Job'],
['PSA','Psalms','സങ്കീർത്തനങ്ങൾ',150,'ps psa psalm','psalm','Psalms'],
['PRO','Proverbs','സദൃശവാക്യങ്ങൾ',31,'prov pro pr','proverbs','Proverbs'],
['ECC','Ecclesiastes','സഭാപ്രസംഗി',12,'eccl ecc','ecclesiastes','Ecclesiastes'],
['SNG','Song of Solomon','ഉത്തമഗീതം',8,'song sos canticles songofsongs','song-of-solomon','Song-of-Solomon'],
['ISA','Isaiah','യെശയ്യാവ്',66,'isa','isaiah','Isaiah'],
['JER','Jeremiah','യിരെമ്യാവ്',52,'jer','jeremiah','Jeremiah'],
['LAM','Lamentations','വിലാപങ്ങൾ',5,'lam','lamentations','Lamentations'],
['EZK','Ezekiel','യെഹെസ്കേൽ',48,'ezek ezk','ezekiel','Ezekiel'],
['DAN','Daniel','ദാനീയേൽ',12,'dan','daniel','Daniel'],
['HOS','Hosea','ഹോശേയ',14,'hos','hosea','Hosea'],
['JOL','Joel','യോവേൽ',3,'joel jol','joel','Joel'],
['AMO','Amos','ആമോസ്',9,'amos amo','amos','Amos'],
['OBA','Obadiah','ഓബദ്യാവ്',1,'obad oba','obadiah','Obadiah'],
['JON','Jonah','യോനാ',4,'jonah jon','jonah','Jonah'],
['MIC','Micah','മീഖാ',7,'mic','micah','Micah'],
['NAM','Nahum','നഹൂം',3,'nah nam','nahum','Nahum'],
['HAB','Habakkuk','ഹബക്കൂക്ക്',3,'hab','habakkuk','Habakkuk'],
['ZEP','Zephaniah','സെഫന്യാവ്',3,'zeph zep','zephaniah','Zephaniah'],
['HAG','Haggai','ഹഗ്ഗായി',2,'hag','haggai','Haggai'],
['ZEC','Zechariah','സെഖര്യാവ്',14,'zech zec','zechariah','Zechariah'],
['MAL','Malachi','മലാഖി',4,'mal','malachi','Malachi'],
['MAT','Matthew','മത്തായി',28,'matt mt','matthew','Matthew'],
['MRK','Mark','മർക്കൊസ്',16,'mark mk mrk','mark','Mark'],
['LUK','Luke','ലൂക്കൊസ്',24,'luke lk luk','luke','Luke'],
['JHN','John','യോഹന്നാൻ',21,'john jn jhn','john','John'],
['ACT','Acts','പ്രവൃത്തികൾ',28,'acts act','acts','Acts'],
['ROM','Romans','റോമർ',16,'rom ro','romans','Romans'],
['1CO','1 Corinthians','1 കൊരിന്ത്യർ',16,'1cor 1co icorinthians','1-corinthians','1-Corinthians'],
['2CO','2 Corinthians','2 കൊരിന്ത്യർ',13,'2cor 2co iicorinthians','2-corinthians','2-Corinthians'],
['GAL','Galatians','ഗലാത്യർ',6,'gal','galatians','Galatians'],
['EPH','Ephesians','എഫെസ്യർ',6,'eph','ephesians','Ephesians'],
['PHP','Philippians','ഫിലിപ്പ്യർ',4,'phil php','philippians','Philippians'],
['COL','Colossians','കൊലൊസ്സ്യർ',4,'col','colossians','Colossians'],
['1TH','1 Thessalonians','1 തെസ്സലൊനീക്യർ',5,'1thess 1th ithessalonians','1-thessalonians','1-Thessalonians'],
['2TH','2 Thessalonians','2 തെസ്സലൊനീക്യർ',3,'2thess 2th iithessalonians','2-thessalonians','2-Thessalonians'],
['1TI','1 Timothy','1 തിമൊഥെയൊസ്',6,'1tim 1ti itimothy','1-timothy','1-Timothy'],
['2TI','2 Timothy','2 തിമൊഥെയൊസ്',4,'2tim 2ti iitimothy','2-timothy','2-Timothy'],
['TIT','Titus','തീത്തൊസ്',3,'titus tit','titus','Titus'],
['PHM','Philemon','ഫിലേമോൻ',1,'philem phm','philemon','Philemon'],
['HEB','Hebrews','എബ്രായർ',13,'heb','hebrews','Hebrews'],
['JAS','James','യാക്കോബ്',5,'jas james','james','James'],
['1PE','1 Peter','1 പത്രൊസ്',5,'1pet 1pe ipeter','1-peter','1-Peter'],
['2PE','2 Peter','2 പത്രൊസ്',3,'2pet 2pe iipeter','2-peter','2-Peter'],
['1JN','1 John','1 യോഹന്നാൻ',5,'1john 1jn ijohn','1-john','1-John'],
['2JN','2 John','2 യോഹന്നാൻ',1,'2john 2jn iijohn','2-john','2-John'],
['3JN','3 John','3 യോഹന്നാൻ',1,'3john 3jn iiijohn','3-john','3-John'],
['JUD','Jude','യൂദാ',1,'jude jud','jude','Jude'],
['REV','Revelation','വെളിപ്പാട്',22,'rev revelation','revelation','Revelation']
];

/* Extra Malayalam aliases (common alternate spellings / full titles). */
var ML_ALIASES = {
  'ACT': ['അപ്പൊസ്തലപ്രവൃത്തികൾ'],
  'PSA': ['സങ്കീർത്തനം'],
  'SNG': ['ശലോമോന്റെ ഉത്തമഗീതം'],
  'MRK': ['മാർക്കോസ്'],
  'LUK': ['ലൂക്കോസ്'],
  'JHN': ['യോഹന്നാന്റെ സുവിശേഷം']
};

/* In-app commentaries, in display order. All bundled offline.
   Tyndale: CC BY-SA 4.0 (attribution shown). Others: public domain. */
var COMMENTARIES = [
  {id:'tyndale',            name:'Tyndale Open Study Notes',        license:'CC BY-SA 4.0'},
  {id:'matthew-henry',      name:'Matthew Henry',                   license:'Public domain'},
  {id:'jamieson-fausset-brown', name:'Jamieson, Fausset & Brown',   license:'Public domain'},
  {id:'adam-clarke',        name:'Adam Clarke',                     license:'Public domain'},
  {id:'john-gill',          name:'John Gill',                       license:'Public domain'},
  {id:'keil-delitzsch',     name:'Keil & Delitzsch (Old Testament)',license:'Public domain'},
  {id:'barnes',             name:'Albert Barnes (New Testament)',   license:'Public domain'},
  {id:'john-calvin',        name:'John Calvin',                     license:'Public domain'},
  {id:'scofield',           name:'Scofield Notes (1917)',           license:'Public domain'},
  {id:'dtn',                name:'Darby Notes',                     license:'Public domain'},
  {id:'geneva',             name:'Geneva Bible Notes (1599)',       license:'Public domain'},
  {id:'family',             name:'Family Bible Notes',              license:'Public domain'},
  {id:'burkitt',            name:'Burkitt (New Testament)',         license:'Public domain'},
  {id:'abbott',             name:'Abbott (New Testament)',          license:'Public domain'},
  {id:'pnt',                name:"People's New Testament",          license:'Public domain'},
  {id:'catena',             name:'Catena Aurea - Aquinas (Gospels)',license:'Public domain'},
  {id:'lightfoot',          name:'Lightfoot (Gospels)',             license:'Public domain'},
  {id:'luther',             name:'Martin Luther',                   license:'Public domain'},
  {id:'tfg',                name:'The Fourfold Gospel + Acts',      license:'Public domain'},
  {id:'tsk',                name:'Treasury of Scripture Knowledge (cross-references)', license:'Public domain'}
];

/* Bundled chapter asset path (MainActivity gunzips the .json.z file). */
function localChapterPath(source, bookId, chapter) {
  return 'data/' + source + '/' + bookId + '/' + chapter + '.json';
}

/* Expand the compact bundled chapter shape {"v":[[num,text],...],
   "i":chapterIntroduction} into the chapter shape used below. */
function expandChapter(compact, chapterNumber) {
  if (!compact || !compact.v) return null;
  var chapter = {
    number: chapterNumber,
    content: compact.v.map(function (pair) {
      return {type:'verse', number:pair[0], text:pair[1]};
    })
  };
  if (compact.i) chapter.introduction = compact.i;
  return {chapter: chapter};
}

function normEn(s) {
  return String(s).toLowerCase().replace(/[\s.\-']/g, '');
}
function normMl(s) {
  /* Unify chillu letters with base+virama, drop ZWJ/ZWNJ, remove spaces. */
  return String(s)
    .replace(/[\u200c\u200d]/g, '')
    .replace(/ൻ/g, 'ന്').replace(/ൽ/g, 'ല്').replace(/ൾ/g, 'ള്')
    .replace(/ൺ/g, 'ണ്').replace(/ർ/g, 'ര്').replace(/ൿ/g, 'ക്')
    .replace(/\s+/g, '');
}

var BOOK_BY_ID = {};
var ALIAS = {};
BOOKS.forEach(function (b) {
  var book = {id:b[0], en:b[1], ml:b[2], chapters:b[3], slug:b[5], bref:b[6]};
  BOOK_BY_ID[b[0]] = book;
  ALIAS[normEn(b[1])] = book;
  ALIAS[normEn(b[0])] = book;
  b[4].split(' ').forEach(function (a) { ALIAS[normEn(a)] = book; });
  ALIAS[normMl(b[2])] = book;
  (ML_ALIASES[b[0]] || []).forEach(function (a) { ALIAS[normMl(a)] = book; });
});

/* Parse "John 3:16", "യോഹന്നാൻ 3:16", "Psalm 23", "Genesis 1:1-3",
   "Jn 3.16", "1 Cor 13", "Jude 5". Returns {book, chapter, verseStart,
   verseEnd} (verseStart null = whole chapter) or {error: "..."} */
function parseReference(input) {
  if (!input) return {error:'Type a Bible reference, e.g. John 3:16'};
  var s = String(input).trim().replace(/\s+/g, ' ');
  var m = s.match(/^(.+?)\s*(\d+)(?:\s*[:.]\s*(\d+)(?:\s*[-–—]\s*(\d+))?)?$/);
  if (!m) return {error:'Could not understand "' + s + '". Try e.g. John 3:16 or യോഹന്നാൻ 3:16'};
  var bookPart = m[1].trim();
  var book = ALIAS[normEn(bookPart)] || ALIAS[normMl(bookPart)];
  if (!book) return {error:'Book not found: "' + bookPart + '". Check the spelling, e.g. John, Psalms, യോഹന്നാൻ.'};
  var chapter = parseInt(m[2], 10);
  var verseStart = m[3] ? parseInt(m[3], 10) : null;
  var verseEnd = m[4] ? parseInt(m[4], 10) : verseStart;
  /* One-chapter books: "Jude 5" means Jude 1:5. */
  if (book.chapters === 1 && verseStart === null && chapter > 1) {
    verseStart = verseEnd = chapter;
    chapter = 1;
  }
  if (chapter < 1 || chapter > book.chapters) {
    return {error: book.en + ' has ' + book.chapters + ' chapter' +
      (book.chapters === 1 ? '' : 's') + '. Chapter ' + chapter + ' does not exist.'};
  }
  if (verseStart !== null && (verseStart < 1 || verseEnd < verseStart)) {
    return {error:'Verse range looks wrong. Try e.g. ' + book.en + ' ' + chapter + ':1-3'};
  }
  return {book:book, chapter:chapter, verseStart:verseStart, verseEnd:verseEnd};
}

function refLabel(ref) {
  var t = ref.book.en + ' ' + ref.chapter;
  if (ref.verseStart !== null) {
    t += ':' + ref.verseStart;
    if (ref.verseEnd !== ref.verseStart) t += '-' + ref.verseEnd;
  }
  return t;
}

/* Extract verse texts from a translation/commentary chapter JSON.
   Real shape: {chapter:{number, introduction?, content:[
     {type:'verse', number, text}, {type:'heading', text},
     {type:'line_break', ...} ]}, numberOfVerses} */
function chapterVerses(json) {
  var out = [];
  var content = (json && json.chapter && json.chapter.content) || [];
  content.forEach(function (item) {
    if (item && item.type === 'verse' && typeof item.number === 'number') {
      out.push({number:item.number, text:String(item.text || '').trim()});
    }
  });
  return out;
}

/* Pick commentary entries for the requested verses.
   Exact entries inside the range win. If none, the nearest preceding
   entry is used (section-style commentaries like Matthew Henry put a
   whole passage under its first verse) and flagged section:true.
   Whole-chapter request returns every entry. */
function selectEntries(json, verseStart, verseEnd) {
  var verses = chapterVerses(json).filter(function (v) { return v.text; });
  if (!verses.length) return [];
  if (verseStart === null || verseStart === undefined) {
    return verses.map(function (v) { return {number:v.number, text:v.text, section:false}; });
  }
  var exact = verses.filter(function (v) {
    return v.number >= verseStart && v.number <= verseEnd;
  });
  if (exact.length) {
    return exact.map(function (v) { return {number:v.number, text:v.text, section:false}; });
  }
  var prev = null;
  verses.forEach(function (v) { if (v.number < verseStart) prev = v; });
  if (prev) return [{number:prev.number, text:prev.text, section:true}];
  return [];
}

/* Online-only links for copyrighted modern commentaries (never copied). */
function onlineLinks(ref) {
  var b = ref.book, ch = ref.chapter, v = ref.verseStart;
  var links = [
    {name:'Enduring Word (David Guzik) - chapter',
     url:'https://enduringword.com/bible-commentary/' + b.slug + '-' + ch + '/'}
  ];
  if (v !== null) {
    links.push({name:'BibleRef - this verse',
      url:'https://www.bibleref.com/' + b.bref + '/' + ch + '/' + b.bref + '-' + ch + '-' + v + '.html'});
    links.push({name:'NET Bible notes - this verse',
      url:'https://netbible.org/bible/' + encodeURIComponent(b.en) + '+' + ch + ':' + v});
  } else {
    links.push({name:'NET Bible notes - this chapter',
      url:'https://netbible.org/bible/' + encodeURIComponent(b.en) + '+' + ch});
  }
  links.push({name:'Free Bible Commentary (Bob Utley)',
    url:'https://www.freebiblecommentary.org/'});
  links.push({name:'Easy English Bible Commentary',
    url:'https://www.easyenglish.bible/'});
  return links;
}

/* ---------------- word search (offline) ----------------
   Indexes: assets/data/search-mal.json.z / search-eng.json.z, built by
   tools/build_search_index.py from the bundled translation chapters.
   Shape: {BOOK: [[verseText|null, ...], ...]} (index+1 = chapter/verse). */
function isMalayalamText(s) { return /[\u0d00-\u0d7f]/.test(String(s)); }

/* Normalize for searching, keeping a map back to original indexes so
   matches can be highlighted in the original text.
   Malayalam: chillu letters unified with base+virama, ZWJ/ZWNJ dropped,
   anusvara (ം) dropped so സ്നേഹം also finds സ്നേഹിച്ചു (substring search
   on the stem). English: lowercased. */
var CHILLU = {'ൻ':'ന്','ൽ':'ല്','ൾ':'ള്','ൺ':'ണ്','ർ':'ര്','ൿ':'ക്'};
function normalizeSearch(s, malayalam) {
  s = String(s);
  var out = '', map = [];
  for (var i = 0; i < s.length; i++) {
    var ch = s[i];
    if (malayalam) {
      if (ch === '\u200c' || ch === '\u200d' || ch === 'ം') continue;
      var rep = CHILLU[ch] || ch;
      for (var j = 0; j < rep.length; j++) { out += rep[j]; map.push(i); }
    } else {
      var low = ch.toLowerCase();
      for (var k = 0; k < low.length; k++) { out += low[k]; map.push(i); }
    }
  }
  return {text: out, map: map};
}

/* Search an index for a word/phrase. Substring match on normalized
   text, so Malayalam partial words and English phrases both work.
   Returns [{book, chapter, verse, text}] in Bible order. */
function searchVerses(index, query) {
  var q = String(query || '').trim().replace(/\s+/g, ' ');
  if (!index || q.length < 2) return [];
  var malayalam = isMalayalamText(q);
  var needle = normalizeSearch(q, malayalam).text.trim();
  if (!needle) return [];
  var hits = [];
  BOOKS.forEach(function (b) {
    var chapters = index[b[0]] || [];
    chapters.forEach(function (verses, ci) {
      (verses || []).forEach(function (text, vi) {
        if (!text) return;
        if (normalizeSearch(text, malayalam).text.indexOf(needle) !== -1) {
          hits.push({book: BOOK_BY_ID[b[0]], chapter: ci + 1,
                     verse: vi + 1, text: text});
        }
      });
    });
  });
  return hits;
}

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* Verse text as HTML with every match of query wrapped in <mark>. */
function highlightMatches(text, query) {
  var malayalam = isMalayalamText(query);
  var needle = normalizeSearch(String(query).trim().replace(/\s+/g, ' '),
                                malayalam).text.trim();
  if (!needle) return escHtml(text);
  var norm = normalizeSearch(text, malayalam);
  var html = '', pos = 0, from = 0, at;
  while ((at = norm.text.indexOf(needle, from)) !== -1) {
    var start = norm.map[at];
    var end = norm.map[at + needle.length - 1] + 1;
    /* Include a trailing anusvara dropped by normalization. */
    if (text[end] === 'ം') end++;
    if (start < pos) { from = at + 1; continue; }
    html += escHtml(text.slice(pos, start)) + '<mark>' +
      escHtml(text.slice(start, end)) + '</mark>';
    pos = end;
    from = at + needle.length;
  }
  return html + escHtml(text.slice(pos));
}

/* ---------------- browser / app part ---------------- */
function init() {
  var $ = function (id) { return document.getElementById(id); };
  var input = $('refInput'), results = $('results'), status = $('status');
  var currentRef = null, currentVerseText = '';
  var mode = 'verse';            /* 'verse' | 'word' */
  var lastWordSearch = null;     /* {query, malayalam, hits, shown} */
  var cameFromResults = false;

  /* settings: font size + theme, remembered */
  var fontPx = parseInt(localStorage.getItem('bc_font') || '19', 10);
  var theme = localStorage.getItem('bc_theme') || 'light';
  function applySettings() {
    document.documentElement.style.setProperty('--read-size', fontPx + 'px');
    document.body.className = 'theme-' + theme;
    localStorage.setItem('bc_font', String(fontPx));
    localStorage.setItem('bc_theme', theme);
  }
  $('fontMinus').onclick = function () { fontPx = Math.max(15, fontPx - 1); applySettings(); };
  $('fontPlus').onclick = function () { fontPx = Math.min(30, fontPx + 1); applySettings(); };
  $('themeBtn').onclick = function () {
    theme = theme === 'light' ? 'sepia' : theme === 'sepia' ? 'night' : 'light';
    applySettings();
  };
  applySettings();

  /* Bundled offline chapter loading. Only the needed chapter files
     are read; parsed chapters are kept in memory for this session. */
  var chapterCache = {};
  function fetchChapter(source, bookId, chapter) {
    var path = localChapterPath(source, bookId, chapter);
    if (path in chapterCache) return Promise.resolve(chapterCache[path]);
    return fetch(path).then(function (r) {
      if (!r.ok) return null;
      return r.json();
    }).then(function (compact) {
      var json = expandChapter(compact, chapter);
      chapterCache[path] = json;
      return json;
    }).catch(function () {
      chapterCache[path] = null;
      return null;
    });
  }

  var esc = escHtml;
  function paras(text) {
    return esc(text).split(/\n{2,}/).map(function (p) {
      return '<p>' + p.replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }

  function copyText(text, btn) {
    function done() {
      if (btn) { var old = btn.textContent; btn.textContent = 'Copied ✓';
        setTimeout(function () { btn.textContent = old; }, 1600); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta); done();
    }
  }
  function shareText(text) {
    if (window.AndroidBridge && AndroidBridge.shareText) {
      AndroidBridge.shareText(text);
    } else if (navigator.share) {
      navigator.share({text:text}).catch(function () {});
    } else {
      copyText(text, null);
      status.textContent = 'Copied. Paste it where you need it.';
    }
  }

  function verseBlock(json, ref, label) {
    if (!json) return '';
    var verses = chapterVerses(json);
    var picked = ref.verseStart === null ? verses :
      verses.filter(function (v) { return v.number >= ref.verseStart && v.number <= ref.verseEnd; });
    if (!picked.length) return '';
    var html = '<div class="verse-text">';
    picked.forEach(function (v) {
      html += '<p><sup>' + v.number + '</sup> ' + esc(v.text) + '</p>';
    });
    html += '</div><div class="attrib">' + esc(label) + '</div>';
    return html;
  }
  function plainVerses(json, ref) {
    if (!json) return '';
    return chapterVerses(json)
      .filter(function (v) {
        return ref.verseStart === null ||
          (v.number >= ref.verseStart && v.number <= ref.verseEnd);
      })
      .map(function (v) { return v.number + '. ' + v.text; }).join('\n');
  }

  /* ---- word search ---- */
  var searchIndexCache = {};
  function fetchSearchIndex(malayalam) {
    var path = malayalam ? 'data/search-mal.json' : 'data/search-eng.json';
    if (!searchIndexCache[path]) {
      searchIndexCache[path] = fetch(path).then(function (r) {
        if (!r.ok) return null;
        return r.json();
      }).catch(function () { return null; });
    }
    return searchIndexCache[path];
  }

  function wordSearch(raw) {
    var query = String(raw || '').trim().replace(/\s+/g, ' ');
    cameFromResults = false;
    if (query.length < 2) {
      status.innerHTML = '<span class="error">Type a word to search, e.g. ' +
        'സ്നേഹം or love. / തിരയാൻ ഒരു വാക്ക് എഴുതുക.</span>';
      results.innerHTML = '';
      return;
    }
    var malayalam = isMalayalamText(query);
    status.textContent = 'Searching "' + query + '" … / തിരയുന്നു …';
    results.innerHTML = '';
    fetchSearchIndex(malayalam).then(function (index) {
      if (!index) {
        status.innerHTML = '<span class="error">Word search data could ' +
          'not be loaded from the app.</span>';
        return;
      }
      var hits = searchVerses(index, query);
      lastWordSearch = {query: query, malayalam: malayalam,
                        hits: hits, shown: 100};
      status.textContent = '';
      renderWordResults();
    });
  }

  function renderWordResults() {
    var ws = lastWordSearch;
    if (!ws) return;
    var total = ws.hits.length;
    var html = '<section class="card"><h2>' +
      (ws.malayalam ? 'വാക്ക് തിരയൽ: ' : 'Word search: ') +
      esc(ws.query) + '</h2>';
    if (!total) {
      html += '<p>No verses found with "' + esc(ws.query) +
        '". Check the spelling and try again.</p>' +
        '<p>“' + esc(ws.query) + '” എന്ന വാക്കുള്ള വാക്യങ്ങൾ ' +
        'കണ്ടെത്തിയില്ല. അക്ഷരത്തെറ്റ് ഉണ്ടോ എന്ന് നോക്കി വീണ്ടും ശ്രമിക്കുക.</p>';
    } else {
      html += '<p class="note">' + total + (total === 1 ? ' verse' : ' verses') +
        ' found / ' + total + ' വാക്യങ്ങൾ കണ്ടെത്തി. ' +
        'Tap a verse to read it with commentaries. / ' +
        'വാക്യത്തിൽ തൊട്ടാൽ വ്യാഖ്യാനത്തോടെ വായിക്കാം.</p>';
      ws.hits.slice(0, ws.shown).forEach(function (h, i) {
        var refText = ws.malayalam
          ? h.book.ml + ' ' + h.chapter + ':' + h.verse
          : h.book.en + ' ' + h.chapter + ':' + h.verse;
        html += '<button class="hitbtn" data-hit="' + i + '">' +
          '<span class="hitref">' + esc(refText) + '</span>' +
          '<span class="hittext">' + highlightMatches(h.text, ws.query) +
          '</span></button>';
      });
      if (ws.shown < total) {
        html += '<div class="btnrow"><button class="bigbtn" id="moreHits">' +
          'Show more / കൂടുതൽ കാണിക്കുക (' + ws.shown + ' / ' + total +
          ')</button></div>';
      }
    }
    html += '</section>';
    results.innerHTML = html;
    Array.prototype.forEach.call(document.querySelectorAll('.hitbtn'),
      function (btn) {
        btn.onclick = function () {
          var h = ws.hits[parseInt(btn.getAttribute('data-hit'), 10)];
          cameFromResults = true;
          go(h.book.en + ' ' + h.chapter + ':' + h.verse, true);
        };
      });
    var more = $('moreHits');
    if (more) more.onclick = function () {
      ws.shown += 100;
      renderWordResults();
    };
    window.scrollTo(0, 0);
  }

  function search(raw) {
    if (mode === 'word') { wordSearch(raw); return; }
    var ref = parseReference(raw);
    if (ref.error) {
      /* A word with no numbers is a word search, not an error:
         "സ്നേഹം" / "love" should just show the verses. */
      if (!/\d/.test(String(raw || ''))) { wordSearch(raw); return; }
      status.innerHTML = '<span class="error">' + esc(ref.error) + '</span>';
      results.innerHTML = '';
      return;
    }
    currentRef = ref;
    localStorage.setItem('bc_last_ref', raw);
    status.textContent = 'Loading ' + refLabel(ref) + ' …';
    results.innerHTML = '';
    var book = ref.book.id, ch = ref.chapter;

    var malP = fetchChapter('mal_bsi1910', book, ch);
    var engP = fetchChapter('BSB', book, ch);
    var commPs = COMMENTARIES.map(function (c) {
      return fetchChapter(c.id, book, ch)
        .then(function (json) { return {meta:c, json:json}; });
    });

    Promise.all([malP, engP].concat(commPs)).then(function (all) {
      var mal = all[0], eng = all[1], comms = all.slice(2);
      if (!mal && !eng) {
        status.innerHTML = '<span class="error">Could not load ' + esc(refLabel(ref)) +
          ' from the bundled offline data. Please try another reference.</span>';
        return;
      }
      /* Validate the verse really exists in this chapter. */
      var maxVerse = 0;
      [eng, mal].forEach(function (json) {
        chapterVerses(json).forEach(function (v) {
          if (v.number > maxVerse) maxVerse = v.number;
        });
      });
      if (ref.verseStart !== null && ref.verseEnd > maxVerse) {
        status.innerHTML = '<span class="error">' + esc(ref.book.en + ' ' + ch) +
          ' has ' + maxVerse + ' verses. Verse ' + ref.verseEnd +
          ' does not exist.</span>';
        results.innerHTML = '';
        return;
      }
      status.textContent = '';
      render(ref, mal, eng, comms);
    });
  }

  function render(ref, mal, eng, comms) {
    var label = refLabel(ref);
    var mlLabel = ref.book.ml + ' ' + ref.chapter +
      (ref.verseStart !== null ? ':' + ref.verseStart +
        (ref.verseEnd !== ref.verseStart ? '-' + ref.verseEnd : '') : '');
    currentVerseText = label + ' (' + mlLabel + ')\n' +
      plainVerses(mal, ref) + '\n' + plainVerses(eng, ref);

    var html = '';
    if (cameFromResults && lastWordSearch) {
      html += '<div class="btnrow"><button class="bigbtn ghost" ' +
        'id="backToResults">← Back to results / ഫലങ്ങളിലേക്ക് (' +
        esc(lastWordSearch.query) + ')</button></div>';
    }
    html += '<section class="card verse-card"><h2>' + esc(label) +
      ' <span class="ml">' + esc(mlLabel) + '</span></h2>';
    html += verseBlock(mal, ref,
      'മലയാളം — സത്യവേദപുസ്തകം (Bible Society of India, 1910), '
      + 'contemporary orthography, (c) 2015 The Free Bible Foundation, '
      + 'CC BY-SA 4.0, bundled offline via eBible.org (mal2015)');
    if (!mal) html += '<p class="note">Malayalam text could not be loaded.</p>';
    html += verseBlock(eng, ref,
      'English: Berean Standard Bible (BSB), public domain');
    html += '<div class="btnrow">' +
      '<button class="bigbtn" id="copyVerse">Copy verse</button>' +
      '<button class="bigbtn" id="shareVerse">Share</button></div>';
    html += '<div class="btnrow navrow">' +
      (ref.chapter > 1 ? '<button class="bigbtn ghost" id="prevCh">← Chapter ' + (ref.chapter - 1) + '</button>' : '') +
      (ref.chapter < ref.book.chapters ? '<button class="bigbtn ghost" id="nextCh">Chapter ' + (ref.chapter + 1) + ' →</button>' : '') +
      '</div></section>';

    html += '<h2 class="section-title">Commentaries</h2>';
    var shown = 0;
    comms.forEach(function (c, i) {
      if (!c.json) return;
      var entries = selectEntries(c.json, ref.verseStart, ref.verseEnd);
      var intro = c.json.chapter && c.json.chapter.introduction
        ? String(c.json.chapter.introduction).trim() : '';
      if (!entries.length && !intro) return;
      shown++;
      var body = '';
      if (intro) {
        /* Some commentaries (e.g. JFB on Psalm 23) put the note on
           verse 1 in the chapter introduction. Show it open when there
           is no exact verse entry, collapsed otherwise. */
        var introOpen = ref.verseStart === null || !entries.length ||
          entries[0].section;
        body += '<details class="intro"' + (introOpen ? ' open' : '') +
          '><summary>Chapter introduction</summary>' + paras(intro) + '</details>';
      }
      entries.forEach(function (e) {
        body += '<div class="entry"><div class="entry-head">' +
          (e.section ? 'Section note starting at verse ' + e.number
                     : 'Verse ' + e.number) + '</div>' + paras(e.text) + '</div>';
      });
      var attrib = c.meta.id === 'tyndale'
        ? 'Tyndale Open Study Notes, CC BY-SA 4.0 (tyndaleopenresources.com), bundled offline via Free Use Bible API. Changes: format only.'
        : c.meta.name + ', ' + c.meta.license + ', bundled offline via Free Use Bible API.';
      html += '<details class="card comm" ' + (shown <= 2 ? 'open' : '') + '>' +
        '<summary>' + esc(c.meta.name) + '</summary>' +
        '<div class="comm-body">' + body +
        '<div class="attrib">' + esc(attrib) + '</div>' +
        '<div class="btnrow"><button class="bigbtn copyComm" data-i="' + i +
        '">Copy verse + this commentary</button></div>' +
        '</div></details>';
      c._entries = entries;
    });
    if (!shown) {
      html += '<p class="note">No commentary text found for this reference. ' +
        'Try the online links below.</p>';
    }

    html += '<section class="card"><h2>Open online (needs internet)</h2>' +
      '<p class="note">These modern commentaries are free to read on their ' +
      'own websites (needs internet). They are not copied into this app.</p>';
    onlineLinks(ref).forEach(function (l) {
      html += '<a class="linkbtn" href="' + esc(l.url) + '" target="_blank" rel="noopener">' +
        esc(l.name) + ' ↗</a>';
    });
    html += '</section>';
    results.innerHTML = html;

    var back = $('backToResults');
    if (back) back.onclick = function () {
      cameFromResults = false;
      status.textContent = '';
      renderWordResults();
    };
    $('copyVerse').onclick = function () { copyText(currentVerseText, this); };
    $('shareVerse').onclick = function () { shareText(currentVerseText); };
    var prev = $('prevCh'), next = $('nextCh');
    if (prev) prev.onclick = function () { go(ref.book.en + ' ' + (ref.chapter - 1), cameFromResults); };
    if (next) next.onclick = function () { go(ref.book.en + ' ' + (ref.chapter + 1), cameFromResults); };
    Array.prototype.forEach.call(document.querySelectorAll('.copyComm'), function (btn) {
      btn.onclick = function () {
        var c = comms[parseInt(btn.getAttribute('data-i'), 10)];
        var text = currentVerseText + '\n\n' + c.meta.name + ' on ' + label + ':\n' +
          (c._entries || []).map(function (e) { return e.text; }).join('\n\n');
        copyText(text, btn);
      };
    });
    window.scrollTo(0, 0);
  }

  function go(raw, fromResults) {
    if (!fromResults) cameFromResults = false;
    input.value = raw;
    search(raw);
  }
  function setMode(m) {
    mode = m;
    $('modeVerse').className = 'modebtn' + (m === 'verse' ? ' active' : '');
    $('modeWord').className = 'modebtn' + (m === 'word' ? ' active' : '');
    $('modeVerse').setAttribute('aria-pressed', m === 'verse' ? 'true' : 'false');
    $('modeWord').setAttribute('aria-pressed', m === 'word' ? 'true' : 'false');
    input.placeholder = m === 'word'
      ? 'സ്നേഹം  or  love'
      : 'John 3:16  or  യോഹന്നാൻ 3:16';
  }
  $('modeVerse').onclick = function () { setMode('verse'); input.focus(); };
  $('modeWord').onclick = function () { setMode('word'); input.focus(); };
  $('searchBtn').onclick = function () { search(input.value); };
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); search(input.value); }
  });
  Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (chip) {
    chip.onclick = function () {
      if (chip.getAttribute('data-word')) {
        setMode('word');
        go(chip.getAttribute('data-word'));
      } else {
        setMode('verse');
        go(chip.getAttribute('data-ref'));
      }
    };
  });

  var updBtn = $('checkUpdates');
  if (updBtn) updBtn.onclick = function () {
    if (window.AndroidBridge && AndroidBridge.checkForUpdates) {
      AndroidBridge.checkForUpdates(true);
    } else {
      status.textContent = 'Update check works in the installed app (needs internet).';
    }
  };

  /* Resume last reference (bundled data, works offline). */
  var last = localStorage.getItem('bc_last_ref');
  if (last) { input.value = last; search(last); }
}

var api = {
  BOOKS: BOOKS, COMMENTARIES: COMMENTARIES,
  parseReference: parseReference, refLabel: refLabel,
  chapterVerses: chapterVerses, selectEntries: selectEntries,
  onlineLinks: onlineLinks, expandChapter: expandChapter,
  localChapterPath: localChapterPath,
  isMalayalamText: isMalayalamText, searchVerses: searchVerses,
  highlightMatches: highlightMatches, normalizeSearch: normalizeSearch
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof document !== 'undefined' && document.getElementById('refInput')) init();
})();
