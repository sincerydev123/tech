'use strict';
// Reads the manual texts in guides/src. Used by build.js (PDF and DOCX) and help.js (the help inside the programs).
// A heading may end with {#room,room}: the help opens there for these rooms ({#*}: when no room matches, {#-}: not in the help).
const fs = require('fs'), path = require('path'), SRC = path.join(__dirname, 'src'), V = '1.5.0';
const PROG = {
  ear: { name: 'Ear Trainer', file: 'Ear-Trainer', dir: 'ear-trainer', space: { en: '200 MB', zh: '200 MB', ru: '200 МБ' } },
  studio: { name: 'Practice Studio', file: 'Practice-Studio', dir: 'practice-studio', space: { en: '250 MB', zh: '250 MB', ru: '250 МБ' } },
  class: { name: 'Masterclass', file: 'Masterclass', dir: 'masterclass', space: { en: '700 MB, plus the size of your lessons', zh: '700 MB（另加课程文件所占空间）', ru: '700 МБ и место для уроков' } }
};
const sections = f => { const o = {}; let k; for (const l of fs.readFileSync(path.join(SRC, f), 'utf8').split(/\r?\n/)) { const m = /^=== (\w+)$/.exec(l); if (m) o[k = m[1]] = []; else if (k) o[k].push(l); } for (const x in o) o[x] = o[x].join('\n').trim(); return o; };
const pairs = s => Object.fromEntries(s.split('\n').filter(l => l.includes(' = ')).map(l => { const i = l.indexOf(' = '); return [l.slice(0, i), l.slice(i + 3)]; }));
// returns { title, meta, body }; body keeps the {#...} marks of the headings
function text(kind, p, l) {
  const S = sections(kind + '-' + l + '.md'), meta = pairs(S.meta), P = PROG[p], [head, body] = S[p].split(/^---$/m), h = pairs(head);
  let s = body.replace(/<<(\w+)>>/g, (a, k) => { if (S[k] == null) throw Error('no part ' + k); return S[k]; });
  const v = { FILE: P.file, V, SPACE: P.space[l], DATA: '`%APPDATA%\\' + P.name + '`', DATAENV: '%APPDATA%\\' + P.name, QUIET: h.quiet || '', TUNE: h.a4 || '', PROBLEMS: h.problems || '', NAME: P.name, DIR: P.dir, ...h };
  for (let i = 0; i < 2; i++) s = s.replace(/\{([A-Z]+)\}/g, (a, k) => k in v ? v[k].split(' ¶ ').join('\n') : a); const bad = s.match(/\{[A-Z]{2,}\}/); if (bad) throw Error(kind + p + l + bad); return { title: h.name || P.name, meta, body: s };
}
const unmark = s => s.replace(/^(#{1,4} .*?)\s*\{#[^}]*\}\s*$/gm, '$1');
module.exports = { PROG, V, SRC, sections, pairs, text, unmark };
