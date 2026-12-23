'use strict';
// The vault: every lesson file is stored encrypted and is only ever decrypted in memory.
//  - AES-256-GCM in 256 KB pieces, so a video can jump to any point; every piece is bound to its file, place and total size
//  - each course has its own random key; each file key is derived from it
//  - the teacher's password (scrypt) and a printed recovery key each open a random master key, which opens the course keys
//  - each student has a personal code that opens a course until a fixed date
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const CH = 256 * 1024, TAG = 16, HEAD = 32, MAGIC = Buffer.from('MCVAULT1'), PKG = Buffer.from('MCLASSPK'), ABC = 'ABCDEFGHJKMNPQRSTVWXYZ0123456789', SELF = '0'.repeat(24);
const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, rnd = n => crypto.randomBytes(n), id = () => rnd(12).toString('hex'), okId = x => { if (typeof x !== 'string' || !/^[0-9a-f]{24}$/.test(x)) throw Error('bad id'); return x; };
const kdf = (secret, salt) => new Promise((y, n) => crypto.scrypt(Buffer.from(String(secret).normalize('NFKC')), salt, 32, COST, (e, k) => e ? n(e) : y(k)));
const derive = (key, info) => Buffer.from(crypto.hkdfSync('sha256', key, Buffer.alloc(0), Buffer.from(info), 32));
const seal = (key, data, aad) => { const iv = rnd(12), c = crypto.createCipheriv('aes-256-gcm', key, iv); c.setAAD(Buffer.from(aad)); const b = Buffer.concat([c.update(data), c.final()]); return Buffer.concat([iv, c.getAuthTag(), b]); };
const open = (key, box, aad) => { if (box.length < 28) throw Error('damaged'); const d = crypto.createDecipheriv('aes-256-gcm', key, box.subarray(0, 12)); d.setAAD(Buffer.from(aad)); d.setAuthTag(box.subarray(12, 28)); return Buffer.concat([d.update(box.subarray(28)), d.final()]); };
const sealJ = (k, o, a) => seal(k, Buffer.from(JSON.stringify(o)), a).toString('base64'), openJ = (k, s, a) => JSON.parse(open(k, Buffer.from(s, 'base64'), a).toString('utf8'));
const write = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); const h = fs.openSync(f + '.tmp', 'w'); fs.writeSync(h, d); fs.fsyncSync(h); fs.closeSync(h); if (fs.existsSync(f)) fs.copyFileSync(f, f + '.bak'); fs.renameSync(f + '.tmp', f); };
const readJ = f => { for (const x of [f, f + '.bak']) try { return JSON.parse(fs.readFileSync(x, 'utf8')); } catch (e) { /* try the copy */ } return null; };
const makeCode = n => { let s = ''; for (const b of rnd(n)) s += ABC[b & 31]; return s.match(/.{4}/g).join('-'); };
const cleanCode = s => String(s).toUpperCase().replace(/[IL]/g, '1').replace(/O/g, '0').replace(/[^A-Z0-9]/g, '');
const tagOf = (c, code) => crypto.createHash('sha256').update(c + code.slice(0, 4)).digest('hex').slice(0, 8);

