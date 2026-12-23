'use strict';
// Checks the musical rules and measures the learning model. Run with: npm test
const T = require('../app/theory.js'), { Model, Staircase, sig } = require('../app/adaptive.js'), fs = require('fs'), path = require('path');
let bad = 0; const ok = (c, m) => { console.log((c ? 'pass  ' : 'FAIL  ') + m); if (!c) bad++; };
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, r = rng(7);

// spelling
ok(T.name(T.add(T.parse('C4'), 3, 6)) === 'F♯' && T.name(T.add(T.parse('Eb4'), 2, 3)) === 'G♭' && T.midi(T.add(T.parse('B3'), 1, 1)) === 60, 'intervals are spelled correctly');
ok(Object.entries(T.INTERVALS).every(([, [d, s]]) => ['C4', 'Ab3', 'E4'].every(n => T.midi(T.add(T.parse(n), d, s)) - T.midi(T.parse(n)) === s)), 'every interval has the right size');
ok(Object.keys(T.CHORDS).every(k => [0, 1, 2].every(i => { const c = T.chord(T.parse('D3'), k, i); return new Set(c.map(n => (T.midi(n) - 50 + 120) % 12)).size === T.CHORDS[k].length; })), 'every chord keeps its notes in every inversion');
ok(Object.keys(T.SCALES).every(k => { const m = T.scale(T.parse('D4'), k).map(T.midi); return m.every((x, i) => !i || x > m[i - 1]) && m[m.length - 1] - m[0] === 12; }), 'every scale rises through one octave');

// harmony: 1500 progressions, checked note by note with independent rules
let par = 0, wrong = 0, lead = 0, range = 0, dbl = 0, n = 0, pairs = 0; const seen = { major: new Set(), minor: new Set() }, t0 = Date.now();
for (let i = 0; i < 1500; i++) {
  const mode = i % 2 ? 'minor' : 'major', lv = 1 + i % 5, voc = T.vocabulary(mode, lv), h = T.harmony(mode, lv, 4 + i % 5, r, voc[i % voc.length]), lb = T.lib(mode); h.seq.forEach(x => seen[mode].add(x));
  h.parts.forEach((v, k) => {
    n++; const m = v.map(T.midi), c = lb[h.seq[k]], root = T.midi(T.add(h.tonic, c.d, c.s)), pc = c.t.map(x => (root + x[1]) % 12); if (!m.every(x => pc.includes(x % 12)) || m[0] % 12 !== pc[c.b]) wrong++; if (m.some((x, j) => j && x < m[j - 1]) || m[0] < 40 || m[3] > 79) range++;
    const lt = (T.midi(h.tonic) + 11) % 12; if (m.filter(x => x % 12 === lt).length > 1 && c.f === 'D') dbl++;
    if (k) { pairs++; const p = h.parts[k - 1].map(T.midi); for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { const x = (p[b] - p[a]) % 12, y = (m[b] - m[a]) % 12; if (x === y && (y === 7 || y === 0) && p[a] !== m[a] && p[b] !== m[b]) par++; } if (/^V7?$/.test(h.seq[k - 1]) && /^[Ii]$/.test(h.seq[k]) && p[3] % 12 === lt && m[3] !== p[3] + 1) lead++; }
  });
}
console.log(`      ${n} chords in ${Date.now() - t0} ms; vocabulary used: major ${seen.major.size}/${T.vocabulary('major', 5).length}, minor ${seen.minor.size}/${T.vocabulary('minor', 5).length}`);
ok(wrong === 0, 'every chord sounds exactly the notes its Roman numeral means'); ok(par === 0, 'no parallel fifths or octaves in ' + pairs + ' chord changes'); ok(lead === 0 && dbl === 0, 'leading note resolves and is not doubled'); ok(range === 0, 'no crossed voices, all in singing range');
ok(seen.major.size === T.vocabulary('major', 5).length && seen.minor.size === T.vocabulary('minor', 5).length, 'every chord of the syllabus can appear');
let mods = 0, mc = 0; for (const mode of ['major', 'minor']) for (const k in T.MODS[mode]) for (let i = 0; i < 10; i++) { mc++; if (T.modulation(mode, k, r)) mods++; } ok(mods === mc, `modulations found ${mods}/${mc}`);

