'use strict';
// Builds the copy that runs without installation: dist/<File>-<version>-Portable.zip  (npm run portable)
// Inside: the program folder, language-main.txt to translate before the first start, and "Read me first.txt".
// The program sees Languages/setup/choice.txt = "portable" and then refuses to start until language-main.txt names a new language.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), pkg = require('../package.json'), NAME = pkg.build.productName, V = pkg.version, FILE = NAME.replace(/ /g, '-');
const DIST = path.join(ROOT, pkg.build.directories.output || 'dist'), SRC = path.join(DIST, 'win-ia32-unpacked'), DIR = path.join(DIST, 'portable', `${NAME} ${V}`), ZIP = path.join(DIST, `${FILE}-${V}-Portable.zip`);
const README = `${NAME} ${V} - without installation
====================================================

1. Unpack this ZIP file completely (right-click it, "Extract All..."). The program does not run from inside the ZIP file.
2. Open language-main.txt in the unpacked folder with Notepad and translate it into your language.
   At least change the first line, for example:   language = Español
   English, Chinese and Russian are built in and cannot be used here. Lines that you do not translate appear in English.
3. Save the file (in Notepad: File, Save; UTF-8 is best) and double-click "${NAME}.exe".
   The program starts in your language. Without a translated file it shows a warning and closes.

Later you can change the language in Settings, and translate more lines: save language-main.txt again and restart the program.
Your data is kept in %APPDATA%\\${NAME}. To remove the program, delete its folder.


${NAME} ${V} - 免安装版
====================================================

1. 请先完整解压此 ZIP 文件（右键单击，选择"全部解压缩..."）。程序无法在 ZIP 文件内直接运行。
2. 用记事本打开解压后文件夹中的 language-main.txt，翻译成您的语言。
   至少修改第一行，例如：   language = Español
   英语、中文和俄语已内置，不能在此使用。未翻译的行将以英语显示。
3. 保存文件（记事本：文件，保存；最好使用 UTF-8），然后双击"${NAME}.exe"。
   程序将以您的语言启动。如果文件未翻译，程序会显示警告并关闭。

以后可以在"设置"中更改语言；也可以继续翻译更多行：再次保存 language-main.txt 并重新启动程序。
您的数据保存在 %APPDATA%\\${NAME}。删除程序文件夹即可移除程序。


${NAME} ${V} - без установки
====================================================

1. Полностью распакуйте этот ZIP-файл (щёлкните правой кнопкой, «Извлечь все...»). Изнутри ZIP-файла программа не работает.
2. Откройте language-main.txt в распакованной папке в Блокноте и переведите его на свой язык.
   Измените хотя бы первую строку, например:   language = Español
   Английский, китайский и русский встроены и здесь не подходят. Непереведённые строки показываются по-английски.
3. Сохраните файл (Блокнот: Файл, Сохранить; лучше в UTF-8) и дважды щёлкните «${NAME}.exe».
   Программа запустится на вашем языке. Без переведённого файла она покажет предупреждение и закроется.

Позже язык можно сменить в настройках, а перевод дополнить: снова сохраните language-main.txt и перезапустите программу.
Ваши данные хранятся в %APPDATA%\\${NAME}. Чтобы удалить программу, удалите её папку.
`.replace(/\n/g, '\r\n');

(async () => {
  if (!process.argv.includes('--no-build')) { // the program folder, exactly as the installer would contain it
    const b = require('electron-builder'); await b.build({ targets: b.Platform.WINDOWS.createTarget('dir', b.Arch.ia32), publish: 'never' });
  }
  if (!fs.existsSync(path.join(SRC, NAME + '.exe'))) throw Error('missing ' + path.join(SRC, NAME + '.exe'));
  fs.rmSync(DIR, { recursive: true, force: true, maxRetries: 5 }); fs.mkdirSync(path.dirname(DIR), { recursive: true }); fs.cpSync(SRC, DIR, { recursive: true });
  const setup = path.join(DIR, 'Languages', 'setup'); fs.rmSync(setup, { recursive: true, force: true }); fs.mkdirSync(setup, { recursive: true });
  fs.writeFileSync(path.join(setup, 'choice.txt'), 'portable');
  fs.copyFileSync(path.join(ROOT, 'Languages', 'language-main.txt'), path.join(DIR, 'language-main.txt'));
  fs.writeFileSync(path.join(DIR, 'Read me first.txt'), '\uFEFF' + README);
  for (const f of fs.readdirSync(DIR)) if (/key|test/i.test(f)) throw Error('unexpected file in the program folder: ' + f);
  fs.rmSync(ZIP, { force: true }); execFileSync(require('7zip-bin').path7za, ['a', '-tzip', '-mx=7', '-bd', '-bso0', ZIP, DIR], { stdio: 'inherit' });
  console.log(`${ZIP}  ${Math.round(fs.statSync(ZIP).size / 1048576)} MB`);
})().catch(e => { console.error(e); process.exit(1); });