// ---------- encrypted files ----------
const nonce = i => { const b = Buffer.alloc(12); b.writeUIntBE(i, 6, 6); return b; }, aadOf = (head, i) => Buffer.concat([head, nonce(i)]), chunks = size => Math.max(1, Math.ceil(size / CH));
async function encryptFile(src, dst, courseKey, fid, step, cancelled = () => false) {
  const size = (await fs.promises.stat(src)).size, key = derive(courseKey, 'file ' + fid), head = Buffer.alloc(HEAD);
  MAGIC.copy(head); Buffer.from(fid, 'hex').copy(head, 8); head.writeUIntBE(size, 20, 6); fs.mkdirSync(path.dirname(dst), { recursive: true });
  const a = await fs.promises.open(src, 'r'), b = await fs.promises.open(dst + '.tmp', 'w'); let done = false;
  try {
    await b.write(head, 0, HEAD, 0); const buf = Buffer.allocUnsafe(CH), n = chunks(size);
    for (let i = 0; i < n; i++) {
      if (cancelled()) throw Error('cancelled'); const want = Math.min(CH, size - i * CH); let got = 0;
      while (got < want) { const r = await a.read(buf, got, want - got, i * CH + got); if (!r.bytesRead) throw Error('changed'); got += r.bytesRead; }
      const c = crypto.createCipheriv('aes-256-gcm', key, nonce(i)); c.setAAD(aadOf(head, i)); const e = Buffer.concat([c.update(buf.subarray(0, want)), c.final(), c.getAuthTag()]);
      await b.write(e, 0, e.length, HEAD + i * (CH + TAG)); if (step && i % 8 === 0) step(Math.min(1, (i + 1) * CH / Math.max(1, size)));
    }
    await b.sync(); done = true;
  } finally { await a.close(); await b.close(); if (!done) fs.rmSync(dst + '.tmp', { force: true }); }
  fs.renameSync(dst + '.tmp', dst); return size;
}
class Reader { // random access to an encrypted file; keeps the last pieces in memory
  constructor(file, courseKey, fid) {
    this.h = fs.openSync(file, 'r');
    try {
      this.head = Buffer.alloc(HEAD); if (fs.readSync(this.h, this.head, 0, HEAD, 0) !== HEAD || !this.head.subarray(0, 8).equals(MAGIC) || this.head.toString('hex', 8, 20) !== fid) throw Error('damaged');
      this.size = this.head.readUIntBE(20, 6); if (fs.fstatSync(this.h).size !== HEAD + this.size + chunks(this.size) * TAG) throw Error('damaged');
    } catch (e) { fs.closeSync(this.h); throw e; }
    this.key = derive(courseKey, 'file ' + fid); this.cache = new Map();
  }
  piece(i) {
    if (this.cache.has(i)) { const v = this.cache.get(i); this.cache.delete(i); this.cache.set(i, v); return v; }
    const n = Math.min(CH, this.size - i * CH), b = Buffer.allocUnsafe(n + TAG); if (fs.readSync(this.h, b, 0, n + TAG, HEAD + i * (CH + TAG)) !== n + TAG) throw Error('damaged');
    const d = crypto.createDecipheriv('aes-256-gcm', this.key, nonce(i)); d.setAAD(aadOf(this.head, i)); d.setAuthTag(b.subarray(n)); const v = Buffer.concat([d.update(b.subarray(0, n)), d.final()]);
    this.cache.set(i, v); if (this.cache.size > 12) this.cache.delete(this.cache.keys().next().value); return v;
  }
  read(from, len) { const out = []; len = Math.min(len, this.size - from); while (len > 0) { const i = Math.floor(from / CH), o = from - i * CH, p = this.piece(i).subarray(o, o + len); out.push(p); from += p.length; len -= p.length; } return Buffer.concat(out); }
  close() { if (this.h != null) fs.closeSync(this.h); this.h = null; this.cache.clear(); }
}

// ---------- the library ----------
class Vault {
  constructor(dir) { this.dir = dir; this.master = null; this.role = null; this.keys = new Map(); this.readers = new Map(); this.me = null; this.fails = 0; this.until = 0; fs.mkdirSync(dir, { recursive: true }); }
  f(...a) { return path.join(this.dir, ...a); }
  cdir(c) { return this.f('courses', okId(c)); }
  get hasTeacher() { return !!readJ(this.f('teacher.json')); }
  guard() { const w = this.until - Date.now(); if (w > 0) { const e = Error('wait'); e.wait = Math.ceil(w / 1000); throw e; } }
  miss() { this.fails++; if (this.fails >= 5) this.until = Date.now() + Math.min(300, 5 * 2 ** (this.fails - 5)) * 1000; }
  hit() { this.fails = 0; this.until = 0; }
  need() { if (this.role !== 'teacher' || !this.master) throw Error('refused'); }

