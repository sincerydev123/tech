'use strict';
// Main process: window, local files, language files and saved data. Everything stays on this computer.
const { app, BrowserWindow, ipcMain, protocol, session, dialog, Menu } = require('electron');
const fs = require('fs'), path = require('path');
const APP = path.join(__dirname, 'app'), KEY = '95cfbb9c40a2ea78e458847254bfdd628055da271ae8202015edc0ffedfb8c1e';
// The installed program enters test mode only with the maker's key, and it never starts with a debugging connection.
const TEST = app.isPackaged ? require('crypto').createHash('sha256').update(process.env.MUSIC_TEST || '').digest('hex') === KEY : process.env.MUSIC_TEST === '1';
if (app.isPackaged && !TEST && process.argv.slice(1).some(a => /^--?(remote-debugging|inspect|load-extension|disable-web-security|js-flags|user-data-dir|host-rules|proxy|log-net|enable-logging|renderer-cmd-prefix|no-sandbox|disable-features|enable-features|utility-cmd-prefix)/i.test(a))) { app.exit(1); process.exit(1); }
if (TEST && process.env.MUSIC_DATA) app.setPath('userData', process.env.MUSIC_DATA);
// the same identity as the shortcuts that the installer makes, so the taskbar shows one button
const APPID = { 'ear-trainer': 'local.music.eartrainer', 'practice-studio': 'local.music.practicestudio', masterclass: 'local.music.masterclass' }[require('./package.json').name];
if (APPID) app.setAppUserModelId(APPID);
const DATA = () => path.join(app.getPath('userData'), 'data');
const LANG = app.isPackaged ? path.join(path.dirname(process.execPath), 'Languages') : path.join(__dirname, 'Languages');
const log = m => { try { fs.appendFileSync(path.join(app.getPath('userData'), 'errors.log'), new Date().toISOString() + ' ' + m + '\n'); } catch (e) {} };
process.on('uncaughtException', e => log('main ' + (e.stack || e)));
const MIME = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', woff2: 'font/woff2', mp3: 'audio/mpeg', wav: 'audio/wav', svg: 'image/svg+xml', png: 'image/png', wasm: 'application/wasm', txt: 'text/plain', xml: 'text/xml' };

protocol.registerSchemesAsPrivileged([{ scheme: 'media', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }, { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// the panel behind the protected window (backdrop.js) is always covered, and Chromium would not paint it otherwise
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
if (!TEST && !app.requestSingleInstanceLock()) app.quit();

const safe = n => { if (!/^[\w-]{1,64}$/.test(n)) throw Error('bad name'); return path.join(DATA(), n + '.json'); };
function load(name) {
  for (const f of [safe(name), safe(name) + '.bak']) try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') log('load ' + f + ' ' + e); }
  return null;
}
function save(name, value) { // write to a temporary file first, so a power cut never leaves half a file
  const f = safe(name); fs.mkdirSync(DATA(), { recursive: true });
  const fd = fs.openSync(f + '.tmp', 'w'); fs.writeSync(fd, JSON.stringify(value)); fs.fsyncSync(fd); fs.closeSync(fd);
  if (fs.existsSync(f)) fs.copyFileSync(f, f + '.bak');
  fs.renameSync(f + '.tmp', f); return true;
}
let win;
const only = fn => (e, ...a) => { if (!win || e.sender !== win.webContents) throw Error('refused'); return fn(...a); };
const handle = (n, fn) => ipcMain.handle(n, only(fn));
handle('load', load); handle('save', save);
handle('log', m => log('page ' + String(m).slice(0, 2000)));
handle('info', () => ({ version: app.getVersion(), name: app.getName(), data: app.getPath('userData'), locale: app.getLocale() }));
const common = require('./common.js')({ app, handle, dialog, log, load, save, TEST, LANG, win: () => win }); // language files and background music
const STOP = common.gate(); if (STOP) app.disableHardwareAcceleration(); // a copy without installation that will only show its warning
handle('fullscreen', () => win.setFullScreen(!win.isFullScreen()));
handle('pdf', async (html, name) => { // save a report as PDF
  const r = TEST ? { filePath: path.join(app.getPath('userData'), 'report.pdf') } : await dialog.showSaveDialog(win, { defaultPath: name, filters: [{ name: 'PDF', extensions: ['pdf'] }] });
  if (!r.filePath) return null;
  const w = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: false } });
  try { await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html)); fs.writeFileSync(r.filePath, await w.webContents.printToPDF({ pageSize: 'A4', printBackground: true })); } finally { w.destroy(); }
  return r.filePath;
});