// dictation
let sum = 0, endOk = 0, spell = 0; const M = 1000; for (let i = 0; i < M; i++) { const m = T.melody({ mode: i % 2 ? 'minor' : 'major', level: 1 + i % 5, bars: 2 + i % 3, clef: i % 3 ? 'treble' : 'bass', chrom: i % 5 === 4 }, r); sum += Math.abs(m.notes.reduce((a, x) => a + x.d, 0) - 4 * m.bars) < 1e-9; endOk += T.midi(m.notes[m.notes.length - 1].n) % 12 === T.midi(m.tonic) % 12; spell += m.notes.every(x => Math.abs(x.n.a) < 2); }
ok(sum === M, 'every melody fills its bars exactly'); ok(endOk === M, 'every melody ends on the tonic'); ok(spell === M, 'no double sharps or flats in melodies');
const mel = T.melody({ mode: 'major', level: 3, bars: 4 }, r); ok(T.mark(mel.notes, mel.notes).score === 1, 'a perfect dictation scores 100 %'); { const w = mel.notes.map(x => ({ ...x })); w[2] = { ...w[2], n: T.add(w[2].n, 1, 2) }; ok(T.mark(mel.notes, w).detail.filter(d => !d.p).length === 1, 'one wrong note is marked as one wrong note'); }

// learning model against simulated students who improve as they practise
const items = []; for (let i = 0; i < 24; i++) items.push({ id: 'i' + i, g: 'x', b: -1.2 + i * .13, c: 1 / 8 });
const bins = {}; let brier = 0, base = 0, cnt = 0, hit = 0, late = 0; const cal = { a: 0, b: 0 };
for (let s = 0; s < 300; s++) {
  const m = new Model(), ability = -1.2 + 3 * r(), quirk = items.map(() => (r() + r() + r() - 1.5) * 1.6), rec = []; let now = 1e12, gain = 0;
  for (let q = 0; q < 200; q++) { now += q % 40 === 0 ? 864e5 : 15000; const it = m.choose(items, r, now, rec), k = items.indexOf(it), truth = it.c + (1 - it.c) * sig(ability + gain + quirk[k] - it.b), y = r() < truth; rec.push(it.id); if (rec.length > 8) rec.shift(); const p = m.p(it, now); if (q >= 40) { const b = Math.min(9, Math.floor(p * 10)); (bins[b] = bins[b] || [0, 0, 0]); bins[b][0]++; bins[b][1] += p; bins[b][2] += y; cnt++; hit += y; late += Math.abs(p - truth); } m.learn(it, y, now); gain += .004; }
}
let worst = 0; for (const b in bins) { const [c, p, y] = bins[b]; if (c > 300) { const e = Math.abs(p - y) / c * 100; worst = Math.max(worst, e); console.log(`      predicted ${(p / c * 100).toFixed(0)} %  ->  actual ${(y / c * 100).toFixed(0)} %   (${c} questions)`); } }
ok(worst <= 10, `predictions are within 10 points of reality (largest gap ${worst.toFixed(1)}; simulated students)`); ok(hit / cnt > .68 && hit / cnt < .85, `students answer ${(hit / cnt * 100).toFixed(0)} % correctly, close to the 75 % aim`);
const errs = []; for (let s = 0; s < 200; s++) { const real = 3 + r() * 15, st = new Staircase(); for (let q = 0; q < 70; q++) st.answer(r() < .5 + .5 / (1 + Math.exp(-(Math.log(st.cents / real)) * 3.2 - .32))); if (st.threshold) errs.push(Math.abs(Math.log2(st.threshold / real))); } errs.sort((a, b) => a - b); ok(2 ** errs[100] < 1.5, `pitch threshold found within a factor of ${(2 ** errs[100]).toFixed(2)} (median)`);

// language files
const dir = path.join(__dirname, '..', 'Languages'), read = f => Object.fromEntries(fs.readFileSync(path.join(dir, f), 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim() && l[0] !== '#').map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
if (fs.existsSync(path.join(dir, 'en.txt'))) {
  const en = read('en.txt'), src = ['ear.js', 'kit.js', 'notation.js'].map(f => fs.readFileSync(path.join(__dirname, '../app', f), 'utf8')).join('\n');
  for (const f of ['zh.txt', 'ru.txt']) { const l = read(f), miss = Object.keys(en).filter(k => !l[k]), ph = Object.keys(en).filter(k => l[k] && (en[k].match(/\{\w+\}/g) || []).sort().join() !== (l[k].match(/\{\w+\}/g) || []).sort().join()); ok(!miss.length && !ph.length, `${f}: all ${Object.keys(en).length} texts translated ${miss.concat(ph).slice(0, 5)}`); }
  const used = [...src.matchAll(/\bt\('([\w.♭♯°ø+/]+)'/g)].map(m => m[1]).filter(k => !k.endsWith('.')), miss = [...new Set(used)].filter(k => !en[k]); ok(!miss.length, 'every text used in the program exists ' + miss.slice(0, 8));
}
console.log(bad ? `\n${bad} FAILED` : '\nall passed'); process.exit(bad ? 1 : 0);