  // teacher account
  async create(password) {
    if (this.hasTeacher) throw Error('exists'); if (String(password).length < 8) throw Error('short'); const master = rnd(32), rec = makeCode(32), s1 = rnd(16), s2 = rnd(16);
    write(this.f('teacher.json'), JSON.stringify({ v: 1, s1: s1.toString('base64'), w1: seal(await kdf(password, s1), master, 'teacher').toString('base64'), s2: s2.toString('base64'), w2: seal(await kdf(cleanCode(rec), s2), master, 'recovery').toString('base64') }));
    this.master = master; this.role = 'teacher'; this.saveCat({ v: 1, courses: [] }); return rec;
  }
  async teacher(password) {
    this.guard(); const t = readJ(this.f('teacher.json')); if (!t) throw Error('none'); const k = await kdf(password, Buffer.from(t.s1, 'base64')); let m;
    try { m = open(k, Buffer.from(t.w1, 'base64'), 'teacher'); } catch (e) { this.miss(); throw Error('wrong'); } this.lock(); this.hit(); this.master = m; this.role = 'teacher';
  }
  async recover(rec, password) {
    this.guard(); if (String(password).length < 8) throw Error('short'); const t = readJ(this.f('teacher.json')); if (!t) throw Error('none'); const k = await kdf(cleanCode(rec), Buffer.from(t.s2, 'base64')); let m;
    try { m = open(k, Buffer.from(t.w2, 'base64'), 'recovery'); } catch (e) { this.miss(); throw Error('wrong'); } this.hit(); this.master = m; this.role = 'teacher'; return this.repass(password);
  }
  async repass(password) { this.need(); if (String(password).length < 8) throw Error('short'); const s1 = rnd(16), t = readJ(this.f('teacher.json')), f = this.f('teacher.json'); write(f, JSON.stringify({ ...t, s1: s1.toString('base64'), w1: seal(await kdf(password, s1), this.master, 'teacher').toString('base64') })); fs.copyFileSync(f, f + '.bak'); } // the old password must not survive in the copy
  lock() { this.readers.forEach(r => r.close()); this.readers.clear(); this.keys.forEach(k => k.fill(0)); this.keys.clear(); if (this.master) this.master.fill(0); this.master = null; this.role = null; this.me = null; }
  cat() { this.need(); for (const x of ['catalog.json', 'catalog.json.bak']) try { return openJ(this.master, JSON.parse(fs.readFileSync(this.f(x), 'utf8')).d, 'catalog'); } catch (e) { if (e.code !== 'ENOENT') this.note = 'catalog ' + e.message; } if (fs.existsSync(this.f('catalog.json'))) throw Error('damaged'); return { v: 1, courses: [] }; }
  saveCat(c) { this.need(); write(this.f('catalog.json'), JSON.stringify({ d: sealJ(this.master, c, 'catalog') })); }
  entry(cat, c) { const e = cat.courses.find(x => x.id === c); if (!e) throw Error('refused'); return e; }
  key(c) { okId(c); if (this.keys.has(c)) return this.keys.get(c); if (this.role !== 'teacher') throw Error('refused'); const k = Buffer.from(this.entry(this.cat(), c).key, 'base64'); this.keys.set(c, k); return k; }

