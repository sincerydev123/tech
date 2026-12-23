'use strict';
// Writes Languages/en.txt, zh.txt and ru.txt from tools/texts.txt, tips.txt and help.txt and refuses incomplete or uneven rows.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
// texts.txt: the program; tips.txt: tooltips; help.txt: the help, made from the user manuals by guides/help.js
const rows = ['texts.txt', 'tips.txt', 'help.txt'].filter(f => fs.existsSync(path.join(__dirname, f))).flatMap(f => fs.readFileSync(path.join(__dirname, f), 'utf8').split(/\r?\n/).filter(l => l.trim() && l[0] !== '#').map(l => l.split(f === 'help.txt' ? '\t' : ' | ').map(x => x.trim())));
const seen = new Set(), bad = [], ph = s => (s.match(/\{\w+\}/g) || []).sort().join();
for (const r of rows) { if (r.length !== 4 || r.some(x => !x)) bad.push('columns: ' + r[0]); else { if (seen.has(r[0])) bad.push('twice: ' + r[0]); seen.add(r[0]); if (ph(r[1]) !== ph(r[2]) || ph(r[1]) !== ph(r[3])) bad.push('placeholders: ' + r[0]); } }
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
const head = '# Text of the program. To translate it, use the file language-main.txt.\r\n';
// the file that translators receive; the name of the language must stay on the first line, because the installer reads it there
const note = ['# ' + rows.find(r => r[0] === 'app.name')[1] + ': language file. 1. Write the name of your language after "language =", for example: language = Français', '# 2. Write its two-letter code after "language.code =", for example: language.code = fr', '# 3. Translate the text after each = sign. Do not change the word before the = sign.', '# 4. Keep words in braces such as {n} and the sign \\n (new line). Lines that you leave in English stay in English.', '# 5. Save the file (Notepad: File, Save). Keep it beside the installer and start the installer.', '#', '# 把每行等号后面的文字翻译成您的语言，保留 {花括号} 和 \\n，保存后与安装程序放在同一文件夹，再运行安装程序。', '# Переведите текст после знака =, сохраните {слова в скобках} и \\n, сохраните файл рядом с программой установки и запустите её.', ''];
fs.mkdirSync(path.join(root, 'Languages'), { recursive: true });
const top = ['language', 'language.code'], en = r => r[0] + ' = ' + r[1];
fs.writeFileSync(path.join(root, 'Languages', 'language-main.txt'), '\uFEFF' + top.map(k => en(rows.find(r => r[0] === k))).join('\r\n') + '\r\n' + note.join('\r\n') + rows.filter(r => !top.includes(r[0])).map(r => '\r\n' + en(r)).join('') + '\r\n');
['en', 'zh', 'ru'].forEach((l, i) => fs.writeFileSync(path.join(root, 'Languages', l + '.txt'), '\uFEFF' + head + rows.map(r => r[0] + ' = ' + r[i + 1]).join('\r\n') + '\r\n'));
console.log(rows.length + ' texts in 3 languages');
