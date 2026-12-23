'use strict';
// Language files and the user's own background music. The same file is used by all three programs.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const MUSIC = ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'opus', 'flac'], MIME = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac' };
const PATTERN = 'language-main.txt', CODE = /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/;

// text in UTF-8 or UTF-16; an old Windows code page is guessed from the language of Windows
function decode(b, locale = 'en') {
  if (b[0] === 0xff && b[1] === 0xfe) return b.toString('utf16le').slice(1);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { /* not UTF-8 */ }
  const l = locale.slice(0, 2), cp = { ru: 'windows-1251', uk: 'windows-1251', bg: 'windows-1251', be: 'windows-1251', sr: 'windows-1251', zh: 'gb18030', ja: 'shift_jis', el: 'windows-1253', tr: 'windows-1254', he: 'windows-1255', ar: 'windows-1256', fa: 'windows-1256', lt: 'windows-1257', lv: 'windows-1257', et: 'windows-1257', vi: 'windows-1258', th: 'windows-874', pl: 'windows-1250', cs: 'windows-1250', sk: 'windows-1250', hu: 'windows-1250', ro: 'windows-1250', hr: 'windows-1250', sl: 'windows-1250' }[l] || 'windows-1252';
  return new TextDecoder(cp).decode(b);
}
function parse(text) {
  const out = {};
  for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) { if (!line.trim() || line.trim()[0] === '#') continue; const i = line.indexOf('='); if (i < 1) continue; out[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/\\n/g, '\n'); }
  return out;
}
const marks = s => (String(s).match(/\{\w+\}/g) || []).sort().join();