  // courses
  addCourse(data) { this.need(); const c = id(), k = rnd(32), cat = this.cat(); cat.courses.push({ id: c, key: k.toString('base64'), students: [] }); this.keys.set(c, k); this.putCourse(c, data); this.saveCat(cat); return c; }
  putCourse(c, data) { this.need(); const k = this.key(c); write(path.join(this.cdir(c), 'course.json'), JSON.stringify({ d: sealJ(derive(k, 'course'), data, 'course ' + c) })); }
  course(c) { const k = derive(this.key(c), 'course'); for (const x of ['course.json', 'course.json.bak']) try { return openJ(k, JSON.parse(fs.readFileSync(path.join(this.cdir(c), x), 'utf8')).d, 'course ' + c); } catch (e) { /* try the copy */ } throw Error('damaged'); }
  dropCourse(c) { this.need(); this.close(c); const cat = this.cat(); this.entry(cat, c); cat.courses = cat.courses.filter(x => x.id !== c); this.saveCat(cat); fs.rmSync(this.cdir(c), { recursive: true, force: true }); this.keys.delete(c); }
  close(c) { for (const [k, r] of this.readers) if (k.startsWith(c)) { r.close(); this.readers.delete(k); } }
  async addFile(c, src, step, cancelled) { this.need(); const f = id(), size = await encryptFile(src, path.join(this.cdir(c), 'files', f), this.key(c), f, step, cancelled); return { id: f, size }; }
  dropFile(c, f) { this.need(); const r = this.readers.get(c + f); if (r) { r.close(); this.readers.delete(c + f); } fs.rmSync(path.join(this.cdir(c), 'files', okId(f)), { force: true }); }
  reader(c, f) {
    const k = okId(c) + okId(f); if (!this.readers.has(k)) { const r = new Reader(path.join(this.cdir(c), 'files', f), this.key(c), f); if (this.readers.size > 6) { const o = this.readers.keys().next().value; this.readers.get(o).close(); this.readers.delete(o); } this.readers.set(k, r); }
    if (this.role === 'student') this.alive(c); return this.readers.get(k);
  }
  alive(c) { const u = this.me && this.me.until[c]; if (u && Date.now() > u) throw Error('expired'); }
  list() {
    const get = (c, x) => { try { return { ...this.course(c), ...x, id: c }; } catch (e) { return { id: c, broken: true, title: '?', chapters: [], ...x }; } };
    if (this.role === 'teacher') return this.cat().courses.map(e => get(e.id, { students: e.students.length })); if (this.role === 'student') return [...this.keys.keys()].map(c => get(c, { until: this.me.until[c] })); throw Error('refused');
  }

  // students. The teacher can look up a code again, because it is kept in the encrypted catalogue
  async addStudent(c, name, until, code) { const cat = this.cat(), e = this.entry(cat, c), s = { sid: id(), name: String(name).trim().slice(0, 80), until: until || 0, code: code || makeCode(16) }; e.students.push(s); this.saveCat(cat); await this.writeAccess(c); return s; }
  students(c) { return this.entry(this.cat(), c).students.map(s => ({ ...s, res: this.result(c, s.sid) })); }
  async setStudent(c, sid, until) { const cat = this.cat(); this.entry(cat, c).students.find(x => x.sid === sid).until = until || 0; this.saveCat(cat); await this.writeAccess(c); }
  async dropStudent(c, sid) { const cat = this.cat(), e = this.entry(cat, c); e.students = e.students.filter(x => x.sid !== sid); this.saveCat(cat); await this.writeAccess(c); }
  async writeAccess(c) {
    const out = {}, f = path.join(this.cdir(c), 'access.json'), old = readJ(f) || {}, list = this.entry(this.cat(), c).students;
    await Promise.all(list.map(async s => { const code = cleanCode(s.code), salt = rnd(16), k = tagOf(c, code) + '.' + s.sid; out[k] = { u: s.until, s: salt.toString('base64'), d: '' }; if (old[k] && old[k].u === s.until) { out[k] = old[k]; return; } out[k].d = sealJ(await kdf(code.slice(4), salt), { key: this.key(c).toString('base64'), sid: s.sid, name: s.name, until: s.until }, 'access ' + c); }));
    write(f, JSON.stringify(out)); fs.copyFileSync(f, f + '.bak');
  }
  async student(input) { // opens every course on this computer that the code belongs to
    this.guard(); const code = cleanCode(input); if (code.length !== 16) { this.miss(); throw Error('wrong'); } let me = null, expired = 0; const keys = new Map();
    const dirs = fs.existsSync(this.f('courses')) ? fs.readdirSync(this.f('courses')).filter(x => /^[0-9a-f]{24}$/.test(x)) : [];
    for (const c of dirs) {
      const acc = readJ(path.join(this.cdir(c), 'access.json')) || {}, tag = tagOf(c, code);
      for (const k in acc) if (k.startsWith(tag + '.')) {
        let a; try { a = openJ(await kdf(code.slice(4), Buffer.from(acc[k].s, 'base64')), acc[k].d, 'access ' + c); } catch (e) { continue; }
        const key = Buffer.from(a.key, 'base64'), now = this.clock(key, c); if (a.until && now > a.until) { expired = a.until; continue; }
        me = me || { name: a.name, until: {}, sids: {} }; me.until[c] = a.until; me.sids[c] = a.sid; keys.set(c, key);
      }
    }
    if (!me) { if (expired) { const e = Error('expired'); e.until = expired; throw e; } this.miss(); throw Error('wrong'); }
    this.lock(); this.hit(); this.keys = keys; this.role = 'student'; this.me = me; return { name: me.name };
  }
  // the latest time ever seen is kept, so turning the computer clock back does not extend access
  clock(key, c) { const f = path.join(this.cdir(c), 'seen.json'), k = derive(key, 'clock'); let last = 0; const t = readJ(f); if (t) try { last = openJ(k, t.d, 'clock ' + c); } catch (e) { last = 0; } const now = Math.max(Date.now(), last); try { write(f, JSON.stringify({ d: sealJ(k, now, 'clock ' + c) })); } catch (e) { /* read-only folder */ } return now; }

