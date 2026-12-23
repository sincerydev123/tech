'use strict';
// Makes the help inside the programs from the user manuals: node help.js
// Writes <program>/tools/help.txt (columns separated by tabs: key, English, Chinese, Russian) and <program>/app/help.json (room -> chapter, heading).
const fs = require('fs'), path = require('path'), { PROG, text } = require('./source.js'), LANGS = ['en', 'zh', 'ru'];
function topics(p, l) { // chapters of the manual that belong into the help
  const out = []; let cur = null;
  for (const line of text('user', p, l).body.split('\n')) {
    const m = /^# (.+?)\s*(?:\{#([^}]*)\})?\s*$/.exec(line);
    if (m) { cur = m[2] === '-' ? null : { title: m[1], marks: m[2] ? m[2].split(',') : [], lines: [], heads: [] }; if (cur) out.push(cur); continue; }
    if (!cur || /^!\[/.test(line)) continue; const h = /^(#{2,4}) (.+?)\s*(?:\{#([^}]*)\})?\s*$/.exec(line);
    if (h) { cur.heads.push(h[3] ? h[3].split(',') : []); cur.lines.push(h[1] + ' ' + h[2]); } else cur.lines.push(line);
  }
  return out.map(x => ({ ...x, text: x.lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() }));
}
for (const p in PROG) {
  if (!fs.existsSync(path.join(__dirname, '..', PROG[p].dir))) continue; // a source kit holds only its own program
  const T = Object.fromEntries(LANGS.map(l => [l, topics(p, l)])), en = T.en;
  for (const l of LANGS) { const x = T[l]; if (x.length !== en.length || x.some((t, i) => t.heads.length !== en[i].heads.length)) throw Error(`${p} ${l}: the chapters differ from English`); }
  const map = {}; en.forEach((t, i) => { t.marks.forEach(k => { map[k] = [i + 1, 0]; }); t.heads.forEach((hs, j) => hs.forEach(k => { map[k] = [i + 1, j + 1]; })); });
  const esc = s => s.replace(/\t/g, ' ').replace(/\n/g, '\\n'), rows = ['# Help: made by guides/help.js from the user manuals. Do not change it here: change guides/src/user-*.md and run node guides/help.js.'];
  en.forEach((t, i) => { rows.push(['help.' + (i + 1) + '.title', ...LANGS.map(l => esc(T[l][i].title))].join('\t')); rows.push(['help.' + (i + 1) + '.text', ...LANGS.map(l => esc(T[l][i].text))].join('\t')); });
  const dir = path.join(__dirname, '..', PROG[p].dir); fs.writeFileSync(path.join(dir, 'tools', 'help.txt'), rows.join('\n') + '\n'); fs.writeFileSync(path.join(dir, 'app', 'help.json'), JSON.stringify(map));
  console.log(p, en.length + ' chapters', JSON.stringify(map));
}
