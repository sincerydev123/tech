'use strict';
// Program shell: languages, settings, profiles, navigation keyboard, dialogs.
const K = (() => {
  const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let M = 'piano', anim = null, adir = 1, motion = n => { anim = { n, at: performance.now() }; }, langs = [], L = {}, EN = {}, app, rooms = [], room = 0, dlg = null, ts, opt = {};
  const S = { lang: '', look: 'c', calm: false, volume: 80, a4: 440, fx: true, fxVol: 60, music: false, musicVol: 35, langStamp: '', profile: '', profiles: [] };
  // text with {placeholders}; a missing translation falls back to English, then to the key itself
  const t = (k, v) => { let s = L[k] || EN[k] || k; if (v) for (const n in v) s = s.split('{' + n + '}').join(v[n]); return s; };
  const tx = (k, v) => L[k] || EN[k] ? t(k, v) : ''; // '' when the text does not exist
  const SUN = 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v2.500M12 20.500V23M1 12h2.500M20.500 12H23M4.200 4.200l1.800 1.800M18 18l1.800 1.800M4.200 19.800L6 18M18 6l1.800-1.800', MOON = 'M20.500 14.500A9 9 0 0 1 9.500 3.500a9 9 0 1 0 11 11zM16 3.500l.6 1.600 1.600.6-1.600.6-.6 1.600-.6-1.600-1.600-.6 1.600-.6z';
  const saveS = () => host.call('save', 'settings', S);
  const sw = (act, on, label) => `<button class="sw ${on ? 'on' : ''}" data-act="${act}" role="switch" aria-checked="${!!on}"><u></u><span>${esc(label)}</span></button>`;
  const guid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const sv = (w, h, s, st = '', x = '') => `<svg viewBox="0 0 ${w} ${h}" style="${st}" ${x}>${s}</svg>`;
  const icon = (d, st = '') => sv(24, 24, `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>`, st);
  const str = (v, marks = []) => `<div class="st">${marks.map(m => `<s style="left:${m}%"></s>`).join('')}<i style="width:${v}%"></i><em style="left:${v}%"></em></div>`;
  // a string with a bead you can drag; the room's input[id] handler receives the value
  const slide = (id, v, min, max, step, label, marks = []) => { const p = (v - min) / (max - min) * 100; return `<div class="st">${marks.map(m => `<s style="left:${(m - min) / (max - min) * 100}%"></s>`).join('')}<i style="width:${p}%"></i><em style="left:${p}%"></em><input type="range" id="${id}" data-in="${id}" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${esc(label)}"></div>`; };
  // rotary knob: drag up or right to raise, mouse wheel, the − and + buttons, arrow keys when it has the focus, double-click for the start value
  const knob = (id, v, min, max, step, label, show, def) => `<div class="kn" data-def="${def == null ? '' : def}"><u data-in="${id}" tabindex="0" role="slider" aria-label="${esc(label)}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${v}" style="--a:${-135 + 270 * (v - min) / (max - min)}deg"></u><span class="kr"><button type="button" class="kq" data-kstep="${id}" data-v="-1" data-tk="tip.knob.down" aria-label="−">−</button><b data-kv="${id}">${show}</b><button type="button" class="kq" data-kstep="${id}" data-v="1" data-tk="tip.knob.up" aria-label="+">+</button></span><span class="mu">${esc(label)}</span><input type="range" id="${id}" data-in="${id}" min="${min}" max="${max}" step="${step}" value="${v}" tabindex="-1" aria-hidden="true" style="display:none"></div>`;
  function knobSet(id, v) { // moves a knob to a value and tells the room, like a moved slider
    const i = document.getElementById(id); if (!i) return; const min = +i.min, max = +i.max, st = +i.step || 1;
    v = Math.max(min, Math.min(max, Math.round((v - min) / st) * st + min)); v = +v.toFixed(6); if (+i.value === v) return; i.value = v; i.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const knobStep = (id, n) => { const i = document.getElementById(id); if (i) knobSet(id, +i.value + n * (+i.step || 1)); };
  const setSlide = (id, v) => { const i = document.getElementById(id); if (!i) return; i.value = v; const p = (v - i.min) / (i.max - i.min) * 100, b = i.parentElement; b.querySelector('i').style.width = b.querySelector('em').style.left = p + '%'; };
  const play = (act, on, label, cls = '') => `<button class="ply ${cls}" data-act="${act}" id="b-${act}" aria-label="${esc(label)}" title="${esc(label)}">${sv(24, 24, on ? '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>' : '<path d="M7 3l14 9-14 9z"/>')}</button>`;
  const btn = (act, label, o = {}) => `<button class="${o.cls || 'bn'} ${o.on ? 'on' : ''}" data-act="${act}" ${o.v != null ? `data-v="${esc(o.v)}"` : ''} ${o.on != null ? `aria-pressed="${!!o.on}"` : ''} ${o.off ? 'disabled' : ''} ${o.st ? `style="${o.st}"` : ''} ${o.title ? `title="${esc(o.title)}"` : ''}>${esc(label)}</button>`;
  const seg = (act, list, cur) => `<div class="r wrap" style="gap:.4em">${list.map(([v, n]) => btn(act, n, { cls: 'b2', v, on: String(v) === String(cur) })).join('')}</div>`;
  const RANK = [0, 200, 600, 1300, 2500, 4500, 8000, 13000];
  const rank = p => { let i = 0; while (i < RANK.length - 1 && p >= RANK[i + 1]) i++; return i; };
  const prof = () => S.profiles.find(p => p.id === S.profile);

  function draw() {
    const f = document.activeElement, fid = f && f.id, sc = {}; app.querySelectorAll('[data-keep]').forEach(e => sc[e.dataset.keep] = e.scrollTop);
    app.className = 'app ' + S.look + (S.calm ? ' calm' : '') + (anim && performance.now() - anim.at < 900 ? ' an-' + anim.n : ''); app.style.setProperty('--dir', adir); app.style.setProperty('--el', anim ? Math.round(anim.at - performance.now()) + 'ms' : '0ms'); document.documentElement.lang = S.lang; title(); Dream.look(); // an-room, an-dlg, an-look: a page drawn again during the motion goes on from where it was (--el)
    const R = rooms[room], n = rooms.length, p = prof(), pts = opt.points ? opt.points() : null;
    const ready = opt.noProfiles || !opt.store || !!p;
    const blacks = [1, 2, 4, 5, 6].filter(i => i < n), mu = S.music && Fx.list.length, other = S.look === 'g' ? 'set.classic' : 'set.modern';
    app.innerHTML = Art.DEFS + `<div class="tp"><span class="lg" data-tk="tip.logo">${esc(t('app.name'))}</span><span class="rm">${esc(t(R.title))}</span><span class="f"></span>${opt.top ? opt.top() : ''}${pts != null ? `<span class="pl g-o" data-tk="tip.points"><b class="a2">${esc(t('rank.' + rank(pts)))}</b> ${pts} ${esc(t('points'))}</span>` : ''}${p ? `<button class="pl" data-k="profiles">${esc(p.name)}</button>` : ''}<button class="pl sq lk" data-t="look" aria-label="${esc(t('set.look') + ': ' + t(other))}" data-tip="${esc(t('tip.t.look', { x: t(S.look === 'g' ? 'set.modern' : 'set.classic'), y: t(other) }))}">${icon(S.look === 'g' ? MOON : SUN)}</button><button class="pl sq ${mu ? '' : 'off'}" data-t="music" aria-pressed="${!!S.music}" data-tip="${esc(Fx.list.length ? t('tip.t.music', { x: t(S.music ? 'on' : 'off') }) : t('tip.t.musicnone'))}" aria-label="${esc(t('set.music'))}">${icon('M9 18a3 2.300 0 1 1-6 0 3 2.300 0 0 1 6 0zM9 18V5l11-2v13M20 16a3 2.300 0 1 1-6 0 3 2.300 0 0 1 6 0z' + (mu ? '' : 'M3 3l18 18'))}</button><button class="pl sq ${S.fx ? '' : 'off'}" data-t="fx" aria-pressed="${!!S.fx}" data-tip="${esc(t('tip.t.fx', { x: t(S.fx ? 'on' : 'off') }))}" aria-label="${esc(t('set.fx'))}">${icon('M4 9h4l5-4v14l-5-4H4z' + (S.fx ? 'M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11' : 'M16 9l5 6M21 9l-5 6'))}</button><button class="pl" data-k="settings">${esc(t('settings'))}</button><button class="pl" data-k="help">${esc(t('help'))}</button></div>
<main class="mn">${ready ? R.view() : ''}</main><nav class="kb ${M}" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${M === 'harp' ? '<b class="neck"></b>' : ''}${rooms.map((r, i) => `<button data-go="${i}" class="${i === room ? 'on' : ''}" ${i === room ? 'aria-current="page"' : ''}>${M === 'harp' ? '<s></s>' + icon(r.icon) : M === 'organ' ? `<b class="stop">${icon(r.icon)}</b>` : icon(r.icon)}<span>${esc(t(r.title))}</span></button>`).join('')}${M === 'piano' ? blacks.map(i => `<i style="left:calc(.8em + (100% - 1.6em)*${i}/${n})"></i>`).join('') : ''}</nav>${dlg ? `<div class="dlg ${dlg.wide ? 'wide' : ''}" role="dialog" aria-modal="true"><div class="p">${dlg.view()}</div></div>` : ''}`;
    for (const k in sc) { const e = app.querySelector(`[data-keep="${k}"]`); if (e) e.scrollTop = sc[k]; }
    if (fid) { const e = document.getElementById(fid); if (e) e.focus({ preventScroll: true }); }
    if (ready && R.after) R.after(); if (dlg && dlg.after) dlg.after();
  }
  function go(i, quiet) {
    if (typeof i === 'string') i = rooms.findIndex(r => r.id === i); if (i < 0 || i >= rooms.length) return;
    const o = rooms[room]; if (i !== room && o.leave) o.leave(); if (i !== room) { motion('room'); adir = i > room ? 1 : -1; } room = i; if (!quiet && S.fx) { if (opt.key) opt.key(i); else Fx.play({ harp: 'pluck', organ: 'pipe' }[M] || 'note', [60, 62, 64, 65, 67, 69, 71, 72][i % 8]); } // the instrument of the room menu sounds
    if (rooms[i].enter) rooms[i].enter(); draw();
  }
  // another set of rooms, for example after signing in
  function setRooms(list, id) { const o = rooms[room]; if (o && o.leave) o.leave(); rooms = list; room = Math.max(0, list.findIndex(r => r.id === id)); dlg = null; const m = $('.ts'); if (m) m.hidden = true; if (rooms[room].enter) rooms[room].enter(); draw(); }
  const PAGE = ['back', 'fwd', 'page', 'chap', 'pg']; // buttons that turn a page
  function toast(m, ms = 3200) {
    clearTimeout(ts); let e = $('.ts'); if (!e) { e = document.createElement('div'); e.className = 'ts'; e.setAttribute('role', 'status'); e.style.font = '400 min(1.2vw,1.9vh)/1.4 "Golos Text","Microsoft YaHei",sans-serif'; document.body.appendChild(e); }
    e.textContent = m; e.hidden = false; ts = setTimeout(() => e.hidden = true, ms);
  }
  function open(d) { if (!dlg) { Fx.play('open'); motion('dlg'); } dlg = d; draw(); const f = app.querySelector('.dlg input:not([type=range]),.dlg select,.dlg button'); if (f) f.focus(); }
  function close() { if (dlg && dlg.locked) return; const d = dlg; dlg = null; if (d) Fx.play('close'); draw(); if (d && d.closed) d.closed(); }
  // ---------- dreamy light over the window: floating motes (notes over the harp), a slow sweep of light, sparks where you click, stars for a right answer ----------
  const Dream = (() => {
    let el = null, last = [innerWidth / 2, innerHeight / 2]; const rnd = (a, b) => a + Math.random() * (b - a), still = () => S.calm;
    function init() {
      if (el) return; el = document.createElement('div'); el.className = 'amb'; el.setAttribute('aria-hidden', 'true'); let h = '<i class="aura"></i><i class="sweep"></i>';
      for (let k = 0; k < 22; k++) h += `<i class="mote${k % 5 === 0 ? ' big' : ''}" style="left:${rnd(0, 100).toFixed(1)}%;top:${rnd(20, 105).toFixed(1)}%;--s:${rnd(.6, 1.4).toFixed(2)};--d:${rnd(12, 28).toFixed(1)}s;--w:${rnd(2, 5).toFixed(1)}s;--x:${rnd(-7, 7).toFixed(1)}em;animation-delay:-${rnd(0, 28).toFixed(1)}s,-${rnd(0, 5).toFixed(1)}s"${M === 'harp' && k % 3 === 0 ? ` data-g="${k % 2 ? '♪' : '♫'}"` : ''}></i>`;
      el.innerHTML = h; document.body.appendChild(el);
      addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; const b = e.target.closest && e.target.closest('button,[data-act],[data-go],.kn u'); if (b && !b.disabled) burst(e.clientX, e.clientY, 9, 'spark'); }, true);
      addEventListener('cheer', e => burst(last[0], last[1], e.detail === 'done' ? 24 : 14, 'star'));
    }
    function burst(x, y, n, kind) {
      if (!el || still()) return; const f = document.createDocumentFragment(), add = (cls, css) => { const s = document.createElement('i'); s.className = cls; s.style.cssText = css; const end = () => s.remove(); s.addEventListener('animationend', end); setTimeout(end, 2000); f.appendChild(s); };
      for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + rnd(-.3, .3), r = kind === 'star' ? rnd(4, 9) : rnd(1.6, 3.6); add(kind, `left:${x}px;top:${y}px;--tx:${(Math.cos(a) * r).toFixed(2)}em;--ty:${(Math.sin(a) * r).toFixed(2)}em`); }
      add('ring ' + kind, `left:${x}px;top:${y}px`); el.appendChild(f);
    }
    const look = () => { if (el) el.className = 'amb ' + S.look + ' ' + M + (S.calm ? ' calm' : ''); };
    return { init, look, burst };
  })();
  // a yes/no question; answers true or false
  const ask = (title, text, yes, no) => new Promise(done => { let ans = false; open({ view: () => `<h2>${esc(title)}</h2><p style="margin-bottom:1.2em">${esc(text)}</p><div class="r" style="justify-content:flex-end">${btn('no', no || t('cancel'), { cls: 'b2' })}${btn('yes', yes)}</div>`, on: { yes() { ans = true; close(); }, no: close }, closed: () => done(ans) }); });

  const settings = {
    wide: true, tip: 'set', view: () => { const cur = langs.find(l => l.id === S.lang); return `<h2>${esc(t('settings'))}</h2><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.2em 2.2em">
<div class="col" style="gap:1.2em"><div><h4>${esc(t('set.language'))}</h4>${seg('lang', langs.map(l => [l.id, l.name]), S.lang)}<p class="mu" style="margin:.6em 0">${esc(t('set.langhint'))}</p><div class="r wrap" style="gap:.5em">${btn('langsave', t('set.langsave'), { cls: 'b2' })}${btn('langadd', t('set.langadd'), { cls: 'b2' })}${cur && cur.own ? btn('langdrop', t('set.langdrop'), { cls: 'b2' }) : ''}</div></div>
<div><h4>${esc(t('set.look'))}</h4>${seg('look', [['c', t('set.classic')], ['g', t('set.modern')]], S.look)}<div style="margin-top:.8em">${sw('calm', S.calm, t('set.calm'))}</div><p class="mu" style="margin-top:.4em">${esc(t('set.calmhint'))}</p></div>
${opt.a4 ? `<div><h4>${esc(t('set.a4'))}: <span id="va">${S.a4}</span> Hz</h4>${slide('a4', S.a4, 415, 446, 1, t('set.a4'), [415, 430, 440, 442])}</div>` : ''}${opt.settings ? opt.settings() : ''}</div>
<div class="col" style="gap:1.2em"><div><h4>${esc(t(opt.volname || 'set.volume'))}: <span id="vv">${S.volume}</span>%</h4>${slide('volume', S.volume, 0, 100, 1, t('set.volume'))}</div>
<div><div class="r sb"><h4 style="margin:0">${sw('fx', S.fx, t('set.fx'))}</h4><span class="mu"><span id="vf">${S.fxVol}</span>%</span></div>${slide('fxVol', S.fxVol, 0, 100, 1, t('set.fx'))}<p class="mu">${esc(t('set.fxhint'))}</p></div>
<div><div class="r sb"><h4 style="margin:0">${sw('music', S.music, t('set.music'))}</h4><span class="mu"><span id="vm">${S.musicVol}</span>%</span></div>${slide('musicVol', S.musicVol, 0, 100, 1, t('set.music'))}
${Fx.list.length ? `<div class="scroll" data-keep="tunes" style="max-height:9.5em;padding-right:.4em">${Fx.list.map(m => `<div class="r" style="gap:.4em;padding:.15em 0"><button class="f cut" data-act="tune" data-v="${m.id}" title="${esc(m.name)}" style="padding:.3em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><span class="${Fx.now === m.id ? 'ac' : ''}">${Fx.now === m.id ? '♪ ' : ''}${esc(m.name)}</span></button>${btn('tunedrop', '×', { cls: 'b2', v: m.id, title: t('delete'), st: 'min-height:1.9em;padding:.1em .6em' })}</div>`).join('')}</div>` : `<p class="mu">${esc(t('set.musicnone'))}</p>`}<div style="margin-top:.6em">${btn('tuneadd', t('set.musicadd'), { cls: 'b2' })}</div><p class="mu" style="margin-top:.4em">${esc(t('set.musichint'))}</p></div></div></div>
<div class="r sb" style="margin-top:1.2em"><span class="mu">${esc(t('app.name'))} ${esc(opt.version || '')}. ${esc(t('set.local'))}</span>${btn('close', t('done'))}</div>`; },
    on: {
      lang(v) { setLang(v); saveS(); draw(); }, look(v) { if (S.look !== v) motion('look'); S.look = v; saveS(); draw(); }, calm() { S.calm = !S.calm; saveS(); draw(); }, fx() { S.fx = !S.fx; saveS(); draw(); Fx.play('tap'); }, music() { S.music = !S.music; saveS(); draw(); },
      async langsave(x, e, test) { const f = await host.call('languages:pattern', S.lang, test); if (f) toast(t('saved', { f }), 6000); }, langadd: (x, e, test) => addLang(test), async langdrop() { await host.call('languages:drop', S.lang); S.lang = ''; await loadLangs(); setLang('en'); saveS(); draw(); },
      async tuneadd(x, e, test) { const r = await Fx.add(t('set.musicadd'), test); if (!r) return; if (r.n) { S.music = true; saveS(); } draw(); toast(r.bad.length ? t('set.musicbad', { x: r.bad.join(', ') }) : t('set.musicok', { n: r.n }), 6000); }, async tunedrop(id) { await Fx.drop(id); draw(); }, tune(id) { S.music = true; saveS(); Fx.start(id); draw(); }, close
    },
    input: { volume(v) { S.volume = +v; $('#vv').textContent = v; if (opt.volume) opt.volume(S.volume); saveS(); }, a4(v) { S.a4 = +v; $('#va').textContent = v; if (opt.a4) opt.a4(S.a4); saveS(); }, fxVol(v) { S.fxVol = +v; $('#vf').textContent = v; saveS(); }, musicVol(v) { S.musicVol = +v; $('#vm').textContent = v; saveS(); } }, change: {}
  };
  // reads a translated language-main.txt
  async function addLang(test) {
    const r = await host.call('languages:import', test); if (!r) return false; if (r.err) { toast(t(r.err === 'english' ? 'set.langen' : 'set.langbad'), 8000); return false; }
    await loadLangs(); setLang(r.id); await saveS(); if (dlg) draw(); toast(t('set.langok', { x: r.name, a: r.done, b: r.total }) + (r.bad.length ? ' ' + t('set.langmarks', { x: r.bad.slice(0, 4).join(', ') }) : ''), 8000); return true;
  }
  // shown only when no language was chosen during installation; every language speaks for itself
  const choose = () => new Promise(done => {
    app.className = 'app ' + S.look; title(); app.innerHTML = Art.DEFS + `<div class="fst"><div class="p"><svg viewBox="0 0 48 48" style="width:5em;margin:0 auto 1.4em"><circle cx="24" cy="24" r="21" fill="url(#ballg)"/><path d="M24 5a19 19 0 1 0 0 38a19 19 0 1 0 0-38zM5 24H43M24 5c-14 11-14 27 0 38M24 5c14 11 14 27 0 38M8 14.500h32M8 33.500h32" fill="none" stroke="#3a1c0e" stroke-width="2"/></svg><div style="display:grid;grid-template-columns:repeat(${Math.min(3, langs.length)},auto);gap:1em">${langs.map(l => `<button class="bn" data-act="firstlang" data-v="${esc(l.id)}" style="flex-direction:column;gap:.1em;padding:.7em 1.4em"><span>${esc(l.name)}</span><small style="font-weight:400;font-size:.62em">${esc(l.strings['app.name'] || '')}</small></button>`).join('')}</div><button class="b2" data-act="firstfile" style="margin-top:1.6em;font-size:1em">${icon('M4 14v6h16v-6M12 16V4M7 9l5-5 5 5', 'width:1.3em')}language-main.txt</button></div></div>`;
    const f = async e => { const b = e.target.closest('[data-act]'); if (!b) return; if (b.dataset.act === 'firstlang') setLang(b.dataset.v); else if (!await addLang()) return; app.removeEventListener('click', f); await saveS(); done(); };
    app.addEventListener('click', f); K.firstFile = async test => { if (await addLang(test)) { app.removeEventListener('click', f); done(); } }; window.READY = true;
  });
  const profiles = {
    tip: 'prof', view: () => `${profiles.locked && langs.length > 1 ? `<div style="margin-bottom:1em">${seg('lang', langs.map(l => [l.id, l.name]), S.lang)}</div>` : ''}<h2>${esc(t('prof.title'))}</h2><p class="mu" style="margin-bottom:.8em">${esc(t('prof.hint'))}</p>${S.profiles.map(p => `<div class="r" style="margin-bottom:.5em"><span class="f">${btn('use', p.name, { cls: 'b2', v: p.id, on: p.id === S.profile, st: 'width:100%' })}</span>${S.profiles.length > 1 ? btn('del', t('delete'), { cls: 'b2', v: p.id }) : ''}</div>`).join('')}<div class="r" style="margin-top:1em"><input type="text" id="pname" data-tk="tip.prof.name" maxlength="40" placeholder="${esc(t('prof.name'))}" aria-label="${esc(t('prof.name'))}">${btn('add', t('prof.add'))}</div>${S.profiles.length ? `<div class="r" style="justify-content:flex-end;margin-top:1.2em">${btn('close', t('done'), { cls: 'b2' })}</div>` : ''}`,
    on: {
      lang(v) { setLang(v); saveS(); draw(); },
      async use(v) { S.profile = v; await saveS(); if (opt.profile) await opt.profile(v); profiles.locked = false; close(); },
      async add() { const e = $('#pname'), n = e.value.trim(); if (!n) return e.focus(); const p = { id: guid(), name: n }; S.profiles.push(p); await profiles.on.use(p.id); },
      async del(v) {
        const p = S.profiles.find(x => x.id === v);
        if (await ask(t('prof.del', { name: p.name }), t('prof.delhint'), t('delete'))) { S.profiles = S.profiles.filter(x => x.id !== v); await host.call('save', opt.store + '-' + v, null); if (S.profile === v) { S.profile = S.profiles[0].id; if (opt.profile) await opt.profile(S.profile); } await saveS(); }
        open(profiles);
      }, close
    }, enter: 'add'
  };
  // ---------- help: the chapters of the user manual, in the language of the program ----------
  let hq = '', ht = 1, hmap = {}, hgo = null;
  const topics = () => { const l = []; for (let i = 1; tx('help.' + i + '.title'); i++) l.push({ i, title: t('help.' + i + '.title'), text: t('help.' + i + '.text') }); return l; };
  const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<kbd>$1</kbd>');
  function md(s) { // the small part of Markdown that the manuals use
    let h = '', list = ''; const L2 = s.split('\n'), end = () => { if (list) h += `</${list}>`; list = ''; };
    for (let i = 0; i < L2.length; i++) {
      const l = L2[i]; let m; if (!l.trim()) { end(); continue; }
      if ((m = /^#{1,4} (.+)/.exec(l))) { end(); h += `<h4>${inl(m[1])}</h4>`; }
      else if (/^- /.test(l)) { if (list !== 'ul') { end(); h += '<ul>'; list = 'ul'; } h += `<li>${inl(l.slice(2))}</li>`; }
      else if ((m = /^(\d+)\. (.+)/.exec(l))) { if (list !== 'ol') { end(); h += `<ol start="${m[1]}">`; list = 'ol'; } h += `<li>${inl(m[2])}</li>`; }
      else if (l[0] === '|') { end(); const r = []; for (; i < L2.length && L2[i][0] === '|'; i++) if (!/^\|[-| ]+\|$/.test(L2[i])) r.push(L2[i].slice(1).replace(/\|\s*$/, '').split(/(?<!\\)\|/).map(x => inl(x.trim().replace(/\\\|/g, '|')))); i--; h += `<table>${r.map((c, k) => `<tr>${c.map(x => k ? `<td>${x}</td>` : `<th>${x}</th>`).join('')}</tr>`).join('')}</table>`; }
      else if (l[0] === '>') { end(); h += `<p class="nb">${inl(l.slice(1).trim())}</p>`; }
      else { end(); h += `<p>${inl(l)}</p>`; }
    } end(); return h;
  }
  const hlist = () => { const q = hq.trim().toLowerCase(), l = topics().filter(x => !q || (x.title + ' ' + x.text).toLowerCase().includes(q)); if (l.length && !l.some(x => x.i === ht)) ht = l[0].i; return l.map(x => `<button class="ht ${x.i === ht ? 'on' : ''}" data-act="topic" data-v="${x.i}">${esc(x.title)}</button>`).join('') || `<p class="mu">${esc(t('help.none'))}</p>`; };
  const hbody = () => { const x = topics().find(y => y.i === ht); return x ? `<h3>${esc(x.title)}</h3>${md(x.text)}` : ''; };
  function hmark() { // marks the words that were searched for, and shows the part about the room that is open
    const b = $('#hx'); if (!b) return; const q = hq.trim().toLowerCase();
    if (q) { const w = document.createTreeWalker(b, 4), hits = []; let n; while ((n = w.nextNode())) if (n.data.toLowerCase().includes(q)) hits.push(n); hits.forEach(x => { const s = x.data, lo = s.toLowerCase(), f = document.createDocumentFragment(); let i = 0, j; while ((j = lo.indexOf(q, i)) >= 0) { f.append(s.slice(i, j)); const m = document.createElement('mark'); m.textContent = s.slice(j, j + q.length); f.append(m); i = j + q.length; } f.append(s.slice(i)); x.replaceWith(f); }); const m = b.querySelector('mark'); if (m) m.scrollIntoView({ block: 'center' }); }
    else if (hgo != null) { const e = b.querySelectorAll('h4')[hgo - 1]; if (e) b.scrollTop = e.offsetTop - b.offsetTop - 8; } hgo = null;
  }
  const help = { wide: true, tip: 'help', view: () => `<div class="r sb"><h2 style="margin:0">${esc(t('help'))}</h2><input type="search" id="hq" data-in="hq" value="${esc(hq)}" placeholder="${esc(t('help.find'))}" aria-label="${esc(t('help.find'))}" style="width:18em"></div><div class="hlp"><div class="scroll" id="hl">${hlist()}</div><div class="scroll md" id="hx">${hbody()}</div></div><div class="r sb" style="margin-top:1em"><span class="mu">${esc(t('help.more'))}</span>${btn('close', t('done'))}</div>`,
    after: hmark, on: { topic(v) { ht = +v; hgo = null; $('#hl').innerHTML = hlist(); $('#hx').innerHTML = hbody(); $('#hx').scrollTop = 0; hmark(); }, close }, input: { hq(v) { hq = v; $('#hl').innerHTML = hlist(); $('#hx').innerHTML = hbody(); hmark(); } } };
  // opens the help at the part about the room that is open
  const openHelp = () => { const m = hmap[rooms[room].id] || hmap['*']; hq = ''; if (m) { ht = m[0]; hgo = m[1] || null; } open(help); };

  // ---------- tooltips: a short explanation of the control under the mouse, always in the present language ----------
  let tipT = null, tipEl = null;
  const SEL = '[data-tip],[data-tk],[data-act],[data-in],[data-ch],[data-k],[data-t],[data-go],[title],[data-title]';
  function tipText(e) {
    const d = e.dataset; if (d.tip) return d.tip; if (d.tk) return tx(d.tk); if (e.getAttribute('title')) { d.title = e.getAttribute('title'); e.removeAttribute('title'); }
    if (d.go != null) { const r = rooms[+d.go], s = r && tx('tip.room.' + r.id); return s ? t(r.title) + ': ' + s + (+d.go < 8 ? '  (Alt+' + (+d.go + 1) + ')' : '') : ''; }
    const scope = dlg ? dlg.tip || 'dlg' : rooms[room].id, name = d.act || (d.in ? 'in.' + (tx('tip.in.' + d.in) || tx('tip.' + scope + '.in.' + d.in) ? d.in : d.in.replace(/\d+$/, '')) : d.ch ? 'ch.' + d.ch : d.k ? 'k.' + d.k : d.t ? 't.' + d.t : ''), keys = [];
    if (name) { if (d.v != null && d.v !== '') keys.push(`tip.${scope}.${name}.${d.v}`, `tip.${name}.${d.v}`); keys.push(`tip.${scope}.${name}`, `tip.${name}`); }
    for (const k of keys) { const s = tx(k); if (s) return s; } return d.title || '';
  }
  const tipHide = () => { clearTimeout(tipT); tipT = null; const b = $('body>.tip'); if (b) b.hidden = true; tipEl = null; };
  function tipShow(e) {
    const s = tipText(e); if (!s || !document.body.contains(e)) return; let b = $('body>.tip'); if (!b) { b = document.createElement('div'); b.setAttribute('role', 'tooltip'); document.body.appendChild(b); }
    b.className = 'tip ' + S.look; b.textContent = s; b.hidden = false; const r = e.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight, g = 8;
    let y = r.bottom + g; if (y + h > innerHeight - 4) y = r.top - h - g; b.style.top = Math.max(4, y) + 'px'; b.style.left = Math.max(4, Math.min(innerWidth - w - 4, r.left + r.width / 2 - w / 2)) + 'px';
  }
  document.addEventListener('mouseover', e => { const el = e.target.closest && e.target.closest(SEL); if (el === tipEl) return; tipHide(); if (!el || el.disabled && !el.dataset.tip) return; tipEl = el; tipT = setTimeout(() => tipShow(el), 550); });
  for (const n of ['mousedown', 'wheel', 'keydown', 'blur']) addEventListener(n, tipHide, true);
  // the window title is also the name on the taskbar
  const title = () => { const n = t('app.name'); if (document.title !== n) document.title = n; };

  async function loadLangs(keep) { langs = await host.call('languages'); EN = (langs.find(l => l.id === 'en') || { strings: {} }).strings; if (S.lang) setLang(S.lang); }
  function setLang(id) { const l = langs.find(x => x.id === id) || langs.find(x => x.id === 'en') || langs[0]; if (l) { S.lang = l.id; L = l.strings; } }
  const fail = e => { if (opt.nice && opt.nice(e)) return; host.call('log', (e && e.stack) || e); if (window.TESTLOG) window.TESTLOG.push(String((e && e.stack) || e)); toast(t('error') + ' ' + ((e && e.message) || e), 6000); };
  const fire = (name, kind, val, ev) => { const src = dlg || rooms[room], h = src[kind] && src[kind][name]; if (h) { const r = h.call(src, val, ev); if (r && r.catch) r.catch(fail); } };

  async function start(o) {
    opt = o; rooms = o.rooms; app = $('#app'); M = o.menu || 'piano'; document.documentElement.dataset.menu = M; Dream.init();
    addEventListener('error', e => fail(e.error || e.message)); addEventListener('unhandledrejection', e => fail(e.reason));
    const info = await host.call('info'); opt.version = info.version; Object.assign(S, await host.call('load', 'settings') || {});
    const pre = await host.call('languages:setup'); await loadLangs(); try { hmap = await (await fetch('help.json')).json(); } catch (e) { /* no help map */ } await Fx.init({ S, music: o.music, quiet: o.quiet });
    if (pre && pre.stamp !== S.langStamp) { S.langStamp = pre.stamp; if (pre.id && langs.some(l => l.id === pre.id)) setLang(pre.id); await saveS(); if (pre.err) setTimeout(() => toast(t('set.langbad'), 9000), 800); }
    if (!S.lang) { L = (langs.find(l => l.id === String(info.locale).slice(0, 2)) || { strings: {} }).strings; await choose(); window.READY = false; }
    Object.assign(settings.on, o.settingsOn || {}); Object.assign(settings.input, o.settingsInput || {}); Object.assign(settings.change, o.settingsChange || {});
    app.addEventListener('click', e => {
      const b = e.target.closest('button,[data-act]'); if (!b || b.disabled) return;
      tipHide(); if (b.dataset.go != null) return go(+b.dataset.go); if (b.dataset.act !== 'fx' && b.dataset.t !== 'fx' && (b.matches('.b2,.bn,.pl,.sw,.kq') || b.dataset.t === 'look')) Fx.play(b.dataset.t === 'look' ? 'look' : b.dataset.kstep ? 'tick' : PAGE.includes(b.dataset.act) ? 'page' : b.hasAttribute('aria-pressed') ? 'toggle' : 'tap'); if (b.dataset.kstep) return knobStep(b.dataset.kstep, +b.dataset.v); if (b.dataset.k === 'help') return openHelp(); if (b.dataset.k) return open({ settings, profiles }[b.dataset.k]);
      if (b.dataset.t === 'look') { S.look = S.look === 'g' ? 'c' : 'g'; motion('look'); saveS(); return draw(); }
      if (b.dataset.t === 'fx') { S.fx = !S.fx; saveS(); draw(); Fx.play('tap'); return; } if (b.dataset.t === 'music') { if (!Fx.list.length) return open(settings); S.music = !S.music; saveS(); return draw(); }
      if (b.dataset.act) fire(b.dataset.act, 'on', b.dataset.v, e);
    });
    app.addEventListener('input', e => {
      const i = e.target; if (!i.dataset.in) return;
      if (i.type === 'range') { Fx.play('tick'); const b = i.parentElement; if (b.classList.contains('kn')) { const u = b.querySelector('u'); u.style.setProperty('--a', -135 + 270 * (i.value - i.min) / (i.max - i.min) + 'deg'); u.setAttribute('aria-valuenow', i.value); } else if (b.className === 'st') setSlide(i.id, i.value); }
      fire(i.dataset.in, 'input', i.value, e);
    });
    app.addEventListener('change', e => { if (e.target.dataset.in === 'fxVol') Fx.play('tap'); });
    app.addEventListener('change', e => { if (e.target.dataset.ch) fire(e.target.dataset.ch, 'change', e.target.type === 'checkbox' ? e.target.checked : e.target.value, e); });
    // knobs: drag without a jump on the first click, wheel, double-click
    let kd = null;
    app.addEventListener('pointerdown', e => { const u = e.target.closest('.kn u'); if (!u || e.button) return; e.preventDefault(); u.focus(); const i = document.getElementById(u.dataset.in); kd = { u, id: u.dataset.in, x: e.clientX, y: e.clientY, v: +i.value, span: +i.max - +i.min }; u.setPointerCapture(e.pointerId); u.classList.add('on'); });
    app.addEventListener('pointermove', e => { if (!kd) return; knobSet(kd.id, kd.v + ((kd.y - e.clientY) + (e.clientX - kd.x)) / 160 * kd.span); });
    const kup = () => { if (kd) { kd.u.classList.remove('on'); kd = null; } }; app.addEventListener('pointerup', kup); app.addEventListener('pointercancel', kup);
    app.addEventListener('wheel', e => { const k = e.target.closest('.kn'); if (!k) return; e.preventDefault(); knobStep(k.querySelector('u').dataset.in, e.deltaY < 0 ? 1 : -1); }, { passive: false });
    app.addEventListener('dblclick', e => { const u = e.target.closest('.kn u'), d = u && u.parentElement.dataset.def; if (d !== undefined && d !== null && d !== '') knobSet(u.dataset.in, +d); });
    addEventListener('keydown', e => {
      if (e.target.matches && e.target.matches('.kn u')) { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key], i = document.getElementById(e.target.dataset.in); if (d) { e.preventDefault(); return knobStep(i.id, d); } if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); return knobSet(i.id, e.key === 'Home' ? +i.min : +i.max); } }
      if (e.key === 'F11') return host.call('fullscreen'); if (e.key === 'F1') { e.preventDefault(); if (!dlg) openHelp(); return; }
      if (e.key === 'Escape' && dlg) return close(); const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range';
      if (dlg) { if (e.key === 'Enter' && typing && dlg.enter && e.target.tagName !== 'TEXTAREA') fire(dlg.enter, 'on'); return; }
      if (typing) return; if (e.altKey && /^[1-8]$/.test(e.key)) return go(+e.key - 1);
      const R = rooms[room]; if (R.key && R.key(e) === true) e.preventDefault();
    });
    for (const n of ['contextmenu', 'dragover', 'drop']) addEventListener(n, e => e.preventDefault());
    if (o.init) await o.init(); if (o.volume) o.volume(S.volume); if (o.a4) o.a4(S.a4);
    if (o.store && !o.noProfiles) { if (prof()) await o.profile(S.profile); else { profiles.locked = true; open(profiles); window.READY = true; return; } }
    draw(); window.READY = true;
  }
  return { settings, help, openHelp, md, tipText, $, esc, t, tx, S, saveS, sv, icon, str, slide, setSlide, knob, knobSet, play, btn, seg, draw, go, setRooms, toast, open, close, ask, start, prof, rank, guid, fail, get room() { return rooms[room].id; }, get rooms() { return rooms; }, get dialog() { return dlg; }, get langs() { return langs; }, get menu() { return M; }, Dream };
})();
