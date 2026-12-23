'use strict';
// Draws scores with VexFlow. Notes use the spelled form from theory.js.
const Notation = (() => {
  const VF = Vex.Flow, DUR = { '0.25': '16', '0.5': '8', '0.75': '8d', '1': 'q', '1.5': 'qd', '2': 'h', '3': 'hd', '4': 'w' };
  const keyName = (tonic, mode) => Theory.plain(tonic) + (mode === 'minor' ? 'm' : '');
  const ctxFor = (el, w, h) => { el.innerHTML = ''; const r = new VF.Renderer(el, VF.Renderer.Backends.SVG); r.resize(w, h); const s = el.querySelector('svg'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.removeAttribute('width'); s.removeAttribute('height'); s.style.cssText = 'width:100%;height:100%'; return r.getContext(); };
  const accFor = key => new VF.KeyManager(key);
  const mark = (sn, notes, km) => notes.forEach((n, i) => { const want = n.a > 0 ? '#'.repeat(n.a) : n.a < 0 ? 'b'.repeat(-n.a) : 'n', letter = 'cdefgab'[n.s], cur = km.scaleMap[letter].slice(1) || 'n'; if (cur !== want) { sn.addModifier(new VF.Accidental(want), i); km.scaleMap[letter] = letter + (want === 'n' ? 'n' : want); } });
  const paint = (sn, c) => { if (c) sn.setStyle({ fillStyle: c, strokeStyle: c }); };

  // a row of chords (or single notes). opt: {grand, clef, key, labels, colors, width, seq}
  function chords(el, list, o) {
    const n = list.length, w = o.width || Math.max(330, 130 + n * (o.gap || 74)), h = o.grand ? 250 : 150, c = ctxFor(el, w, h), key = o.key || 'C', y1 = o.grand ? 8 : 18;
    const mk = (clef, y) => new VF.Stave(8, y, w - 16).addClef(clef).addKeySignature(key).setContext(c), top = mk(o.grand ? 'treble' : o.clef || 'treble', y1), low = o.grand ? mk('bass', 100) : null;
    if (low) { const x = Math.max(top.getNoteStartX(), low.getNoteStartX()); top.setNoteStartX(x); low.setNoteStartX(x); }
    top.draw(); if (low) { low.draw(); for (const t of ['BRACE', 'SINGLE_LEFT', 'SINGLE_RIGHT']) new VF.StaveConnector(top, low).setType(VF.StaveConnector.type[t]).setContext(c).draw(); }
    const voice = (clef, take) => { const v = new VF.Voice({ num_beats: 4 * n, beat_value: 4 }).setStrict(false); v.addTickables(list.map((ch, i) => { const ns = take(ch), km = accFor(key); if (!ns.length) return new VF.GhostNote({ duration: 'w' }); const sn = new VF.StaveNote({ clef, keys: ns.map(Theory.vex), duration: 'w' }); mark(sn, ns, km); paint(sn, o.colors && o.colors[i]); if (o.labels && o.labels[i] != null && (clef === 'bass' || !o.grand)) sn.addModifier(new VF.Annotation(o.labels[i]).setVerticalJustification(VF.Annotation.VerticalJustify.BOTTOM).setFont('Golos Text', o.fs || 13, 'bold')); return sn; })); return v; };
    const vs = o.grand ? [voice('treble', x => x.slice(2)), voice('bass', x => x.slice(0, 2))] : [voice(o.clef || 'treble', x => x)], f = new VF.Formatter(); vs.forEach(v => f.joinVoices([v])); f.format(vs, w - top.getNoteStartX() - 40);
    vs[0].draw(c, top); if (low) vs[1].draw(c, low);
  }

  // a melody in 4/4. notes: [{n,t,d}], unwritten beats are shown as rests. Returns the geometry for clicks.
  function melody(el, o) {
    const bars = o.bars, w = o.width || 180 + bars * 210, h = 150, c = ctxFor(el, w, h), key = keyName(o.tonic, o.mode), first = 90 + Math.abs(Theory.fifths(o.tonic, o.mode)) * 11, bw = (w - 16 - first) / bars, km0 = key; let x = 8, geo = null;
    for (let b = 0; b < bars; b++) {
      const st = new VF.Stave(x, 18, b ? bw : bw + first); if (!b) { st.addClef(o.clef).addKeySignature(key).addTimeSignature('4/4'); geo = { y: st.getYForLine(0), gap: st.getYForLine(1) - st.getYForLine(0), w, h }; } if (b === bars - 1) st.setEndBarType(VF.Barline.type.END); st.setContext(c).draw();
      const km = accFor(km0), ns = o.notes.filter(q => q.t >= b * 4 - 1e-6 && q.t < b * 4 + 4 - 1e-6), tick = []; let at = b * 4; const rest = to => { while (to - at > 1e-6) { const lim = Math.min(to - at, 4), d = [4, 2, 1, .5, .25].find(v => v <= lim + 1e-6 && Math.abs((at % 4) / v % 1) < 1e-6) || .25; const rn = new VF.StaveNote({ clef: o.clef, keys: [o.clef === 'bass' ? 'd/3' : 'b/4'], duration: DUR[d] + 'r' }); if (o.ghost) paint(rn, '#1c120c40'); tick.push(rn); at += d; } };
      ns.forEach(q => { rest(q.t); const dot = DUR[q.d].endsWith('d'), sn = new VF.StaveNote({ clef: o.clef, keys: [Theory.vex(q.n)], duration: DUR[q.d], auto_stem: true }); if (dot) VF.Dot.buildAndAttach([sn], { all: true }); mark(sn, [q.n], km); paint(sn, q.c); tick.push(sn); at = q.t + q.d; }); rest(b * 4 + 4);
      const beams = VF.Beam.generateBeams(tick.filter(q => !q.isRest || !q.isRest()), { groups: [new VF.Fraction(1, 4)], maintain_stem_directions: false }); const v = new VF.Voice({ num_beats: 4, beat_value: 4 }).setStrict(false).addTickables(tick); new VF.Formatter().joinVoices([v]).format([v], bw - 34); v.draw(c, st); beams.forEach(q => q.setContext(c).draw()); x += b ? bw : bw + first;
    }
    return geo;
  }
  // which staff position (scale step) was clicked
  const stepAt = (svg, ev, geo, clef) => { const r = svg.getBoundingClientRect(), k = Math.min(r.width / geo.w, r.height / geo.h), y = (ev.clientY - r.top - (r.height - geo.h * k) / 2) / k; return (clef === 'bass' ? 5 + 7 * 3 : 3 + 7 * 5) - Math.round((y - geo.y) / (geo.gap / 2)); };
  return { chords, melody, stepAt, keyName };
})();
