'use strict';
// The listening engine: pitch tracking (YIN), the Basic Pitch neural network, and the comparison of a
// performance with a score. Everything runs on this computer. The same code runs in the program and in accuracy tests.
(function (root) {
  const SR = 22050, HOP = 256, FPS = SR / HOP, WIN = 43844, LOW = 21, clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // ---------- basics ----------
  function resample(x, from, to = SR) {
    if (from === to) return x; const r = from / to, n = Math.floor(x.length / r), y = new Float32Array(n), cut = Math.min(1, 1 / r) * .95, half = Math.ceil(14 / cut), RES = 512, tab = new Float32Array(half * RES + 2);
    for (let i = 0; i < tab.length; i++) { const t = i / RES, a = Math.PI * t * cut; tab[i] = (t ? Math.sin(a) / a : 1) * cut * (.5 + .5 * Math.cos(Math.PI * Math.min(1, t / half))); }
    for (let i = 0; i < n; i++) { const c = i * r, a = Math.max(0, Math.ceil(c - half + 1e-6)), b = Math.min(x.length - 1, Math.floor(c + half - 1e-6)); let s = 0; for (let j = a; j <= b; j++) s += x[j] * tab[(Math.abs(j - c) * RES) | 0]; y[i] = s; }
    return y;
  }
  function FFT(n) { // in-place complex FFT
    const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2), rev = new Uint32Array(n), bits = Math.log2(n); for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); } for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); rev[i] = r; }
    return (re, im) => { for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } for (let s = 2; s <= n; s *= 2) { const h = s / 2, k = n / s; for (let i = 0; i < n; i += s) for (let j = 0, q = 0; j < h; j++, q += k) { const a = i + j, b = a + h, tr = re[b] * cos[q] + im[b] * sin[q], ti = im[b] * cos[q] - re[b] * sin[q]; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; } } };
  }
  // YIN: one pitch from a window of samples. Returns {f, c}: frequency and confidence 0..1
  function Yin(sr, W = 1024, fmin = 38, fmax = 2200) {
    const T = Math.ceil(sr / fmin), L = W + T; let n = 1; while (n < L + W) n *= 2; const fft = FFT(n), re = new Float64Array(n), im = new Float64Array(n), d = new Float64Array(T + 1), t0 = Math.max(2, Math.floor(sr / fmax));
    const f = (x, at) => { // window starts at sample "at"; L samples are used
      re.fill(0); im.fill(0); let e = 0; for (let i = 0; i < L; i++) { const v = at + i >= 0 && at + i < x.length ? x[at + i] : 0; re[i] = v; if (i < W) { im[i] = v; e += v * v; } } if (e / W < 1e-9) return { f: 0, c: 0, e: 0 };
      fft(re, im); // two real signals in one transform: A = whole piece, B = first W samples
      const pr = new Float64Array(n), pi = new Float64Array(n); for (let k = 0; k < n; k++) { const j = (n - k) % n, ar = (re[k] + re[j]) / 2, ai = (im[k] - im[j]) / 2, br = (im[k] + im[j]) / 2, bi = (re[j] - re[k]) / 2; pr[k] = ar * br + ai * bi; pi[k] = -(ai * br - ar * bi); }
      fft(pr, pi); let run = 0, et = e; d[0] = 1; const best = { t: 0, v: 9 }; const g = i => at + i >= 0 && at + i < x.length ? x[at + i] : 0;
      for (let t = 1; t <= T; t++) { et += g(t + W - 1) ** 2 - g(t - 1) ** 2; const df = Math.max(0, e + et - 2 * pr[t] / n); run += df; d[t] = run ? df * t / run : 1; }
      let t = t0; for (; t < T; t++) if (d[t] < .12 && d[t] <= d[t + 1]) break; if (t >= T) { for (let i = t0; i < T; i++) if (d[i] < best.v) { best.v = d[i]; best.t = i; } t = best.t; }
      if (t < 2 || t >= T) return { f: 0, c: 0, e: e / W }; const a = d[t - 1], b = d[t], c = d[t + 1], q = a + c - 2 * b, sh = q > 0 ? clamp((a - c) / (2 * q), -1, 1) : 0; return { f: sr / (t + sh), c: clamp(1 - b, 0, 1), e: e / W };
    }; f.length_ = L; return f;
  }
  const toMidi = f => 69 + 12 * Math.log2(f / 440);

  // pitch track on the same grid as the network
  function track(x, a4 = 440) { const y = Yin(SR), n = Math.floor(x.length / HOP), m = new Float32Array(n), c = new Float32Array(n), e = new Float32Array(n), off = 1024; for (let i = 0; i < n; i++) { const r = y(x, i * HOP - (off >> 1)); m[i] = r.f ? toMidi(r.f) - 12 * Math.log2(a4 / 440) : 0; c[i] = r.f ? r.c : 0; e[i] = r.e; } return { m, c, e }; }

  // Basic Pitch. run(Float32Array(WIN)) must return {note, onset}: 172 x 88 each
  async function network(x, run, step) {
    const n = Math.floor(x.length / HOP), N = new Float32Array(n * 88), O = new Float32Array(n * 88), hop = 141, pad = 15, total = Math.ceil(n / hop);
    let pk = 0; for (let i = 0; i < x.length; i++) pk = Math.max(pk, Math.abs(x[i])); const g = pk > 1e-4 ? .7 / pk : 1;
    for (let w = 0; w < total; w++) { const b = new Float32Array(WIN), s = (w * hop - pad) * HOP; for (let i = 0; i < WIN; i++) { const j = s + i; if (j >= 0 && j < x.length) b[i] = x[j] * g; } const r = await run(b); for (let i = 0; i < hop && w * hop + i < n; i++) { const f = (w * hop + i) * 88, q = (i + pad) * 88; for (let k = 0; k < 88; k++) { N[f + k] = r.note[q + k]; O[f + k] = r.onset[q + k]; } } if (step) step((w + 1) / total); }
    return { n, N, O };
  }

  // ---------- comparing a performance with the score ----------
  const PAR = { net: .5, yin: .5, wide: .38, eps: .02, wrong: 5, other: .3, extra: 6, skip: 9, onset: 3, same: 3, rel: .3, enter: 3, weak: .3, min: 4, time: 5, cap: 10 };
  function salience(net, tr, P = PAR) { // evidence for each pitch in each frame
    const n = Math.min(net.n, tr.m.length), S = new Float32Array(n * 88), top = new Float32Array(n), sil = new Float32Array(n), es = Array.from(tr.e).sort((a, b) => a - b), ref = es[Math.floor(es.length * .9)] || 1e-9;
    for (let f = 0; f < n; f++) { let mx = 0; const loud = tr.e[f] / ref, on = clamp((Math.log10(loud + 1e-9) + 3.2) / 1.2, 0, 1), y = tr.m[f], c = tr.c[f] ** 2 * on; for (let k = 0; k < 88; k++) { const d = (k + LOW - y) / P.wide, v = P.net * net.N[f * 88 + k] + P.yin * (Math.abs(d) < 4 ? c * Math.exp(-d * d / 2) : 0); S[f * 88 + k] = v; if (v > mx) mx = v; } top[f] = mx; sil[f] = clamp(1 - mx * 1.6, 0, 1) * (1 - .7 * on) + (1 - on) * .7; }
    return { n, S, top, sil };
  }
  // Viterbi alignment. notes: midi numbers in order. Returns for each note {i, state, from, to, m} and the extra notes
  function align(notes, net, tr, P = PAR, when = null) { // when: expected start frame and beat length of each note, from a first pass
    const sal = salience(net, tr, P), n = sal.n, K = notes.length, ST = 4, M = (K + 1) * ST, G = 0, E = 1, PL = 2, WR = 3, INF = 1e12;
    // at index i: G and E are the gap before note i; PL and WR are note i itself
    let cur = new Float64Array(M).fill(INF), nx = new Float64Array(M); const back = new Int32Array(n * M), oth = new Float32Array(K + 1); cur[0] = 0; for (let i = 1; i <= K; i++) cur[i * ST] = i * P.skip;
    const on = (f, k) => { let v = 0; for (let q = Math.max(0, f - 2); q <= Math.min(n - 1, f + 2); q++) v = Math.max(v, net.O[q * 88 + k]); return v; }, L = v => -Math.log(P.eps + (1 - P.eps) * clamp(v, 0, 1));
    for (let f = 0; f < n; f++) {
      let b1 = 0, b2 = 0, k1 = -1; const o = f * 88; for (let k = 0; k < 88; k++) { const v = sal.S[o + k]; if (v > b1) { b2 = b1; b1 = v; k1 = k; } else if (v > b2) b2 = v; }
      const sil = L(sal.sil[f]), any = L(b1) + P.other; nx.fill(INF);
      for (let i = 0; i <= K; i++) {
        const q = i * ST, pr = q - ST; let v, b;
        // gap
        v = cur[q + G]; b = q + G; if (cur[q + E] < v) { v = cur[q + E]; b = q + E; } if (i) { for (const s of [PL, WR]) if (cur[pr + s] < v) { v = cur[pr + s]; b = pr + s; } if (cur[pr + G] + P.skip < v) { v = cur[pr + G] + P.skip; b = pr + G; } } nx[q + G] = v + sil; back[f * M + q + G] = b;
        // extra note
        v = cur[q + E]; b = q + E; if (cur[q + G] + P.extra < v) { v = cur[q + G] + P.extra; b = q + G; } if (i) for (const s of [PL, WR]) if (cur[pr + s] + P.extra < v) { v = cur[pr + s] + P.extra; b = pr + s; } nx[q + E] = v + any; back[f * M + q + E] = b;
        if (i === K) continue; const k = notes[i] - LOW, w = k === k1 ? b2 : b1, os = P.onset * on(f, k) - (when ? Math.min(P.cap, P.time * Math.abs(f - when[i].f) / when[i].w) : 0);
        // the written note
        let bp = INF, bi = -1; if (cur[q + G] < bp) { bp = cur[q + G]; bi = q + G; } if (cur[q + E] < bp) { bp = cur[q + E]; bi = q + E; } if (i) { const same = notes[i] === notes[i - 1] ? P.same * (1 - on(f, k)) : 0; if (cur[pr + PL] + same < bp) { bp = cur[pr + PL] + same; bi = pr + PL; } if (cur[pr + WR] < bp) { bp = cur[pr + WR]; bi = pr + WR; } if (i > 1 && cur[pr - ST + PL] + P.skip < bp) { bp = cur[pr - ST + PL] + P.skip; bi = pr - ST + PL; } }
        const enter = bp; v = cur[q + PL]; b = q + PL; if (enter + P.enter - os < v) { v = enter + P.enter - os; b = bi; } nx[q + PL] = v + L(sal.S[o + k] / Math.max(b1, P.rel)); back[f * M + q + PL] = b;
        // a wrong note in its place
        v = cur[q + WR]; b = q + WR; const late = when ? Math.min(P.cap, P.time * Math.abs(f - when[i].f) / when[i].w) : 0; if (enter + P.wrong + late < v) { v = enter + P.wrong + late; b = bi; } nx[q + WR] = v + L(k === k1 ? w / Math.max(b1, P.rel) : w) + P.other; back[f * M + q + WR] = b;
      }
      const t = cur; cur = nx; nx = t;
    }
    let s = -1, bv = INF; for (let i = 0; i <= K; i++) for (const q of [G, E]) { const v = cur[i * ST + q] + (K - i) * P.skip; if (v < bv) { bv = v; s = i * ST + q; } } for (let i = 0; i < K; i++) for (const q of [PL, WR]) { const v = cur[i * ST + q] + (K - 1 - i) * P.skip; if (v < bv) { bv = v; s = i * ST + q; } }
    const path = new Int32Array(n); for (let f = n - 1; f >= 0; f--) { path[f] = s; s = back[f * M + s]; }
    const res = notes.map((m, i) => ({ i, m, state: 'missed', from: 0, to: 0, got: 0 })), extra = [];
    for (let f = 0; f < n;) { let e = f; while (e < n && path[e] === path[f]) e++; const st = path[f] % ST, i = Math.floor(path[f] / ST), len = e - f;
      const main = () => { const h = new Float64Array(88); for (let q = f; q < e; q++) for (let k = 0; k < 88; k++) h[k] += sal.S[q * 88 + k]; let b = 0; for (let k = 1; k < 88; k++) if (h[k] > h[b]) b = k; return b + LOW; };
      if (st === PL) { // accept the note only when its own evidence carries it
        let a = 0; for (let q = f; q < e; q++) { let mx = P.rel; for (let k = 0; k < 88; k++) mx = Math.max(mx, sal.S[q * 88 + k]); if (sal.S[q * 88 + notes[i] - LOW] / mx > .6) a++; } const g = main();
        if (a >= 2 && a / len >= P.weak) res[i] = { i, m: notes[i], state: 'right', from: f, to: e, got: notes[i] }; else if (len >= P.min && g !== notes[i]) res[i] = { i, m: notes[i], state: 'wrong', from: f, to: e, got: g }; } else if (st === WR && len >= P.min) { const g = main(); res[i] = { i, m: notes[i], state: g === notes[i] ? 'right' : 'wrong', from: f, to: e, got: g }; } else if (st === E && len >= P.min) extra.push({ after: i - 1, from: f, to: e, got: main() }); f = e; }
    // a missed note that touches an extra note is one wrong note
    for (const r of res) if (r.state === 'missed') { const j = extra.findIndex(x => x.after === r.i - 1 || x.after === r.i); if (j >= 0) { const x = extra[j], prev = res[r.i - 1], next = res[r.i + 1]; if ((!prev || prev.state === 'missed' || x.from >= prev.from) && (!next || next.state === 'missed' || x.to <= next.to)) { extra.splice(j, 1); Object.assign(r, { state: x.got === r.m ? 'right' : 'wrong', from: x.from, to: x.to, got: x.got }); } } }
    // how sure the engine is about each verdict
    for (const r of res) { if (r.state === 'missed') { r.sure = .6; continue; } let a = 0, b = 0; for (let f = r.from; f < r.to; f++) { const o = f * 88; let w = 0; for (let k = 0; k < 88; k++) if (k !== r.got - LOW) w = Math.max(w, sal.S[o + k]); a += sal.S[o + r.got - LOW]; b += w; } r.sure = a / (a + b + 1e-9); }
    return { notes: res, extra, sal };
  }
  // start time (s) of a note: the frame where its evidence grows fastest near the aligned border
  function onsetTime(r, net, P) { const k = r.got - LOW; let b = r.from, bv = -1; for (let f = Math.max(1, r.from - 5); f <= Math.min(net.n - 1, r.from + 5); f++) { const v = net.O[f * 88 + k] + .8 * Math.max(0, net.N[f * 88 + k] - net.N[(f - 1) * 88 + k]) - .03 * Math.abs(f - r.from); if (v > bv) { bv = v; b = f; } } return (bv > .15 ? b : r.from) * HOP / SR; }
  // intonation (cents from equal temperament) over the steady middle of a note
  function cents(r, tr) { const a = [], pad = Math.floor((r.to - r.from) * .2); for (let f = r.from + pad; f < r.to - pad; f++) { const d = tr.m[f] - r.got; if (tr.c[f] > .8 && Math.abs(d) < .6) a.push(d * 100); } if (a.length < 4) return null; a.sort((p, q) => p - q); return a[a.length >> 1]; }

  // full report. score: [{m, t, d}] in beats, notes in order. bpm: tempo the student chose, or 0
  function report(score, net, tr, P = PAR) {
    let r = align(score.map(x => x.m), net, tr, P); const first = r.notes.filter(x => x.state === 'right' && x.to - x.from > 4);
    if (first.length > 5) { // expected times from the neighbours, then a second, better informed pass
      const when = score.map((q, i) => { let a = 0; while (a < first.length && first[a].i < i) a++; const w = first.slice(Math.max(0, a - 6), a + 7).filter(x => x.i !== i), f = line(w.map(x => score[x.i].t), w.map(x => x.from)); if (!f || f.b <= 0) return null; let d = 1e9; for (const j of [i - 1, i + 1]) if (score[j]) d = Math.min(d, Math.abs(score[j].t - q.t)); return { f: f.a + f.b * q.t, w: clamp(d * f.b, 6, 60) }; });
      if (when.every(Boolean)) r = align(score.map(x => x.m), net, tr, P, when);
    }
    const out = r.notes.map((x, i) => { const q = score[i], o = { ...x, beat: q.t, len: q.d }; if (x.state !== 'missed') { o.at = onsetTime(x, net); o.end = x.to * HOP / SR; o.cents = cents(x, tr); let e = 0; for (let f = x.from; f < Math.min(x.to, x.from + 30); f++) e = Math.max(e, tr.e[f]); o.db = 10 * Math.log10(e + 1e-10); } return o; });
    // local tempo: a straight line through the neighbouring notes; the note itself is left out
    const pl = out.filter(x => x.at != null); pl.forEach((x, j) => { const w = []; for (let k = Math.max(0, j - 6); k <= Math.min(pl.length - 1, j + 6); k++) if (k !== j) w.push(pl[k]); if (w.length < 3) return; const f = line(w.map(q => q.beat), w.map(q => q.at)); if (f && f.b > .05) { x.late = x.at - (f.a + f.b * x.beat); x.bpm = 60 / f.b; } });
    // an exact octave is far more often a hearing error of the program than of the player: accept the note, but say so
    out.forEach(x => { if (x.state === 'wrong' && Math.abs(x.got - x.m) % 12 === 0) { x.state = 'right'; x.octave = true; } });
    const all = line(pl.map(x => x.beat), pl.map(x => x.at)); return { notes: out, extra: r.extra.map(x => ({ ...x, at: x.from * HOP / SR })), bpm: all && all.b > 0 ? 60 / all.b : 0 };
  }
  function line(x, y) { // robust line fit (median of slopes)
    const s = []; for (let i = 0; i < x.length; i++) for (let j = i + 1; j < x.length && j < i + 60; j++) if (Math.abs(x[j] - x[i]) > 1e-6) s.push((y[j] - y[i]) / (x[j] - x[i])); if (!s.length) return null; const med = a => { a.sort((p, q) => p - q); return a[a.length >> 1]; }; const b = med(s); return { b, a: med(x.map((v, i) => y[i] - b * v)) };
  }

  // ---------- following a player live ----------
  // Particle filter over (position in beats, tempo). feed() takes one pitch reading; position() is in beats.
  const FP = { n: 900, tempo: .06, pos: .1, hit: 1, miss: .06, gap: .35, on: 5, off: .5, lat: -.015, near: .045 };
  class Follower {
    constructor(score, bpm, P = {}) { this.s = score; this.P = { ...FP, ...P }; this.end = score.length ? Math.max(...score.map(x => x.t + x.d)) : 0; this.seed = 12345; this.reset(0, bpm); }
    r() { this.seed = (Math.imul(this.seed, 1103515245) + 12345) & 0x7fffffff; return this.seed / 0x7fffffff; }
    g() { return Math.sqrt(-2 * Math.log(this.r() + 1e-12)) * Math.cos(6.283185 * this.r()); }
    reset(i, bpm) { const n = this.P.n; this.from = i; this.base = 60 / bpm; this.x = new Float64Array(n); this.q = new Float64Array(n); this.w = new Float64Array(n).fill(1 / n); this.on = false; this.run = 0; this.slow = 0; this.t = 0; this.bad = 0; this.lm = 0; this.pos = null; this.spb = this.base; }
    index(b) { let a = 0, z = this.s.length - 1; while (a < z) { const m = (a + z + 1) >> 1; if (this.s[m].t <= b) a = m; else z = m - 1; } return a; }
    // time in seconds, midi pitch (0 = none), confidence 0..1, energy
    feed(time, m, c, e) {
      const P = this.P, n = P.n, s = this.s, clear = c > .75 && m > 0; this.peak = Math.max((this.peak || 0) * .9995, e); const loud = e > this.peak * 2e-4, rise = loud && e > this.slow * 1.8; this.slow = this.slow * .75 + e * .25; const jump = clear && this.lm && Math.abs(m - this.lm) > .6; if (clear) this.lm = this.lm && Math.abs(m - this.lm) < .6 ? this.lm * .7 + m * .3 : m; const attack = (rise || jump) && !this.wasA; this.wasA = rise || jump;
      if (!this.on) { const f = s[this.from]; if (clear && loud && f && Math.abs(m - f.m) < .6) { if (!this.run++) this.t1 = time; } else this.run = 0; if (this.run < 3) return; this.on = true; for (let i = 0; i < n; i++) { this.q[i] = this.base * Math.exp(this.g() * .12); this.x[i] = f.t + (time - this.t1 + P.lat) / this.q[i] + this.g() * .04; } this.t = time; return; }
      const dt = Math.max(0, time - this.t); this.t = time; const x = this.x, q = this.q, w = this.w, sd = Math.sqrt(dt); let sum = 0, best = 0;
      for (let i = 0; i < n; i++) {
        q[i] *= Math.exp(this.g() * P.tempo * sd); const lim = q[i] / this.base; if (lim > 1.9 || lim < .5) q[i] = this.base * clamp(lim, .5, 1.9); x[i] += dt / q[i] + this.g() * P.pos * sd;
        const b = x[i] - P.lat / q[i], k = this.index(b), a = s[k], z = s[k + 1], nr = P.near / q[i], inside = b < a.t + a.d * 1.02 + nr; let v;
        if (clear && loud) { let d = Math.abs(m - a.m) < .6; if (!d && z && z.t - b < nr) d = Math.abs(m - z.m) < .6; if (!d && k && b - a.t < nr * 1.6) d = Math.abs(m - s[k - 1].m) < .6; v = d ? (inside ? P.hit : .6) : Math.abs(((m - a.m) % 12 + 18) % 12 - 6) < .5 ? .35 : P.miss; } else if (!loud) v = inside && b < a.t + a.d * .7 ? P.gap : 1; else v = .6;
        if (attack) { const d = Math.min(Math.abs(b - a.t), z ? Math.abs(z.t - b) : 9); v *= d < nr * 1.3 ? P.on : P.off; }
        if (v > best) best = v; w[i] *= v ** .7; sum += w[i];
      }
      if (!(sum > 1e-300)) { w.fill(1 / n); sum = 1; } let ne = 0; for (let i = 0; i < n; i++) { w[i] /= sum; ne += w[i] * w[i]; }
      // the most likely region, then its mean
      const h = new Map(); for (let i = 0; i < n; i++) { const k = Math.round(x[i] * 2); h.set(k, (h.get(k) || 0) + w[i]); } let mk = 0, mv = -1; for (const [k] of h) { const v = (h.get(k - 1) || 0) + h.get(k) + (h.get(k + 1) || 0); if (v > mv) { mv = v; mk = k; } } let a = 0, b = 0, t = 0; for (let i = 0; i < n; i++) if (Math.abs(x[i] * 2 - mk) < 1.6) { a += w[i]; b += w[i] * x[i]; t += w[i] * q[i]; } this.pos = b / a; this.spb = t / a; this.sure = mv;
      const cur = s[this.index(this.pos - P.lat / this.spb)], fits = !clear || !loud || Math.abs(m - cur.m) < .6; this.bad = this.bad * .985 + (fits ? 0 : 1) * .015;
      const lost = this.bad > .45 && clear && loud; if (1 / ne < n * .4 || lost) { // resample; when lost, also try other places with this pitch
        const nx = new Float64Array(n), nq = new Float64Array(n); let u = this.r() / n, j = 0, acc = w[0]; for (let i = 0; i < n; i++) { while (acc < u && j < n - 1) acc += w[++j]; nx[i] = x[j]; nq[i] = q[j]; u += 1 / n; }
        if (lost) { const c2 = s.filter(z => Math.abs(z.m - m) < .6 && Math.abs(z.t - this.pos) < 12); if (c2.length) for (let i = 0; i < n * .3; i++) { const z = c2[Math.floor(this.r() * c2.length)], k = Math.floor(this.r() * n); nx[k] = z.t + this.r() * Math.min(z.d, 1); nq[k] = this.base * Math.exp(this.g() * .15); } this.bad = .2; }
        this.x = nx; this.q = nq; w.fill(1 / n);
      }
    }
    position(time) { return this.pos == null ? (this.on ? this.s[this.from].t : null) : this.pos + (time - this.t) / this.spb; }
  }

  // ---------- chords (guitar) ----------
  const QUAL = { maj: [0, 4, 7], min: [0, 3, 7], dom7: [0, 4, 7, 10], min7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] };
  function chroma(net, a, b) { const c = new Float64Array(12), bass = new Float64Array(12); for (let f = a; f < b; f++) for (let k = 0; k < 88; k++) { const v = net.N[f * 88 + k]; if (v > .15) { c[(k + LOW) % 12] += v; if (k + LOW < 53) bass[(k + LOW) % 12] += v; } } const m = Math.max(...c) || 1, q = Math.max(...bass) || 1; return { c: Array.from(c, x => x / m), bass: Array.from(bass, x => x / q), m }; }
  function scoreChord(ch, r, q) { const t = QUAL[q].map(x => (x + r) % 12); let s = 0; for (let i = 0; i < 12; i++) s += t.includes(i) ? Math.min(1, ch.c[i] * 4) / t.length : -ch.c[i] * .35; return s + ch.bass[r] * .08; }
  function chord(net, a, b, set = ['maj', 'min']) { const ch = chroma(net, a, b), l = []; for (const q of set) for (let r = 0; r < 12; r++) l.push({ r, q, s: scoreChord(ch, r, q) }); l.sort((x, y) => y.s - x.s); return { ...l[0], margin: l[0].s - l[1].s, ch, list: l }; }

  // Accept the expected chord only when it clearly explains the sound; otherwise say what was heard, or ask to repeat.
  // r: {c, bass, m, list}. want: {r, q}
  const CP = { near: .08, far: .28, miss: .03, extra: .5 };
  function verdict(r, want, P = CP) { const e = r.list.find(x => x.r === want.r && x.q === want.q), b = r.list[0], tones = QUAL[want.q].map(x => (x + want.r) % 12), missing = tones.filter(x => r.c[x] < P.miss), extra = r.c.map((v, i) => [v, i]).filter(([v, i]) => v > P.extra && !tones.includes(i)).map(x => x[1]); if (r.m < 3) return { s: 'quiet', missing, extra }; const third = tones[1], other = (want.r + (tones[1] === (want.r + 4) % 12 ? 3 : 4)) % 12, clash = r.c[other] > r.c[third]; if (e.s >= b.s - P.near && !missing.length && !extra.length && !clash) return { s: 'right', missing: [], extra: [] }; if (e.s >= b.s - P.far && !clash) return { s: 'unsure', missing, extra }; return { s: 'wrong', b, missing, extra }; }
  const api = { SR, HOP, FPS, WIN, LOW, PAR, resample, FFT, Yin, toMidi, track, network, salience, align, onsetTime, cents, report, line, Follower, chroma, chord, scoreChord, verdict, CP, QUAL };
  if (typeof module !== 'undefined') module.exports = api; else root.Listen = api;
})(typeof self !== 'undefined' ? self : this);
