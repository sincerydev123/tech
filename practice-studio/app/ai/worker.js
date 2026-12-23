'use strict';
// Background analysis, so that the window never freezes.
importScripts('ort.wasm.min.js', '../listen.js');
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = 'app://local/ai/';
let model; const get = () => model || (model = fetch('app://local/ai/nmp.onnx').then(r => r.arrayBuffer()).then(b => ort.InferenceSession.create(new Uint8Array(b), { executionProviders: ['wasm'] })));
const run = async b => { const s = await get(), o = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', b, [1, Listen.WIN, 1]) }); return { note: o['StatefulPartitionedCall:1'].data, onset: o['StatefulPartitionedCall:2'].data }; };
onmessage = async e => {
  const { id, job, x, sr, score, a4, set } = e.data; try {
    if (job === 'warm') { await run(new Float32Array(Listen.WIN)); return postMessage({ id, done: true }); }
    const y = Listen.resample(x, sr);
    if (job === 'take') { const tr = Listen.track(y, a4), net = await Listen.network(y, run, p => postMessage({ id, p })); return postMessage({ id, done: Listen.report(score, net, tr) }); }
    if (job === 'chord') { const net = await Listen.network(y, run), r = Listen.chord(net, 0, net.n, set); return postMessage({ id, done: { r: r.r, q: r.q, s: r.s, list: r.list, c: r.ch.c, bass: r.ch.bass, m: r.ch.m } }); }
  } catch (err) { postMessage({ id, error: String((err && err.stack) || err) }); }
};