  // progress, readable by the teacher because both know the course key
  resFile(c, sid) { return path.join(this.cdir(c), 'results', okId(sid) + '.json'); }
  result(c, sid) { const t = readJ(this.resFile(c, sid)); if (!t) return null; try { return openJ(derive(this.key(c), 'results'), t.d, 'result ' + c + sid); } catch (e) { return null; } }
  mySid(c) { return this.role === 'student' ? this.me.sids[c] : SELF; }
  myResult(c) { return this.result(c, this.mySid(c)); }
  saveResult(c, data) { const k = this.key(c), sid = this.mySid(c); if (this.role === 'student') { this.alive(c); this.clock(k, c); } write(this.resFile(c, sid), JSON.stringify({ d: sealJ(derive(k, 'results'), { ...data, at: Date.now() }, 'result ' + c + sid) })); }
  exportResult(file) { if (this.role !== 'student') throw Error('refused'); const o = []; for (const c in this.me.sids) { const t = readJ(this.resFile(c, this.me.sids[c])); if (t) o.push({ c, sid: this.me.sids[c], d: t.d }); } if (!o.length) throw Error('empty'); fs.writeFileSync(file, JSON.stringify({ masterclass: 'results', v: 1, r: o })); }
  importResult(file) {
    this.need(); let j; try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { throw Error('damaged'); } if (!j || j.masterclass !== 'results' || !Array.isArray(j.r)) throw Error('damaged'); const who = [], cat = this.cat();
    for (const x of j.r) { okId(x.c); okId(x.sid); const e = cat.courses.find(q => q.id === x.c), s = e && e.students.find(q => q.sid === x.sid); if (!s) continue; openJ(derive(this.key(x.c), 'results'), x.d, 'result ' + x.c + x.sid); write(this.resFile(x.c, x.sid), JSON.stringify({ d: x.d })); who.push(s.name); }
    if (!who.length) throw Error('other'); return [...new Set(who)];
  }

