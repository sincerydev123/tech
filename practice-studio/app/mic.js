'use strict';
// Microphone at 22 050 Hz, live pitch readings, recording, and the bridge to the analysis worker.
const Mic = (() => {
  let ctx, node, src, stream, yin, ring = new Float32Array(4096), rec = null, subs = new Set(), dev = '', opening = null, a4 = 440, last = { m: 0, c: 0, e: 0, t: 0 };
  const stop = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; if (src) src.disconnect(); src = null; };
  async function open(id) {
    if (id != null && id !== dev) { dev = id; stop(); } if (stream) return true; if (opening) return opening;
    return opening = (async () => { try {
      const c = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }; if (dev) c.deviceId = { exact: dev };
      stream = window.TESTMIC ? null : await navigator.mediaDevices.getUserMedia({ audio: c }).catch(e => { if (dev && e.name === 'OverconstrainedError') { dev = ''; delete c.deviceId; return navigator.mediaDevices.getUserMedia({ audio: c }); } throw e; });
      if (!ctx) { ctx = new AudioContext({ sampleRate: Listen.SR, latencyHint: 'interactive' }); await ctx.audioWorklet.addModule('tap.js'); node = new AudioWorkletNode(ctx, 'tap'); const mute = ctx.createGain(); mute.gain.value = 0; node.connect(mute).connect(ctx.destination); node.port.onmessage = m => block(m.data.b, m.data.t); yin = Listen.Yin(Listen.SR); }
      if (ctx.state === 'suspended') await ctx.resume(); if (stream) { src = ctx.createMediaStreamSource(stream); src.connect(node); stream.getTracks()[0].onended = () => { stop(); K.toast(K.t('mic.lost')); }; } return true;
    } catch (e) { stop(); if (['NotFoundError', 'NotAllowedError', 'NotReadableError'].includes(e.name)) { K.toast(K.t('mic.none'), 7000); return false; } throw e; } finally { opening = null; } })();
  }
  function block(b, t) { // 256 samples, about 12 ms
    ring.copyWithin(0, 256); ring.set(b, ring.length - 256); if (rec) rec.push(b); if (!subs.size) return;
    const r = yin(ring, ring.length - yin.length_ - 1), o = ctx.getOutputTimestamp ? ctx.getOutputTimestamp() : null, at = o && o.performanceTime ? o.performanceTime + (t - o.contextTime) * 1000 : performance.now();
    last = { m: r.f ? Listen.toMidi(r.f) - 12 * Math.log2(a4 / 440) : 0, f: r.f, c: r.c, e: r.e, t: performance.now() / 1000 - Math.min(.03, Math.max(0, (performance.now() - at) / 1000)) }; subs.forEach(f => f(last, b));
  }
  let w, n = 0; const wait = new Map();
  function job(msg, step) { if (!w) { w = new Worker('ai/worker.js'); w.onmessage = e => { const q = wait.get(e.data.id); if (!q) return; if (e.data.p != null) return q.step && q.step(e.data.p); wait.delete(e.data.id); e.data.error ? q.no(Error(e.data.error)) : q.ok(e.data.done); }; w.onerror = e => { wait.forEach(q => q.no(Error(e.message || 'worker'))); wait.clear(); w = null; }; } const id = ++n; return new Promise((ok, no) => { wait.set(id, { ok, no, step }); w.postMessage({ id, ...msg }); }); }
  return {
    open, close: stop, job, listen(f) { subs.add(f); return () => subs.delete(f); }, start() { rec = []; }, end() { const r = rec || []; rec = null; const x = new Float32Array(r.length * 256); r.forEach((b, i) => x.set(b, i * 256)); return x; }, tail(sec) { const k = Math.ceil(sec * Listen.SR / 256), r = (rec || []).slice(-k), x = new Float32Array(r.length * 256); r.forEach((b, i) => x.set(b, i * 256)); return x; },
    inject(x) { for (let i = 0; i + 256 <= x.length; i += 256) block(x.slice(i, i + 256), 0); }, feed: (b, t) => block(b, t), tune: v => { a4 = v; }, get a4() { return a4; }, get on() { return !!stream || !!window.TESTMIC; }, get recording() { return !!rec; }, get device() { return dev; }, get last() { return last; }, devices: async () => (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && !/^(default|communications)$/.test(d.deviceId))
  };
})();
