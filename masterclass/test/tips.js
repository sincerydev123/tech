'use strict';
// Every control in every room and window has a tooltip, in each language; no English is left after a change of language;
// the window title (the name on the taskbar) follows the language; Help opens at the room; the sun/moon button changes the look.
// node test/tips.js [exe]   (the same file is in all three programs)
const drive = require('../tools/drive.js'), fs = require('fs'), path = require('path'), os = require('os'), exe = process.argv[2], J = JSON.stringify;
const NAME = require('../package.json').name, ROOT = path.join(__dirname, '..');
let bad = 0; const ok = (n, v, x = '') => { console.log((v ? 'ok   ' : 'FAIL ') + n + (x !== '' ? '  ' + x : '')); if (!v) bad++; };
const read = l => Object.fromEntries(fs.readFileSync(path.join(ROOT, 'Languages', l + '.txt'), 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).map(s => /^([^#=\s][^=]*?)\s*=\s?(.*)$/.exec(s)).filter(Boolean).map(m => [m[1], m[2]]));
const EN = read('en'), ZH = read('zh'), RU = read('ru');
// English sentences of the program (not names that stay the same in every language)
const english = Object.entries(EN).filter(([k, v]) => !/^(help\.\d|language)/.test(k) && /^[A-Z][a-z]+ [a-z]+ [a-z]/.test(v) && v.length > 14 && ZH[k] !== v && RU[k] !== v).map(([, v]) => v.replace(/\{\w+\}.*$/, '').trim()).filter(v => v.length > 14);
const HMAP = JSON.parse(fs.readFileSync(path.join(ROOT, 'app', 'help.json'), 'utf8'));
const M = f => path.join(process.env.MEDIA || path.join(__dirname, 'samples'), f);
// what is in a window: controls without a tooltip, and English left in a translated window
const scan = `((english,lang)=>{const miss=[],eng=[],SEL='button,input,select,textarea,[data-act],[data-in],[data-ch],[data-k],[data-t],[data-go],[data-tk],[data-tip]';
  const root=K.dialog?document.querySelector('.dlg'):document.querySelector('#app');
  for(const e of root.querySelectorAll(SEL)){if(!e.getClientRects().length||e.closest('.dlg')&&!K.dialog||e.type==='hidden'||e.closest('[aria-hidden=true]'))continue;if(!K.dialog&&e.closest('.dlg'))continue;
    const s=K.tipText(e),d=e.dataset,id=(d.act||d.in||d.ch||d.k||d.t||(d.go!=null?'go'+d.go:'')||e.id||e.tagName)+(d.v!=null?'='+d.v:'');
    if(!s||!s.trim())miss.push(id);else if(lang!=='en'&&english.some(x=>s.includes(x)))eng.push(id+': '+s.slice(0,60));}
  if(lang!=='en'){const txt=root.innerText;for(const x of english)if(txt.includes(x))eng.push('text: '+x.slice(0,60));}
  return {miss:[...new Set(miss)],eng:[...new Set(eng)]}})`;
async function setup(a) { // reaches the rooms of each program; returns a function that moves to a second set of rooms, or null
  const { ev } = a; await a.size(1366, 768); const until = async (s, ms = 9000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(s)) return true; await a.wait(60); } return false; }; a.until = until;
  const set = (s, v) => ev(`(()=>{const e=document.querySelector(${J(s)});e.value=${J(v)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))})()`), click = s => ev(`document.querySelector(${J(s)}).dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
  if (NAME !== 'masterclass') { if (await ev(`!!document.querySelector('#pname')`)) { await ev(`document.querySelector('#pname').value='Anna'`); await click('.dlg [data-act=add]'); } await until(`!K.dialog`, 3000); return null; }
  await ev(`window.TESTFOCUS=true;K.go('tea')`); await set('#pw', 'long password'); await set('#pw2', 'long password'); await click('[data-act=create]'); await until(`K.dialog&&K.dialog.locked`); await click('.dlg [data-act=print]'); await until(`!document.querySelector('.dlg [data-act=ok]').disabled`); await click('.dlg [data-act=ok]'); await until(`K.room==='home'`);
  await click('[data-act=newc]'); await set('#ct', 'Cello masterclass'); await set('#ci', 'cello'); await set('#ca', 'Teacher'); await click('.dlg [data-act=ok]'); await until(`CLASS.C.length===1&&K.room==='desk'&&!K.dialog`);
  await ev(`CLASS.addFiles(${J(['clip.mp4', 'Handout.pdf'].map(M))})`);
  await ev(`K.go('stus')`); await until(`document.querySelector('#sn')`); await set('#sn', 'Anna'); await click('[data-act=add]'); await until(`document.querySelectorAll('.p td').length>0`); const code = await ev(`document.querySelectorAll('.p td')[1].innerText`);
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'tips-')), pk = path.join(T, 'c.mclass'); await ev(`CLASS.exportCourse(${J([pk])})`);
  return async b => { b.until = until.bind(null); await b.size(1366, 768); const u = async (s, ms = 9000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await b.ev(s)) return true; await b.wait(60); } return false; };
    await b.ev(`window.TESTFOCUS=true;K.go('imp');CLASS.importCourse(${J([pk])})`); await u(`K.room==='stu'&&!K.dialog`); await b.ev(`(()=>{const e=document.querySelector('#code');e.value=${J(code)};e.dispatchEvent(new Event('input',{bubbles:true}))})()`); await b.ev(`document.querySelector('[data-act=code]').click()`); await u(`K.room==='home'`); fs.rmSync(T, { recursive: true, force: true }); };
}
async function check(a, tag) {
  const { ev, wait } = a, miss = new Set(), eng = new Set(), helpBad = [];
  for (const lang of ['en', 'zh', 'ru']) {
    await ev(`K.open(K.settings);K.settings.on.lang(${J(lang)});K.close()`); await wait(150);
    const want = { en: EN, zh: ZH, ru: RU }[lang]['app.name'];
    ok(`${tag} ${lang}: window title is "${want}"`, await ev('document.title') === want, await ev('document.title'));
    const rooms = await ev(`K.rooms.map(r=>r.id)`);
    for (const r of rooms) {
      await ev(`K.go(${J(r)},true)`); await wait(250); const s = await ev(scan + `(${J(english)},${J(lang)})`); s.miss.forEach(x => miss.add(`${r}: ${x}`)); s.eng.forEach(x => eng.add(`${lang} ${r}: ${x}`));
      // help opens at the chapter of the room
      await ev(`K.openHelp()`); await wait(120); const m = HMAP[r] || HMAP['*'], on = await ev(`[...document.querySelectorAll('.dlg .ht')].findIndex(b=>b.classList.contains('on'))`), ti = await ev(`(document.querySelector('.dlg .ht.on')||{}).textContent||''`);
      const exp = { en: EN, zh: ZH, ru: RU }[lang][`help.${m[0]}.title`]; if (ti !== exp) helpBad.push(`${lang} ${r}: "${ti}" not "${exp}" (${on})`);
      if (r === rooms[0]) { const h = await ev(scan + `(${J(english)},${J(lang)})`); h.miss.forEach(x => miss.add(`help: ${x}`)); h.eng.forEach(x => eng.add(`${lang} help: ${x}`)); }
      await ev(`K.close()`);
    }
    for (const k of ['settings', 'profiles']) { if (!await ev(`!!document.querySelector('#app [data-k=${k}]')`)) continue; await ev(`document.querySelector('#app [data-k=${k}]').click()`); await wait(150); const s = await ev(scan + `(${J(english)},${J(lang)})`); s.miss.forEach(x => miss.add(`${k}: ${x}`)); s.eng.forEach(x => eng.add(`${lang} ${k}: ${x}`)); await ev(`K.close()`); }
  }
  ok(`${tag}: every control has a tooltip`, !miss.size, [...miss].slice(0, 40).join(' | '));
  ok(`${tag}: no English left in Chinese and Russian`, !eng.size, [...eng].slice(0, 30).join(' | '));
  ok(`${tag}: Help opens at the chapter about the room`, !helpBad.length, helpBad.slice(0, 6).join(' | '));
}
(async () => {
  let a = await drive({ exe }); const { ev, wait } = a; const next = await setup(a);
  // the sun/moon button
  await ev(`K.open(K.settings);K.settings.on.lang('en');K.close();K.settings.on.look('c')`); await wait(100);
  const b = `document.querySelector('[data-t=look]')`; ok('look button at the top', await ev(`!!${b}&&!!${b}.closest('.tp')`));
  ok('its tooltip names both looks', /Classic/.test(await ev(`K.tipText(${b})`)) && /Modern/.test(await ev(`K.tipText(${b})`)), await ev(`K.tipText(${b})`));
  const ic = await ev(`${b}.innerHTML`); await ev(`${b}.click()`); await wait(100); ok('one click turns on Modern', await ev(`K.S.look==='g'&&document.body.className.includes('g')||K.S.look==='g'`) && await ev(`document.querySelector('[data-t=look]').innerHTML`) !== ic);
  await ev(`document.querySelector('[data-t=look]').click()`); await wait(100); ok('and back to Classic', await ev(`K.S.look==='c'`));
  // a tooltip really appears under the mouse, and follows the language
  await ev(`K.settings.on.lang('ru')`); await ev(`K.close&&K.close()`); const r = await ev(`(()=>{const e=document.querySelector('[data-k=settings]').getBoundingClientRect();return [e.left+e.width/2,e.top+e.height/2]})()`);
  await a.cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r[0], y: r[1] }); await wait(900); const tip = await ev(`(()=>{const t=document.querySelector('body>.tip');return t&&!t.hidden?t.textContent:''})()`);
  ok('tooltip shows under the mouse, in Russian', /[а-я]/.test(tip) && tip === RU['tip.k.settings'], tip); await a.cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 700 });
  await ev(`K.settings.on.lang('en')`);
  await check(a, NAME + (next ? ' teacher' : ''));
  // help search
  await ev(`K.openHelp()`); await wait(100); await ev(`(()=>{const e=document.querySelector('#hq');e.value='F11';e.dispatchEvent(new Event('input',{bubbles:true}))})()`); await wait(100); ok('help search marks the word', await ev(`document.querySelectorAll('#hx mark').length>0`)); await ev(`K.close()`);
  const errs = async x => { const l = (await x.ev('TESTLOG')).concat(x.errors); ok('no errors in the page', !l.length, l.slice(0, 3).join(' | ').slice(0, 400)); const g = await x.close(); ok('no errors in the log', !g.replace(/^.*lines with wrong.*$/gm, '').trim(), g.slice(0, 300)); fs.rmSync(x.data, { recursive: true, force: true }); };
  if (next) { const s = await drive({ exe }); await next(s); await check(s, NAME + ' student'); await errs(s); }
  await errs(a); console.log(bad ? 'tips: ' + bad + ' FAILED' : 'tips: ALL PASSED'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
