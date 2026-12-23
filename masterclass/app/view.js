'use strict';
// Shows one lesson item. The player element lives outside the page drawing, so that it is never interrupted.
pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
const View = (() => {
  const { esc, t } = K, url = (c, i) => `media://c/${c}/${i.file}.${i.ext}`, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), CMAP = { cMapUrl: 'lib/cmaps/', cMapPacked: true, standardFontDataUrl: 'lib/standard_fonts/' };
  const el = document.createElement('div'); el.className = 'vw'; el.innerHTML = '<div class="ct"></div><div class="wm" aria-hidden="true"></div><div class="sb1" hidden></div><div class="mi" hidden><video muted playsinline></video></div><div class="ov"><button data-v="play"></button><button data-v="back">−10</button><button data-v="fwd">+10</button><input type="range" min="0" max="1000" value="0"><span></span><button data-v="full">✕</button></div>';
  const ct = el.querySelector('.ct'), wm = el.querySelector('.wm'), sub = el.querySelector('.sb1'), mi = el.querySelector('.mi'), ov = el.querySelector('.ov');
  let cur = null, opt = {}, V = null, want = false, ab = [null, null], subs = true, vol = .8, rate = 1, wt = 0, wmi = null;
  const media = () => cur && /video|audio/.test(cur.i.kind);
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, q = String(s % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + q : m + ':' + q; };
  const emit = (n, d) => { if (opt[n]) opt[n](d); };

  // the name of the viewer moves over every picture, so that a photo of the screen shows who took it
  function mark() { if (!cur) return; wm.textContent = opt.name || ''; wm.style.left = 4 + Math.random() * 62 + '%'; wm.style.top = 6 + Math.random() * 74 + '%'; }

  // ---------- pictures: zoom, turn, move ----------
  const Img = { z: 1, r: 0, x: 0, y: 0, put() { const e = ct.querySelector('img'); if (e) e.style.transform = `translate(${this.x}px,${this.y}px) rotate(${this.r}deg) scale(${this.z})`; }, zoom(f) { const z = clamp(this.z * f, .25, 12), k = z / this.z; this.x *= k; this.y *= k; this.z = z; if (z <= 1) this.x = this.y = 0; this.put(); emit('change'); }, turn() { this.r = (this.r + 90) % 360; this.put(); }, fit() { Object.assign(this, { z: 1, r: 0, x: 0, y: 0 }); this.put(); emit('change'); } };

  // ---------- PDF: drawn as pictures, without a text layer that could be selected ----------
  const Pdf = {
    doc: null, z: 1, page: 1, n: 0, q: '', hits: [], hi: -1, seen: new Set(), sizes: [], alive: new Map(), run: 0,
    async open(c, i) {
      const u = url(c, i), run = ++this.run; Object.assign(this, { z: 1, page: 1, q: '', hits: [], hi: -1, seen: new Set(), sizes: [], alive: new Map() }); ct.innerHTML = '<div class="pg scroll"></div>'; const box = ct.firstChild;
      const doc = await pdfOpen(u, i.size); if (run !== this.run) return doc.destroy(); this.doc = doc; this.n = doc.numPages; for (let k = 1; k <= this.n; k++) { const e = document.createElement('div'); e.className = 'pp'; e.dataset.p = k; box.appendChild(e); } const f = await doc.getPage(1), v = f.getViewport({ scale: 1 }); this.sizes = Array(this.n + 1).fill([v.width, v.height]); this.layout();
      box.addEventListener('scroll', () => { cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(() => this.see()); }); this.see();
    },
    layout() { const box = ct.querySelector('.pg'); if (!box) return; const w = Math.max(200, box.clientWidth - 40); box.querySelectorAll('.pp').forEach(e => { const [a, b] = this.sizes[+e.dataset.p] || [600, 850], s = Math.min(w, 1000) / a * this.z; e.style.width = a * s + 'px'; e.style.height = b * s + 'px'; }); this.alive.forEach((v, k) => this.drop(k)); },
    drop(k) { const e = ct.querySelector(`.pp[data-p="${k}"]`), a = this.alive.get(k); if (a && a.task) a.task.cancel(); if (e) e.innerHTML = ''; this.alive.delete(k); },
    see() {
      const box = ct.querySelector('.pg'); if (!box || !this.doc || !box.clientHeight) return; const top = box.scrollTop, h = box.clientHeight, show = []; let mid = this.page;
      box.querySelectorAll('.pp').forEach(e => { const a = e.offsetTop, b = a + e.offsetHeight, k = +e.dataset.p; if (b > top - h * .5 && a < top + h * 1.5) show.push(k); if (a <= top + h * .45 && b > top + h * .45) mid = k; });
      [...this.alive.keys()].forEach(k => { if (!show.includes(k)) this.drop(k); }); show.forEach(k => { if (!this.alive.has(k)) this.draw(k).catch(e => { if (e.name !== 'RenderingCancelledException') K.fail(e); }); }); this.seen.add(mid); if (mid !== this.page) { this.page = mid; emit('page', mid); } emit('seen', this.seen.size / this.n);
    },
    async draw(k) {
      const a = { task: null }; this.alive.set(k, a); const run = this.run, p = await this.doc.getPage(k); if (run !== this.run || this.alive.get(k) !== a) return; const e = ct.querySelector(`.pp[data-p="${k}"]`), v1 = p.getViewport({ scale: 1 }), old = this.sizes[k]; if (!e) return; if (Math.abs(old[0] - v1.width) + Math.abs(old[1] - v1.height) > 1) { this.sizes[k] = [v1.width, v1.height]; const box = ct.querySelector('.pg'), s = Math.min(Math.max(200, box.clientWidth - 40), 1000) / v1.width * this.z; e.style.width = v1.width * s + 'px'; e.style.height = v1.height * s + 'px'; }
      const css = e.clientWidth / v1.width, px = Math.min(css * Math.min(2, devicePixelRatio || 1), Math.sqrt(16e6 / (v1.width * v1.height))), v = p.getViewport({ scale: px }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; a.task = p.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: v }); await a.task.promise; if (this.alive.get(k) !== a) return; e.innerHTML = ''; e.appendChild(c);
      if (this.q) { const vc = p.getViewport({ scale: css }), tc = await p.getTextContent(); for (const it of tc.items) { if (!it.str || !Find.hit(it.str, this.q)) continue; const m = pdfjsLib.Util.transform(vc.transform, it.transform), h = Math.hypot(m[2], m[3]), d = document.createElement('i'); d.style.cssText = `left:${m[4]}px;top:${m[5] - h}px;width:${it.width * css}px;height:${h * 1.15}px`; e.appendChild(d); } }
    },
    go(k, smooth) { k = clamp(k, 1, this.n); const e = ct.querySelector(`.pp[data-p="${k}"]`), box = ct.querySelector('.pg'); if (e) { box.scrollTo({ top: e.offsetTop - 10, behavior: smooth ? 'smooth' : 'auto' }); if (!smooth) this.see(); } },
    zoom(f) { const box = ct.querySelector('.pg'), at = box.scrollTop / box.scrollHeight; this.z = clamp(this.z * f, .3, 5); this.layout(); box.scrollTop = at * box.scrollHeight; this.see(); emit('change'); },
    async search(q) { this.q = q.trim(); this.hits = []; this.hi = -1; if (this.q) { const run = this.run; for (let k = 1; k <= this.n; k++) { const s = cur.i.text ? cur.i.text[k - 1] || '' : (await (await this.doc.getPage(k)).getTextContent()).items.map(x => x.str).join(' '); if (run !== this.run) return; if (Find.hit(s, this.q)) this.hits.push(k); } } this.alive.forEach((v, k) => this.drop(k)); if (this.hits.length) this.next(); else { this.see(); emit('change'); } },
    next() { if (!this.hits.length) return; this.hi = (this.hi + 1) % this.hits.length; this.go(this.hits[this.hi]); emit('change'); }
  };
  async function pdfOpen(u, size) { // reads only the parts of the file that are needed
    const get = (a, b) => fetch(u, { headers: { Range: `bytes=${a}-${b - 1}` } }).then(r => { if (!r.ok) throw Error('pdf ' + r.status); return r.arrayBuffer(); }).then(x => new Uint8Array(x)); const n = Math.min(size, 262144), first = await get(0, n);
    if (n === size) return pdfjsLib.getDocument({ data: first, isEvalSupported: false, ...CMAP }).promise; const tr = new pdfjsLib.PDFDataRangeTransport(size, first); tr.requestDataRange = (a, b) => get(a, b).then(d => tr.onDataRange(a, d), K.fail); return pdfjsLib.getDocument({ range: tr, length: size, rangeChunkSize: 262144, disableAutoFetch: true, isEvalSupported: false, ...CMAP }).promise;
  }
  // text of documents, collected once when the teacher adds them, for the search room
  async function textOf(c, i) {
    if (i.kind === 'pdf') { const d = await pdfOpen(url(c, i), i.size), out = []; let n = 0; for (let k = 1; k <= d.numPages; k++) { const p = await d.getPage(k), s = n < 4e5 ? (await p.getTextContent()).items.map(x => x.str).join(' ').replace(/\s+/g, ' ').trim() : ''; n += s.length; out.push(s); p.cleanup(); } const r = { text: out, pages: d.numPages }; await d.destroy(); return r; }
    if (i.kind === 'docx') { const z = await JSZip.loadAsync(await (await fetch(url(c, i))).arrayBuffer()), f = z.file('word/document.xml'); if (!f) throw Error('docx'); const x = new DOMParser().parseFromString(await f.async('string'), 'text/xml'); return { text: [[...x.getElementsByTagName('w:p')].map(p => [...p.getElementsByTagName('w:t')].map(q => q.textContent).join('')).filter(Boolean).join(' ').slice(0, 4e5)] }; }
    if (i.kind === 'image') { await new Promise((y, n) => { const e = new Image(); e.onload = y; e.onerror = () => n(Error('image')); e.src = url(c, i); }); return {}; }
    return new Promise((y, n) => { const v = document.createElement('video'); v.preload = 'auto'; v.muted = true; const end = (f, x) => { clearTimeout(w); v.removeAttribute('src'); v.load(); f(x); }, w = setTimeout(() => end(n, Error('video')), 20000); v.onloadeddata = () => { const pic = v.videoWidth > 0; if (i.kind === 'video' && !pic) return end(n, Error('video')); let d = v.duration; if (!isFinite(d)) { v.ondurationchange = () => { if (isFinite(v.duration)) end(y, { dur: v.duration }); }; v.currentTime = 1e7; return; } end(y, { dur: d }); }; v.onerror = () => end(n, Error('video')); v.src = url(c, i); });
  }

  // ---------- Word ----------
  const Doc = { z: 1, async open(c, i) { this.z = 1; ct.innerHTML = '<div class="pg wd scroll"></div>'; const box = ct.firstChild, b = await (await fetch(url(c, i))).arrayBuffer(); await docx.renderAsync(b, box, box, { inWrapper: true, useBase64URL: true, ignoreLastRenderedPageBreak: false }); box.querySelectorAll('a').forEach(a => a.removeAttribute('href')); box.addEventListener('scroll', () => emit('seen', Math.min(1, (box.scrollTop + box.clientHeight + 20) / box.scrollHeight))); this.fit(); emit('seen', Math.min(1, (box.clientHeight + 20) / box.scrollHeight)); }, fit() { const box = ct.querySelector('.wd'), w = box && box.querySelector('.docx-wrapper'); if (!w || !box.clientWidth) return; w.style.zoom = 1; const s = w.querySelector('section'); this.k = s ? Math.min(1.35, (box.clientWidth - 40) / (s.offsetWidth + 20)) : 1; w.style.zoom = this.k * this.z; }, zoom(f) { this.z = clamp(this.z * f, .3, 5); const w = ct.querySelector('.docx-wrapper'); if (w) w.style.zoom = this.k * this.z; emit('change'); } };

  // ---------- video and sound ----------
  function line(time) { const s = cur && cur.i.subs; if (!s || !(opt.draft || cur.i.subsok)) return null; let a = 0, b = s.length - 1; while (a <= b) { const m = a + b >> 1; if (s[m].b < time) a = m + 1; else if (s[m].a > time) b = m - 1; else return s[m]; } return null; }
  function tick() {
    if (!V || !cur) return; const T = V.currentTime; if (ab[0] != null && ab[1] != null && T >= ab[1] - .02 && !V.paused) V.currentTime = ab[0]; const l = subs ? line(T) : null; sub.hidden = !l; if (l && sub.textContent !== l.t) sub.textContent = l.t; emit('time', T);
    if (document.fullscreenElement === el) { ov.querySelector('input').value = T / (V.duration || 1) * 1000; ov.querySelector('span').textContent = fmt(T) + ' / ' + fmt(V.duration); ov.querySelector('button').textContent = V.paused ? '▶' : '❚❚'; }
  }
  function openMedia(c, i) {
    ct.innerHTML = i.kind === 'audio' ? '<div class="au"></div><video playsinline></video>' : '<video playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate"></video>'; V = ct.querySelector('video'); if (i.kind === 'audio') { V.style.display = 'none'; ct.querySelector('.au').innerHTML = K.sv(400, 560, `<g transform="translate(200 236) scale(.92)">${Art.cello()}</g>`, 'height:100%'); }
    V.preservesPitch = true; V.volume = vol; V.playbackRate = rate; const me = V; V.onloadedmetadata = () => { if (me !== V) return; V.playbackRate = rate; if (cur.at) V.currentTime = Math.min(cur.at, (V.duration || 1e9) - 1); emit('ready'); }; V.ontimeupdate = () => { if (me === V) tick(); }; V.onplay = V.onpause = () => { if (me !== V) return; tick(); emit('state', !V.paused); }; V.onended = () => { if (me !== V) return; want = false; if (ab[0] != null && ab[1] != null) { V.currentTime = ab[0]; P.play(); } else emit('end'); }; V.onerror = () => { if (me === V && V.error) emit('fail', V.error); }; V.src = url(c, i);
  }
  const P = {
    el, get item() { return cur && cur.i; }, get course() { return cur && cur.c; }, get v() { return V; }, get time() { return V ? V.currentTime : cur && cur.i.kind === 'pdf' ? Pdf.page : 0; }, get dur() { return V ? (isFinite(V.duration) ? V.duration : 0) || cur.i.dur || 0 : 0; }, get playing() { return !!V && !V.paused; }, ab, get subs() { return subs; }, get rate() { return rate; }, get vol() { return vol; }, Img, Pdf, Doc, fmt, textOf, url, media, line,
    async open(c, i, o = {}) { if (cur && cur.i.id === i.id && cur.c === c) { cur.i = i; Object.assign(opt, o); if (o.at != null) P.seek(o.at); mark(); return; } P.close(); cur = { c, i, at: o.at || 0 }; opt = o; mark(); wmi = setInterval(mark, 23000); el.dataset.kind = i.kind; if (/video|audio/.test(i.kind)) return openMedia(c, i); if (i.kind === 'image') { Img.fit(); ct.innerHTML = '<div class="im"><img draggable="false" alt=""></div>'; const g = ct.querySelector('img'); g.onerror = () => emit('fail'); g.onload = () => emit('ready'); g.src = url(c, i); return; } if (i.kind === 'pdf') { await Pdf.open(c, i); if (o.at) Pdf.go(o.at); emit('ready'); return; } await Doc.open(c, i); emit('ready'); },
    close() { if (V) { const v = V; V = null; v.pause(); v.removeAttribute('src'); v.load(); } want = false; if (Pdf.doc) { Pdf.run++; Pdf.doc.destroy(); Pdf.doc = null; } clearInterval(wmi); ct.innerHTML = ''; sub.hidden = true; ab[0] = ab[1] = null; cur = null; P.mirror(false); if (document.fullscreenElement === el) document.exitFullscreen(); },
    mount(host) { if (!host || el.parentNode === host) return; const top = ct.querySelector('.pg') ? ct.querySelector('.pg').scrollTop : 0; host.appendChild(el); const g = ct.querySelector('.pg'); if (g) g.scrollTop = top; if (V && want && V.paused) V.play().catch(() => {}); if (!mi.hidden) mi.firstChild.play().catch(() => {}); },
    play() { if (V) { want = true; return V.play().catch(e => { if (e.name !== 'AbortError') throw e; }); } }, pause() { want = false; if (V) V.pause(); }, toggle() { return P.playing ? P.pause() : P.play(); }, stop() { P.pause(); P.seek(0); },
    seek(s) { if (V) { V.currentTime = clamp(s, 0, P.dur || 1e9); if (V.readyState < 1) cur.at = s; tick(); } else if (cur && cur.i.kind === 'pdf') Pdf.go(s); }, by(d) { if (V) P.seek(V.currentTime + d); }, frame(d) { P.pause(); P.by(d / 25); },
    setRate(r) { rate = r; if (V) V.playbackRate = r; }, setVol(v) { vol = v; if (V) V.volume = v; }, setSubs(v) { subs = v; tick(); },
    loop(k, s) { ab[k] = s; if (ab[0] != null && ab[1] != null && ab[1] < ab[0] + .2) ab[1 - k] = null; }, zoom(f) { const k = cur && cur.i.kind; if (k === 'image') Img.zoom(f); else if (k === 'pdf') Pdf.zoom(f); else if (k === 'docx') Doc.zoom(f); }, get z() { const k = cur && cur.i.kind; return k === 'image' ? Img.z : k === 'pdf' ? Pdf.z : Doc.z; },
    full() { return document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen(); },
    async mirror(on) { const v = mi.firstChild; if (!on) { if (v.srcObject) v.srcObject.getTracks().forEach(x => x.stop()); v.srcObject = null; mi.hidden = true; el.classList.remove('two'); return; } const s = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } }); v.srcObject = s; mi.hidden = false; el.classList.add('two'); await v.play(); }, get mirrored() { return !mi.hidden; }
  };
  // mouse: wheel zoom, drag to move a picture, click on the video to play
  el.addEventListener('wheel', e => { const k = cur && cur.i.kind; if (k === 'image' || (e.ctrlKey && /pdf|docx/.test(k || ''))) { e.preventDefault(); P.zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15); } }, { passive: false });
  let drag = null; ct.addEventListener('pointerdown', e => { const k = cur && cur.i.kind, g = ct.querySelector('.pg'); if (k === 'image') drag = { x: e.clientX - Img.x, y: e.clientY - Img.y }; else if (g && e.target !== g) drag = { g, x: e.clientX + g.scrollLeft, y: e.clientY + g.scrollTop }; if (drag) ct.setPointerCapture(e.pointerId); }); ct.addEventListener('pointermove', e => { if (!drag) return; if (drag.g) { drag.g.scrollLeft = drag.x - e.clientX; drag.g.scrollTop = drag.y - e.clientY; } else { Img.x = e.clientX - drag.x; Img.y = e.clientY - drag.y; Img.put(); } }); for (const n of ['pointerup', 'pointercancel']) ct.addEventListener(n, () => drag = null);
  ct.addEventListener('click', e => { if (e.target.tagName === 'VIDEO') P.toggle(); }); ct.addEventListener('dblclick', () => { if (cur && cur.i.kind === 'image') Img.z > 1 ? Img.fit() : Img.zoom(2.5); else if (cur && cur.i.kind === 'video') P.full(); });
  ov.addEventListener('click', e => { const v = e.target.dataset.v; e.stopPropagation(); if (v === 'play') P.toggle(); if (v === 'back') P.by(-10); if (v === 'fwd') P.by(10); if (v === 'full') P.full(); }); ov.querySelector('input').addEventListener('input', e => { e.stopPropagation(); P.seek(e.target.value / 1000 * P.dur); }); document.addEventListener('fullscreenchange', () => { tick(); clearTimeout(P.rt); P.rt = setTimeout(() => P.resized(), 150); });
  P.resized = () => { if (cur && cur.i.kind === 'pdf' && Pdf.doc) { const k = Pdf.page; Pdf.layout(); Pdf.go(k); } if (cur && cur.i.kind === 'docx') Doc.fit(); }; addEventListener('resize', () => { clearTimeout(P.rt); P.rt = setTimeout(P.resized, 150); });
  for (const n of ['copy', 'cut', 'dragstart']) document.addEventListener(n, e => { if (n === 'dragstart' || !/INPUT|TEXTAREA/.test(e.target.tagName || '')) e.preventDefault(); });
  return P;
})();