app.whenReady().then(() => {
  const stop = STOP; if (stop) { // a copy without installation whose language-main.txt is not translated yet
    const name = app.getName(), t = [
      `${name} runs without installation, in your own language. Before the first start, open ${stop.file} in Notepad and translate it. At least change the first line, for example: language = Español. English, Chinese and Russian are built in and cannot be used here. Save the file and start ${name} again.`,
      `${name} 无需安装，以您自己的语言运行。首次启动前，请用记事本打开 ${stop.file} 并翻译。至少修改第一行，例如：language = Español。英语、中文和俄语已内置，不能在此使用。保存文件后再次启动 ${name}。`,
      `${name} работает без установки, на вашем языке. Перед первым запуском откройте ${stop.file} в Блокноте и переведите его. Измените хотя бы первую строку, например: language = Español. Английский, китайский и русский встроены и здесь не подходят. Сохраните файл и снова запустите ${name}.`];
    log('portable: language-main.txt is not translated (' + stop.why + ')');
    if (!TEST) dialog.showMessageBoxSync({ type: 'warning', title: name, message: 'Translate language-main.txt first.\n请先翻译 language-main.txt。\nСначала переведите language-main.txt.', detail: t.join('\n\n'), buttons: ['OK'], noLink: true });
    return setTimeout(() => app.exit(3), 800); // a moment later: an exit while Chromium still starts its helper processes can crash
  }
  protocol.registerFileProtocol('app', (req, cb) => {
    const own = common.file(new URL(req.url).pathname); if (own) return cb(own);
    const p = path.normalize(path.join(APP, decodeURIComponent(new URL(req.url).pathname)));
    if (!p.startsWith(APP + path.sep)) return cb({ error: -10 });
    cb({ path: p, mimeType: MIME[path.extname(p).slice(1)] || 'application/octet-stream' });
  });
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (d, cb) => cb({ cancel: true }));
  session.defaultSession.setPermissionRequestHandler((w, p, cb) => cb(['media', 'midi', 'midiSysex', 'fullscreen'].includes(p)));
  session.defaultSession.setPermissionCheckHandler((w, p) => ['media', 'midi', 'midiSysex', 'fullscreen'].includes(p));
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({ title: common.title(), width: 1280, height: 830, minWidth: 960, minHeight: 620, backgroundColor: '#1a0c08', show: false, icon: path.join(__dirname, 'build', 'icon.ico'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, devTools: TEST || !app.isPackaged, backgroundThrottling: false } });
  try { require('./extra.js')({ app, win, handle, session, dialog, log, load, save, TEST, APP, text: common.text }); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') { log('extra ' + e.stack); throw e; } }
  win.once('ready-to-show', () => { if (TEST) { win.setSkipTaskbar(true); win.setPosition(-4000, 0); win.showInactive(); } else { win.maximize(); win.show(); } });
  // the title follows the language of the page; the taskbar shows it, also for a pinned window
  win.on('page-title-updated', (e, n, own) => { if (!own || !String(n).trim() || /^app:/.test(n)) return e.preventDefault(); if (APPID && app.isPackaged) try { win.setAppDetails({ appId: APPID, appIconPath: process.execPath, appIconIndex: 0, relaunchCommand: '"' + process.execPath + '"', relaunchDisplayName: n }); } catch (x) { log('details ' + x); } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('render-process-gone', (e, d) => { log('page stopped ' + d.reason); if (d.reason !== 'clean-exit') win.reload(); });
  win.on('closed', () => { win = null; });
  win.loadURL('app://local/index.html');
});
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
