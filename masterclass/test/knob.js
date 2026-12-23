'use strict';
// Speed and volume knobs of the lesson player, with real mouse events: no jump on a click, drag, wheel, − and +, double-click, keys.
// node test/knob.js [exe]   (uses test/samples/clip.mp4, or MEDIA)
const drive = require('../tools/drive.js'), path = require('path'), fs = require('fs'), exe = process.argv[2], J = JSON.stringify;
let bad = 0; const ok = (n, v, x = '') => { console.log((v ? 'ok   ' : 'FAIL ') + n + (x !== '' ? '  ' + x : '')); if (!v) bad++; };
(async () => {
  const a = await drive({ exe }), { ev, wait, cmd } = a; await a.size(1366, 768); await ev('window.TESTFOCUS=true;0');
  const until = async (s, ms = 9000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(s)) return true; await wait(60); } return false; };
  const set = (s, v) => ev(`(()=>{const e=document.querySelector(${J(s)});e.value=${J(v)};e.dispatchEvent(new Event('input',{bubbles:true}))})()`), click = s => ev(`document.querySelector(${J(s)}).click()`);
  await set('#pw', 'long password'); await set('#pw2', 'long password'); await click('[data-act=create]'); await until(`K.dialog&&K.dialog.locked`); await click('.dlg [data-act=print]'); await until(`!document.querySelector('.dlg [data-act=ok]').disabled`); await click('.dlg [data-act=ok]'); await until(`K.room==='home'`);
  await click('[data-act=newc]'); await set('#ct', 'Knobs'); await set('#ci', 'cello'); await set('#ca', 'T'); await click('.dlg [data-act=ok]'); await until(`CLASS.C.length===1&&!K.dialog`);
  await ev(`CLASS.addFiles(${J([path.join(process.env.MEDIA || path.join(__dirname, 'samples'), 'clip.mp4')])})`); await ev(`K.go('les');CLASS.show(CLASS.cid,CLASS.all(CLASS.course())[0].i.id)`); await until(`View.v&&View.v.readyState>=2&&document.querySelector('.kn u[data-in=rate]')`);
  const rate = () => ev('View.rate'), vol = () => ev('View.vol'), box = s => ev(`(()=>{const r=document.querySelector(${J(s)}).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`);
  const mouse = (type, x, y, extra = {}) => cmd('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, ...extra });
  ok('knob shows the pointer for things to press, not a resize arrow', /^url\(.*\) 3 3, pointer$/.test(await ev(`getComputedStyle(document.querySelector('.kn u')).cursor`)), await ev(`getComputedStyle(document.querySelector('.kn u')).cursor`));
  const [x, y] = await box('.kn u[data-in=rate]'), r0 = await rate();
  await mouse('mousePressed', x + 20, y + 10); await mouse('mouseReleased', x + 20, y + 10); await wait(100); ok('a click on the knob does not jump', await rate() === r0, `${r0} -> ${await rate()}`);
  await mouse('mousePressed', x, y); for (let i = 1; i <= 8; i++) await mouse('mouseMoved', x, y - i * 5); await mouse('mouseReleased', x, y - 40); await wait(100); const r1 = await rate();
  ok('dragging up 40 px raises the speed smoothly', r1 > r0 + .2 && r1 < r0 + .4, `${r0} -> ${r1}`);
  await mouse('mousePressed', x, y); for (let i = 1; i <= 8; i++) await mouse('mouseMoved', x, y + i * 5); await mouse('mouseReleased', x, y + 40); await wait(100); ok('dragging down lowers it again', Math.abs(await rate() - r0) < .051, await rate());
  await mouse('mousePressed', x, y); for (let i = 1; i <= 40; i++) await mouse('mouseMoved', x, y - i * 10); await mouse('mouseReleased', x, y - 400); await wait(100); ok('the speed stops at 1.6', await rate() === 1.6, await rate());
  await mouse('mousePressed', x, y, { clickCount: 1 }); await mouse('mouseReleased', x, y, { clickCount: 1 }); await mouse('mousePressed', x, y, { clickCount: 2 }); await mouse('mouseReleased', x, y, { clickCount: 2 }); await wait(150);
  ok('double-click sets normal speed', await rate() === 1, await rate());
  await cmd('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: -100 }); await wait(100); ok('mouse wheel up: one step faster', await rate() === 1.05, await rate());
  await cmd('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: 100 }); await cmd('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: 100 }); await wait(100); ok('mouse wheel down: slower', await rate() === .95, await rate());
  const [px, py] = await box('[data-kstep=rate][data-v="1"]'); await mouse('mousePressed', px, py); await mouse('mouseReleased', px, py); await wait(100); ok('the + button: one step faster', await rate() === 1, await rate());
  const [mx, my] = await box('[data-kstep=rate][data-v="-1"]'); await mouse('mousePressed', mx, my); await mouse('mouseReleased', mx, my); await wait(100); ok('the − button: one step slower', await rate() === .95, await rate());
  ok('the value next to the knob follows', /0\.95/.test(await ev(`document.querySelector('[data-kv=rate]').textContent`)));
  const t0 = await ev('View.time'); await ev(`document.querySelector('.kn u[data-in=rate]').focus()`); await a.key('ArrowUp', 'ArrowUp'); await wait(100);
  ok('arrow key on the focused knob changes it, and does not move in the video', await rate() === 1 && Math.abs(await ev('View.time') - t0) < 1, `${await rate()}`);
  const [vx, vy] = await box('.kn u[data-in=vol]'); await cmd('Input.dispatchMouseEvent', { type: 'mouseWheel', x: vx, y: vy, deltaX: 0, deltaY: 100 }); await wait(100); const v1 = await vol();
  ok('volume knob turns with the wheel', Math.abs(v1 - .75) < .001, v1); await mouse('mousePressed', vx, vy, { clickCount: 2 }); await mouse('mouseReleased', vx, vy, { clickCount: 2 }); await wait(150); ok('double-click on volume: 80 %', Math.abs(await vol() - .8) < .001, await vol());
  ok('tooltips for the knob and its buttons', !!(await ev(`K.tipText(document.querySelector('.kn u[data-in=rate]'))`)) && !!(await ev(`K.tipText(document.querySelector('[data-kstep=rate]'))`)));
  const l = (await ev('TESTLOG')).concat(a.errors); ok('no errors in the page', !l.length, l.join(' | ').slice(0, 300)); const g = await a.close(); ok('no errors in the log', !g.trim(), g.slice(0, 300)); fs.rmSync(a.data, { recursive: true, force: true, maxRetries: 10 });
  console.log(bad ? 'knob: ' + bad + ' FAILED' : 'knob: ALL PASSED'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