// Search that understands word endings (English, Russian) and Chinese text without spaces
const Find = (() => {
  const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/, norm = s => String(s).toLowerCase().replace(/ё/g, 'е').normalize('NFKC');
  const terms = q => norm(q).split(/[^\p{L}\p{N}#♯♭]+/u).filter(Boolean).map(w => CJK.test(w) || w.length < 4 ? w : w.slice(0, Math.max(3, w.length - (w.length > 7 ? 3 : w.length > 5 ? 2 : 1))));
  const at = (s, w) => { if (CJK.test(w)) return s.indexOf(w); let i = -1; while ((i = s.indexOf(w, i + 1)) >= 0) if (!i || !/[\p{L}\p{N}]/u.test(s[i - 1])) return i; return -1; };
  const hit = (s, q) => { const n = norm(s), T = terms(q); return T.length > 0 && T.every(w => at(n, w) >= 0); };
  function snip(s, q) { const n = norm(s), T = terms(q), i = Math.max(0, Math.min(...T.map(w => at(n, w)).filter(x => x >= 0), n.length) - 40), cut = s.slice(i, i + 150), nc = norm(cut); let o = '', k = 0; const same = nc.length === cut.length; if (!same) return K.esc(cut); while (k < cut.length) { let best = null; for (const w of T) { const p = at(nc.slice(k), w); if (p >= 0 && (!best || p < best[0])) best = [p, w]; } if (!best) break; let e = k + best[0] + best[1].length; if (!CJK.test(best[1])) while (e < cut.length && /[\p{L}\p{N}]/u.test(cut[e])) e++; o += K.esc(cut.slice(k, k + best[0])) + '<mark>' + K.esc(cut.slice(k + best[0], e)) + '</mark>'; k = e; } return (i ? '… ' : '') + o + K.esc(cut.slice(k)) + (i + 150 < s.length ? ' …' : ''); }
  return { hit, snip, terms };
})();
