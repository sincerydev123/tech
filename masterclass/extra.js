'use strict';
// Connects the window to the encrypted library. No function here returns or writes a readable lesson file.
const fs = require('fs'), path = require('path'), { Readable } = require('stream'), { Vault, CH } = require('./vault.js');
const TYPES = { video: ['mp4', 'm4v', 'mov', 'webm', 'mkv'], audio: ['mp3', 'm4a', 'aac', 'wav', 'flac', 'ogg', 'opus'], image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'], pdf: ['pdf'], docx: ['docx'] };
const MIME = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/mp4', webm: 'video/webm', mkv: 'video/x-matroska', mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', flac: 'audio/flac', ogg: 'audio/ogg', opus: 'audio/ogg', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', pdf: 'application/pdf', docx: 'application/octet-stream' };
module.exports = ({ app, win, handle, session, dialog, log, load, save, TEST, text }) => {
  const { protocol } = require('electron'), cfg = load('library') || {}; let V, cancel = false, share = false;
  const own = path.join(app.getPath('userData'), 'library'), start = dir => { V = new Vault(dir); }; try { start(cfg.dir || own); } catch (e) { log('library ' + e); start(own); }
  const say = (n, d) => { if (!win.isDestroyed()) win.webContents.send(n, d); }, fileName = s => String(s).replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').slice(0, 90) || 'course';
  // Windows can drop the setting while a window is being shown, so it is renewed every second; screenshots and screen recorders get a black picture or none
  const shield = require('./backdrop.js')({ win, log, text: text || (k => k) });
  const guard = () => { if (win.isDestroyed()) return; const p = (!TEST || process.env.MUSIC_PROTECT === '1') && !(share && V.role === 'teacher'); win.setContentProtection(p); shield.set(p); }; guard(); for (const e of ['show', 'restore', 'enter-full-screen', 'leave-full-screen']) win.on(e, guard); const renew = setInterval(guard, 1000); win.on('closed', () => clearInterval(renew));
  session.defaultSession.on('will-download', e => e.preventDefault());
  // errors reach the page as a short word, which the page translates
  const io = (n, fn) => handle(n, async (...a) => { try { return { ok: await fn(...a) }; } catch (e) { const known = /^(wrong|wait|expired|short|exists|none|refused|damaged|own|other|empty|cancelled|changed|busy|full)$/.test(e.message); if (!known) log(n + ' ' + (e.stack || e)); return { err: known ? e.message : e.code === 'ENOSPC' ? 'full' : /authenticate/.test(e.message) ? 'damaged' : 'other-error', wait: e.wait, until: e.until, text: known ? '' : String(e.message).slice(0, 160) }; } });
  const busy = { on: false }, alone = async fn => { if (busy.on) throw Error('busy'); busy.on = true; cancel = false; try { return await fn(); } finally { busy.on = false; } };
  const step = what => { let last = 0; return p => { const n = Date.now(); if (n - last > 120 || p >= 1) { last = n; say('progress', { what, p }); } }; };

  io('v:state', () => ({ teacher: V.hasTeacher, role: V.role, me: V.me, share, dir: V.dir, courses: fs.existsSync(V.f('courses')) ? fs.readdirSync(V.f('courses')).filter(x => /^[0-9a-f]{24}$/.test(x)).length : 0 }));
  for (const k of ['create', 'teacher', 'recover', 'repass', 'student', 'list', 'course', 'addCourse', 'putCourse', 'dropCourse', 'dropFile', 'students', 'addStudent', 'setStudent', 'dropStudent', 'myResult', 'saveResult']) io('v:' + k, async (...a) => { const r = await V[k](...a); if (/^(create|teacher|recover|student)$/.test(k)) guard(); return r === undefined ? null : r; });
  io('v:lock', () => { V.lock(); share = false; guard(); return null; });
  io('v:share', on => { V.need(); share = !!on; guard(); return share; });
  io('v:cancel', () => { cancel = true; return null; });
  const pick = async (o, test) => TEST ? { filePaths: test || [], filePath: (test || [])[0] } : o.save ? dialog.showSaveDialog(win, o) : dialog.showOpenDialog(win, o);
  io('v:add', (c, filter, test) => alone(async () => { // choose files and store them encrypted
    V.need(); const r = await pick({ title: filter, properties: ['openFile', 'multiSelections'], filters: [{ name: filter, extensions: Object.values(TYPES).flat() }] }, test), out = []; if (!r.filePaths.length) return out;
    for (let i = 0; i < r.filePaths.length; i++) { const p = r.filePaths[i], ext = path.extname(p).slice(1).toLowerCase(), kind = Object.keys(TYPES).find(k => TYPES[k].includes(ext)), name = path.basename(p); if (!kind) { out.push({ name, err: 'type' }); continue; } say('progress', { what: 'add', p: 0, name, i: i + 1, n: r.filePaths.length }); try { const f = await V.addFile(c, p, x => step2(x, name, i, r.filePaths.length), () => cancel); out.push({ name, ext, kind, file: f.id, size: f.size }); } catch (e) { if (e.message === 'cancelled') break; out.push({ name, err: e.code === 'ENOSPC' ? 'full' : 'read' }); log('add ' + e.message); } } return out;
  }));
  let last = 0; const step2 = (p, name, i, n) => { const t = Date.now(); if (t - last > 120 || p >= 1) { last = t; say('progress', { what: 'add', p, name, i: i + 1, n }); } };
  io('v:text', async (filter, test) => { V.need(); const r = await pick({ properties: ['openFile'], filters: [{ name: filter, extensions: ['srt', 'vtt'] }] }, test); if (!r.filePaths.length) return null; if (fs.statSync(r.filePaths[0]).size > 8e6) throw Error('damaged'); const b = fs.readFileSync(r.filePaths[0]); return b[0] === 0xff && b[1] === 0xfe ? b.toString('utf16le') : b.toString('utf8'); });
  io('v:export', (c, name, test) => alone(async () => { V.need(); const r = await pick({ save: 1, defaultPath: fileName(name) + '.mclass', filters: [{ name: 'Masterclass', extensions: ['mclass'] }] }, test); if (!r.filePath) return null; await V.exportCourse(c, r.filePath, step('export')); return r.filePath; }));
  io('v:import', test => alone(async () => { if (V.role === 'student') throw Error('refused'); const r = await pick({ properties: ['openFile'], filters: [{ name: 'Masterclass', extensions: ['mclass'] }] }, test); if (!r.filePaths.length) return null; return V.importCourse(r.filePaths[0], step('import')); }));
  io('v:results-out', async test => { const r = await pick({ save: 1, defaultPath: fileName(V.me ? V.me.name : 'results') + '.mresult', filters: [{ name: 'Masterclass results', extensions: ['mresult'] }] }, test); if (!r.filePath) return null; V.exportResult(r.filePath); return r.filePath; });
  io('v:results-in', async test => { V.need(); const r = await pick({ properties: ['openFile', 'multiSelections'], filters: [{ name: 'Masterclass results', extensions: ['mresult'] }] }, test); let n = []; for (const f of r.filePaths) n = n.concat(V.importResult(f)); return r.filePaths.length ? n : null; });
  io('v:move', test => alone(async () => { // move the encrypted library to another disk or folder
    V.need(); const r = await pick({ properties: ['openDirectory', 'createDirectory'] }, test); if (!r.filePaths.length) return null; const to = path.join(r.filePaths[0], 'Masterclass library'), from = V.dir; if (path.resolve(to) === path.resolve(from)) return null; if (path.resolve(to).startsWith(path.resolve(from) + path.sep)) throw Error('refused'); if (fs.existsSync(to) && fs.readdirSync(to).length) throw Error('exists');
    const all = (d, b = '') => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? all(path.join(d, e.name), path.join(b, e.name)) : [path.join(b, e.name)]), list = all(from), total = list.reduce((s, f) => s + fs.statSync(path.join(from, f)).size, 0) || 1; let done = 0; const st = step('move');
    try { for (const f of list) { if (cancel) throw Error('cancelled'); const a = path.join(from, f), b = path.join(to, f); fs.mkdirSync(path.dirname(b), { recursive: true }); await fs.promises.copyFile(a, b); const n = fs.statSync(a).size; if (fs.statSync(b).size !== n) throw Error('changed'); done += n; st(done / total); } save('library', { dir: to }); } catch (e) { fs.rmSync(to, { recursive: true, force: true }); throw e; }
    V.readers.forEach(q => q.close()); V.readers.clear(); V.dir = to; try { fs.rmSync(from, { recursive: true, force: true }); } catch (e) { log('old library ' + e); } return to;
  }));

  // decrypted parts of a file go straight into the player's memory; nothing is cached on the disk
  protocol.registerStreamProtocol('media', (req, cb) => {
    const m = /^media:\/\/c\/([0-9a-f]{24})\/([0-9a-f]{24})\.(\w{2,5})$/.exec(req.url), H = { 'Access-Control-Allow-Origin': 'app://local', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes', 'Access-Control-Expose-Headers': 'Content-Range, Content-Length, Accept-Ranges' }, no = c => cb({ statusCode: c, headers: H, data: Readable.from([]) }); if (!m || !V.role || !MIME[m[3]]) return no(403);
    let size; try { size = V.reader(m[1], m[2]).size; } catch (e) { log('media ' + e.message); return no(404); } let a = 0, b = size - 1, code = 200; const r = /bytes=(\d*)-(\d*)/.exec(req.headers.Range || req.headers.range || ''); if (r && (r[1] || r[2])) { code = 206; if (r[1]) { a = +r[1]; if (r[2]) b = Math.min(b, +r[2]); } else a = Math.max(0, size - r[2]); if (a >= size || a > b) return no(416); H['Content-Range'] = `bytes ${a}-${b}/${size}`; }
    H['Content-Type'] = MIME[m[3]]; H['Content-Length'] = String(b - a + 1); let at = a;
    cb({ statusCode: code, headers: H, data: new Readable({ highWaterMark: CH, read() { if (at > b) return this.push(null); try { const d = V.reader(m[1], m[2]).read(at, Math.min(b - at + 1, CH - at % CH)); at += d.length; this.push(d); } catch (e) { log('media ' + e.message); this.destroy(e); } } }) });
  });

  app.on('before-quit', () => { V.lock(); });
  return { get V() { return V; } };
};