module.exports = ({ app, handle, dialog, log, load, save, TEST, LANG, win }) => {
  const own = path.join(app.getPath('userData'), 'Languages'), tunes = path.join(app.getPath('userData'), 'Music'), read = f => parse(decode(fs.readFileSync(f), app.getLocale()));
  const english = () => read(path.join(LANG, 'en.txt'));

  function languages() {
    const list = [];
    for (const dir of [LANG, own]) {
      let files = []; try { files = fs.readdirSync(dir).filter(f => /\.txt$/i.test(f) && f.toLowerCase() !== PATTERN); } catch (e) { if (dir === LANG) log('languages ' + e); }
      for (const f of files) try {
        const s = read(path.join(dir, f)), id = f.replace(/\.txt$/i, '').toLowerCase(); if (!s.language || (dir === own && id === 'en')) continue;
        const old = list.findIndex(l => l.id === id), item = { id, name: s.language, own: dir === own, strings: old < 0 ? s : { ...list[old].strings, ...s } }; if (old < 0) list.push(item); else list[old] = item;
      } catch (e) { log('language ' + f + ' ' + e); }
    }
    let top = ''; try { top = fs.readFileSync(path.join(own, 'first.id'), 'utf8').trim(); } catch (e) { /* none added before the first start */ }
    const first = ['en', 'zh', 'ru'], k = l => l.id === top ? 0 : (first.indexOf(l.id) + 1) || 9; // a language added before the first start comes first
    return list.sort((a, b) => k(a) - k(b) || a.name.localeCompare(b.name));
  }
  // takes a translated language-main.txt into the program; wrong lines are left out and appear in English
  function add(file) {
    if (fs.statSync(file).size > 4e6) return { err: 'notlang' };
    const s = read(file), en = english(), keys = Object.keys(en).filter(k => k !== 'language' && k !== 'language.code'); if (!s.language || keys.filter(k => s[k]).length < 3) return { err: 'notlang' };
    let id = (s['language.code'] || '').toLowerCase().replace('_', '-'); if (s.language === en.language) return { err: 'english' };
    if (!CODE.test(id) || id === 'en') id = 'x-' + crypto.createHash('md5').update(s.language).digest('hex').slice(0, 6);
    const good = keys.filter(k => s[k] && marks(s[k]) === marks(en[k])), done = good.filter(k => s[k] !== en[k]).length, bad = keys.filter(k => s[k] && marks(s[k]) !== marks(en[k]));
    fs.mkdirSync(own, { recursive: true }); fs.writeFileSync(path.join(own, id + '.txt'), '\uFEFF' + ['language = ' + s.language, 'language.code = ' + id, ...good.map(k => k + ' = ' + s[k].replace(/\n/g, '\\n'))].join('\r\n') + '\r\n');
    if (bad.length) log('language ' + id + ', lines with wrong {words}: ' + bad.join(', ')); return { id, name: s.language, done, total: keys.length, bad };
  }
  // copy without installation: Languages/setup/choice.txt says "portable", and the user's translation lies beside the program
  const portableFile = () => path.join(path.dirname(LANG), PATTERN);
  function check(f) { // a translated file whose first line names a language that is not built in
    let s; try { s = read(f); } catch (e) { return 'missing'; }
    const name = String(s.language || '').trim().toLowerCase(), built = ['english', 'chinese', 'russian', 'en', 'zh', 'ru'];
    for (const id of ['en', 'zh', 'ru']) try { built.push(String(read(path.join(LANG, id + '.txt')).language).toLowerCase()); } catch (e) { /* no file */ }
    return !name ? 'missing' : built.includes(name) ? 'english' : '';
  }
  function portable() {
    let c; try { c = fs.readFileSync(path.join(LANG, 'setup', 'choice.txt'), 'utf8').trim(); } catch (e) { return null; }
    if (c !== 'portable') return null; const f = portableFile(), st = load('settings') || {}, done = /^portable\|/.test(st.langStamp || '');
    let stamp = 'portable|none'; try { stamp = 'portable|' + Math.round(fs.statSync(f).mtimeMs); } catch (e) { /* no file */ }
    const bad = check(f); return { f, stamp, bad, block: !!bad && !done };
  }
  const mark = r => { if (r && r.id) try { fs.writeFileSync(path.join(own, 'first.id'), r.id); } catch (e) { log('first language ' + e); } return r; }; // the language brought by the installer or beside the program
  // the language chosen while installing: a code, or a translated file that the installer has copied
  function setup() {
    const P = portable(); if (P) { // without installation: the translated file becomes the language, once and after every change of the file
      if ((load('settings') || {}).langStamp === P.stamp || P.bad) return { stamp: P.stamp };
      try { const r = mark(add(P.f)); return { stamp: P.stamp, id: r.id, err: r.err }; } catch (e) { log('portable language ' + e); return { stamp: P.stamp, err: 'notlang' }; }
    }
    const dir = path.join(LANG, 'setup'), f = path.join(dir, 'choice.txt'); let c; try { c = fs.readFileSync(f, 'utf8').trim(); } catch (e) { return null; }
    const stamp = c + '|' + Math.round(fs.statSync(f).mtimeMs); if (c !== 'file') return { stamp, id: c };
    const old = (load('settings') || {}).langStamp; if (old === stamp) return { stamp };
    try { const r = mark(add(path.join(dir, PATTERN))); return { stamp, id: r.id, err: r.err }; } catch (e) { log('setup language ' + e); return { stamp, err: 'notlang' }; }
  }
  const pick = (o, test) => TEST ? Promise.resolve({ filePaths: test ? [].concat(test) : [], filePath: test }) : o.save ? dialog.showSaveDialog(win(), o) : dialog.showOpenDialog(win(), o);
  const TXT = [{ name: 'language-main', extensions: ['txt'] }];
  handle('languages', languages); handle('languages:setup', setup);
  handle('languages:import', async test => { const r = await pick({ properties: ['openFile'], filters: TXT }, test); return r.filePaths[0] ? add(r.filePaths[0]) : null; });
  handle('languages:pattern', async (id, test) => { // English text, or the present text of a language that is to be corrected
    const r = await pick({ save: 1, defaultPath: PATTERN, filters: TXT }, test); if (!r.filePath) return null; const src = path.join(LANG, PATTERN), l = languages().find(x => x.id === id); let t = fs.readFileSync(src, 'utf8');
    if (l && id !== 'en') t = t.split(/\r?\n/).map(x => { const i = x.indexOf('='), k = x.slice(0, i).trim(); return x[0] === '#' || i < 1 ? x : k + ' = ' + (k === 'language.code' ? id : l.strings[k] || x.slice(i + 1).trim()).replace(/\n/g, '\\n'); }).join('\r\n'); fs.writeFileSync(r.filePath, t); return r.filePath;
  });
  handle('languages:drop', id => { if (!CODE.test(id)) throw Error('bad name'); fs.rmSync(path.join(own, id + '.txt'), { force: true }); return true; });

  // background music: copies of the user's files in the data folder
  const list = () => (load('music') || []).filter(m => fs.existsSync(path.join(tunes, m.id + '.' + m.ext)));
  handle('music:list', list);
  handle('music:add', async (title, test) => {
    const r = await pick({ title, properties: ['openFile', 'multiSelections'], filters: [{ name: title, extensions: MUSIC }] }, test), l = list(), out = []; if (!r.filePaths.length) return null; fs.mkdirSync(tunes, { recursive: true });
    for (const f of r.filePaths) { const ext = path.extname(f).slice(1).toLowerCase(), size = fs.statSync(f).size; if (!MUSIC.includes(ext) || size > 500e6 || l.length + out.length >= 200) continue; const m = { id: crypto.randomBytes(6).toString('hex'), ext, size, name: path.basename(f, path.extname(f)).slice(0, 80) }; await fs.promises.copyFile(f, path.join(tunes, m.id + '.' + ext)); out.push(m); }
    save('music', l.concat(out)); return out;
  });
  handle('music:drop', id => { const l = list(), m = l.find(x => x.id === id); if (m) { fs.rmSync(path.join(tunes, m.id + '.' + m.ext), { force: true }); save('music', l.filter(x => x !== m)); } return true; });
  // the name of the program in its language, for the window title and the taskbar before the page has loaded
  function title() {
    try { const st = load('settings') || {}, l = languages(); let id = st.lang; if (!id) { const c = setup(); id = c && c.id; } const x = l.find(y => y.id === id) || l.find(y => y.id === String(app.getLocale()).slice(0, 2)) || l.find(y => y.id === 'en'); return (x && x.strings['app.name']) || app.getName(); } catch (e) { log('title ' + e); return app.getName(); }
  }
  // before the first start of a copy without installation: is language-main.txt translated? Returns the reason to stop, or null
  function gate() { const P = portable(); return P && P.block ? { file: P.f, why: P.bad } : null; }
  // a text in the language that the user chose, for windows that the main process draws itself
  function text(k) { try { const st = load('settings') || {}, l = languages(), x = l.find(y => y.id === st.lang) || l.find(y => y.id === 'en'); return (x && x.strings[k]) || english()[k] || ''; } catch (e) { log('text ' + e); return ''; } }
  return { title, gate, text, // app://local/my-music/<id>.<ext>
    file(p) { const m = /^\/my-music\/([0-9a-f]{12})\.(\w{3,4})$/.exec(p), x = m && list().find(q => q.id === m[1] && q.ext === m[2]); return x ? { path: path.join(tunes, x.id + '.' + x.ext), mimeType: MIME[x.ext] } : null; }
  };
};
module.exports.decode = decode; module.exports.parse = parse; module.exports.PATTERN = PATTERN;
