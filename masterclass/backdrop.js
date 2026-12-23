'use strict';
// A plain panel that lies directly behind the protected window. Windows leaves the protected window out of every screen
// picture and recording, also out of the frozen picture that the snipping tool shows after PrintScreen. Without the panel the
// picture shows what is behind the window, as if the program had vanished; with it, the picture shows this panel and its message.
const { BrowserWindow } = require('electron');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
module.exports = ({ win, log, text }) => {
  let bd = null, ready = false, on = false, wait = null, shown = '';
  const page = () => `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#10151c;color:#c9d6e3;font:17px 'Segoe UI','Microsoft YaHei','Microsoft JhengHei',sans-serif;text-align:center;padding:0 10%;box-sizing:border-box;user-select:none;cursor:default"><div style="font-size:34px;color:#fff">${esc(text('app.name'))}</div><div>${esc(text('shield.text'))}</div></body></html>`;
  // Chromium does not paint a window that is fully covered, so a panel with new text is a new window, shown when its page is ready
  function make() {
    const h = page(), w = new BrowserWindow({ show: false, frame: false, skipTaskbar: true, focusable: false, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false, hasShadow: false, thickFrame: false, type: 'toolbar', backgroundColor: '#10151c', webPreferences: { sandbox: true, javascript: false } });
    bd = w; ready = false; shown = h; w.setIgnoreMouseEvents(true); w.on('closed', () => { if (bd === w) { bd = null; ready = false; shown = ''; } });
    w.webContents.once('did-finish-load', () => { if (bd === w) { ready = true; place(); } });
    w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(h)).catch(e => log('backdrop ' + e));
  }
  const renew = () => { if (bd && page() !== shown) { const o = bd; bd = null; make(); if (!o.isDestroyed()) setTimeout(() => { if (!o.isDestroyed()) o.destroy(); }, 400); } };
  // directly below the program window, with the same size
  function place() {
    clearTimeout(wait); wait = null; if (win.isDestroyed()) return; if (!on) { if (bd) bd.hide(); return; }
    if (!win.isVisible() || win.isMinimized()) { if (bd) bd.hide(); return; } if (!bd) return make(); if (!ready) return;
    bd.setBounds(win.getBounds()); if (!bd.isVisible()) bd.showInactive();
    try { bd.moveAbove(win.getMediaSourceId()); win.moveAbove(bd.getMediaSourceId()); } catch (e) { log('backdrop ' + e); }
  }
  // while the window is moved or resized the panel waits out of sight, so that it never peeps out at an edge
  const later = () => { if (bd && bd.isVisible()) bd.hide(); clearTimeout(wait); wait = setTimeout(place, 250); };
  for (const e of ['focus', 'show', 'restore', 'maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen']) win.on(e, () => setTimeout(place, 30));
  for (const e of ['move', 'resize']) win.on(e, later);
  for (const e of ['minimize', 'hide']) win.on(e, () => { if (bd) bd.hide(); });
  win.on('page-title-updated', () => { setTimeout(renew, 150); setTimeout(renew, 900); }); // the language has changed; the settings are saved a moment later
  win.on('closed', () => { clearTimeout(wait); if (bd) bd.destroy(); });
  return { set(v) { v = !!v; if (v === on) return; on = v; place(); }, get on() { return on; }, get window() { return bd; } };
};
