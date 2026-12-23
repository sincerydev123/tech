'use strict';
// Sampled instruments. Notes are cached after first use; missing pitches are made from the nearest sample.
const Sound = (() => {
  let ctx, out, comp, idx, a4 = 440; const buf = {}, live = new Set();
  const GAIN = { violin: .75, cello: .95, flute: .8, clarinet: .8, french_horn: .8, harpsichord: .8, string_ensemble_1: .7, choir_aahs: .8, acoustic_guitar_nylon: 1.1 };
  const boot = () => {
    if (!ctx) { ctx = new AudioContext({ latencyHint: 'interactive' }); out = ctx.createGain(); comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 6; out.connect(comp).connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume(); return ctx;
  };
  const near = (inst, m) => idx[inst].reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a);
  // mp3 files start with a little silence; find the real start so that rhythm is exact
  const trim = b => { const d = b.getChannelData(0); let pk = 0; for (let i = 0; i < Math.min(d.length, b.sampleRate); i++) pk = Math.max(pk, Math.abs(d[i])); let s = 0; while (s < d.length && Math.abs(d[s]) < pk * .02) s++; b.t0 = Math.max(0, s / b.sampleRate - .002); return b; };
  const sample = (inst, k) => { const id = inst + '/' + k; return buf[id] || (buf[id] = fetch('sounds/' + id + '.mp3').then(r => { if (!r.ok) throw Error('sound ' + id); return r.arrayBuffer(); }).then(b => boot().decodeAudioData(b)).then(trim)); };
  async function init() { idx = await (await fetch('sounds/index.json')).json(); boot(); }
  // notes: [{m: midi, may be fractional; t: start in s; d: length in s; v: 0..1; inst; pan}]
  async function play(notes, delay = .06, fx) {
    const c = boot(), need = await Promise.all(notes.map(n => { const k = near(n.inst || 'piano', n.m); return sample(n.inst || 'piano', k).then(b => [b, k]); }));
    const t0 = c.currentTime + delay, h = { t0, end: 0, nodes: [], stopped: false, fx };
    notes.forEach((n, i) => {
      const [b, k] = need[i], s = c.createBufferSource(), g = c.createGain(), t = t0 + n.t, v = (n.v == null ? .7 : n.v) * (GAIN[n.inst] || 1), rel = !n.inst || n.inst === 'piano' ? .25 : .12;
      s.buffer = b; s.playbackRate.value = 2 ** ((n.m - k) / 12) * a4 / 440; g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + n.d); g.gain.linearRampToValueAtTime(0, t + n.d + rel);
      s.connect(g); let o = g; if (n.pan) { const p = c.createStereoPanner(); p.pan.value = n.pan; g.connect(p); o = p; } o.connect(n.bus || out);
      s.start(t, b.t0); s.stop(t + n.d + rel + .02); h.nodes.push([s, g]); h.end = Math.max(h.end, n.t + n.d);
    });
    h.now = () => c.currentTime - t0;
    h.stop = () => { if (h.stopped) return; h.stopped = true; const t = c.currentTime; h.nodes.forEach(([s, g]) => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .03); try { s.stop(t + .2); } catch (e) { /* already ended */ } }); live.delete(h); if (h.fin) h.fin(); };
    live.add(h); h.done = new Promise(r => { h.fin = r; setTimeout(r, (h.end + delay) * 1000 + 60); }).then(() => live.delete(h)); return h;
  }
  const click = (t, strong, bus) => { const c = boot(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = strong ? 1760 : 1174; g.gain.setValueAtTime(strong ? .4 : .25, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.connect(g).connect(bus || out); o.start(t); o.stop(t + .06); return o; };
  return {
    init, play, click, preload: (inst, ms) => Promise.all([...new Set(ms.map(m => near(inst, m)))].map(k => sample(inst, k))),
    stopAll: () => [...live].forEach(h => h.stop()), volume: v => { boot(); out.gain.value = (v / 100) ** 1.5 * 1.4; }, tune: v => { a4 = v; },
    get a4() { return a4; }, get busy() { return [...live].some(h => !h.fx); }, get ctx() { return boot(); }, get out() { boot(); return out; }
  };
})();
