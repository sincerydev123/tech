'use strict';
// The learning model. For every student it estimates how likely each item is to be answered correctly,
// learns from each answer (online logistic regression with a guessing floor), lets unused skills fade,
// and picks questions the student should get right about three times in four. Pure code, tested in test/run.js.
(function (root) {
  const DAY = 864e5, sig = x => 1 / (1 + Math.exp(-x)), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  class Model {
    constructor(d) { this.d = d && d.v === 1 ? d : { v: 1, g: {}, items: {}, log: [] }; }
    // group: a family of items, e.g. "iv". item: {id, g: group, b: starting difficulty, c: chance of a lucky guess}
    state(it) { return this.d.items[it.id] || { x: 0, n: 0, ok: 0, last: 0, s: 1 }; }
    p(it, now) {
      const s = this.state(it), g = this.d.g[it.g] || { x: 0, n: 0 }, idle = s.last ? Math.max(0, now - s.last) / DAY : 0;
      const fade = s.n ? Math.min(1.2, .35 * Math.log1p(idle / (2 * s.s))) : 0; return it.c + (1 - it.c) * sig(g.x + s.x - it.b - fade);
    }
    learn(it, right, now) {
      const s = { ...this.state(it) }, g = { ...(this.d.g[it.g] || { x: 0, n: 0 }) }, p = this.p(it, now), q = (p - it.c) / (1 - it.c), y = right ? 1 : 0;
      const dl = (y - p) * (1 - it.c) * q * (1 - q) / Math.max(1e-3, p * (1 - p)) ; // gradient of the log-likelihood
      const rg = .06 + .6 / (1 + g.n * .22), ri = .10 + .30 / (1 + s.n * .35);
      g.x = clamp(g.x + rg * dl, -4, 6); s.x = clamp(s.x * .995 + ri * dl, -4, 4); g.n++; s.n++; s.ok += y; s.s = right ? Math.min(60, s.s * (now - s.last > DAY / 2 ? 1.9 : 1.08)) : Math.max(.5, s.s * .5); s.last = now;
      this.d.items[it.id] = s; this.d.g[it.g] = g; this.d.log.push([Math.round(now / 1000), it.id, y, Math.round(p * 100)]); if (this.d.log.length > 6000) this.d.log.splice(0, 1000); return p;
    }
    choose(items, r, now, recent, aim = .75) {
      const n = this.d.g[items[0].g] ? this.d.g[items[0].g].n : 0; let best = null, bs = -1e9;
      for (const it of items) { const s = this.state(it), i = recent.lastIndexOf(it.id), ago = i < 0 ? 99 : recent.length - i; const score = -Math.abs(this.p(it, now) - aim) * 3 + (s.n ? .5 / Math.sqrt(s.n) : .7) * (n > 6 ? 1 : .3) - (ago < 2 ? 3 : ago < 4 ? .8 : 0) + r() * .55; if (score > bs) { bs = score; best = it; } }
      return best;
    }
    // a level is mastered when its items are expected to be right 85 % of the time, with enough evidence
    mastered(items, now) { return items.every(i => this.state(i).n >= 2) && items.reduce((a, i) => a + this.p(i, now), 0) / items.length >= .85; }
    mastery(items, now) { if (!items.length) return 0; return items.reduce((a, i) => { const s = this.state(i); return a + (s.n ? clamp((this.p(i, now) - i.c) / (1 - i.c), 0, 1) * Math.min(1, .4 + s.n * .15) : 0); }, 0) / items.length; }
  }
  // Tuning: a staircase that settles on the smallest difference heard about 79 % of the time
  class Staircase {
    constructor(d) { this.d = d || { x: 30, run: 0, dir: 0, step: 1.6, rev: [], n: 0 }; }
    get cents() { return Math.max(1, this.d.x); }
    answer(ok) { const d = this.d; d.n++; let dir = 0; if (ok) { if (++d.run >= 3) { d.run = 0; dir = -1; } } else { d.run = 0; dir = 1; } if (dir) { if (d.dir && dir !== d.dir) { d.rev.push(d.x); if (d.rev.length > 12) d.rev.shift(); d.step = Math.max(1.15, 1 + (d.step - 1) * .75); } d.dir = dir; d.x = clamp(dir < 0 ? d.x / d.step : d.x * d.step, 1, 60); } return dir; }
    get threshold() { const r = this.d.rev.slice(-8); return r.length < 4 ? null : Math.exp(r.reduce((a, b) => a + Math.log(b), 0) / r.length); }
  }
  const api = { Model, Staircase, sig };
  if (typeof module !== 'undefined') module.exports = api; else root.Adaptive = api;
})(this);
