=== meta
kind = Developer manual
for = From the first installation of the tools to the finished program
version = Version
date = December 2026
contents = Contents
page = Page
=== setup
# Set up the development computer
## What you need
| Tool | Version | Why |
|---|---|---|
| Windows | 10 or 11, 64-bit | The installer is built on Windows. The finished program is made for Windows 7 to 11, 32-bit and 64-bit. |
| Node.js | 18 or newer (made with 24.18) | Runs the tools and the tests. It includes npm. Install it before the setup. |
| Free disk space | about {DISK} | Tools, build folder and installer. |
| Packages | included | Everything else is in the folder packages of the project. |
| Text editor | any, for example Visual Studio Code | The project is plain JavaScript, HTML and CSS. There is no compile step. |
## First setup (one click)
1. Install Node.js. The installers are in the folder Node.js next to the project folder: node-v24.18.0-x64.msi for 64-bit Windows, node-v22.24.0-x86.msi for 32-bit Windows.
2. Copy the project folder {DIR} to the computer.
3. Double-click **setup.cmd** in the project folder.
setup.cmd installs everything from the folder packages:
| Part of packages | What it is |
|---|---|
| npm-cache | all npm packages of package-lock.json (Electron, electron-builder and their parts) |
| electron | Electron 22.3.27 for 32-bit Windows, as the zip file from which the Electron package installs itself |
| electron-builder | the installer tools NSIS and winCodeSign; setup.cmd copies them to %LOCALAPPDATA%\electron-builder\Cache, where `npm run dist` looks for them |
At the end setup.cmd runs `npm test`. The last lines must say "all passed" and "Setup finished". Then `npm start` opens the program from the source folder.
The manual tools in the folder guides have their own setup.cmd.
> setup.cmd sets `npm_config_arch=ia32`, like the file .npmrc. It makes npm install the 32-bit Electron, which runs on all supported Windows versions. The installer packs exactly this copy of Electron.
**After a change of the packages** (for example a newer Electron): install the new versions with `npm install`, which takes them from the npm registry, then refill the folder packages: `npm ci --cache packages\npm-cache --ignore-scripts` in a copy of the project, and copy the new Electron zip from %LOCALAPPDATA%\electron\Cache into packages\electron.
## If the setup fails
| Problem | Solution |
|---|---|
| setup.cmd says "Node.js is not installed" | Install Node.js, close the command window and double-click setup.cmd again. |
| npm reports ENOTCACHED | A package is missing in packages\npm-cache, usually after package.json was changed. Refill the folder packages as described above. |
| "Electron failed to install correctly" | Run setup.cmd again, or `node node_modules/electron/install.js` with `electron_config_cache` set to the folder packages\electron. Newer versions of npm can block install scripts; allow the script of Electron with `npm approve-scripts electron` and repeat. |
| The program does not open and prints Node.js errors | The variable ELECTRON_RUN_AS_NODE is set. Some editors do this in their terminal. Remove it: `set ELECTRON_RUN_AS_NODE=` in cmd, `Remove-Item Env:ELECTRON_RUN_AS_NODE` in PowerShell. |
| The build stops with "cannot create symbolic link" | Turn on Developer Mode in the Windows settings, or run the command window as administrator once. |
=== everyday
# Everyday work
| Command | What it does |
|---|---|
| `npm start` | Opens the program from the source folder. Change a file, close the program and start it again. |
| `npm run texts` | Writes the language files from tools/texts.txt, tools/tips.txt and tools/help.txt and checks them. |
| `npm test` | Fast checks without a window: {TESTWHAT}. |
| `npm run dist` | Builds the installer in the folder dist. |
| `npm run portable` | Builds the copy without installation: dist/{FILE}-<version>-Portable.zip. |
To look into the running page (elements, console, network), start the program with a debugging port:
```
npx electron . --remote-debugging-port=9222
```
Then open `chrome://inspect` in Chrome or Edge. The installed program writes errors to `errors.log` in its data folder.
=== arch
# How the program is built up
The program is an Electron 22.3.27 application. Version 22 is the last one that supports Windows 7. There is no framework and no bundler: the browser part loads the files one after another with script tags.
| Part | Files | Task |
|---|---|---|
| Main process | main.js, common.js{EXTRAFILES} | Window, saved data, language files, music files. It is the only part that can reach the disk. |
| Bridge | preload.js | Gives the page one object: `host.call(name, ...)` and `host.on(name, fn)`. |
| Page | app/index.html and the scripts in app/ | Everything the user sees and hears. It runs in a sandbox without access to Node.js. |
## Start of the program
1. main.js registers the address `app://local/`, which serves only files from the folder app. All other addresses are blocked, so the program uses only its own files and the files the user chooses.
2. The page loads the scripts and calls `K.start({...})`.
3. kit.js loads the settings, then asks `languages:setup` for the language that was chosen in the installer. If there is none, it shows the language chooser, which has no English sentence in it.
4. The user chooses a profile{PROFILE}, and the first room is drawn.
## Shared files
Ear Trainer, Practice Studio and Masterclass are three separate projects. They do not need each other and exchange no data. The following files have the same content in each project. If you improve one, copy it to the other projects.
| File | Task |
|---|---|
| app/kit.js | Frame: top bar, rooms, dialogs, settings, profiles, language chooser, controls, tooltips, help. Global name `K`. |
| app/kit.css | Both looks, all controls. |
| app/art.js | Drawings: foyer, instruments, gradients. Global name `Art`. |
| app/fx.js | Sound effects and background music. Global name `Fx`. |
| common.js | Language files and music files in the main process. |
| build/installer.nsh | Language page of the installer. |
| tools/texts.js, tools/drive.js, test/shell.js, test/tips.js | Language tool, test driver, shared tests. |
| main.js (except Masterclass, which adds its own protection) | Window, window title, taskbar identity. |
=== rooms
# Rooms and controls
A room is an object. All rooms are given to `K.start` in the order of the piano keys:
```
const myRoom = {
  id: 'my',                  // short name, used by K.go('my')
  title: 'room.my',          // key of the text
  icon: 'M4 21V9l8-6 8 6v12',// SVG path in a 24 x 24 box
  view() { return `<div class="p">${K.btn('hello', K.t('my.hello'))}</div>`; },
  on: { hello(value) { K.toast('Hello'); } },     // clicks on data-act="hello"
  input: { vol(value) { /* a slider moves */ } }, // data-in="vol"
  change: { inst(value) { /* a list changes */ } }, // data-ch="inst"
  key(e) { if (e.key === ' ') { /* ... */ return true; } }, // true: key was used
  leave() { /* stop sounds */ }
};
```
`K.draw()` calls `view()` again and replaces the room. Always write texts through `K.t('key')` and user data through `K.esc(text)`.
| Function | Task |
|---|---|
| `K.t(key, {n: 3})` | text in the present language; {n} is replaced |
| `K.btn(act, label, {v, cls, off, title})` | button; `cls: 'b2'` for the quiet kind |
| `K.seg(act, [[value, label], ...], present)` | row of choices |
| `K.slide`, `K.knob`, `K.str` | slider, rotary knob, string that shows a percentage |
| `K.open(dialog)`, `K.close()`, `K.ask(title, text, yes)` | dialogs; `ask` returns a promise |
| `K.toast(text)` | short message at the bottom |
| `K.S`, `K.saveS()` | settings of the program and how to save them |
**To add a room:** write the object, add it to the list in `K.start`, add its texts to tools/texts.txt and its tooltips to tools/tips.txt, run `npm run texts`, and add it to the layout test in test/app.js. The navigation has space for eight keys.
## Tooltips
Every control shows a short explanation when the mouse rests on it for about half a second. kit.js finds the text by itself, so most controls need no extra attribute:
| Element | Keys that are tried, in this order |
|---|---|
| `data-tip="text"` | this text (already translated) |
| `data-tk="key"` | this key |
| piano key `data-go` | `tip.room.<id>`, with the room name and Alt+n in front |
| `data-act`, `data-in`, `data-ch`, `data-k`, `data-t` | `tip.<scope>.<name>.<v>`, `tip.<name>.<v>`, `tip.<scope>.<name>`, `tip.<name>` |
| anything with `title` | the title (moved to `data-title`, so that Windows shows no second tooltip) |
`<scope>` is the id of the open room, or the `tip` name of the open dialog (for example `set`, `help`, `prof`). `<name>` is the value of `data-act`; for the other attributes it is `in.<id>`, `ch.<id>`, `k.<id>` or `t.<id>`. Example: `<button data-act="rec">` in the room `co` uses `tip.co.rec`.
The tooltips are in tools/tips.txt, in the same four columns as texts.txt. A tooltip is a short sentence that says what the control does and, if there is one, its key. test/tips.js fails if a visible control has no tooltip.
## Window title and taskbar
The window title is the name of the program in the present language (`app.name`). Windows shows it on the taskbar when the mouse rests on the icon. main.js reads the language before the window opens (`common.title()`), so even the first frame has the right name, and kit.js sets `document.title` after every change of language. main.js also sets the AppUserModelID (`local.music.eartrainer`, `local.music.practicestudio`, `local.music.masterclass`, the same as `appId` in package.json), so the taskbar groups the window with the shortcut the installer made, and the name of a pinned icon follows the language.
## Help
The Help window (F1) shows the chapters of the user manual. guides/help.js cuts them from guides/src/user-*.md and writes tools/help.txt (one row per chapter title and text) and app/help.json (which chapter and heading belongs to which room). Marks in the manual like `# Lesson {#les}` connect a heading with a room; `{#*}` is the chapter for rooms without their own; `{#-}` leaves a chapter out of the help. After a change of the manual run `node guides/help.js` and `npm run texts` in every project.
=== looks
# Looks: Classic and Modern
The frame element has the class `app c` for Classic or `app g` for Modern. The user changes the look in Settings or with the sun/moon button in the top bar (`data-t="look"` in kit.js); both write `K.S.look`. Each look is a block of CSS variables at the top of app/kit.css. A control is written once and takes its colours, borders, gradients and shadows from these variables.
- Change a colour or a shadow in the blocks `.app.c { ... }` and `.app.g { ... }`, not in the single controls.
- Sizes use `em`, and the size of the frame follows the window. Do not use fixed pixels.
- Depth comes from three layers: a light edge at the top, a gradient in the body, and two shadows (one near, one far). Keep the light from above.
- Do not put an SVG filter on a line that is exactly horizontal or vertical. Chromium does not draw it.
- `K.S.calm` (Less movement) must stop every animation that you add.
**Motion.** Each look has its own animations, at the end of app/kit.css. kit.js calls `motion('room')` when another room opens, `motion('dlg')` when a dialog opens and `motion('look')` when the look changes. For the next 900 ms, draw() puts the class `an-room`, `an-dlg` or `an-look` on the frame, together with the CSS variable `--el` (minus the time since the start) and `--dir` (1 or −1, the side of the pressed key). Every animation in these rules starts with `animation-delay: var(--el)`, so a page that is drawn again during the motion goes on from the same point instead of starting again.
| Look | Room | Dialog | Look change |
|---|---|---|---|
| Classic (`.c`) | fades in from sepia like a stage; panels rise one after another; the room name appears | slides up like a sheet of paper | short warm fade |
| Modern (`.g`) | slides in from the side of the pressed key; panels spring into place; the pressed key lights up | springs open | short flash of light |
Less movement (`.calm`) switches all of it off. The Windows setting for fewer animations (`prefers-reduced-motion`) is deliberately not followed: the client asked for rich motion, and many Windows computers have that setting on without the user knowing. Less movement is the one switch. tools/drive.js finishes all animations before it takes a picture, so the pictures for the manuals are never caught in the middle.
## An instrument for each program
Each program passes its instrument to `K.start({ menu })`: Practice Studio `'piano'`, Ear Trainer `'harp'`, Masterclass `'organ'`. kit.js puts it on `<html data-menu="...">` and on the menu (`<nav class="kb harp">`), and `K.menu` returns it.
| Instrument | Menu at the bottom | Menu sound | Stage in art.js | Pointer over controls |
|---|---|---|---|---|
| piano | piano keys with black keys between them | sampled piano through `opt.key` | piano, cello and guitar (`Art.scene`) | conductor's baton |
| harp | a harp neck with one string per room; a string swings when it is pressed | `pluck` | concert harp (`Art.harp`) | tuning fork |
| organ | round stop knobs with label plates; a knob is pulled out when pressed | `pipe` | organ façade (`Art.organ`) and music stand (`Art.stand`) | pen nib |
The styles are the blocks `.kb.harp` and `.kb.organ` in app/kit.css. Each program also has its own accent colour and `--glow` there (`html[data-menu=...] .app.c` and `.app.g`). To give a program another instrument, add a value for `menu`, the styles of its menu, a part in `Art.scene` and a pointer.
## Dream layer
`K.Dream` (in kit.js) adds a fixed layer `<div class="amb">` above the page. It does not take clicks (`pointer-events: none`).
- 22 small lights (`.mote`) rise slowly and twinkle. Each has random CSS variables for size (`--s`), duration (`--d`), twinkle (`--w`) and drift (`--x`). In the harp program some are notes (♪ ♫), drawn by CSS from `data-g` so that they are not part of the page text.
- A soft gleam (`.sweep`) passes over the window, and a coloured glow (`.aura`) breathes slowly.
- A press on any button makes sparks at the pointer (`burst`). `Fx.play('right')` and `Fx.play('done')` send the event `cheer`, and the layer answers with stars and a ring.
- The class of the layer follows the look and the instrument (`amb c harp`), so each has its own colours. With `.calm` the layer is hidden and nothing is made.
## Mouse pointers
The pointers are small SVG pictures (32 × 32) written into app/kit.css as data addresses, so no files are needed. `--cur` is the arrow of each look, and `--curp` is the pointer over things that can be pressed, chosen per instrument. Inputs for text keep the text cursor. To change a pointer, edit its SVG, encode it (`#` must be `%23`) and keep the hotspot numbers after the address. The test "own mouse pointers load" in test/shell.js loads both pictures.
=== texts
# Languages
## The three built-in languages
All texts are in one table, tools/texts.txt. Every row has four columns:
```
key | English | Chinese | Russian
co.bpm | Average tempo: {n} | 平均速度：{n} | Средний темп: {n}
```
`npm run texts` reads tools/texts.txt, tools/tips.txt (tooltips) and tools/help.txt (the help, made by guides/help.js; tab-separated) and writes Languages/en.txt, zh.txt, ru.txt and language-main.txt. It stops with a message when a column is missing, a key appears twice, or the words in braces are not the same in all languages. Never edit the files in Languages by hand.
## Other languages without programming
language-main.txt is the file for translators. It contains all texts, also the tooltips (`tip.` lines) and the help chapters (`help.` lines, with `\n` for a new line), so a translated file changes everything. Give it to the user together with the installer. The first line holds the name of the language and the second line its code. The reader in common.js accepts UTF-8, UTF-16 and the old Windows code pages.
Translated files are stored in the data folder under Languages. A line whose words in braces do not match the English line is left out, and the English text appears instead.
## Where the first language comes from
| Order | Source |
|---|---|
| 1 | The language the user chose before in the program |
| 2 | Languages/setup/choice.txt in the program folder, written by the installer: `en`, `zh`, `ru` or `file` (the item "Custom language"; then language-main.txt lies next to it) |
| 3 | The language chooser at the first start |
A new choice in the installer (for example during an update) wins once over the earlier choice. In the copy without installation, choice.txt says `portable`, and the translated language-main.txt next to the program is the source (see "The copy without installation").
A language that came from the installer or from the copy without installation is written to `first.id` in the folder Languages of the data folder. `languages()` in common.js puts it first in every list of languages, before English, Chinese and Russian.
## Add a fourth built-in language
Add a column to tools/texts.txt, extend the list `['en', 'zh', 'ru']` and the column count in tools/texts.js, the order in common.js (`languages`), the list in build/installer.nsh (`ApPage`, `ApSel`, `ApLeave`, `ApDefaults`), `installerLanguages` in package.json if the installer itself should speak it, guides/help.js and the manual, and the language in test/app.js and test/tips.js.
=== fxsec
# Sound effects and background music
- **Effects** are made by code in app/fx.js, so there are no sound files. Play one with `Fx.play(name)`. kit.js chooses the sound that fits the control:
| Name | Sound | Used for |
|---|---|---|
| note | a piano-like note (`Fx.play('note', midi)`) | the piano keys of the menu when a program has no `opt.key`. Practice Studio plays its sampled piano through `opt.key`. |
| pluck | a harp string (Karplus-Strong) | the harp menu of Ear Trainer |
| pipe | a soft organ pipe with a little breath | the organ menu of Masterclass |
| tap | soft felt click | ordinary buttons |
| toggle | two quick clicks, like a latch | buttons with `aria-pressed`: switches and choices |
| tick | very short click, at most every 45 ms | knobs, sliders and the − / + buttons of a knob |
| open, close | soft rising or falling rustle | a dialog opens or closes |
| page | short paper sound | buttons that turn a page (`back`, `fwd`, `page`, `chap`, `pg`) |
| look | a sweep and a low knock | the sun/moon button |
| right, wrong, done | | answers and finished pieces |
All sounds except `note`, `pluck` and `pipe` have no clear pitch, so that they do not disturb the ear. To give a new kind of control its own sound, add it to `SET` in app/fx.js and choose it in the click handler of kit.js.
- **Background music** always comes from the user. The program must not contain any. The main process copies chosen files to the folder Music in the data folder and serves them as `app://local/my-music/<id>.<type>`.
- `K.start` takes two functions: `music()` returns true when music may play now, and `quiet()` returns true when effects are allowed. {MUSICWHEN}
- Settings: `fx` (on/off), `fxVol`, `music` (on/off, off at first), `musicVol`.
=== ipc
# Calls between page and main process
Every call goes through `host.call(name, ...)` and returns a promise. The main process refuses calls that do not come from the program's own window.
| Name | Values | Result |
|---|---|---|
| info | | version, name, data folder, language of Windows |
| load, save | name, value | reads or writes data/<name>.json |
| log | text | adds a line to errors.log |
| fullscreen | | switches full screen |
| pdf | HTML, file name | asks for a place and writes a PDF report |
| languages | | all languages with their texts |
| languages:setup | | the choice made in the installer |
| languages:import | | asks for a translated file and adds it |
| languages:pattern | language code | saves the present texts as language-main.txt |
| languages:drop | language code | removes a language added by the user |
| music:list, music:add, music:drop | dialog title or id | the user's own music |
=== datasec
# Saved data
The data folder is {DATA}.
| Place | Content |
|---|---|
| data/settings.json | language, look, volumes, profiles |
{DATAROWS}
| data/music.json, Music/ | list and copies of the user's own music |
| Languages/ | languages added by the user |
| errors.log | messages for support |
Every file is first written under a temporary name and then renamed, and the last version is kept as .bak. A power cut can never leave half a file. If a file is damaged, the program reads the .bak file.
When you change the form of saved data, read the old form as well. Users keep their data when they update.
=== build
# Build the installer
1. Raise `version` in package.json.
2. Run `npm run texts`, `npm test` and the tests with a window (see the chapter "Tests").
3. Run `npm run dist`. The result is dist/{FILE}-Setup-<version>.exe. The finished program without an installer is in dist/win-ia32-unpacked.
4. Install it on a test computer, open every room, and remove it again.
5. Run `npm run portable` and `node test/portable.js` (see below).
6. Give the user the installer, the portable ZIP file, Languages/language-main.txt and the manuals.
## The copy without installation
`npm run portable` (tools/portable.js) builds the program folder like the installer would install it, then adds:
- Languages/setup/choice.txt with the word `portable`;
- language-main.txt in the top folder, in English, for the user to translate;
- "Read me first.txt" in English, Chinese and Russian.
It packs the folder with 7-Zip (from electron-builder) into dist/{FILE}-<version>-Portable.zip.
When choice.txt says `portable`, main.js asks `common.gate()` before it opens a window. The program stops with a warning (exit code 3, a line in errors.log) while language-main.txt beside the .exe file is missing or its first line names English, Chinese or Russian (also 中文, Русский, en, zh, ru). Once a translated file has been taken, the language is stored in the settings and the file no longer blocks the start. A changed file (new date) is taken again at the next start, like a file from the installer. The data folder is the same as for the installed program.
`node test/portable.js` checks all of this on the built folder.
The settings are in package.json under `build`. The package is 32-bit and therefore runs on all supported Windows versions.
## The language page
The installer itself speaks English, Chinese and Russian (`installerLanguages` in package.json). Its first small window asks which of the three to use.
build/installer.nsh adds the page "Program language" after the choice of the folder. Its list has four items: English, 中文, Русский and **Custom language**. The button **language-main.txt...** is enabled only while Custom language is selected (`ApSel`); below the list the page shows the name of the chosen file's language and its path. If Custom language is selected without a file, the page does not let the user go on (`ApLeave`). Save installer.nsh as UTF-8 with BOM. Without the BOM, NSIS shows wrong characters.
The page selects its item by itself, in this order: `/LANGFILE` or `/APPLANG` on the command line; a translated language-main.txt next to the installer (Custom language); during an update the language in the user's settings, also an own language; otherwise the language of Windows (Chinese, Russian, else English).
## Installation without questions
For computer rooms, the installer can run without windows:
```
{FILE}-Setup-{V}.exe /S /APPLANG=zh
{FILE}-Setup-{V}.exe /S /LANGFILE=C:\folder\language-main.txt
{FILE}-Setup-{V}.exe /S /allusers /D=C:\Programs\{NAME}
```
`/APPLANG` accepts en, zh and ru. `/allusers` needs administrator rights. `/D` must be the last option.
## Digital signature
The installer is not signed, so Windows shows a warning. To sign it, buy a code signing certificate, set the variables `CSC_LINK` (path of the .pfx file) and `CSC_KEY_PASSWORD`, and run `npm run dist` again.
=== tests
# Tests
The tests with a window start the real program with an empty temporary data folder. They never touch your own data. The window is outside the screen, so you can continue working. They set the variable MUSIC_TEST, and MUSIC_DATA for the folder.
```
node test/run.js
node test/shell.js
{TESTCMDS}
```
{TESTTEXT}
`node test/tips.js` (in every project) goes through every room and window in English, Chinese and Russian. It fails if a visible control has no tooltip, if an English sentence is left in Chinese or Russian (also in tooltips), if the window title does not follow the language, if Help does not open at the chapter of the room, or if the sun/moon button does not change the look.
To test the finished program instead of the source, add its path as the last value:
```
node test/shell.js "dist\win-ia32-unpacked\{NAME}.exe"
```
`node test/portable.js` checks the copy without installation (built by `npm run portable`). In Masterclass, `node test/knob.js` drives the speed and volume knobs of the lesson player with real mouse events.
The layout tests go through all rooms in both looks and several window sizes and report every text that is cut off. Run them after every change of a text or of the CSS. The second value is a folder for pictures; a minus sign means no pictures.
=== manuals
# Manuals
The manuals are made from the texts in guides/src. One source gives the PDF and the Word file.
```
cd guides
setup.cmd
node pictures.js {SHORT} en C:\pictures
node pictures.js {SHORT} zh C:\pictures
node pictures.js {SHORT} ru C:\pictures
node help.js
..\{DIR}\node_modules\electron\dist\electron.exe build.js C:\pictures out {FILE}
```
The last command uses the Electron of the project. The pictures of the installer page are in guides/installer-pictures. They are taken by hand: to change one, save the new picture as C:\pictures\g\{SHORT}-en-4.png (also zh and ru), which is used before the one in guides/installer-pictures. The Masterclass pictures use the sample lessons in masterclass/test/samples.
=== usage
# Use of the program
This chapter shows the whole way from the installer to daily use, so that you can check a new version. The user manual describes every room in detail.
1. Optional: translate language-main.txt and save it next to the installer.
2. Open {FILE}-Setup-{V}.exe, choose the installer language, user and folder.
3. On the page "Program language", choose the language and press Install. The first window must already be in this language.
![The page "Program language" in the installer](inst|62)
{USAGE}
![Settings](settings|80)
Check in Settings: change the language, change between Classic and Modern, turn effects on and off, add a music file, turn the music on, and remove the file again.
=== trouble
# Common problems
| Problem | Reason and solution |
|---|---|
| A text appears as "co.newkey" | The key is missing. Add it to tools/texts.txt and run `npm run texts`. |
| The program starts in the wrong language | Look into Languages/setup/choice.txt in the program folder, and into `lang` in data/settings.json. |
| A changed text does not appear | You changed a file in Languages. Change tools/texts.txt instead. |
| The build shows "file is locked" | The program in dist is still running. Close it. |
| Wrong characters in the installer page | build/installer.nsh was saved without the UTF-8 BOM. |
| A second window does not open | This is intended: only one copy of the program runs at a time. |
{TROUBLE}
=== licences
# Third-party work
The file LICENSES.txt lists all parts with their licences. It is installed with the program and must stay with it.
{LICENCES}
=== ear
name = Ear Trainer
DISK = 1.5 GB
TESTWHAT = spelling of notes, 1500 harmony progressions, melodies, the learning model, language files
EXTRAFILES = 
PROFILE = 
MUSICWHEN = In Ear Trainer, music plays only in the foyer and in Progress, and never while a question sounds.
DATAROWS = | data/ear-<profile>.json | results, learning model and exams of one student |
SHORT = ear
TESTCMDS = node test/app.js
TESTTEXT = | Test | What it checks | ¶ |---|---| ¶ | run.js | theory, learning model, language files; no window | ¶ | shell.js | first start, languages, effects, music, both looks | ¶ | app.js use | answers questions in every room, exam, report | ¶ | app.js | everything, including the layout in three languages |
USAGE = 4. Enter a name and press Add. ¶ 5. Open Intervals, press Space, and answer with a number key. The colour and the sound show whether the answer is right. ¶ 6. Open Harmony, choose the chords in order and press Check. The score appears. ¶ ![Harmony after "Check"](hm) ¶ 7. Open Progress, make a short exam and save the result as PDF.
TROUBLE = | No sound in one instrument | A file in app/sounds is missing. Run tools/make-sounds.js again, so that index.json fits the files. |
LICENCES = - Electron 22.3.27 (MIT), includes Chromium and Node.js ¶ - Fonts Playfair Display, Exo 2, Golos Text (SIL Open Font License 1.1) ¶ - VexFlow 4.2.3, music notation (MIT) ¶ - Salamander Grand Piano by Alexander Holm (Creative Commons Attribution 3.0) ¶ - FluidR3 GM SoundFont by Frank Wen (MIT)
---
# What this manual covers
Ear Trainer is an ear-training program for university students that works entirely on the user's computer. This manual explains how to set up the tools, change the program, test it, build the installer and use the result.
<<setup>>
# Folder structure
```
ear-trainer/
  main.js            window, saved data, blocked addresses
  common.js          language files, music files
  preload.js         bridge between page and main process
  package.json       versions, commands, installer settings
  app/
    index.html       loads the scripts in the right order
    kit.js  kit.css  frame, controls, both looks
    art.js  fx.js    drawings, sound effects and music
    theory.js        note names, intervals, chords, scales, harmony, dictation
    adaptive.js      learning model
    notation.js      draws music with VexFlow
    sound.js         plays the instruments
    ear.js           the eight rooms, exam, reports
    lib/  fonts/  sounds/
  Languages/         made by "npm run texts"
  tools/             texts.txt, texts.js, drive.js, make-sounds.js
  test/              run.js, shell.js, app.js
  build/             icon, language page of the installer
```
<<everyday>>
<<arch>>
<<rooms>>
# Music theory and learning model
## theory.js
Pure code without a window, global name `Theory`. It makes every question: intervals, chords, scales, four-part progressions and melodies. The harmony writer checks each progression for parallel fifths and octaves, voice ranges and the resolution of leading notes and sevenths. `test/run.js` checks 1500 progressions note by note with independent rules.
## adaptive.js
| Step | How it works |
|---|---|
| Estimate | Logistic regression, updated after every answer, gives the probability of a right answer for each item, with a floor for guessing. |
| Learning | Every answer changes the values of the item, of its group and of the student. |
| Forgetting | The estimate falls slowly while an item is not practised. |
| Choice | Items near a probability of 75 percent are preferred. New and confused items get more weight. |
The user manual explains these steps without technical words, as "the AI tutor". Keep both in step when you change the model.
**Tuning test.** `Staircase` in adaptive.js: after right answers the difference in cents becomes smaller, after a mistake larger. It settles on the smallest difference heard about 79 percent of the time; the turning points give the threshold.
The model is stored with the profile. It was checked with simulated students, not with a real class. If you collect real answers with the consent of the students, compare the predicted and the real share of right answers first.
## Add an exercise
1. Add the material to theory.js, with a level.
2. Add its name to tools/texts.txt in all languages.
3. Add a check to test/run.js.
## Sounds
app/sounds contains one MP3 file for every third semitone of each instrument, and index.json lists them. sound.js takes the nearest file and changes its speed. tools/make-sounds.js makes these files from the original sound banks named in LICENSES.txt.
## The piano of Dictation
A click on a key of the dictation piano (`data-act="pk"` in ear.js) writes the note, plays it and keeps the key pressed for 420 ms: `pk()` stores `press`, and `pressed()` gives the key the class `pkd`, which lowers it and adds a gold glow and a ring (`pk-dip`, `pk-glow`, `pk-ring` in kit.css). A redraw during this time keeps the motion going through a negative `animation-delay`.
<<looks>>
<<texts>>
<<fxsec>>
<<ipc>>
<<datasec>>
<<tests>>
<<build>>
<<usage>>
<<manuals>>
<<trouble>>
<<licences>>
=== studio
name = Practice Studio
DISK = 1.5 GB
TESTWHAT = built-in pieces, studies, sight-reading, MIDI import, language files
EXTRAFILES = , extra.js
PROFILE = 
MUSICWHEN = In Practice Studio, music plays only in the foyer, the library and Progress, and never while the microphone is on.
DATAROWS = | data/studio-<profile>.json | results, minutes and settings of one student | ¶ | data/score-<id>.json | scores added by the user |
SHORT = studio
TESTCMDS = node test/app.js use ¶ node test/app.js use2 ¶ node test/app.js en ¶ node test/app.js zh ¶ node test/app.js ru
TESTTEXT = | Test | What it checks | ¶ |---|---| ¶ | run.js | scores, studies, MIDI import, language files; no window | ¶ | shell.js | first start, languages, effects, music, both looks | ¶ | app.js use | MusicXML import and the coach, with played mistakes that it must find | ¶ | app.js use2 | piano, guitar, orchestra, tuner, metronome, report | ¶ | app.js mic | the real way through the microphone; needs a MIDI score and a WAV recording of it: `node test/app.js mic - "" score.mid take.wav` | ¶ | app.js en, zh, ru | layout in one language |
USAGE = 4. Enter a name and press Add. Choose the instrument in the foyer. ¶ 5. Open Coach, press Space, play, and wait for the result. ¶ ![The coach marks every note](co) ¶ 6. Open Orchestra, press Measure once, and play with "Follows me". ¶ 7. Open Library and add a MusicXML file.
TROUBLE = | The coach marks good notes as wrong | Listen to the recording with "Hear my take". Echo, a loud metronome or a second instrument are the usual reasons. | ¶ | The analysis is slow | The processor has no SIMD, or another program uses it. One minute of music normally needs a few seconds. |
LICENCES = - Electron 22.3.27 (MIT), includes Chromium and Node.js ¶ - Fonts Playfair Display, Exo 2, Golos Text (SIL Open Font License 1.1) ¶ - VexFlow 4.2.3, music notation (MIT) ¶ - Salamander Grand Piano by Alexander Holm (Creative Commons Attribution 3.0) ¶ - FluidR3 GM SoundFont by Frank Wen (MIT) ¶ - Basic Pitch model by Spotify (Apache License 2.0) ¶ - ONNX Runtime Web 1.14.0 by Microsoft (MIT)
---
# What this manual covers
Practice Studio is a practice room with a coach that listens. It works entirely on the user's computer. This manual explains how to set up the tools, change the program, test it, build the installer and use the result.
<<setup>>
# Folder structure
```
practice-studio/
  main.js            window, saved data, blocked addresses
  common.js          language files, music files
  extra.js           saves a recording as a WAV file
  preload.js         bridge between page and main process
  package.json       versions, commands, installer settings
  app/
    index.html       loads the scripts in the right order
    kit.js  kit.css  frame, controls, both looks
    art.js  fx.js    drawings, sound effects and music
    theory.js        note names, scales, chords
    score.js         score format, MusicXML and MIDI import, built-in pieces
    staff.js         draws scores with VexFlow
    sound.js         plays the instruments
    mic.js  tap.js   microphone, live pitch, recording
    listen.js        pitch tracking, comparison with the score, score following
    ai/              note recognition model, ONNX Runtime, background worker
    studio.js        the eight rooms and reports
    lib/  fonts/  sounds/
  Languages/         made by "npm run texts"
  tools/             texts.txt, texts.js, drive.js, make-sounds.js
  test/              run.js, shell.js, app.js
  build/             icon, language page of the installer
```
<<everyday>>
<<arch>>
<<rooms>>
# Listening and scores
## Score format
Every score has this form, whatever it was made from. Times are in quarter notes:
```
{ id, title, by, fifths, mode, bpm,
  bars:  [{ t, n, d }],                  // start, beats, beat unit
  parts: [{ name, inst, clef,
            notes: [{ m, s, a, o, t, d }] }] }  // MIDI number, step, accidental, octave, time, length
```
score.js imports MusicXML, MXL and MIDI, resolves repeats and transposing instruments, and makes the studies and sight-reading melodies.
## The way of a recording
1. mic.js records mono sound at 22 050 Hz through an AudioWorklet (tap.js).
2. ai/worker.js runs in the background. It uses the Basic Pitch model (ai/nmp.onnx, 230 KB) and the YIN pitch tracker.
3. listen.js aligns the sound with the score (Viterbi alignment, first with a free tempo, then with the tempo it found) and decides for every note: right, wrong, missed or not certain. It also measures start time and intonation.
4. studio.js draws the result and chooses the advice.
The model runs with ONNX Runtime Web as WebAssembly, on the processor only. It uses SIMD when the processor has it.
## Measured quality
| Task | Result | Tested with |
|---|---|---|
| Coach: notes judged correctly | 97.3 percent | 18 real recordings, 13 instruments |
| Right notes marked wrong by mistake | about 1 percent | same recordings |
| Orchestra: right place within 0.1 s | 89 percent of the notes | recordings not used for tuning |
| Guitar: right chord accepted at once | about 9 of 10 | recordings of real guitars |
These recordings are not part of the project because of their licences. If you change listen.js, measure again with your own recordings: use a score, a recording and a list of known mistakes, and compare the marks.
## Score following and chord check
- **Orchestra, "Follows me":** `Follower` in listen.js is a particle filter over the position in beats and the tempo (900 particles). Every pitch reading moves the particles; the orchestra plays up to the most likely position and waits at the next note of the soloist.
- **Guitar:** `chord()` and `scoreChord()` in listen.js compare the pitch classes heard (chroma) with every major and minor chord. The expected chord is accepted only when it clearly explains the sound; otherwise the program says which note is missing or too much, or asks the player to repeat.
The user manual describes all these methods without technical words. Keep it in step when you change them.
## Limits
The coach follows one melody line. Chords on the piano are checked through MIDI in the Piano room. Reverberation and other sounds lower the quality. The program prefers "not certain" to a wrong mark; these limits are in the constant `PAR` in listen.js.
## Sounds
app/sounds contains one MP3 file for every third semitone of each instrument, and index.json lists them. sound.js takes the nearest file and changes its speed. tools/make-sounds.js makes these files from the original sound banks named in LICENSES.txt.
<<looks>>
<<texts>>
<<fxsec>>
<<ipc>>
| wav | samples, file name | saves a recording |
<<datasec>>
<<tests>>
<<build>>
<<usage>>
<<manuals>>
<<trouble>>
<<licences>>
=== class
name = Masterclass
DISK = 3 GB
TESTWHAT = encryption, passwords, codes, damaged files, course and result files, language files
EXTRAFILES = , extra.js, vault.js, backdrop.js
PROFILE =  (in Masterclass: signs in as teacher or student)
MUSICWHEN = In Masterclass, music is silent while the lesson room is open.
DATAROWS = | data/library.json | place of the library if it was moved | ¶ | library/ | encrypted lessons, catalogue, access data |
SHORT = class
TESTCMDS = node test/app.js teach ¶ node test/app.js full ¶ node test/app.js subs ¶ node test/app.js en ¶ node test/app.js zh ¶ node test/app.js ru
TESTTEXT = | Test | What it checks | ¶ |---|---| ¶ | run.js | the vault: encryption, codes, damaged files; no window | ¶ | shell.js | first start, languages, effects, music, both looks | ¶ | app.js teach | building a course, all file types, protection | ¶ | app.js full | the whole way from the teacher to the student and back | ¶ | app.js subs | subtitles from an .srt file: check, correct, approve, show and search | ¶ | app.js en, zh, ru | layout in one language | ¶ The window tests read sample files from the folder in MEDIA: clip.mp4, lesson.m4a (a sound recording), Left hand.png, Handout.pdf, Bowing variants.docx and "not a video.mp4" (any text file). Use your own files with these names.
USAGE = 4. Choose Teacher and a password. Save the recovery key as PDF; the program goes on only after that. ¶ 5. Make a course, open the desk and add one file of each type. Open every file once. ¶ ![Desk](desk) ¶ 6. Add subtitles from an .srt file, correct a line and approve them. ¶ 7. Add a student, export the course file and sign out. ¶ 8. On a second computer (or in a second Windows account), open the course file, sign in with the code, and open the lesson. ¶ 9. Try a screenshot: the window must be black or missing. ¶ 10. Save the result file as the student and read it as the teacher.
TROUBLE = | Tests on the installed program do nothing | test/key.txt is missing or does not fit `KEY` in main.js. | ¶ | The build stops with "fuses not found" | Another version of Electron is used. Check build/harden.js against the new version. | ¶ | "Wrong password" after copying a library | The library was copied only in part. Copy the whole folder. |
LICENCES = - Electron 22.3.27 (MIT), includes Chromium and Node.js ¶ - Fonts Playfair Display, Exo 2, Golos Text (SIL Open Font License 1.1) ¶ - PDF.js 2.16.105 (Apache License 2.0) ¶ - docx-preview 0.3.5 (Apache License 2.0), JSZip 3.10.1 (MIT)
---
# What this manual covers
Masterclass is a program for protected video lessons that works entirely on the user's computer. This manual explains how to set up the tools, change the program, test it, build the installer and use the result.
<<setup>>
# Folder structure
```
masterclass/
  main.js            window, saved data, blocked addresses, debugging protection
  common.js          language files, music files
  extra.js           connects the page with the vault and the player stream
  backdrop.js        the panel that screenshots show instead of the window
  vault.js           encryption, courses, students, course and result files
  preload.js         bridge between page and main process
  package.json       versions, commands, installer settings
  app/
    index.html       loads the scripts in the right order
    kit.js  kit.css  frame, controls, both looks
    art.js  fx.js    drawings, sound effects and music
    view.js          player, pictures, PDF and Word pages
    class.js  class.css   rooms for teacher and student
    lib/  fonts/
  Languages/         made by "npm run texts"
  tools/             texts.txt, texts.js, drive.js
  test/              run.js, shell.js, app.js, key.txt (test key), samples/ (sample lessons)
  build/             icon, language page of the installer, harden.js
```
<<everyday>>
<<arch>>
<<rooms>>
# Protection of the lessons
## Encryption (vault.js)
| Element | How it works |
|---|---|
| Lesson file | AES-256-GCM in pieces of 256 KB, so that a video can start at any place. Each piece is bound to its file, its place and the total size. |
| File key | made from the course key with HKDF |
| Course key | random for each course, stored encrypted with the master key |
| Master key | random; opened by the teacher's password (scrypt, N = 32768) or by the recovery key |
| Student code | opens the course key until the end date |
Wrong tries make the program wait longer each time. There is no hidden key: without the password and the recovery key, lessons are lost. For this reason the dialog with the recovery key (`recovery()` in class.js) enables **I have saved it** only after the key was saved as a PDF file.
## Course file and result file
**.mclass** contains the encrypted lessons of one course and an access entry for each student. **.mresult** contains the progress of one student and can be read only by the teacher of the course.
## Protection on the screen (extra.js, main.js)
- Decrypted data goes to the player through the address `media://`. It is kept in memory only, with the setting "no-store".
- Downloads, new windows, printing, copying and selecting are switched off.
- `setContentProtection` keeps the window out of screenshots. Windows sometimes forgets this setting, so it is renewed every second. On Windows 7 the window appears black; from Windows 10 version 2004 on it is left out of the picture.
- Because the window is left out, a screenshot (also the frozen picture that the snipping tool shows after PrintScreen) would show what lies behind it, as if the program had vanished. backdrop.js therefore keeps a plain panel window directly below the program window, with the same size, that shows the program name and the text `shield.text`. Screenshots show this panel instead. It follows moving, resizing, minimising and full screen, and is made again after a change of language. main.js switches off the Chromium feature CalculateNativeWinOcclusion, because Chromium does not paint a window that is fully covered.
- The installed program refuses debugging options, and build/harden.js switches off the developer functions of Electron in the .exe file.
> Do not weaken these points when you add functions. In particular, never add a call that returns a readable lesson file or writes one to the disk. The protection cannot stop a phone camera or an expert with a valid code.
## The test key
Tests must control the program. The installed program allows this only with a secret key. main.js contains only its SHA-256 value.
- The key is in test/key.txt. This file is part of the source kit, so everyone who has the source can control a program that was built with it. **Before you give the program to real users, make your own key** as below and keep the new test/key.txt to yourself.
- The window tests use the sample lessons in test/samples. To use other files, set the variable MEDIA to their folder.
- To make your own key, run the following command, save the first line as test/key.txt without a line break, and put the second line into the constant `KEY` in main.js:
```
node -e "const c=require('crypto'),k=c.randomBytes(32).toString('hex');console.log(k);console.log(c.createHash('sha256').update(k).digest('hex'))"
```
# Subtitles
Subtitles come from files only. `makeSubs()` in class.js asks for an .srt or .vtt file (`v:text`, at most 8 MB), `parseText()` reads the times and lines and removes formatting such as `<i>`, and the subtitle editor opens. The teacher can hear, correct, add and delete lines; students see the subtitles only after **Approve for students** (`subsok`). The lines are stored in the encrypted course, and the search finds them.
Automatic speech recognition, and with it the map of speech and playing and the button "Next playing part", was removed in version 1.4.0.
<<looks>>
<<texts>>
<<fxsec>>
<<ipc>>
| v:create, v:teacher, v:recover, v:repass, v:student, v:lock | password, key or code | new library, sign in, sign out |
| v:list, v:course, v:addCourse, v:putCourse, v:dropCourse | course id, data | courses |
| v:add, v:dropFile, v:text | course id | adds and deletes files, reads a subtitle file |
| v:students, v:addStudent, v:setStudent, v:dropStudent | course id, data | students and codes |
| v:export, v:import, v:results-out, v:results-in | course id | course files and result files |
| v:move, v:cancel, v:share | | moves the library, stops work, allows screen sharing |
The calls that begin with v: return `{ ok }` or `{ err }`. The page translates the short error word with the text `e.<word>`.
<<datasec>>
<<tests>>
<<build>>
<<usage>>
<<manuals>>
<<trouble>>
<<licences>>
