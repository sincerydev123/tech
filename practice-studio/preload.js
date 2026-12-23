'use strict';
// The only bridge between the page and the computer.
const { contextBridge, ipcRenderer } = require('electron');
const call = (n, ...a) => ipcRenderer.invoke(n, ...a);
const listeners = {};
contextBridge.exposeInMainWorld('host', {
  call: (name, ...a) => call(name, ...a),
  on: (name, fn) => { if (!listeners[name]) { listeners[name] = []; ipcRenderer.on(name, (e, d) => listeners[name].forEach(f => f(d))); } listeners[name].push(fn); }
});
