'use strict';
// Saves a recording as a WAV file.
const fs = require('fs'), path = require('path');
module.exports = ({ app, win, handle, dialog, TEST }) => handle('wav', async (x, name) => {
  const r = TEST ? { filePath: path.join(app.getPath('userData'), 'take.wav') } : await dialog.showSaveDialog(win, { defaultPath: String(name).replace(/[\\/:*?"<>|]/g, '_'), filters: [{ name: 'WAV', extensions: ['wav'] }] }); if (!r.filePath) return null;
  const n = x.length, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(22050, 24); b.writeUInt32LE(44100, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2); fs.writeFileSync(r.filePath, b); return r.filePath;
});
