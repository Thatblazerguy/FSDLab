/* ============================================================
   FSD Lab Practice engine: test helpers, closure page runner,
   and an in-browser copy of Express 4 + the mongodb v6 driver.
   ============================================================ */
const LAB = (() => {
  class Fail extends Error {}
  const show = v => v === undefined ? 'undefined' : (typeof v === 'number' && Number.isNaN(v)) ? 'NaN' : typeof v === 'function' ? 'a function' :
    String(JSON.stringify(v, (k, x) => (x === undefined ? '__U__' : typeof x === 'number' && Number.isNaN(x) ? '__NaN__' : x))).replace(/"__U__"/g, 'undefined').replace(/"__NaN__"/g, 'NaN');
  const clip = (s, n = 160) => { s = String(s); return s.length > n ? s.slice(0, n) + '…' : s; };
  const ok = (c, m) => { if (!c) throw new Fail(m); };
  const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want) || typeof got !== typeof want) throw new Fail(`${what}: expected ${show(want)}, got ${show(got)}`); };
  const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));
  const errLine = e => e ? ((e.name && e.name !== 'Error' ? e.name + ': ' : (e.name === 'Error' ? 'Error: ' : '')) + String(e.message || e).split('\n')[0]) : '';

  function hint(msg) {
    const m = String(msg);
    const H = [
      [/circular structure/i, 'Did you forget .toArray() after find()? A cursor cannot be sent as JSON.'],
      [/reading '(itemId|[a-zA-Z]+)'\)?$/, ''],
      [/Cannot read properties of undefined \(reading '[^']+'\)/, 'If this is req.body, add app.use(express.urlencoded({ extended: false })) and app.use(express.json()) before your routes.'],
      [/requires an integer/, 'Values from req.query and req.params are text. Wrap them in Number() before limit() or skip().'],
      [/ECONNREFUSED/, 'Connect with new MongoClient(process.env.MONGODB_URI). The lab gives every student a different database address.'],
      [/Cannot find module 'mongoose'/, 'The lab uses the official mongodb driver (it is in package.json); mongoose is not installed.'],
      [/Cannot find module 'dotenv'/, 'The lab already puts MONGODB_URI and HOSTABLE_PORT_1 in process.env, so dotenv is not needed.'],
      [/atomic operators/, 'Updates need an operator, e.g. updateOne(filter, { $set: { status: "Resolved" } }).'],
      [/non-numeric type/, 'That field was stored as text. Convert form numbers with Number() before insertOne.'],
      [/Cannot set headers after they are sent/, 'A route answered twice. Use return res.status(404).json(...) so the code stops there.'],
      [/is not a function/, ''],
      [/Invalid scheme/, 'new MongoClient() needs a connection string. Use process.env.MONGODB_URI.'],
    ];
    for (const [re, h] of H) if (re.test(m) && h) return h;
    return '';
  }

  /* ---------------- closure page runner ---------------- */
  async function loadPage(html, code) {
    const doc = document.implementation.createHTMLDocument('lab');
    doc.documentElement.innerHTML = html.replace(/<!doctype[^>]*>/i, '').replace(/<\/?html[^>]*>/gi, '');
    const logs = [];
    const cons = {};
    for (const k of ['log', 'info', 'warn', 'error', 'table', 'debug']) cons[k] = (...a) => logs.push(a.map(x => typeof x === 'string' ? x : show(x)).join(' '));
    const L = {};
    const mem = {};
    const win = {
      document: doc, console: cons, alert() {}, prompt() { return null; }, confirm() { return false; },
      addEventListener(t, f) { (L[t] = L[t] || []).push(f); }, removeEventListener() {},
      setTimeout, clearTimeout, setInterval, clearInterval,
      location: { href: 'http://localhost/index.html', pathname: '/index.html' },
      localStorage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }, clear() {} },
    };
    win.window = win; win.self = win;
    let probe = null, error = null;
    try {
      const f = new Function('window', 'self', 'document', 'console', 'alert', 'prompt', 'confirm', 'localStorage', 'location',
        code + '\n;return function (__expr) { return eval(__expr); };');
      probe = f(win, win, doc, cons, win.alert, win.prompt, win.confirm, win.localStorage, win.location);
    } catch (e) { error = e; }
    if (!error) {
      try {
        doc.dispatchEvent(new Event('DOMContentLoaded'));
        for (const t of ['DOMContentLoaded', 'load']) for (const f of (L[t] || [])) f.call(win, new Event(t));
        if (typeof win.onload === 'function') win.onload(new Event('load'));
      } catch (e) { error = e; }
    }
    const el = id => { const e = doc.getElementById(id); ok(e, `the page has no element with id "${id}"`); return e; };
    const readEl = e => (/^(INPUT|TEXTAREA|SELECT|OUTPUT)$/.test(e.tagName) ? e.value : e.textContent.trim());
    const page = {
      doc, logs, error,
      requireScript() { if (error) throw new Fail(`script.js stopped with an error: ${errLine(error)}`); },
      type(id, v) { const e = el(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); },
      async click(id) {
        const e = el(id); let caught = null;
        const onErr = ev => { caught = ev.error || new Error(ev.message); ev.preventDefault(); };
        window.addEventListener('error', onErr);
        try { e.click(); } finally { window.removeEventListener('error', onErr); }
        await tick(5);
        if (caught) throw new Fail(`clicking #${id} caused an error: ${errLine(caught)}`);
      },
      read(id) { return readEl(el(id)); },
      get(name) {
        let v;
        if (probe) { try { v = probe(`typeof ${name} !== 'undefined' ? ${name} : undefined`); } catch (e) { v = undefined; } }
        if (v === undefined) v = win[name];
        return v;
      },
      fn(name) {
        this.requireScript();
        const f = this.get(name);
        ok(typeof f === 'function', `${name} was not found. Write function ${name}(...) { ... } at the top level of script.js (not inside another function or event listener).`);
        return f;
      },
      hasGlobal(name) { if (!probe) return false; try { return probe(`typeof ${name}`) !== 'undefined'; } catch (e) { return false; } },
      async check(inId, btnId, outId, input, want, btnLabel) {
        this.requireScript();
        this.type(inId, input);
        await this.click(btnId);
        const got = this.read(outId);
        if (got !== want) throw new Fail(`typing ${show(input)} and clicking ${btnLabel || '#' + btnId} should show ${show(want)} in #${outId}, but it shows ${show(got)}`);
      },
    };
    return page;
  }

  /* ---------------- tiny path module ---------------- */
  function norm(p) {
    p = String(p); const abs = p.startsWith('/'); const out = [];
    for (const s of p.split('/')) { if (!s || s === '.') continue; if (s === '..') out.pop(); else out.push(s); }
    return (abs ? '/' : '') + out.join('/') || (abs ? '/' : '.');
  }
  const pathMod = {
    sep: '/', normalize: norm,
    join: (...p) => norm(p.filter(x => x !== '').join('/')),
    resolve: (...p) => { let r = '/lab'; for (const x of p) r = String(x).startsWith('/') ? String(x) : r + '/' + x; return norm(r); },
    dirname: p => norm(p).replace(/\/[^/]*$/, '') || '/',
    basename: (p, ext) => { let b = String(p).split('/').pop(); if (ext && b.endsWith(ext)) b = b.slice(0, -ext.length); return b; },
    extname: p => (String(p).match(/\.[^./]*$/) || [''])[0],
  };

  /* ---------------- mongodb v6 (in memory) ---------------- */
  let oidCount = 0;
  class ObjectId {
    constructor(h) {
      if (h instanceof ObjectId) h = h.h;
      if (h !== undefined && h !== null) {
        h = String(h);
        if (!/^[0-9a-fA-F]{24}$/.test(h)) { const e = new Error('input must be a 24 character hex string, 12 byte Uint8Array, or an integer'); e.name = 'BSONError'; throw e; }
        this.h = h.toLowerCase();
      } else this.h = Math.floor(Date.now() / 1000).toString(16).padStart(8, '0') + (++oidCount).toString(16).padStart(16, '0');
    }
    toString() { return this.h; } toHexString() { return this.h; } toJSON() { return this.h; }
    equals(o) { return o != null && String(o) === this.h; }
    static isValid(h) { return /^[0-9a-fA-F]{24}$/.test(String(h)); }
  }
  const mkErr = (name, msg, extra) => Object.assign(new Error(msg), { name }, extra || {});
  const isObj = v => v !== null && typeof v === 'object' && !(v instanceof ObjectId) && !(v instanceof Date) && !(v instanceof RegExp) && !Array.isArray(v);
  const clone = v => v === undefined ? null : v instanceof ObjectId ? new ObjectId(v.h) : v instanceof Date ? new Date(+v) : v instanceof RegExp ? v
    : Array.isArray(v) ? v.map(clone) : (v !== null && typeof v === 'object') ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clone(x)])) : v;
  const getPath = (d, p) => String(p).split('.').reduce((o, k) => (o == null ? undefined : o[k]), d);
  function setPath(d, p, v) { const ks = String(p).split('.'); let o = d; for (let i = 0; i < ks.length - 1; i++) { if (!isObj(o[ks[i]]) && !Array.isArray(o[ks[i]])) o[ks[i]] = {}; o = o[ks[i]]; } o[ks[ks.length - 1]] = v; }
  function unsetPath(d, p) { const ks = String(p).split('.'); let o = d; for (let i = 0; i < ks.length - 1; i++) { o = o && o[ks[i]]; } if (o && typeof o === 'object') delete o[ks[ks.length - 1]]; }
  const rank = v => v === undefined || v === null ? 1 : typeof v === 'number' ? 2 : typeof v === 'string' ? 3 : Array.isArray(v) ? 5 : v instanceof ObjectId ? 7 : typeof v === 'boolean' ? 8 : v instanceof Date ? 9 : v instanceof RegExp ? 11 : 4;
  function cmp(a, b) {
    const ra = rank(a), rb = rank(b);
    if (ra !== rb) return ra - rb;
    if (ra === 1) return 0;
    if (ra === 2) return a < b ? -1 : a > b ? 1 : 0;
    if (ra === 3) return a < b ? -1 : a > b ? 1 : 0;
    if (ra === 7) return a.h < b.h ? -1 : a.h > b.h ? 1 : 0;
    if (ra === 8) return (a ? 1 : 0) - (b ? 1 : 0);
    if (ra === 9) return +a - +b;
    const sa = JSON.stringify(a), sb = JSON.stringify(b); return sa < sb ? -1 : sa > sb ? 1 : 0;
  }
  function veq(a, b) {
    if (a == null && b == null) return true;
    if (a instanceof ObjectId || b instanceof ObjectId) return a instanceof ObjectId && b instanceof ObjectId && a.h === b.h;
    if (typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b)) return true;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => veq(x, b[i]));
    if (isObj(a) && isObj(b)) { const ka = Object.keys(a), kb = Object.keys(b); return ka.length === kb.length && ka.every(k => veq(a[k], b[k])); }
    if (a instanceof Date && b instanceof Date) return +a === +b;
    return a === b;
  }
  const eqMatch = (v, c) => veq(v, c) || (Array.isArray(v) && v.some(x => veq(x, c)));
  const anyOf = (v, f) => (Array.isArray(v) ? v.some(f) || f(v) : f(v));
  const isOpObj = c => isObj(c) && Object.keys(c).length > 0 && Object.keys(c).every(k => k[0] === '$');
  function matchVal(v, cond) {
    if (cond instanceof RegExp) return anyOf(v, x => typeof x === 'string' && cond.test(x));
    if (!isOpObj(cond)) return eqMatch(v, cond);
    return Object.entries(cond).every(([op, c]) => {
      switch (op) {
        case '$eq': return eqMatch(v, c);
        case '$ne': return !eqMatch(v, c);
        case '$gt': return anyOf(v, x => rank(x) === rank(c) && cmp(x, c) > 0);
        case '$gte': return anyOf(v, x => rank(x) === rank(c) && cmp(x, c) >= 0);
        case '$lt': return anyOf(v, x => rank(x) === rank(c) && cmp(x, c) < 0);
        case '$lte': return anyOf(v, x => rank(x) === rank(c) && cmp(x, c) <= 0);
        case '$in': if (!Array.isArray(c)) throw mkErr('MongoServerError', '$in needs an array'); return c.some(y => (y instanceof RegExp ? matchVal(v, y) : eqMatch(v, y)));
        case '$nin': if (!Array.isArray(c)) throw mkErr('MongoServerError', '$nin needs an array'); return !c.some(y => (y instanceof RegExp ? matchVal(v, y) : eqMatch(v, y)));
        case '$exists': return (v !== undefined) === !!c;
        case '$regex': { const re = c instanceof RegExp ? c : new RegExp(c, cond.$options || ''); return anyOf(v, x => typeof x === 'string' && re.test(x)); }
        case '$options': return true;
        case '$not': return !matchVal(v, c);
        case '$size': return Array.isArray(v) && v.length === c;
        default: throw mkErr('MongoServerError', 'unknown operator: ' + op);
      }
    });
  }
  function matchDoc(doc, f) {
    if (f == null) return true;
    if (!isObj(f)) throw mkErr('MongoInvalidArgumentError', 'Query filter must be a plain object or ObjectId');
    return Object.entries(f).every(([k, c]) => {
      if (k === '$and') return c.every(x => matchDoc(doc, x));
      if (k === '$or') return c.some(x => matchDoc(doc, x));
      if (k === '$nor') return !c.some(x => matchDoc(doc, x));
      if (k === '$expr') return !!expr(c, doc);
      if (k[0] === '$') throw mkErr('MongoServerError', 'unknown top level operator: ' + k);
      return matchVal(getPath(doc, k), c);
    });
  }
  function expr(e, doc) {
    if (typeof e === 'string' && e[0] === '$') return getPath(doc, e.slice(1));
    if (Array.isArray(e)) return e.map(x => expr(x, doc));
    if (isObj(e)) {
      const ks = Object.keys(e);
      if (ks.length === 1 && ks[0][0] === '$') {
        const op = ks[0]; const raw = e[op];
        if (op === '$literal') return raw;
        const a = Array.isArray(raw) ? raw.map(x => expr(x, doc)) : [expr(raw, doc)];
        switch (op) {
          case '$add': return a.reduce((s, x) => s + x, 0);
          case '$subtract': return a[0] - a[1];
          case '$multiply': return a.reduce((s, x) => s * x, 1);
          case '$divide': return a[0] / a[1];
          case '$lt': return cmp(a[0], a[1]) < 0;
          case '$lte': return cmp(a[0], a[1]) <= 0;
          case '$gt': return cmp(a[0], a[1]) > 0;
          case '$gte': return cmp(a[0], a[1]) >= 0;
          case '$eq': return veq(a[0], a[1]);
          case '$ne': return !veq(a[0], a[1]);
          case '$and': return a.every(Boolean);
          case '$or': return a.some(Boolean);
          case '$not': return !a[0];
          default: throw mkErr('MongoServerError', 'Unrecognized expression ' + op);
        }
      }
      return Object.fromEntries(Object.entries(e).map(([k, v]) => [k, expr(v, doc)]));
    }
    return e;
  }
  const typeName = v => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v;
  function checkAtomic(u) {
    if (Array.isArray(u)) throw mkErr('MongoInvalidArgumentError', 'Pipeline updates are not used in this lab');
    if (!isObj(u) || !Object.keys(u).length || !Object.keys(u).every(k => k[0] === '$')) throw mkErr('MongoInvalidArgumentError', 'Update document requires atomic operators');
  }
  function applyUpdate(doc, u, inserting) {
    for (const [op, spec] of Object.entries(u)) {
      if (!isObj(spec)) throw mkErr('MongoServerError', `Modifiers operate on fields but we found type ${typeName(spec)} instead. For example: {$mod: {<field>: ...}} not {${op}: ${show(spec)}}`);
      for (const [k, val] of Object.entries(spec)) {
        const cur = getPath(doc, k);
        switch (op) {
          case '$set': setPath(doc, k, clone(val)); break;
          case '$setOnInsert': if (inserting) setPath(doc, k, clone(val)); break;
          case '$unset': unsetPath(doc, k); break;
          case '$inc': case '$mul': {
            if (typeof val !== 'number') throw mkErr('MongoServerError', `Cannot ${op === '$inc' ? 'increment' : 'multiply'} with non-numeric argument: {${k}: ${show(val)}}`);
            if (cur === undefined) setPath(doc, k, op === '$inc' ? val : 0);
            else if (typeof cur !== 'number') throw mkErr('MongoServerError', `Cannot apply ${op} to a value of non-numeric type. {_id: ObjectId('${doc._id}')} has the field '${k}' of non-numeric type ${typeName(cur)}`);
            else setPath(doc, k, op === '$inc' ? cur + val : cur * val);
            break;
          }
          case '$min': if (cur === undefined || cmp(val, cur) < 0) setPath(doc, k, clone(val)); break;
          case '$max': if (cur === undefined || cmp(val, cur) > 0) setPath(doc, k, clone(val)); break;
          case '$push': case '$addToSet': {
            const arr = cur === undefined ? [] : cur;
            if (!Array.isArray(arr)) throw mkErr('MongoServerError', `The field '${k}' must be an array but is of type ${typeName(cur)}`);
            let items = isObj(val) && '$each' in val ? val.$each : [val];
            if (op === '$addToSet') items = items.filter((x, i) => !arr.some(y => veq(x, y)) && items.findIndex(z => veq(z, x)) === i);
            setPath(doc, k, arr.concat(items.map(clone)));
            break;
          }
          case '$pull': if (Array.isArray(cur)) setPath(doc, k, cur.filter(x => !(isObj(val) && !isOpObj(val) ? matchDoc(x, val) : matchVal(x, val)))); break;
          case '$rename': if (cur !== undefined) { unsetPath(doc, k); setPath(doc, val, cur); } break;
          default: throw mkErr('MongoServerError', 'Unknown modifier: ' + op);
        }
      }
    }
  }
  function project(doc, p) {
    if (!p || !Object.keys(p).length) return doc;
    const keys = Object.keys(p);
    const incl = keys.filter(k => k !== '_id').some(k => p[k] && p[k] !== 0);
    if (incl) {
      const out = {};
      if (p._id !== 0 && p._id !== false && doc._id !== undefined) out._id = doc._id;
      for (const k of keys) if (k !== '_id' && p[k]) { const v = typeof p[k] === 'string' || isObj(p[k]) ? expr(p[k], doc) : getPath(doc, k); if (v !== undefined) setPath(out, k, v); }
      return out;
    }
    const out = clone(doc);
    for (const k of keys) if (!p[k]) unsetPath(out, k);
    return out;
  }
  function normSort(s, d) {
    if (typeof s === 'string') return { [s]: d === undefined ? 1 : d };
    if (Array.isArray(s)) return Object.fromEntries(s.map(x => (Array.isArray(x) ? x : [x, 1])));
    return s || {};
  }
  function sortDocs(docs, s) {
    const ents = Object.entries(s);
    return [...docs].sort((a, b) => {
      for (const [k, d] of ents) { const dir = d === -1 || d === 'desc' || d === 'descending' ? -1 : 1; const c = cmp(getPath(a, k), getPath(b, k)); if (c) return c * dir; }
      return 0;
    });
  }
  const CIRC = "Converting circular structure to JSON\n    --> starting at object with constructor 'MongoClient'\n    --- property 'client' closes the circle";

  function makeMongo(server) {
    class FindCursor {
      constructor(coll, filter, opts) {
        opts = opts || {};
        this._c = coll; this._f = filter || {}; this._sort = opts.sort ? normSort(opts.sort) : null;
        this._limit = opts.limit || 0; this._skip = opts.skip || 0; this._proj = opts.projection || null; this._map = null; this._buf = null;
      }
      sort(s, d) { this._sort = normSort(s, d); return this; }
      limit(n) { if (typeof n !== 'number') throw mkErr('MongoInvalidArgumentError', 'Operation "limit" requires an integer'); this._limit = n; return this; }
      skip(n) { if (typeof n !== 'number') throw mkErr('MongoInvalidArgumentError', 'Operation "skip" requires an integer'); this._skip = n; return this; }
      project(p) { this._proj = p; return this; }
      map(f) { const prev = this._map; this._map = prev ? d => f(prev(d)) : f; return this; }
      async _all() {
        await this._c._gate();
        let docs = this._c._docs.filter(d => matchDoc(d, this._f));
        if (this._sort) docs = sortDocs(docs, this._sort);
        if (this._skip) docs = docs.slice(this._skip);
        if (this._limit) docs = docs.slice(0, Math.abs(this._limit));
        docs = docs.map(d => project(clone(d), this._proj));
        if (this._map) docs = docs.map(this._map);
        return docs;
      }
      toArray() { return this._all(); }
      async forEach(f) { for (const d of await this._all()) if (f(d) === false) break; }
      async next() { if (!this._buf) this._buf = await this._all(); return this._buf.length ? this._buf.shift() : null; }
      async hasNext() { if (!this._buf) this._buf = await this._all(); return this._buf.length > 0; }
      async *[Symbol.asyncIterator]() { for (const d of await this._all()) yield d; }
      close() { return Promise.resolve(); }
      toJSON() { throw new TypeError(CIRC); }
    }
    class AggCursor {
      constructor(coll, pipe) { this._c = coll; this._p = pipe || []; }
      async toArray() {
        await this._c._gate();
        let docs = this._c._docs.map(clone);
        for (const st of this._p) {
          const [op, a] = Object.entries(st)[0];
          if (op === '$match') docs = docs.filter(d => matchDoc(d, a));
          else if (op === '$sort') docs = sortDocs(docs, a);
          else if (op === '$limit') docs = docs.slice(0, a);
          else if (op === '$skip') docs = docs.slice(a);
          else if (op === '$project') docs = docs.map(d => project(d, a));
          else if (op === '$count') docs = [{ [a]: docs.length }];
          else if (op === '$group') {
            const g = new Map();
            for (const d of docs) {
              const key = expr(a._id, d); const ks = JSON.stringify(key);
              if (!g.has(ks)) g.set(ks, { _id: key === undefined ? null : key, _rows: [] });
              g.get(ks)._rows.push(d);
            }
            docs = [...g.values()].map(gr => {
              const out = { _id: gr._id };
              for (const [f, acc] of Object.entries(a)) {
                if (f === '_id') continue;
                const [aop, ae] = Object.entries(acc)[0];
                const vals = gr._rows.map(r => expr(ae, r));
                const nums = vals.filter(v => typeof v === 'number');
                out[f] = aop === '$sum' ? nums.reduce((s, x) => s + x, 0) : aop === '$avg' ? (nums.length ? nums.reduce((s, x) => s + x, 0) / nums.length : null)
                  : aop === '$min' ? vals.reduce((m, x) => (m === undefined || cmp(x, m) < 0 ? x : m), undefined)
                  : aop === '$max' ? vals.reduce((m, x) => (m === undefined || cmp(x, m) > 0 ? x : m), undefined)
                  : aop === '$push' ? vals : aop === '$first' ? vals[0] : aop === '$last' ? vals[vals.length - 1]
                  : (() => { throw mkErr('MongoServerError', 'unknown group operator ' + aop); })();
              }
              return out;
            });
          } else throw mkErr('MongoServerError', `Stage ${op} is not supported in this practice simulator`);
        }
        return docs;
      }
      toJSON() { throw new TypeError(CIRC); }
    }
    class Collection {
      constructor(db, name) { this._db = db; this.collectionName = name; this.dbName = db.databaseName; }
      get _docs() { const s = this._db._store; return s[this.collectionName] || (s[this.collectionName] = []); }
      _gate() { return this._db._client._gate(); }
      async insertOne(doc) {
        if (!doc || typeof doc !== 'object' || Array.isArray(doc)) throw mkErr('MongoInvalidArgumentError', 'Argument "doc" must be an object');
        if (doc._id === undefined) doc._id = new ObjectId();
        await this._gate();
        if (this._docs.some(d => veq(d._id, doc._id))) throw mkErr('MongoServerError', `E11000 duplicate key error collection: ${this.dbName}.${this.collectionName} index: _id_ dup key: { _id: ObjectId('${doc._id}') }`, { code: 11000 });
        this._docs.push(clone(doc));
        return { acknowledged: true, insertedId: doc._id };
      }
      async insertMany(arr) {
        if (!Array.isArray(arr)) throw mkErr('MongoInvalidArgumentError', 'Argument "docs" must be an array of documents');
        const ids = {}; let i = 0;
        for (const d of arr) { const r = await this.insertOne(d); ids[i++] = r.insertedId; }
        return { acknowledged: true, insertedCount: arr.length, insertedIds: ids };
      }
      find(f, o) { if (f !== undefined && f !== null && !isObj(f)) throw mkErr('MongoInvalidArgumentError', 'Query filter must be a plain object or ObjectId'); return new FindCursor(this, f, o); }
      async findOne(f, o) {
        o = o || {}; await this._gate();
        let docs = this._docs.filter(d => matchDoc(d, f));
        if (o.sort) docs = sortDocs(docs, normSort(o.sort));
        return docs.length ? project(clone(docs[0]), o.projection) : null;
      }
      async countDocuments(f) { await this._gate(); return this._docs.filter(d => matchDoc(d, f)).length; }
      async estimatedDocumentCount() { await this._gate(); return this._docs.length; }
      async distinct(k, f) { await this._gate(); const out = []; for (const d of this._docs.filter(x => matchDoc(x, f))) { const v = getPath(d, k); for (const x of Array.isArray(v) ? v : [v]) if (x !== undefined && !out.some(y => veq(x, y))) out.push(clone(x)); } return out; }
      async _update(f, u, o, many) {
        o = o || {}; checkAtomic(u); await this._gate();
        const docs = this._docs; const hits = []; docs.forEach((d, i) => { if (matchDoc(d, f)) hits.push(i); });
        const targets = many ? hits : hits.slice(0, 1);
        let modified = 0;
        for (const i of targets) { const nd = clone(docs[i]); applyUpdate(nd, u, false); if (!veq(nd, docs[i])) modified++; docs[i] = nd; }
        let upsertedId = null;
        if (!hits.length && o.upsert) {
          const nd = {}; for (const [k, v] of Object.entries(f || {})) if (k[0] !== '$' && !isOpObj(v)) setPath(nd, k, clone(v));
          applyUpdate(nd, u, true); if (nd._id === undefined) nd._id = new ObjectId(); docs.push(nd); upsertedId = nd._id;
        }
        return { acknowledged: true, matchedCount: targets.length, modifiedCount: modified, upsertedCount: upsertedId ? 1 : 0, upsertedId };
      }
      updateOne(f, u, o) { return this._update(f, u, o, false); }
      updateMany(f, u, o) { return this._update(f, u, o, true); }
      async replaceOne(f, rep, o) {
        if (isObj(rep) && Object.keys(rep).some(k => k[0] === '$')) throw mkErr('MongoInvalidArgumentError', 'Replacement document must not contain atomic operators');
        await this._gate(); const i = this._docs.findIndex(d => matchDoc(d, f));
        if (i < 0) { if (o && o.upsert) { const nd = clone(rep); nd._id = nd._id || new ObjectId(); this._docs.push(nd); return { acknowledged: true, matchedCount: 0, modifiedCount: 0, upsertedCount: 1, upsertedId: nd._id }; } return { acknowledged: true, matchedCount: 0, modifiedCount: 0, upsertedCount: 0, upsertedId: null }; }
        const nd = clone(rep); nd._id = this._docs[i]._id; this._docs[i] = nd;
        return { acknowledged: true, matchedCount: 1, modifiedCount: 1, upsertedCount: 0, upsertedId: null };
      }
      async _delete(f, many) {
        await this._gate(); let n = 0; const keep = [];
        for (const d of this._docs) { if ((many || n === 0) && matchDoc(d, f)) n++; else keep.push(d); }
        this._db._store[this.collectionName] = keep;
        return { acknowledged: true, deletedCount: n };
      }
      deleteOne(f) { return this._delete(f, false); }
      deleteMany(f) { return this._delete(f, true); }
      async findOneAndUpdate(f, u, o) {
        o = o || {}; checkAtomic(u); await this._gate();
        let idx = this._docs.map((d, i) => [d, i]).filter(([d]) => matchDoc(d, f));
        if (o.sort) idx = sortDocs(idx.map(([d, i]) => Object.assign(clone(d), { __i: i })), normSort(o.sort)).map(d => [this._docs[d.__i], d.__i]);
        let before = null, after = null;
        if (idx.length) { const i = idx[0][1]; before = clone(this._docs[i]); const nd = clone(this._docs[i]); applyUpdate(nd, u, false); this._docs[i] = nd; after = clone(nd); }
        else if (o.upsert) { const nd = {}; for (const [k, v] of Object.entries(f || {})) if (k[0] !== '$' && !isOpObj(v)) setPath(nd, k, clone(v)); applyUpdate(nd, u, true); nd._id = nd._id || new ObjectId(); this._docs.push(nd); after = clone(nd); }
        let v = o.returnDocument === 'after' ? after : before; v = v ? project(v, o.projection) : null;
        return o.includeResultMetadata ? { value: v, ok: 1 } : v;
      }
      async findOneAndDelete(f, o) {
        o = o || {}; await this._gate(); const i = this._docs.findIndex(d => matchDoc(d, f));
        const v = i < 0 ? null : project(clone(this._docs.splice(i, 1)[0]), o.projection);
        return o.includeResultMetadata ? { value: v, ok: 1 } : v;
      }
      async findOneAndReplace(f, rep, o) {
        o = o || {}; await this._gate(); const i = this._docs.findIndex(d => matchDoc(d, f));
        if (i < 0) return o.includeResultMetadata ? { value: null, ok: 1 } : null;
        const before = clone(this._docs[i]); const nd = clone(rep); nd._id = before._id; this._docs[i] = nd;
        const v = project(o.returnDocument === 'after' ? clone(nd) : before, o.projection);
        return o.includeResultMetadata ? { value: v, ok: 1 } : v;
      }
      aggregate(p) { return new AggCursor(this, p); }
      async drop() { await this._gate(); delete this._db._store[this.collectionName]; return true; }
      async createIndex(spec) { await this._gate(); return Object.entries(normSort(spec)).map(([k, v]) => k + '_' + v).join('_'); }
      toJSON() { throw new TypeError(CIRC); }
    }
    class Db {
      constructor(client, name) { this._client = client; this.databaseName = name; }
      get _store() { const d = server.dbs; return d[this.databaseName] || (d[this.databaseName] = {}); }
      collection(n) { if (typeof n !== 'string' || !n) throw mkErr('MongoInvalidArgumentError', 'collection name must be a String'); return new Collection(this, n); }
      async createCollection(n) { await this._client._gate(); this._store[n] = this._store[n] || []; return this.collection(n); }
      async dropDatabase() { await this._client._gate(); delete server.dbs[this.databaseName]; return true; }
      listCollections() { const names = Object.keys(this._store); return { toArray: async () => names.map(name => ({ name, type: 'collection' })) }; }
      toJSON() { throw new TypeError(CIRC); }
    }
    class MongoClient {
      constructor(uri) {
        if (typeof uri !== 'string' || !/^mongodb(\+srv)?:\/\//.test(uri)) throw mkErr('MongoParseError', 'Invalid scheme, expected connection string to start with "mongodb://" or "mongodb+srv://"');
        this._uri = uri;
        this._reach = uri.split('?')[0] === server.uri;
        const m = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/);
        this._defaultDb = (m && m[1]) || 'test';
      }
      async connect() { await this._gate(); return this; }
      db(name) { return new Db(this, name || this._defaultDb); }
      async close() {}
      _gate() {
        if (this._reach) return Promise.resolve();
        const host = (this._uri.match(/\/\/([^/?]+)/) || [])[1] || 'localhost';
        return new Promise((_, rej) => setTimeout(() => rej(mkErr('MongoServerSelectionError', 'connect ECONNREFUSED ' + host)), 900));
      }
      toJSON() { throw new TypeError(CIRC); }
      static async connect(uri) { const c = new MongoClient(uri); return c.connect(); }
    }
    return { MongoClient, ObjectId, Collection, Db };
  }

  /* ---------------- express 4 (in memory) ---------------- */
  const STATUS = { 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 409: 'Conflict', 422: 'Unprocessable Entity', 500: 'Internal Server Error' };
  function qsObj(s) { const o = {}; for (const [k, v] of new URLSearchParams(s)) { if (k in o) o[k] = [].concat(o[k], v); else o[k] = v; } return o; }
  function safeDecode(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  function pathRe(p, end) {
    if (p instanceof RegExp) return { re: p, keys: [] };
    const keys = [];
    const src = String(p).replace(/\/+$/, '').split('/').map(seg => {
      if (seg.startsWith(':')) { const opt = seg.endsWith('?'); keys.push(seg.slice(1).replace(/\?$/, '')); return opt ? '(?:/([^/]+?))?' : '/([^/]+?)'; }
      if (seg === '*') { keys.push('0'); return '/(.*)'; }
      return seg ? '/' + seg.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\\\*/g, '(.*)') : '';
    }).join('');
    return { re: new RegExp('^' + src + (end ? '/?$' : '(?=/|$)'), 'i'), keys };
  }
  const tname = h => (h === null ? 'Null' : h === undefined ? 'Undefined' : Array.isArray(h) ? 'Array' : typeof h === 'object' ? 'Object' : typeof h);

  function makeExpress(S) {
    function invoke(fn, err, req, res, next) {
      req.next = next;
      try {
        const v = err ? fn(err, req, res, next) : fn(req, res, next);
        if (v && typeof v.then === 'function') v.then(null, e => S.crash(e));
      } catch (e) { next(e); }
    }
    const METHODS = ['get', 'post', 'put', 'delete', 'patch', 'all', 'options', 'head'];
    function makeRouter() {
      const r = function (req, res, next) { r.handle(req, res, next); };
      r.stack = [];
      r.use = (...a) => {
        let p = '/';
        if (typeof a[0] === 'string' || a[0] instanceof RegExp) p = a.shift();
        const fns = a.flat(Infinity);
        if (!fns.length) throw new TypeError('app.use() requires a middleware function');
        for (const fn of fns) {
          if (typeof fn !== 'function') throw new TypeError('app.use() requires a middleware function but got a ' + tname(fn));
          r.stack.push({ use: true, path: p, m: pathRe(p, false), fn });
        }
        return r;
      };
      for (const m of METHODS) {
        r[m] = (p, ...hs) => {
          if (m === 'get' && hs.length === 0 && r.settings && typeof p === 'string') return r.settings[p];
          hs = hs.flat(Infinity);
          if (!hs.length) throw new TypeError(`Route.${m}() requires a callback function but got a [object Undefined]`);
          for (const h of hs) if (typeof h !== 'function') throw new Error(`Route.${m}() requires a callback function but got a [object ${tname(h)}]`);
          const mm = pathRe(p, true);
          for (const h of hs) r.stack.push({ method: m.toUpperCase(), path: p, m: mm, fn: h });
          return r;
        };
      }
      r.route = p => { const o = {}; for (const m of METHODS) o[m] = (...hs) => { r[m](p, ...hs); return o; }; return o; };
      r.handle = (req, res, out) => {
        let i = 0;
        const next = err => {
          if (err === 'route' || err === 'router') err = undefined;
          if (res.headersSent) return;
          while (i < r.stack.length) {
            const L = r.stack[i++];
            const mt = L.m.re.exec(req.path);
            if (!mt) continue;
            if (!L.use && L.method !== 'ALL' && L.method !== req.method && !(L.method === 'GET' && req.method === 'HEAD')) continue;
            const isErrH = L.fn.length === 4;
            if (!!err !== isErrH) continue;
            if (!L.use) { req.params = {}; L.m.keys.forEach((k, j) => { if (mt[j + 1] !== undefined) req.params[k] = safeDecode(mt[j + 1]); }); }
            if (L.use && L.path !== '/') {
              const saved = req.path, savedBase = req.baseUrl;
              let rest = req.path.slice(mt[0].length) || '/'; if (!rest.startsWith('/')) rest = '/' + rest;
              req.path = rest; req.baseUrl = (savedBase || '') + mt[0];
              return invoke(L.fn, err, req, res, e => { req.path = saved; req.baseUrl = savedBase; next(e); });
            }
            return invoke(L.fn, err, req, res, next);
          }
          out(err);
        };
        next();
      };
      return r;
    }
    function express() {
      const app = makeRouter();
      app.settings = {}; app.locals = {};
      app.set = (k, v) => { app.settings[k] = v; return app; };
      app.enable = k => app.set(k, true); app.disable = k => app.set(k, false);
      app.engine = () => app;
      app.listen = (port, ...rest) => {
        const cb = rest.find(x => typeof x === 'function');
        S.listen(app, port);
        if (cb) S.later(cb);
        return { close(c) { if (c) c(); }, on() { return this; }, address() { return { port }; } };
      };
      return app;
    }
    express.Router = () => makeRouter();
    express.json = () => function jsonParser(req, res, next) {
      if (req.body === undefined) req.body = {};
      if (!req._parsed && /application\/json/i.test(req.headers['content-type'] || '')) {
        req._parsed = true;
        try { req.body = req._raw ? JSON.parse(req._raw) : {}; }
        catch (e) { const er = new SyntaxError(e.message); er.status = 400; er.type = 'entity.parse.failed'; return next(er); }
      }
      next();
    };
    express.urlencoded = () => function urlencodedParser(req, res, next) {
      if (req.body === undefined) req.body = {};
      if (!req._parsed && /application\/x-www-form-urlencoded/i.test(req.headers['content-type'] || '')) { req._parsed = true; req.body = qsObj(req._raw || ''); }
      next();
    };
    express.text = () => function textParser(req, res, next) { if (req.body === undefined) req.body = {}; next(); };
    express.static = root => {
      const base = pathMod.resolve(String(root));
      return function serveStatic(req, res, next) {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        let p = req.path; if (p.endsWith('/')) p += 'index.html';
        const full = norm(base + '/' + p);
        const body = S.file(full);
        if (body == null) return next();
        res.type(full.endsWith('.html') ? 'html' : full.endsWith('.css') ? 'css' : full.endsWith('.js') ? 'js' : 'text');
        res.status(200).send(body);
      };
    };
    return express;
  }
  function makeRes(req, S, done) {
    const res = {
      statusCode: 200, _h: {}, locals: {}, _sent: false,
      get headersSent() { return this._sent; },
      status(c) { this.statusCode = c; return this; },
      set(k, v) { if (typeof k === 'object') { for (const [a, b] of Object.entries(k)) this._h[a.toLowerCase()] = String(b); } else this._h[String(k).toLowerCase()] = String(v); return this; },
      header(k, v) { return this.set(k, v); },
      setHeader(k, v) { return this.set(k, v); },
      get(k) { return this._h[String(k).toLowerCase()]; },
      type(t) { this._h['content-type'] = ({ html: 'text/html; charset=utf-8', json: 'application/json; charset=utf-8', text: 'text/plain; charset=utf-8', css: 'text/css; charset=utf-8', js: 'application/javascript; charset=utf-8' })[t] || t; return this; },
      end(b) {
        if (this._sent) throw new Error('Cannot set headers after they are sent to the client');
        this._sent = true;
        done({ status: this.statusCode, headers: this._h, text: b == null ? '' : String(b) });
        return this;
      },
      send(b) {
        if (typeof b === 'number' && arguments.length === 1) { this.statusCode = b; b = STATUS[b] || String(b); }
        if (b !== null && typeof b === 'object') return this.json(b);
        if (!this._h['content-type']) this.type(typeof b === 'string' ? 'html' : 'text');
        return this.end(b === undefined ? '' : b);
      },
      json(o) { const s = JSON.stringify(o); if (!this._h['content-type']) this.type('json'); return this.end(s === undefined ? '' : s); },
      sendStatus(c) { this.statusCode = c; this.type('text'); return this.end(STATUS[c] || String(c)); },
      redirect(a, b) { let st = 302, url = a; if (typeof a === 'number') { st = a; url = b; } this.statusCode = st; this._h.location = String(url); this.type('text'); return this.end('Found. Redirecting to ' + url); },
      sendFile(p, o, cb) {
        if (typeof o === 'function') { cb = o; o = {}; }
        o = o || {};
        const full = norm(o.root ? o.root + '/' + p : p);
        if (!full.startsWith('/')) throw new TypeError('path must be absolute or specify root to res.sendFile');
        const body = S.file(full);
        if (body == null) { const e = Object.assign(new Error(`ENOENT: no such file or directory, stat '${full}'`), { status: 404, code: 'ENOENT' }); if (cb) return cb(e); return req.next(e); }
        this.type(full.endsWith('.html') ? 'html' : 'text'); this.end(body); if (cb) cb();
      },
      render() { throw new Error('res.render() needs a view engine, which this lab does not use. Send HTML with res.send() or serve a file from public/.'); },
      cookie() { return this; }, clearCookie() { return this; }, append() { return this; }, vary() { return this; },
    };
    return res;
  }

  /* ---------------- booting a student's server ---------------- */
  let ACTIVE = null;
  window.addEventListener('unhandledrejection', e => { if (ACTIVE && !ACTIVE.dead) { ACTIVE.crash(e.reason); e.preventDefault(); } });

  function fmt(a) { return a.map(x => (typeof x === 'string' ? x : x instanceof Error ? errLine(x) : (() => { try { return JSON.stringify(x); } catch (e) { return String(x); } })())).join(' '); }

  async function bootServer(files, seed) {
    if (ACTIVE) ACTIVE.kill();
    const port = 40000 + Math.floor(Math.random() * 20000);
    const dbName = 'lab_' + Math.random().toString(36).slice(2, 8);
    const env = { HOSTABLE_PORT_1: String(port), HOSTABLE_PORT_2: String(port + 1), HOSTABLE_PORT_3: String(port + 2), MONGODB_URI: `mongodb://127.0.0.1:${27100 + Math.floor(Math.random() * 800)}/${dbName}`, NODE_ENV: 'test' };
    const timers = new Set();
    const S = {
      env, logs: [], app: null, port: null, crashed: null, startError: null, dead: false, pending: new Set(),
      uri: env.MONGODB_URI, dbs: { [dbName]: {} },
      file(full) { const rel = String(full).replace(/^\/lab\//, ''); return Object.prototype.hasOwnProperty.call(files, rel) ? files[rel] : null; },
      listen(app, p) { this.app = app; this.port = p; },
      crash(e) {
        if (this.crashed || this.dead) return;
        this.crashed = e || new Error('unknown error');
        this.logs.push({ k: 'err', m: 'Server crashed: ' + errLine(this.crashed) });
        for (const f of [...this.pending]) f();
      },
      later(f, ms = 0, ...a) { const id = setTimeout(() => { timers.delete(id); if (S.dead) return; try { f(...a); } catch (e) { S.crash(e); } }, ms); timers.add(id); return id; },
      kill() { this.dead = true; for (const t of timers) { clearTimeout(t); clearInterval(t); } },
    };
    if (seed) for (const [coll, docs] of Object.entries(seed)) S.dbs[dbName][coll] = docs.map(d => Object.assign({ _id: new ObjectId() }, clone(d)));
    ACTIVE = S;
    const express = makeExpress(S);
    const mongodb = makeMongo(S);
    const mods = {
      express, mongodb, path: pathMod, 'node:path': pathMod,
      'body-parser': { json: express.json, urlencoded: express.urlencoded },
      http: { createServer: h => ({ listen(p, ...r) { S.listen({ handle: (q, s, n) => (typeof h.handle === 'function' ? h.handle(q, s, n) : h(q, s, n)) }, p); const cb = r.find(x => typeof x === 'function'); if (cb) S.later(cb); return this; }, on() { return this; } }) },
    };
    const requireFn = n => {
      if (Object.prototype.hasOwnProperty.call(mods, n)) return mods[n];
      const e = new Error(`Cannot find module '${n}'\nRequire stack:\n- /lab/server.js`); e.code = 'MODULE_NOT_FOUND'; throw e;
    };
    const cons = {};
    for (const k of ['log', 'info', 'warn', 'error', 'debug', 'table']) cons[k] = (...a) => S.logs.push({ k: k === 'error' || k === 'warn' ? 'err' : 'log', m: fmt(a) });
    const proc = {
      env: { ...env }, argv: ['node', '/lab/server.js'], platform: 'linux', version: 'v22.11.0', cwd: () => '/lab',
      exit(c) { S.crash(new Error('process.exit(' + (c || 0) + ') was called')); }, on() { return proc; }, loadEnvFile() {},
      nextTick: (f, ...a) => queueMicrotask(() => { if (!S.dead) { try { f(...a); } catch (e) { S.crash(e); } } }),
    };
    const st = (f, ms, ...a) => S.later(f, ms, ...a);
    const si = (f, ms, ...a) => { const id = setInterval(() => { if (S.dead) return clearInterval(id); try { f(...a); } catch (e) { S.crash(e); } }, Math.max(ms || 0, 10)); timers.add(id); return id; };
    const module = { exports: {} };
    try {
      const fn = new Function('require', 'process', 'console', '__dirname', '__filename', 'module', 'exports', 'setTimeout', 'setInterval', 'setImmediate', files['server.js'] || '');
      fn(requireFn, proc, cons, '/lab', '/lab/server.js', module, module.exports, st, si, f => S.later(f));
    } catch (e) {
      S.startError = e; S.logs.push({ k: 'err', m: errLine(e) });
    }
    await tick(15);
    return S;
  }

  function serverAPI(S) {
    const portMsg = () => !S.app
      ? 'Your server never started: app.listen() was not called.'
      : `Your server listens on port ${show(S.port)}, but the lab starts it with the port in HOSTABLE_PORT_1 (${S.env.HOSTABLE_PORT_1} this time). Use process.env.HOSTABLE_PORT_1.`;
    function request(method, url, opt = {}) {
      return new Promise(resolve => {
        if (S.crashed) return resolve({ crashedBefore: true });
        if (!S.app || Number(S.port) !== Number(S.env.HOSTABLE_PORT_1)) return resolve({ unreachable: true });
        const u = new URL(url, 'http://localhost');
        const headers = { host: 'localhost:' + S.port };
        let raw = '';
        if (opt.form) { headers['content-type'] = 'application/x-www-form-urlencoded'; raw = new URLSearchParams(Object.entries(opt.form).map(([k, v]) => [k, String(v)])).toString(); }
        if (opt.json !== undefined) { headers['content-type'] = 'application/json'; raw = JSON.stringify(opt.json); }
        const req = {
          method, url: u.pathname + u.search, originalUrl: u.pathname + u.search, path: safeDecode(u.pathname) === u.pathname ? u.pathname : u.pathname,
          baseUrl: '', query: qsObj(u.search.slice(1)), params: {}, headers, body: undefined, _raw: raw, ip: '127.0.0.1', protocol: 'http', hostname: 'localhost', cookies: {},
          get(h) { return headers[String(h).toLowerCase()]; }, header(h) { return this.get(h); },
          is(t) { const ct = headers['content-type'] || ''; return ct.includes(t === 'json' ? 'application/json' : t === 'urlencoded' ? 'x-www-form-urlencoded' : t) ? t : false; },
        };
        let finished = false, timer = null;
        const onCrash = () => fin({ crashedDuring: true });
        function fin(r) { if (finished) return; finished = true; clearTimeout(timer); S.pending.delete(onCrash); resolve(r); }
        S.pending.add(onCrash);
        timer = setTimeout(() => fin({ timeout: true }), opt.timeout || 3000);
        const res = makeRes(req, S, r => fin(r));
        req.res = res; res.req = req;
        const finalHandler = err => {
          if (res.headersSent) return;
          if (err) {
            const st = err.status || err.statusCode || 500;
            if (st >= 500) S.logs.push({ k: 'err', m: errLine(err) });
            res.statusCode = st; res.type('html'); res.end(`<pre>${String(err.stack || err.message || err)}</pre>`);
          } else { res.statusCode = 404; res.type('html'); res.end(`<pre>Cannot ${req.method} ${req.path}</pre>`); }
        };
        try { S.app.handle(req, res, finalHandler); } catch (e) { S.crash(e); }
      });
    }
    const api = {
      S,
      async req(method, path, opt) {
        const r = await request(method, path, opt);
        const what = `${method} ${path}`;
        if (r.unreachable) throw new Fail(portMsg());
        if (r.crashedBefore) throw new Fail(`${what} failed: your server had already crashed (${errLine(S.crashed)})`);
        if (r.crashedDuring) throw new Fail(`your server crashed while answering ${what}: ${errLine(S.crashed)}`);
        if (r.timeout) throw new Fail(`${what} never answered. Every route must end with res.json(), res.send() or res.status(...).json(...).`);
        return {
          status: r.status, text: r.text, headers: r.headers,
          json() { try { return JSON.parse(r.text); } catch (e) { throw new Fail(`${what} did not answer valid JSON. It answered: ${show(clip(r.text, 90))}`); } },
        };
      },
      form(path, obj) { return api.req('POST', path, { form: obj }); },
      async getJson(path) {
        const r = await api.req('GET', path);
        ok(r.status >= 200 && r.status < 300, `GET ${path} should answer 200, it answered ${r.status}${r.status === 404 ? ' (no route for this path?)' : ''}`);
        const j = r.json();
        ok(Array.isArray(j), `GET ${path} should answer a JSON array [...], it answered ${clip(r.text, 90)}`);
        return j;
      },
      async sendJson(method, path, body) { const r = await api.req(method, path, { json: body }); let data; try { data = r.text ? JSON.parse(r.text) : undefined; } catch (e) { data = undefined; } return { status: r.status, data, text: r.text, r }; },
      async formCheck(action, fields) {
        const r = await api.req('GET', '/');
        ok(r.status === 200, `GET / should show the page with the form, it answered ${r.status}`);
        const d = new DOMParser().parseFromString(r.text, 'text/html');
        const f = d.querySelector('form');
        ok(f, 'the page at / has no <form>');
        const m = (f.getAttribute('method') || '').toLowerCase();
        ok(m === 'post', `the form's method should be "post", it is ${show(f.getAttribute('method'))}`);
        const a = (f.getAttribute('action') || '').trim();
        ok(new RegExp('^(\\./|/)?' + action.slice(1).replace(/[/-]/g, '\\$&') + '/?$').test(a), `the form's action should be "${action}", it is ${show(a)}`);
        for (const n of fields) { const c = f.querySelectorAll(`[name="${n}"]`).length; ok(c === 1, `the form should have exactly one field named "${n}", it has ${c}`); }
      },
    };
    return api;
  }

  const has = (arr, part) => arr.some(x => x && Object.keys(part).every(k => JSON.stringify(x[k]) === JSON.stringify(part[k])));
  const byKey = (arr, k, v) => arr.find(x => x && x[k] === v);

  return { Fail, show, clip, ok, eq, tick, errLine, hint, loadPage, bootServer, serverAPI, has, byKey, ObjectId };
})();
