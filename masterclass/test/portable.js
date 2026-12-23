'use strict';
// The copy without installation: it must not start before language-main.txt names a new language, and then start in it.
// node test/portable.js [program folder]   (default: dist/portable/<name> <version>, made by npm run portable)
const drive = require('../tools/drive.js'), fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const pkg = require('../package.json'), NAME = pkg.build.productName, DIR = process.argv[2] || path.join(__dirname, '..', 'dist', 'portable', `${NAME} ${pkg.version}`);
const EXE = path.join(DIR, NAME + '.exe'), FILE = path.join(DIR, 'language-main.txt');
let bad = 0; const ok = (n, v, x = '') => { console.log((v ? 'ok   ' : 'FAIL ') + n + (x !== '' ? '  ' + x : '')); if (!v) bad++; };
const original = fs.readFileSync(FILE), en = original.toString('utf8').replace(/^\uFEFF/, '');
const put = first => fs.writeFileSync(FILE, '\uFEFF' + en.replace(/^language = .*$/m, first));
// the built Masterclass enters test mode (and uses the temporary data folder) only with the maker's key
const KEY = fs.existsSync(path.join(__dirname, 'key.txt')) ? fs.readFileSync(path.join(__dirname, 'key.txt'), 'utf8') : '1';
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'portable-'));
// starts the program and waits until it ends by itself: exit code 3 and a line in errors.log mean "stopped with the warning"
const stops = data => new Promise(r => { const env = { ...process.env, MUSIC_TEST: KEY, MUSIC_DATA: data }; delete env.ELECTRON_RUN_AS_NODE; const p = spawn(EXE, [], { env, stdio: 'ignore' }), t = setTimeout(() => { p.kill(); r({ code: 'still running' }); }, 25000); p.on('exit', code => { clearTimeout(t); let log = ''; try { log = fs.readFileSync(path.join(data, 'errors.log'), 'utf8'); } catch (e) { /* none */ } r({ code, log }); }); });
(async () => {
  try {
    ok('folder has language-main.txt and "Read me first.txt"', fs.existsSync(FILE) && fs.existsSync(path.join(DIR, 'Read me first.txt')));
    ok('folder is marked as portable', fs.readFileSync(path.join(DIR, 'Languages', 'setup', 'choice.txt'), 'utf8').trim() === 'portable');
    ok('no test key in the folder', !fs.readdirSync(DIR, { recursive: true }).some(f => /key\.txt$/i.test(f)));
    for (const [what, first] of [['untranslated file', null], ['first line still English', 'language = English'], ['Chinese is built in', 'language = 中文'], ['Russian is built in', 'language = Русский'], ['"Chinese" is built in', 'language = Chinese'], ['empty name', 'language = ']]) {
      if (first === null) fs.writeFileSync(FILE, original); else put(first); const d = tmp(), r = await stops(d);
      ok(`stops with a warning: ${what}`, r.code === 3 && /language-main\.txt is not translated/.test(r.log), `exit ${r.code}`); fs.rmSync(d, { recursive: true, force: true, maxRetries: 10 });
    }
    fs.rmSync(FILE); { const d = tmp(), r = await stops(d); ok('stops with a warning: file missing', r.code === 3 && /not translated \(missing\)/.test(r.log), `exit ${r.code}`); fs.rmSync(d, { recursive: true, force: true, maxRetries: 10 }); }
    // only the first line translated: starts, in that language
    put('language = Español'); const data = tmp(); let a = await drive({ exe: EXE, data, first: true });
    ok('starts after the first line is translated', await a.ev(`!document.querySelector('[data-act=firstlang]')`));
    ok('the new language is the language of the program', await a.ev(`(K.langs.find(l=>l.id===K.S.lang)||{}).name`) === 'Español', await a.ev('K.S.lang'));
    ok('the new language is first in the language list', await a.ev(`K.langs[0].name`) === 'Español', await a.ev(`K.langs.map(l=>l.name).join()`));
    ok('it is also first in the Settings list', await a.ev(`(K.open(K.settings),document.querySelector('.dlg [data-v]').textContent.trim())`) === 'Español', await a.ev(`document.querySelector('.dlg [data-v]')&&document.querySelector('.dlg [data-v]').outerHTML`)); await a.ev(`K.close()`);
    ok('untranslated lines appear in English', /Settings/.test(await a.ev(`document.querySelector('.tp').innerText`)));
    ok('no errors in the page', !(await a.ev('TESTLOG')).length && !a.errors.length); await a.close();
    // a later change of the file is taken at the next start; a file set back to English no longer blocks
    put('language = Español'); fs.appendFileSync(FILE, '\r\nsettings = Ajustes\r\n'); await new Promise(r => setTimeout(r, 1100)); fs.utimesSync(FILE, new Date(), new Date());
    a = await drive({ exe: EXE, data, first: true }); ok('more translated lines are taken at the next start', /Ajustes/.test(await a.ev(`document.querySelector('.tp').innerText`))); await a.close();
    put('language = English'); a = await drive({ exe: EXE, data, first: true }); ok('once started, a file set back to English does not block', await a.ev(`(K.langs.find(l=>l.id===K.S.lang)||{}).name`) === 'Español'); await a.close();
    fs.rmSync(data, { recursive: true, force: true, maxRetries: 10 });
  } finally { fs.writeFileSync(FILE, original); }
  console.log(bad ? 'portable: ' + bad + ' FAILED' : 'portable: ALL PASSED'); process.exit(bad ? 1 : 0);
})().catch(e => { fs.writeFileSync(FILE, original); console.error(e); process.exit(1); });