  // one-file course package for USB sticks and network folders. The files inside stay encrypted
  async exportCourse(c, file, step) {
    this.need(); await this.writeAccess(c); const d = this.cdir(c), used = new Set(), data = this.course(c);
    for (const ch of data.chapters) for (const s of ch.sections) for (const i of s.items) if (i.file) used.add(i.file);
    const list = [['course.json', path.join(d, 'course.json')], ['access.json', path.join(d, 'access.json')], ...[...used].map(f => ['files/' + okId(f), path.join(d, 'files', f)])].map(([n, p]) => ({ n, p, size: fs.statSync(p).size }));
    const head = Buffer.from(JSON.stringify({ v: 1, course: c, files: list.map(({ n, size }) => ({ n, size })) })), pre = Buffer.alloc(12); PKG.copy(pre); pre.writeUInt32BE(head.length, 8);
    const total = list.reduce((a, x) => a + x.size, 0), o = await fs.promises.open(file + '.tmp', 'w'); let done = 0, fine = false;
    try { await o.write(pre); await o.write(head); const b = Buffer.allocUnsafe(1 << 20); for (const x of list) { const h = await fs.promises.open(x.p, 'r'); try { let r; while ((r = await h.read(b, 0, b.length, null)).bytesRead) { await o.write(b, 0, r.bytesRead); done += r.bytesRead; if (step) step(done / total); } } finally { await h.close(); } } await o.sync(); fine = true; } finally { await o.close(); if (!fine) fs.rmSync(file + '.tmp', { force: true }); }
    fs.renameSync(file + '.tmp', file); return total;
  }
  async importCourse(file, step) {
    const h = await fs.promises.open(file, 'r'), size = (await h.stat()).size; let tmp;
    try {
      const pre = Buffer.alloc(12); await h.read(pre, 0, 12, 0); if (!pre.subarray(0, 8).equals(PKG)) throw Error('damaged'); const n = pre.readUInt32BE(8); if (n > 8e6 || n > size) throw Error('damaged');
      const hb = Buffer.alloc(n); await h.read(hb, 0, n, 12); let head; try { head = JSON.parse(hb.toString('utf8')); } catch (e) { throw Error('damaged'); } if (!head || !/^[0-9a-f]{24}$/.test(head.course) || !Array.isArray(head.files)) throw Error('damaged');
      let at = 12 + n; for (const x of head.files) { if (!/^(course\.json|access\.json|files\/[0-9a-f]{24})$/.test(x.n) || !Number.isSafeInteger(x.size) || x.size < 0) throw Error('damaged'); at += x.size; } if (at !== size) throw Error('damaged'); const names = head.files.map(x => x.n); if (!names.includes('course.json') || !names.includes('access.json')) throw Error('damaged');
      if (fs.existsSync(path.join(this.cdir(head.course), 'catalog-own'))) throw Error('own'); // never overwrite the teacher's original
      tmp = this.f('courses', 'in-' + id()); fs.mkdirSync(path.join(tmp, 'files'), { recursive: true }); at = 12 + n; const b = Buffer.allocUnsafe(1 << 20);
      for (const x of head.files) { const o = await fs.promises.open(path.join(tmp, ...x.n.split('/')), 'w'); try { let left = x.size; while (left > 0) { const r = await h.read(b, 0, Math.min(left, b.length), at); if (!r.bytesRead) throw Error('damaged'); await o.write(b, 0, r.bytesRead); at += r.bytesRead; left -= r.bytesRead; if (step) step(at / size); } } finally { await o.close(); } }
      const dst = this.cdir(head.course), old = dst + '.old'; this.close(head.course); for (const k of ['results', 'seen.json']) if (fs.existsSync(path.join(dst, k))) fs.cpSync(path.join(dst, k), path.join(tmp, k), { recursive: true });
      fs.rmSync(old, { recursive: true, force: true }); if (fs.existsSync(dst)) fs.renameSync(dst, old); try { fs.renameSync(tmp, dst); } catch (e) { if (fs.existsSync(old)) fs.renameSync(old, dst); throw e; } fs.rmSync(old, { recursive: true, force: true }); tmp = null; return head.course;
    } finally { await h.close(); if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); }
  }
}
// mark courses made on this computer, so that importing a package can never replace the teacher's own copy
const add = Vault.prototype.addCourse; Vault.prototype.addCourse = function (d) { const c = add.call(this, d); fs.writeFileSync(path.join(this.cdir(c), 'catalog-own'), ''); return c; };
module.exports = { Vault, Reader, encryptFile, cleanCode, makeCode, CH };
