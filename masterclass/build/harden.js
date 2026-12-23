'use strict';
// Runs after packing: switches off developer entrances in the program file (Electron fuses).
const fs = require('fs'), path = require('path'), MARK = Buffer.from('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX');
exports.default = async c => {
  const f = path.join(c.appOutDir, c.packager.appInfo.productFilename + '.exe'), b = fs.readFileSync(f), i = b.indexOf(MARK); if (i < 0 || b.indexOf(MARK, i + 1) >= 0) throw Error('fuses not found'); const at = i + MARK.length + 2, n = b[i + MARK.length + 1];
  // 0 run as Node, 1 cookie encryption, 2 NODE_OPTIONS, 3 --inspect, 4 asar integrity, 5 only load the app from its archive
  const want = { 0: '0', 2: '0', 3: '0', 5: '1' }; if (b[i + MARK.length] !== 1 || n < 6) throw Error('unknown fuse format'); for (const k in want) b[at + +k] = want[k].charCodeAt(0); fs.writeFileSync(f, b); console.log('  • fuses ' + b.toString('latin1', at, at + n));
};
