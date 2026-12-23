'use strict';
// Music theory: spelled notes, intervals, chords, scales, four-part harmony and melody writing.
// A note is {s: step 0..6 from C, a: alteration, o: octave}. Pure functions, tested in test/run.js.
(function (root) {
  const SEMI = [0, 2, 4, 5, 7, 9, 11], L = 'CDEFGAB';
  const N = (s, a, o) => ({ s, a, o });
  const midi = n => 12 * (n.o + 1) + SEMI[n.s] + n.a;
  const parse = x => { const m = /^([A-G])(##|bb|#|b)?(-?\d)$/.exec(x); return N(L.indexOf(m[1]), { '#': 1, b: -1, '##': 2, bb: -2 }[m[2]] || 0, +m[3]); };
  // move by d scale steps and s semitones, keeping the correct spelling
  const add = (n, d, s) => { const i = n.s + d + 7 * n.o, r = N(((i % 7) + 7) % 7, 0, Math.floor(i / 7)); r.a = midi(n) + s - midi(r); return r; };
  const name = n => L[n.s] + (n.a > 0 ? '♯'.repeat(n.a) : '♭'.repeat(-n.a));
  const vex = n => L[n.s].toLowerCase() + (n.a > 0 ? '#'.repeat(n.a) : 'b'.repeat(-n.a)) + '/' + n.o;
  const pos = n => n.s + 7 * n.o;
  const pick = (a, r) => a[Math.floor(r() * a.length)];

  const INTERVALS = { m2: [1, 1], M2: [1, 2], m3: [2, 3], M3: [2, 4], P4: [3, 5], TT: [3, 6], P5: [4, 7], m6: [5, 8], M6: [5, 9], m7: [6, 10], M7: [6, 11], P8: [7, 12], m9: [8, 13], M9: [8, 14], m10: [9, 15], M10: [9, 16], P11: [10, 17], A11: [10, 18], P12: [11, 19], m13: [12, 20], M13: [12, 21] };
  const CHORDS = {
    maj: [[0, 0], [2, 4], [4, 7]], min: [[0, 0], [2, 3], [4, 7]], dim: [[0, 0], [2, 3], [4, 6]], aug: [[0, 0], [2, 4], [4, 8]],
    maj7: [[0, 0], [2, 4], [4, 7], [6, 11]], dom7: [[0, 0], [2, 4], [4, 7], [6, 10]], min7: [[0, 0], [2, 3], [4, 7], [6, 10]], hdim7: [[0, 0], [2, 3], [4, 6], [6, 10]], dim7: [[0, 0], [2, 3], [4, 6], [6, 9]], mmaj7: [[0, 0], [2, 3], [4, 7], [6, 11]], augmaj7: [[0, 0], [2, 4], [4, 8], [6, 11]],
    dom9: [[0, 0], [2, 4], [4, 7], [6, 10], [8, 14]], dom7b9: [[0, 0], [2, 4], [4, 7], [6, 10], [8, 13]], dom7s9: [[0, 0], [2, 4], [4, 7], [6, 10], [8, 15]], maj9: [[0, 0], [2, 4], [4, 7], [6, 11], [8, 14]], min9: [[0, 0], [2, 3], [4, 7], [6, 10], [8, 14]], dom13: [[0, 0], [2, 4], [6, 10], [8, 14], [12, 21]], maj7s11: [[0, 0], [2, 4], [4, 7], [6, 11], [10, 18]]
  };
  const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11], natmin: [0, 2, 3, 5, 7, 8, 10], harmin: [0, 2, 3, 5, 7, 8, 11], melmin: [0, 2, 3, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], locrian: [0, 1, 3, 5, 6, 8, 10],
    majpent: [0, 2, 4, 7, 9], minpent: [0, 3, 5, 7, 10], whole: [0, 2, 4, 6, 8, 10], octwh: [0, 2, 3, 5, 6, 8, 9, 11], octhw: [0, 1, 3, 4, 6, 7, 9, 10], lyddom: [0, 2, 4, 6, 7, 9, 10], altered: [0, 1, 3, 4, 6, 8, 10], hungmin: [0, 2, 3, 6, 7, 8, 11], harmmaj: [0, 2, 4, 5, 7, 8, 11], phrdom: [0, 1, 4, 5, 7, 8, 10]
  };
  const SCSTEP = { majpent: [0, 1, 2, 4, 5], minpent: [0, 2, 3, 4, 6], whole: [0, 1, 2, 3, 4, 6], octwh: [0, 1, 2, 3, 4, 5, 5, 6], octhw: [0, 1, 2, 2, 3, 4, 5, 6], altered: [0, 1, 2, 3, 4, 5, 6] };
  const ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  // a root whose chord or scale needs no double sharps or flats, placed so that it stays in the wanted range
  function rootFor(r, lo, hi, build) { for (let i = 0; i < 60; i++) { const n = parse(pick(ROOTS, r) + (2 + Math.floor(r() * 4))), all = build(n); if (all.every(x => Math.abs(x.a) < 2) && all.every(x => midi(x) >= lo && midi(x) <= hi)) return n; } return parse('C4'); }
  const scale = (n, k) => { const st = SCSTEP[k] || SCALES[k].map((_, i) => i); return [...SCALES[k].map((s, i) => add(n, st[i], s)), add(n, 7, 12)]; };
  function chord(n, k, inv) { let v = CHORDS[k].map(([d, s]) => add(n, d, s)); for (let i = 0; i < (inv || 0); i++) { const b = v.shift(); v.push(add(b, 7, 12)); } return v.sort((a, b) => midi(a) - midi(b)); }

  // ---------- functional harmony ----------
  // each chord: d,s = root above the tonic; t = tones above that root; b = which tone is in the bass; f = function; no = tones that are never doubled
  const T = { M: [[0, 0], [2, 4], [4, 7]], m: [[0, 0], [2, 3], [4, 7]], d: [[0, 0], [2, 3], [4, 6]], 7: [[0, 0], [2, 4], [4, 7], [6, 10]], m7: [[0, 0], [2, 3], [4, 7], [6, 10]], h7: [[0, 0], [2, 3], [4, 6], [6, 10]], o7: [[0, 0], [2, 3], [4, 6], [6, 9]] };
  const C = (d, s, t, b, f) => ({ d, s, t: T[t] || t, q: typeof t === 'string' ? t : 'x', b, f });
  const LT7 = [[0, 0], [2, 4]]; // augmented sixth chords are written from the flat sixth degree
  const MAJ = {
    'I': C(0, 0, 'M', 0, 'T'), 'I6': C(0, 0, 'M', 1, 'T'), 'I6/4': C(0, 0, 'M', 2, 'C'), 'ii': C(1, 2, 'm', 0, 'P'), 'ii6': C(1, 2, 'm', 1, 'P'), 'ii6/5': C(1, 2, 'm7', 1, 'P'), 'iii': C(2, 4, 'm', 0, 'X'), 'IV': C(3, 5, 'M', 0, 'P'), 'IV6': C(3, 5, 'M', 1, 'P'), 'V': C(4, 7, 'M', 0, 'D'), 'V6': C(4, 7, 'M', 1, 'D'), 'V7': C(4, 7, '7', 0, 'D'), 'V6/5': C(4, 7, '7', 1, 'D'), 'V4/3': C(4, 7, '7', 2, 'D'), 'V4/2': C(4, 7, '7', 3, 'D'), 'vi': C(5, 9, 'm', 0, 'X'), 'vii°6': C(6, 11, 'd', 1, 'D'),
    'V7/V': C(1, 2, '7', 0, 'S'), 'V6/5/V': C(1, 2, '7', 1, 'S'), 'V7/vi': C(2, 4, '7', 0, 'S'), 'V7/ii': C(5, 9, '7', 0, 'S'), 'V7/IV': C(0, 0, '7', 0, 'S'), 'vii°7/V': C(3, 6, 'o7', 0, 'S'), 'iv': C(3, 5, 'm', 0, 'P'), '♭VI': C(5, 8, 'M', 0, 'X'), 'N6': C(1, 1, 'M', 1, 'P'),
    'It+6': C(5, 8, [[0, 0], [2, 4], [5, 10]], 0, 'P'), 'Fr+6': C(5, 8, [[0, 0], [2, 4], [3, 6], [5, 10]], 0, 'P'), 'Ger+6': C(5, 8, [[0, 0], [2, 4], [4, 7], [5, 10]], 0, 'P')
  };
  const MIN = {
    'i': C(0, 0, 'm', 0, 'T'), 'i6': C(0, 0, 'm', 1, 'T'), 'i6/4': C(0, 0, 'm', 2, 'C'), 'ii°6': C(1, 2, 'd', 1, 'P'), 'iiø6/5': C(1, 2, 'h7', 1, 'P'), 'III': C(2, 3, 'M', 0, 'X'), 'iv': C(3, 5, 'm', 0, 'P'), 'iv6': C(3, 5, 'm', 1, 'P'), 'V': C(4, 7, 'M', 0, 'D'), 'V6': C(4, 7, 'M', 1, 'D'), 'V7': C(4, 7, '7', 0, 'D'), 'V6/5': C(4, 7, '7', 1, 'D'), 'V4/3': C(4, 7, '7', 2, 'D'), 'V4/2': C(4, 7, '7', 3, 'D'), 'VI': C(5, 8, 'M', 0, 'X'), 'vii°7': C(6, 11, 'o7', 0, 'D'),
    'V7/V': C(1, 2, '7', 0, 'S'), 'V7/iv': C(0, 0, '7', 0, 'S'), 'V7/III': C(6, 10, '7', 0, 'S'), 'vii°7/V': C(3, 6, 'o7', 0, 'S'), 'N6': C(1, 1, 'M', 1, 'P'), 'It+6': MAJ['It+6'], 'Fr+6': MAJ['Fr+6'], 'Ger+6': MAJ['Ger+6']
  };
  // which chord may follow which; the levels open the vocabulary step by step
  const VOC = {
    major: [['I', 'IV', 'V', 'V7', 'vi'], ['I6', 'ii', 'ii6', 'V6', 'vii°6'], ['I6/4', 'ii6/5', 'V6/5', 'V4/3', 'V4/2', 'IV6', 'iii'], ['V7/V', 'V6/5/V', 'V7/vi', 'V7/ii', 'V7/IV'], ['iv', 'N6', '♭VI', 'vii°7/V', 'It+6', 'Fr+6', 'Ger+6']],
    minor: [['i', 'iv', 'V', 'V7', 'VI'], ['i6', 'ii°6', 'V6'], ['i6/4', 'iiø6/5', 'V6/5', 'V4/3', 'V4/2', 'iv6', 'III', 'vii°7'], ['V7/V', 'V7/iv', 'V7/III'], ['N6', 'vii°7/V', 'It+6', 'Fr+6', 'Ger+6']]
  };
  const NEXT = {
    major: { 'I': ['IV', 'V', 'V7', 'vi', 'I6', 'ii', 'ii6', 'V6', 'vii°6', 'V6/5', 'V4/3', 'iii', 'IV6', 'V7/vi', 'V7/ii', 'V7/IV', 'iv', 'N6', '♭VI'], 'I6': ['IV', 'ii6', 'V', 'ii', 'V7/IV', 'ii6/5', 'N6'], 'I6/4': ['V', 'V7'], 'ii': ['V', 'V7', 'I6/4', 'V7/V', 'V6'], 'ii6': ['V', 'V7', 'I6/4', 'V7/V', 'V6/5/V'], 'ii6/5': ['V', 'V7', 'I6/4'], 'iii': ['vi', 'IV'], 'IV': ['V', 'V7', 'I', 'ii6', 'I6/4', 'V4/2', 'iv', 'V6/5/V', 'vii°7/V'], 'IV6': ['V', 'V6/5', 'V7', 'It+6', 'Fr+6'], 'V': ['I', 'vi', 'I6', 'V4/2'], 'V6': ['I'], 'V7': ['I', 'vi'], 'V6/5': ['I'], 'V4/3': ['I', 'I6'], 'V4/2': ['I6'], 'vi': ['IV', 'ii', 'ii6', 'V', 'V7/V', 'ii6/5', 'V7/ii', 'iv', 'It+6', 'Fr+6', 'Ger+6'], 'vii°6': ['I', 'I6'], 'V7/V': ['V', 'V7'], 'V6/5/V': ['V', 'V7'], 'V7/vi': ['vi'], 'V7/ii': ['ii'], 'V7/IV': ['IV'], 'vii°7/V': ['V', 'I6/4'], 'iv': ['V', 'I6/4', 'I'], '♭VI': ['iv', 'It+6', 'Ger+6', 'N6'], 'N6': ['V', 'V7', 'I6/4'], 'It+6': ['V'], 'Fr+6': ['V'], 'Ger+6': ['I6/4'] },
    minor: { 'i': ['iv', 'V', 'V7', 'VI', 'i6', 'ii°6', 'V6', 'V6/5', 'V4/3', 'III', 'iv6', 'vii°7', 'V7/iv', 'V7/III', 'N6'], 'i6': ['iv', 'ii°6', 'V', 'iiø6/5', 'N6'], 'i6/4': ['V', 'V7'], 'ii°6': ['V', 'V7', 'i6/4'], 'iiø6/5': ['V', 'V7', 'i6/4'], 'III': ['VI', 'iv'], 'iv': ['V', 'V7', 'i6/4', 'i', 'ii°6', 'V4/2', 'vii°7/V'], 'iv6': ['V', 'V7'], 'V': ['i', 'VI', 'i6', 'V4/2'], 'V6': ['i'], 'V7': ['i', 'VI'], 'V6/5': ['i'], 'V4/3': ['i', 'i6'], 'V4/2': ['i6'], 'VI': ['iv', 'ii°6', 'V', 'iiø6/5', 'N6', 'V7/V', 'It+6', 'Fr+6', 'Ger+6'], 'vii°7': ['i'], 'V7/V': ['V', 'V7'], 'V7/iv': ['iv'], 'V7/III': ['III'], 'vii°7/V': ['V', 'i6/4'], 'N6': ['V', 'V7', 'i6/4'], 'It+6': ['V'], 'Fr+6': ['V'], 'Ger+6': ['i6/4'] }
  };
  const lib = m => m === 'minor' ? MIN : MAJ;
  const vocabulary = (m, lv) => VOC[m].slice(0, lv).flat();
  function progression(mode, lv, len, r, want) { // functional chord sequence that starts on the tonic and ends with a cadence
    const voc = new Set(vocabulary(mode, lv)), one = mode === 'minor' ? 'i' : 'I', next = NEXT[mode], fresh = new Set(VOC[mode][lv - 1]);
    for (let tries = 0; tries < 600; tries++) {
      const q = [one]; let ok = true;
      while (q.length < len) {
        const left = len - q.length, cur = q[q.length - 1]; let c = next[cur].filter(x => voc.has(x) && (x !== q[q.length - 2] || x === one));
        if (left === 1) c = c.filter(x => x === one || (x === 'V' && r() < .35) || ((x === 'vi' || x === 'VI') && r() < .3)); if (left === 2) c = c.filter(x => /^(V|V7|IV|iv|vii°7)$/.test(x) || /6$/.test(x) && lv < 2);
        if (!c.length) { ok = false; break; }
        const w = c.map(x => (fresh.has(x) ? 2.6 : 1) * (want && x === want ? 6 : 1)); let z = r() * w.reduce((a, b) => a + b), i = 0; while ((z -= w[i]) > 0) i++; q.push(c[i]);
      }
      if (ok && (!want || q.includes(want) || tries > 400)) return q;
    }
    return mode === 'minor' ? ['i', 'iv', 'V', 'i'] : ['I', 'IV', 'V', 'I'];
  }
  const tones = (tonic, c) => c.t.map(([d, s]) => { const root = add(tonic, c.d, c.s), n = add(root, d, s); return N(n.s, n.a, 4); });
  const cache = new Map();
  function voicings(tonic, c, key) { // every sensible four-part spacing of a chord
    const id = key; if (cache.has(id)) return cache.get(id);
    const tn = tones(tonic, c), out = [], place = (n, lo, hi) => { const a = []; for (let o = 1; o < 7; o++) { const x = N(n.s, n.a, o), m = midi(x); if (m >= lo && m <= hi) a.push({ n: x, m }); } return a; };
    const lead = midi(add(tonic, 6, 11)) % 12, sev = c.t.length > 3 ? 3 : -1, sixth = c.q === '6' ? 1 : -1, tense = i => i === sev || midi(tn[i]) % 12 === lead || (c.f === 'S' && i === 1) || (c.q === 'x' && (i === c.t.length - 1 || i === 0)) || ((c.q === 'o7' || c.q === 'd') && i === 0) || i === sixth;
    const each = (lo, hi) => tn.flatMap((n, i) => place(n, lo, hi).map(x => ({ ...x, i }))), S = each(60, 79), A = each(55, 74), Te = each(48, 67), B = place(tn[c.b], 40, 60).map(x => ({ ...x, i: c.b }));
    for (const b of B) for (const t of Te) { if (t.m < b.m || t.m - b.m > 24) continue; for (const a of A) { if (a.m < t.m || a.m - t.m > 12) continue; for (const s of S) { if (s.m < a.m || s.m - a.m > 12) continue; const cnt = tn.map(() => 0); [b, t, a, s].forEach(x => cnt[x.i]++); let bad = false, cost = 0; for (let i = 0; i < tn.length; i++) { if (!cnt[i]) { if (i === 2 && b.i === 0 && c.q !== 'x' && c.q !== 'o7' && c.q !== 'd' && c.q !== 'h7') cost += 3; else { bad = true; break; } } if (cnt[i] > 1 && tense(i)) { bad = true; break; } if (cnt[i] > 2) cost += 4; } if (bad) continue; if (c.b === 2 && cnt[2] < 2) cost += 2; if (cnt[1] > 1 && c.t[1][1] === 4) cost += 2; out.push({ v: [b, t, a, s], cost }); } } }
    cache.set(id, out); return out;
  }
  function join(p, q, info) { // cost of moving from one voicing to the next; Infinity when a rule is broken
    let c = 0; const a = p.v, b = q.v; if (a[0].m > b[1].m || b[0].m > a[1].m) c += 2;
    for (let i = 0; i < 4; i++) { const d = Math.abs(b[i].m - a[i].m); c += i ? d * .5 + (d > 7 ? 8 : d > 4 ? 2 : 0) : d > 12 ? 30 : d * .12; if (i && Math.abs(pos(b[i].n) - pos(a[i].n)) === 1 && d === 3) c += 14; if (i < 3 && i > 0 && (b[i].m > a[i + 1].m || a[i].m > b[i + 1].m)) c += 6; }
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const x = a[j].m - a[i].m, y = b[j].m - b[i].m, moved = a[i].m !== b[i].m && a[j].m !== b[j].m; if (moved && x % 12 === y % 12 && (y % 12 === 7 || y % 12 === 0) && Math.sign(b[i].m - a[i].m) === Math.sign(b[j].m - a[j].m)) return Infinity; if (moved && x % 12 === y % 12 && (y % 12 === 7 || y % 12 === 0)) return Infinity; }
    for (let i = 0; i < 4; i++) { const m = a[i].m % 12, d = b[i].m - a[i].m; if (info.lead === m && info.home) { if (i === 3 && d !== 1) return Infinity; if (i !== 3 && d !== 1) c += 5; } if (info.sev === m && !(d <= 0 && d >= -2)) c += info.hold ? 4 : 18; }
    return c;
  }
  function realise(tonic, mode, seq) { // best four-part setting, found by dynamic programming
    const lb = lib(mode), ch = seq.map(x => lb[x]), V = seq.map((x, i) => voicings(tonic, ch[i], mode + tonic.s + ',' + tonic.a + ',' + tonic.o + x)); let best = V[0].map(v => ({ c: v.cost + Math.abs(v.v[3].m - 70) * .4, path: [v] }));
    for (let k = 1; k < V.length; k++) {
      const p = ch[k - 1], q = ch[k], rt = add(tonic, p.d, p.s), dominant = p.f === 'D' || p.f === 'S', L0 = dominant && p.q !== 'o7' && p.q !== 'd' ? midi(add(rt, 2, 4)) % 12 : dominant ? midi(rt) % 12 : -1, qt = tones(tonic, q).map(n => midi(n) % 12);
      const info = { lead: L0, home: dominant && qt.includes((L0 + 1) % 12) && q.f !== 'S', sev: p.t.length > 3 && p.q !== 'x' ? midi(add(rt, p.t[3][0], p.t[3][1])) % 12 : -1, hold: false };
      const top = best.sort((a, b) => a.c - b.c).slice(0, 60); best = [];
      for (const v of V[k]) { let bc = Infinity, bp = null; for (const o of top) { const c = o.c + v.cost + join(o.path[k - 1], v, info); if (c < bc) { bc = c; bp = o; } } if (bp) best.push({ c: bc, path: [...bp.path, v] }); }
      if (!best.length) return null;
    }
    best.sort((a, b) => a.c - b.c); return best[0].path.map(x => x.v.map(y => y.n));
  }
  const KEYS = { major: ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab'], minor: ['A', 'E', 'B', 'F#', 'C#', 'D', 'G', 'C', 'F'] };
  const FIFTHS = { major: { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6 }, minor: { A: 0, E: 1, B: 2, 'F#': 3, 'C#': 4, 'G#': 5, D: -1, G: -2, C: -3, F: -4, Bb: -5, Eb: -6 } };
  const plain = n => L[n.s] + (n.a > 0 ? '#'.repeat(n.a) : 'b'.repeat(-n.a));
  const fifths = (n, mode) => FIFTHS[mode][plain(n)] || 0;
  function harmony(mode, lv, len, r, want) { for (let i = 0; i < 40; i++) { const tonic = parse(pick(KEYS[mode], r) + '3'), seq = progression(mode, lv, len, r, want), parts = realise(tonic, mode, seq); if (parts) return { mode, tonic, seq, parts }; } throw Error('harmony'); }
  // modulation: tonic key, pivot, cadence in the new key. The question asks for the new key.
  const MODS = { major: { V: [4, 7, 'major'], vi: [5, 9, 'minor'], IV: [3, 5, 'major'], ii: [1, 2, 'minor'], iii: [2, 4, 'minor'], '♭VI': [5, 8, 'major'], '♭III': [2, 3, 'major'] }, minor: { III: [2, 3, 'major'], v: [4, 7, 'minor'], iv: [3, 5, 'minor'], VI: [5, 8, 'major'], VII: [6, 10, 'major'] } };
  function modulation(mode, target, r) {
    for (let i = 0; i < 80; i++) {
      const tonic = parse(pick(KEYS[mode], r) + '3'), [d, s, m2] = MODS[mode][target]; let nt = add(tonic, d, s); if (midi(nt) > 57) nt = N(nt.s, nt.a, nt.o - 1); if (!(plain(nt) in FIFTHS[m2])) continue;
      const a = mode === 'major' ? pick([['I', 'IV', 'V', 'I'], ['I', 'ii6', 'V7', 'I'], ['I', 'vi', 'V', 'I']], r) : pick([['i', 'iv', 'V', 'i'], ['i', 'ii°6', 'V7', 'i']], r), b = m2 === 'major' ? pick([['ii6', 'I6/4', 'V7', 'I'], ['IV', 'V', 'V7', 'I'], ['V6/5', 'I', 'V7', 'I']], r) : pick([['ii°6', 'i6/4', 'V7', 'i'], ['iv', 'V', 'V7', 'i'], ['V6/5', 'i', 'V7', 'i']], r);
      const p = realise(tonic, mode, a), q = realise(nt, m2, b); if (!p || !q) continue; const x = p[3].map(midi), y = q[0].map(midi); if (x.some((v, j) => Math.abs(v - y[j]) > (j ? 7 : 12))) continue;
      return { mode, tonic, target, to: nt, toMode: m2, seq: [...a, ...b], parts: [...p, ...q] };
    }
    return null;
  }

  // ---------- melody writing for dictation ----------
  const CELLS = [[[4], [2, 2]], [[2, 1, 1], [3, 1], [1, 1, 2]], [[1, 1, 1, 1], [3, 1], [1, 2, 1], [1.5, .5, 2], [2, 1.5, .5]], [[.5, .5, 1, 2], [1, .5, .5, 2], [1.5, .5, 1, 1], [.5, 1, .5, 2], [1, 1, 1.5, .5]], [[.5, .5, .5, .5, 1, 1], [.5, 1, .5, 1, 1], [.75, .25, 1, 2], [1.5, .25, .25, 2], [.5, 1.5, 1, 1]]];
  function melody(o, r) { // o: {mode, level 1..5, bars, clef, chrom}
    const tonic = parse(pick(KEYS[o.mode], r) + (o.clef === 'bass' ? '2' : '4')); if (midi(tonic) > (o.clef === 'bass' ? 48 : 69)) tonic.o--;
    const sc = o.mode === 'minor' ? SCALES.natmin : SCALES.major, deg = i => { const k = Math.floor(i / 7), j = ((i % 7) + 7) % 7; return add(tonic, i, sc[j] + 12 * k); }, notes = [], lv = o.level; let at = 0, i = pick([0, 2, 4], r), dir = 1, leap = 0; const lo = -2, hi = lv > 2 ? 10 : 8;
    for (let b = 0; b < o.bars; b++) {
      const last = b === o.bars - 1, cell = last ? (lv > 2 ? [1, 1, 2] : lv > 1 ? [2, 2] : [4]) : pick(CELLS[Math.min(4, lv - 1 + (r() < .3 && lv > 1 ? -1 : 0))], r); let t = 0;
      cell.forEach((d, k) => {
        const end = last && k === cell.length - 1, pre = last && k === cell.length - 2;
        if (end) i = Math.round(i / 7) * 7; else if (pre) { const h = Math.round(i / 7) * 7; i = pick([h + 1, h - 1, h + 1], r); } else if (notes.length) { let st; if (leap) { st = -Math.sign(leap); leap = 0; } else { const z = r(), big = [.12, .22, .3, .36, .42][lv - 1]; st = z < big ? pick(lv < 3 ? [2, -2, 2, -2, 4] : [2, -2, 3, -3, 4, -4, 5, 7], r) : r() < .72 ? dir : -dir; if (Math.abs(st) > 2) leap = st; } if (i + st < lo || i + st > hi) st = -st; dir = Math.sign(st); i += st; }
        let n = deg(i); if (o.mode === 'minor' && ((i % 7) + 7) % 7 === 6 && (pre || r() < .5)) n = N(n.s, n.a + 1, n.o);
        if (o.chrom && !end && !pre && notes.length && r() < .16) { const u = N(n.s, n.a + (r() < .5 ? 1 : -1), n.o); if (Math.abs(u.a) < 2 && Math.abs(midi(u) - midi(notes[notes.length - 1].n)) <= 4 && midi(u) !== midi(notes[notes.length - 1].n)) n = u; }
        notes.push({ n, t: at + t, d }); t += d;
      }); at += 4;
    }
    return { tonic, mode: o.mode, clef: o.clef || 'treble', bars: o.bars, notes };
  }
  // compare an answer with the melody: each written note must have the right place, length and pitch
  function mark(target, ans) {
    const by = new Map(ans.map(x => [x.t.toFixed(2), x])); let pitch = 0, rhythm = 0; const detail = target.map(x => { const a = by.get(x.t.toFixed(2)), p = !!a && midi(a.n) === midi(x.n) && pos(a.n) === pos(x.n), rh = !!a && Math.abs(a.d - x.d) < .01; pitch += p; rhythm += rh; return { p, r: rh, there: !!a }; });
    const extra = ans.filter(a => !target.some(x => Math.abs(x.t - a.t) < .01)).length, n = target.length + extra; return { pitch: pitch / n, rhythm: rhythm / n, score: (pitch + rhythm) / (2 * n), extra, detail };
  }
  const api = { N, midi, parse, add, name, vex, pos, plain, INTERVALS, CHORDS, SCALES, scale, chord, rootFor, MAJ, MIN, VOC, vocabulary, progression, realise, harmony, modulation, MODS, KEYS, FIFTHS, fifths, tones, melody, mark, pick, lib };
  if (typeof module !== 'undefined') module.exports = api; else root.Theory = api;
})(this);
