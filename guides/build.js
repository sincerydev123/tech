'use strict';
// Makes the manuals as PDF and DOCX from the texts in guides/src.
// electron build.js <picture folder> <output folder> [name filter]
const { app, BrowserWindow, nativeImage } = require('electron'), fs = require('fs'), path = require('path'), D = require('docx');
const [, , PIC, OUT, ONLY] = process.argv, { PROG, V, SRC, text: read, unmark } = require('./source.js');
const FONT = { en: 'Georgia', ru: 'Georgia', zh: 'Microsoft YaHei' };

// ---------- texts ----------
const text = (kind, p, l) => { const d = read(kind, p, l); d.body = unmark(d.body); return d; };
// ---------- small Markdown reader: blocks {t, ...} ----------
const inline = s => { const out = []; let i = 0; for (const m of s.matchAll(/\*\*(.+?)\*\*|`([^`]+)`/g)) { if (m.index > i) out.push({ s: s.slice(i, m.index) }); out.push(m[1] != null ? { s: m[1], b: 1 } : { s: m[2], c: 1 }); i = m.index + m[0].length; } if (i < s.length) out.push({ s: s.slice(i) }); return out; };
function parse(s) {
  const B = [], L = s.split('\n'); let run = 0;
  for (let i = 0; i < L.length; i++) {
    const l = L[i]; let m; if (!l.trim()) continue;
    if (l.startsWith('```')) { const c = []; while (!L[++i].startsWith('```')) c.push(L[i]); B.push({ t: 'code', c }); }
    else if ((m = /^(#{1,3}) (.+)/.exec(l))) B.push({ t: 'h', n: m[1].length, x: m[2] });
    else if ((m = /^!\[(.*)\]\((\w+)\|?(\d+)?\)/.exec(l))) B.push({ t: 'img', cap: m[1], f: m[2], w: +(m[3] || 100) });
    else if (l[0] === '|') { const r = []; for (; i < L.length && L[i][0] === '|'; i++) if (!/^\|[-|]+\|$/.test(L[i])) r.push(L[i].slice(1).replace(/\|\s*$/, '').split(/(?<!\\)\|/).map(x => inline(x.trim().replace(/\\\|/g, '|')))); i--; B.push({ t: 'tab', r }); }
    else if (l[0] === '>') B.push({ t: 'note', x: inline(l.slice(1).trim()) });
    else if (/^- /.test(l)) B.push({ t: 'li', x: inline(l.slice(2)) });
    else if ((m = /^(\d+)\. (.+)/.exec(l))) { if (+m[1] === 1) run++; B.push({ t: 'ol', n: +m[1], run, x: inline(m[2]) }); }
    else B.push({ t: 'p', x: inline(l) });
  }
  return B;
}
const picture = (p, l, f) => { const a = f === 'inst' ? [path.join(PIC, 'g', p + '-' + l + '-4.png'), path.join(__dirname, 'installer-pictures', p + '-' + l + '-4.png')].find(x => fs.existsSync(x)) || path.join(PIC, 'g', p + '-' + l + '-4.png') : path.join(PIC, 'shots', l, `${p}-${LOOK[l]}-${f}.png`); if (!fs.existsSync(a)) throw Error('missing ' + a); return a; }, LOOK = { en: 'c', zh: 'g', ru: 'c' };

// ---------- PDF ----------
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])), ih = x => x.map(r => r.b ? `<b>${esc(r.s)}</b>` : r.c ? `<code>${esc(r.s)}</code>` : esc(r.s)).join('');
function html(d, B, p, l) {
  let h = '', open = '', id = 0; const list = (t, n) => { if (open !== t) { if (open) h += `</${open.slice(0, 2)}>`; if (t) h += n > 1 ? `<ol start="${n}">` : `<${t.slice(0, 2)}>`; open = t; } };
  for (const b of B) {
    list(b.t === 'li' ? 'ul' : b.t === 'ol' ? 'ol' + b.run : '', b.n);
    if (b.t === 'h') h += `<h${b.n} id="h${id++}">${esc(b.x)}</h${b.n}>`; else if (b.t === 'p') h += `<p>${ih(b.x)}</p>`; else if (b.t === 'li' || b.t === 'ol') h += `<li>${ih(b.x)}</li>`; else if (b.t === 'note') h += `<p class="note">${ih(b.x)}</p>`;
    else if (b.t === 'code') h += `<pre>${esc(b.c.join('\n'))}</pre>`; else if (b.t === 'img') h += `<figure style="width:${b.w}%"><img src="file:///${picture(p, l, b.f).replace(/\\/g, '/')}"><figcaption>${esc(b.cap)}</figcaption></figure>`;
    else if (b.t === 'tab') h += `<table class="c${b.r[0].length}"><thead><tr>${b.r[0].map(c => `<th>${ih(c)}</th>`).join('')}</tr></thead>${b.r.slice(1).map(r => `<tr>${r.map(c => `<td>${ih(c)}</td>`).join('')}</tr>`).join('')}</table>`;
  } list('');
  let k = 0; const toc = B.filter(b => b.t === 'h').map(b => ({ ...b, id: k++ })).filter(b => b.n < 3).map(b => `<a class="t${b.n}" href="#h${b.id}">${esc(b.x)}</a>`).join('');
  return `<!DOCTYPE html><html lang="${l}"><meta charset="utf-8"><title>${esc(d.title)}</title><style>
body{font:10.5pt/1.5 ${FONT[l]},serif;color:#241308;margin:0}h1,h2,h3{color:#7a1a2c;break-after:avoid;line-height:1.25}h1{font-size:18pt;margin:22pt 0 6pt;padding-bottom:3pt;border-bottom:1pt solid #c9a45c}h2{font-size:13pt;margin:14pt 0 4pt}h3{font-size:11pt;margin:10pt 0 3pt}
p{margin:5pt 0}ul,ol{margin:4pt 0;padding-left:20pt}li{margin:2.5pt 0;break-inside:avoid}code{font:9.5pt Consolas,monospace;background:#f3ead9;padding:0 2pt;border-radius:2pt}pre{font:9pt/1.45 Consolas,monospace;background:#f6efe2;border-left:3pt solid #c9a45c;padding:6pt 9pt;margin:6pt 0;white-space:pre-wrap;break-inside:avoid}
.note{background:#fbf3e2;border-left:3pt solid #7a1a2c;padding:5pt 9pt;margin:8pt 0;break-inside:avoid}figure{margin:9pt auto;break-inside:avoid}figure img{width:100%;display:block;border-radius:3pt}figcaption{font-size:9pt;color:#6d5039;text-align:center;margin-top:3pt}
table{border-collapse:collapse;width:100%;margin:7pt 0;font-size:9.5pt}th{background:#7a1a2c;color:#fff;text-align:left}th,td{border:.5pt solid #d8c39b;padding:3.5pt 6pt;vertical-align:top;overflow-wrap:anywhere}tr{break-inside:avoid}.c2 th:first-child{width:32%}.c3 th:first-child{width:26%}
.cover{text-align:center;padding-top:32mm}.cover b{display:block;font-size:30pt;line-height:1.2;color:#7a1a2c;font-weight:normal}.cover i{display:block;font-style:normal;font-size:17pt;margin:6pt 0 2pt}.cover img{width:92%;margin:14mm 0 8mm;border-radius:4pt}.toc{break-before:page;break-after:page}.toc a{display:block;color:#241308;text-decoration:none}.toc .t1{margin-top:6pt;font-weight:bold}.toc .t2{padding-left:16pt}.toc h1{margin-top:0}.main>h1:first-child{margin-top:0}
</style><div class="cover"><b>${esc(d.title)}</b><i>${esc(d.meta.kind)}</i>${esc(d.meta.for)}<br><img src="file:///${picture(p, l, 'home').replace(/\\/g, '/')}"><br>${esc(d.meta.version)} ${V}<br>${esc(d.meta.date)}</div><div class="toc"><h1>${esc(d.meta.contents)}</h1>${toc}</div><div class="main">${h}</div></html>`;
}

// ---------- DOCX ----------
const W = 9638; // text width in twentieths of a point: A4 with margins of 2 cm
function word(d, B, p, l) {
  const font = { ascii: FONT[l], hAnsi: FONT[l], cs: FONT[l], eastAsia: 'Microsoft YaHei' }, mono = { ascii: 'Consolas', hAnsi: 'Consolas', cs: 'Consolas', eastAsia: 'Microsoft YaHei' };
  const run = (x, o = {}) => x.map(r => new D.TextRun({ text: r.s, bold: !!r.b || o.bold, color: o.color, size: o.size, ...(r.c ? { font: mono, size: (o.size || 21) - 2, shading: { type: D.ShadingType.CLEAR, fill: 'F3EAD9' } } : {}) })), P = (x, o = {}) => new D.Paragraph({ spacing: { before: 80, after: 80 }, ...o, children: x });
  const img = (f, w, alt) => { const b = fs.readFileSync(f), s = nativeImage.createFromBuffer(b).getSize(), px = Math.round(642 * w / 100); return new D.ImageRun({ type: 'jpg', data: nativeImage.createFromBuffer(b).toJPEG(90), transformation: { width: px, height: Math.round(px * s.height / s.width) }, altText: { title: alt, description: alt, name: alt } }); };
  const line = { style: D.BorderStyle.SINGLE, size: 4, color: 'D8C39B' }, borders = { top: line, bottom: line, left: line, right: line };
  const body = []; let heads = 0;
  for (const b of B) {
    if (b.t === 'h') body.push(new D.Paragraph({ heading: [0, D.HeadingLevel.HEADING_1, D.HeadingLevel.HEADING_2, D.HeadingLevel.HEADING_3][b.n], children: [new D.Bookmark({ id: 'h' + heads++, children: [new D.TextRun(b.x)] })], ...(b.n === 1 ? { border: { bottom: { style: D.BorderStyle.SINGLE, size: 8, color: 'C9A45C', space: 3 } } } : {}) }));
    else if (b.t === 'p') body.push(P(run(b.x))); else if (b.t === 'li') body.push(P(run(b.x), { numbering: { reference: 'dots', level: 0 }, spacing: { before: 40, after: 40 } })); else if (b.t === 'ol') body.push(P(run(b.x), { numbering: { reference: 'steps' + b.run, level: 0 }, spacing: { before: 40, after: 40 } }));
    else if (b.t === 'note') body.push(P(run(b.x), { shading: { type: D.ShadingType.CLEAR, fill: 'FBF3E2' }, border: { left: { style: D.BorderStyle.SINGLE, size: 24, color: '7A1A2C', space: 8 } }, indent: { left: 200 }, spacing: { before: 140, after: 140 }, keepLines: true }));
    else if (b.t === 'code') b.c.forEach((c, i) => body.push(new D.Paragraph({ children: [new D.TextRun({ text: c || ' ', font: mono, size: 18 })], shading: { type: D.ShadingType.CLEAR, fill: 'F6EFE2' }, border: { left: { style: D.BorderStyle.SINGLE, size: 24, color: 'C9A45C', space: 8 } }, indent: { left: 200 }, spacing: { before: i ? 0 : 100, after: i === b.c.length - 1 ? 100 : 0 }, keepLines: true, keepNext: i < b.c.length - 1 })));
    else if (b.t === 'img') { body.push(P([img(picture(p, l, b.f), b.w, b.cap)], { alignment: D.AlignmentType.CENTER, keepNext: true, spacing: { before: 160, after: 40 } }), P([new D.TextRun({ text: b.cap, size: 18, color: '6D5039' })], { alignment: D.AlignmentType.CENTER, spacing: { before: 0, after: 160 } })); }
    else if (b.t === 'tab') { const n = b.r[0].length, w = n === 2 ? [3084, 6554] : n === 3 ? [2506, 3566, 3566] : Array(n).fill(Math.floor(W / n)); w[n - 1] += W - w.reduce((a, c) => a + c, 0); body.push(new D.Table({ columnWidths: w, width: { size: W, type: D.WidthType.DXA }, rows: b.r.map((r, i) => new D.TableRow({ tableHeader: !i, cantSplit: true, children: r.map((c, j) => new D.TableCell({ width: { size: w[j], type: D.WidthType.DXA }, borders, margins: { top: 50, bottom: 50, left: 100, right: 100 }, ...(i ? {} : { shading: { type: D.ShadingType.CLEAR, fill: '7A1A2C' } }), children: [new D.Paragraph({ children: run(c, i ? { size: 19 } : { size: 19, bold: true, color: 'FFFFFF' }) })] })) })) }), P([], { spacing: { before: 0, after: 80 } })); }
  }
  const C = (t, size, o = {}) => new D.Paragraph({ alignment: D.AlignmentType.CENTER, spacing: { before: o.b || 0, after: o.a || 0 }, children: [new D.TextRun({ text: t, size, color: o.c })] }), hs = (size, before, after) => ({ run: { font, size, bold: true, color: '7A1A2C' }, paragraph: { spacing: { before, after }, keepNext: true } });
  // the contents are written out with links, so they are right in every word processor without an update
  const toc = B.filter(b => b.t === 'h').map((b, i) => ({ ...b, id: 'h' + i })).filter(b => b.n < 3).map(b => new D.Paragraph({ indent: { left: b.n === 2 ? 360 : 0 }, spacing: { before: b.n === 1 ? 120 : 10, after: 10 }, children: [new D.InternalHyperlink({ anchor: b.id, children: [new D.TextRun({ text: b.x, bold: b.n === 1 })] })] }));
  return new D.Document({ title: d.title + ': ' + d.meta.kind, creator: PROG[p].name, description: d.meta.kind, features: { updateFields: false },
    styles: { default: { document: { run: { font, size: 21, color: '241308', language: { value: { en: 'en-GB', ru: 'ru-RU', zh: 'zh-CN' }[l], eastAsia: 'zh-CN' } }, paragraph: { spacing: { line: 290, lineRule: D.LineRuleType.AUTO } } }, heading1: hs(34, 420, 140), heading2: hs(26, 280, 80), heading3: hs(22, 200, 60) } },
    numbering: { config: [{ reference: 'dots', levels: [{ level: 0, format: D.LevelFormat.BULLET, text: '•', alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 460, hanging: 280 } } } }] }, ...[...new Set(B.filter(b => b.t === 'ol').map(b => b.run))].map(n => ({ reference: 'steps' + n, levels: [{ level: 0, format: D.LevelFormat.DECIMAL, text: '%1.', alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 460, hanging: 360 } } } }] }))] },
    sections: [{ properties: { titlePage: true, page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      footers: { first: new D.Footer({ children: [new D.Paragraph('')] }), default: new D.Footer({ children: [new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: [new D.TextRun({ text: d.title + ' ' + V + '  ·  ', size: 17, color: '6D5039' }), new D.TextRun({ children: [D.PageNumber.CURRENT], size: 17, color: '6D5039' })] })] }) },
      children: [C(d.title, 60, { b: 1700, c: '7A1A2C' }), C(d.meta.kind, 34, { b: 120, a: 40 }), C(d.meta.for, 21), new D.Paragraph({ alignment: D.AlignmentType.CENTER, spacing: { before: 700, after: 500 }, children: [img(picture(p, l, 'home'), 92, d.title)] }), C(d.meta.version + ' ' + V, 21), C(d.meta.date, 21),
        new D.Paragraph({ pageBreakBefore: true, spacing: { after: 160 }, children: [new D.TextRun({ text: d.meta.contents, size: 34, bold: true, color: '7A1A2C' })] }), ...toc, new D.Paragraph({ children: [new D.PageBreak()] }), ...body] }] });
}

app.setPath('userData', path.join(require('os').tmpdir(), 'guides-make')); app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const jobs = []; for (const p in PROG) { for (const l of ['en', 'zh', 'ru']) jobs.push(['user', p, l, PROG[p].file + '-User-Manual-' + { en: 'English', zh: 'Chinese', ru: 'Russian' }[l]]); if (fs.existsSync(path.join(SRC, 'dev-en.md'))) jobs.push(['dev', p, 'en', PROG[p].file + '-Developer-Manual']); }
  for (const [kind, p, l, name] of jobs) {
    if (ONLY && !name.includes(ONLY)) continue; const d = text(kind, p, l), B = parse(d.body), tmp = path.join(app.getPath('userData'), 'g-' + process.pid + '.html'); fs.writeFileSync(tmp, html(d, B, p, l));
    const w = new BrowserWindow({ show: false, webPreferences: { javascript: false } }); await w.loadFile(tmp); const foot = `<div style="width:100%;text-align:center;font:8px ${FONT[l].replace(/"/g, '')};color:#6d5039">${esc(d.title)} ${V} &nbsp;·&nbsp; <span class="pageNumber"></span></div>`;
    const pdf = await w.webContents.printToPDF({ pageSize: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: foot, margins: { top: .75, bottom: .8, left: .8, right: .8 } }); w.destroy(); fs.rmSync(tmp, { force: true }); fs.writeFileSync(path.join(OUT, name + '.pdf'), pdf);
    const doc = await D.Packer.toBuffer(word(d, B, p, l)); fs.writeFileSync(path.join(OUT, name + '.docx'), doc); console.log(name, 'pdf ' + Math.round(pdf.length / 1024) + ' KB', 'docx ' + Math.round(doc.length / 1024) + ' KB');
  } app.quit();
}).catch(e => { console.error(e); app.exit(1); });
