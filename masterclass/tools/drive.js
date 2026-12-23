'use strict';
// Test driver: starts the program with a temporary data folder and controls its page. Used by test/app.js.
const { spawn } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os');
module.exports = async function drive(o = {}) {
  const exe = o.exe || path.join(__dirname, '..', 'node_modules', 'electron', 'dist', 'electron.exe'), data = o.data || fs.mkdtempSync(path.join(os.tmpdir(), 'music-'));
  const env = { ...process.env, MUSIC_TEST: o.exe && fs.existsSync(path.join(__dirname, '..', 'test', 'key.txt')) ? fs.readFileSync(path.join(__dirname, '..', 'test', 'key.txt'), 'utf8') : '1', MUSIC_DATA: data, ...o.env }; delete env.ELECTRON_RUN_AS_NODE;
  fs.rmSync(path.join(data, 'DevToolsActivePort'), { force: true }); // the program writes its free port here
  const p = spawn(exe, [...(o.exe ? [] : [path.join(__dirname, '..')]), '--remote-debugging-port=0', ...(o.args || [])], { env, stdio: ['ignore', 'ignore', 'pipe'] }); process.once('exit', () => { try { p.kill(); } catch (e) { /* ended */ } }); let err = ''; p.stderr.on('data', d => err += d);
  const wait = ms => new Promise(r => setTimeout(r, ms)); let url, port;
  for (let i = 0; i < 100 && !url; i++) { await wait(200); try { port = fs.readFileSync(path.join(data, 'DevToolsActivePort'), 'utf8').split('\n')[0]; const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const x = l.find(q => q.type === 'page' && q.url.startsWith('app://')); url = x && x.webSocketDebuggerUrl; } catch (e) { /* not started yet */ } }
  if (!url) { p.kill(); throw Error('program did not start\n' + err); }
  const ws = new WebSocket(url); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); let id = 0; const back = new Map(), errors = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const f = back.get(d.id); back.delete(d.id); d.error ? f[1](Error(d.error.message)) : f[0](d.result); } else if (d.method === 'Runtime.exceptionThrown') errors.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map(a => a.value || a.description).join(' ')); };
  const cmd = (method, params = {}) => new Promise((r, j) => { back.set(++id, [r, j]); ws.send(JSON.stringify({ id, method, params })); });
  await cmd('Runtime.enable'); await cmd('Page.enable');
  const ev = async s => { const r = await cmd('Runtime.evaluate', { expression: s, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw Error((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text); return r.result.value; };
  for (let i = 0; i < 100; i++) { if (await ev('window.READY===true')) break; await wait(100); }
  if (!o.first && await ev(`!!document.querySelector('[data-act=firstlang]')`)) { await ev(`window.READY=false;document.querySelector('[data-act=firstlang][data-v=en]').click()`); for (let i = 0; i < 100 && !await ev('window.READY===true'); i++) await wait(50); } // the language page of a first start
  await ev('window.TESTLOG=window.TESTLOG||[]');
  return {
    ev, cmd, wait, data, errors, port, pid: p.pid,
    size: (width, height) => cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }),
    shot: async f => { await ev(`document.getAnimations().forEach(x=>{try{x.finish()}catch(e){}})`).catch(() => {}); const r = await cmd('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); },
    key: async (key, code, mod = 0) => { const t = key.length === 1 ? key : undefined, q = { key, code, modifiers: mod, windowsVirtualKeyCode: key.length === 1 ? key.toUpperCase().charCodeAt(0) : { Enter: 13, Escape: 27, Backspace: 8 }[key] }; await cmd('Input.dispatchKeyEvent', { type: 'keyDown', text: t, ...q }); await cmd('Input.dispatchKeyEvent', { type: 'keyUp', ...q }); },
    // elements whose text or box is cut off
    clipped: () => ev(`(()=>{const o=[],V=innerWidth,H=innerHeight,ok=e=>{for(let p=e.parentElement;p;p=p.parentElement){if(p.classList.contains('scroll')||/auto|scroll/.test(getComputedStyle(p).overflowY))return true}return false};for(const e of document.querySelectorAll('#app *')){if(e.closest('svg')||e.closest('.kb'))continue;const r=e.getBoundingClientRect();if(!r.width||!r.height)continue;const leaf=e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!leaf)continue;const w=document.createRange();w.selectNodeContents(e);const q=w.getBoundingClientRect();if(!ok(e)&&(q.right>V+1||q.bottom>H+1||q.left<-1||q.top<-1))o.push('off screen: '+e.textContent.trim().slice(0,50));const box=e.closest('button,.p,td');if(box&&!ok(e)){const b=box.getBoundingClientRect();if(q.right>b.right+2||q.bottom>b.bottom+2||q.left<b.left-2||q.top<b.top-2)o.push('outside its box: '+e.textContent.trim().slice(0,50)+' '+Math.round(Math.max(q.right-b.right,q.bottom-b.bottom,b.left-q.left,b.top-q.top))+'px')}}
document.querySelectorAll('.p,.mn').forEach(e=>{if(!e.classList.contains('scroll')&&e.scrollHeight>e.clientHeight+3&&!/auto|scroll/.test(getComputedStyle(e).overflowY))o.push('too tall: '+(e.className)+' '+(e.innerText||'').slice(0,30).replace(/\\n/g,' ')+' +'+(e.scrollHeight-e.clientHeight))});return [...new Set(o)]})()`),
    close: async () => { cmd('Browser.close').catch(() => {}); const ended = new Promise(r => p.exitCode != null ? r() : p.once('exit', r)); await Promise.race([ended, wait(4000).then(() => p.kill())]); return fs.existsSync(path.join(data, 'errors.log')) ? fs.readFileSync(path.join(data, 'errors.log'), 'utf8') : ''; }
  };
};
