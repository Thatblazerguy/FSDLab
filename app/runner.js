// Runs a question's tests against the real files in its folder, the way the lab's ./test does:
// closure pages are loaded into happy-dom; CRUD work is started with `sh start.sh`
// (HOSTABLE_PORT_1 + MONGODB_URI in the environment) against a real MongoDB.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const net = require('net');
const { runShFile, killTree } = require('./platform');
const { Window } = require('happy-dom');
const { MongoClient } = require('mongodb');

/* ---------- the question bank (shared with the online practice page) ---------- */
function loadBank() {
  const dir = path.join(__dirname, 'bank');
  const src = fs.readFileSync(path.join(dir, 'engine.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(dir, 'questions.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(dir, 'guides.js'), 'utf8') + '\n;globalThis.__Q = QUESTIONS; globalThis.__LAB = LAB;';
  const ctx = {
    console, setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
    URL, URLSearchParams, TextEncoder, TextDecoder,
    window: { addEventListener() {}, removeEventListener() {} }, document: {},
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(src, ctx, { filename: 'bank.js' });
  return { Q: ctx.__Q, LAB: ctx.__LAB };
}
const { Q, LAB } = loadBank();
const { Fail, show, clip, ok, errLine } = LAB;

const EXTRA_HINTS = [
  [/Cannot find module '(express|mongodb)'/, 'Nothing is installed yet. Put npm install in setup.sh: the lab runs sh setup.sh once before the tests.'],
  [/EADDRINUSE/, 'Another program already uses that port. Read the port from process.env.HOSTABLE_PORT_1.'],
  [/did not start listening/, 'Check start.sh runs node server.js, and that app.listen() uses process.env.HOSTABLE_PORT_1.'],
];
function hint(msg) {
  for (const [re, h] of EXTRA_HINTS) if (re.test(msg)) return h;
  return LAB.hint(msg);
}

/* ---------- small helpers ---------- */
const sleep = ms => new Promise(r => setTimeout(r, ms));
function freePort() {
  return new Promise((res, rej) => { const s = net.createServer(); s.unref(); s.on('error', rej); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
}
function canConnect(port) {
  return new Promise(res => {
    const s = net.connect({ port, host: '127.0.0.1' });
    s.once('connect', () => { s.destroy(); res(true); });
    s.once('error', () => { s.destroy(); res(false); });
    s.setTimeout(400, () => { s.destroy(); res(false); });
  });
}
// first line that names the error in a Node crash report
function crashLine(text) {
  const lines = String(text || '').split('\n').map(l => l.trim()).filter(Boolean);
  const named = lines.find(l => /^([A-Z][A-Za-z]*(Error|Exception)|Error)\b[:\s[]/.test(l));
  return named || lines[lines.length - 1] || '';
}
let parser = null;
function parseHTML(html) {
  if (!parser) parser = new Window({ settings: { disableJavaScriptEvaluation: true, disableJavaScriptFileLoading: true, disableCSSFileLoading: true } });
  return new parser.DOMParser().parseFromString(html, 'text/html');
}

/* ---------- closure pages ---------- */
async function loadPage(html, code) {
  const win = new Window({ url: 'http://localhost/index.html', settings: { disableJavaScriptEvaluation: true, disableJavaScriptFileLoading: true, disableCSSFileLoading: true } });
  const doc = win.document;
  doc.documentElement.innerHTML = html.replace(/<!doctype[^>]*>/i, '').replace(/<\/?html[^>]*>/gi, '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  const logs = [];
  const cons = {};
  for (const k of ['log', 'info', 'warn', 'error', 'table', 'debug']) cons[k] = (...a) => logs.push(a.map(x => (typeof x === 'string' ? x : show(x))).join(' '));
  const mem = {};
  const store = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }, clear() {} };
  let probe = null, error = null;
  const errors = [];
  win.addEventListener('error', ev => { errors.push(ev.error || new Error(ev.message)); });
  try {
    const f = new Function('window', 'self', 'document', 'console', 'alert', 'prompt', 'confirm', 'localStorage', 'location', 'Event', 'HTMLElement',
      code + '\n;return function (__expr) { return eval(__expr); };');
    probe = f(win, win, doc, cons, () => {}, () => null, () => false, store, win.location, win.Event, win.HTMLElement);
  } catch (e) { error = e; }
  if (!error) {
    try {
      doc.dispatchEvent(new win.Event('DOMContentLoaded'));
      win.dispatchEvent(new win.Event('load'));
      if (typeof win.onload === 'function') win.onload(new win.Event('load'));
    } catch (e) { error = e; }
  }
  const el = id => { const e = doc.getElementById(id); ok(e, `the page has no element with id "${id}"`); return e; };
  const readEl = e => (/^(INPUT|TEXTAREA|SELECT|OUTPUT)$/.test(e.tagName) ? e.value : e.textContent.trim());
  return {
    doc, logs, error,
    close() { try { win.happyDOM.close(); } catch (e) { /* ignore */ } },
    requireScript() { if (error) throw new Fail(`script.js stopped with an error: ${errLine(error)}`); },
    type(id, v) { const e = el(id); e.value = v; e.dispatchEvent(new win.Event('input', { bubbles: true })); e.dispatchEvent(new win.Event('change', { bubbles: true })); },
    async click(id) {
      const e = el(id);
      const before = errors.length;
      let thrown = null;
      try { e.click(); } catch (x) { thrown = x; }
      await sleep(5);
      const caught = thrown || errors[before];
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
      if (got !== want) {
        const o = el(outId);
        const why = /^(INPUT|TEXTAREA)$/.test(o.tagName) && got === '' && o.textContent.trim()
          ? ` (#${outId} is an <${o.tagName.toLowerCase()}>: your text went into .textContent, but an input shows its .value)`
          : !/^(INPUT|TEXTAREA|SELECT|OUTPUT)$/.test(o.tagName) && got === '' && o.value
            ? ` (#${outId} is a <${o.tagName.toLowerCase()}>: set its .textContent, not .value)` : '';
        throw new Fail(`typing ${show(input)} and clicking ${btnLabel || '#' + btnId} should show ${show(want)} in #${outId}, but it shows ${show(got)}${why}`);
      }
    },
  };
}

/* ---------- CRUD servers ---------- */
async function bootServer(dir, mongoBase, seed) {
  const port = await freePort();
  const dbName = 'test_' + Math.random().toString(36).slice(2, 8);
  const uri = mongoBase.replace(/\/?$/, '/') + dbName;
  if (seed) {
    const c = new MongoClient(uri);
    try { for (const [coll, docs] of Object.entries(seed)) await c.db().collection(coll).insertMany(docs.map(d => ({ ...d }))); } finally { await c.close(); }
  }
  const env = { ...process.env, HOSTABLE_PORT_1: String(port), HOSTABLE_PORT_2: String(port + 1), HOSTABLE_PORT_3: String(port + 2), MONGODB_URI: uri };
  const S = { port, uri, dbName, logs: [], stderr: '', exited: null, child: null };
  const child = runShFile('start.sh', { cwd: dir, env, detached: true });
  S.child = child;
  const take = (k) => d => { const t = d.toString(); if (k === 'err') S.stderr += t; for (const line of t.split('\n')) if (line.trim()) S.logs.push((k === 'err' ? '! ' : '') + line); };
  child.stdout.on('data', take('out'));
  child.stderr.on('data', take('err'));
  child.on('exit', (code, sig) => { S.exited = { code, sig }; });
  S.kill = () => killTree(child);
  S.crashText = () => crashLine(S.stderr);
  S.dropDb = async () => { const c = new MongoClient(mongoBase); try { await c.db(dbName).dropDatabase(); } catch (e) { /* ignore */ } finally { await c.close(); } };

  const t0 = Date.now();
  while (Date.now() - t0 < 10000) {
    if (S.exited) break;
    if (await canConnect(port)) return S;
    await sleep(80);
  }
  if (S.exited) {
    const why = S.crashText() || `start.sh ended (exit code ${S.exited.code}) without starting a server`;
    S.startError = `server.js stopped with an error before the server started: ${why}`;
  } else {
    S.startError = `Your server did not start listening on HOSTABLE_PORT_1 (port ${port} this time) within 10 seconds. Use process.env.HOSTABLE_PORT_1 and keep start.sh running node server.js.`;
  }
  return S;
}

function serverAPI(S) {
  const base = `http://127.0.0.1:${S.port}`;
  async function request(method, p, opt = {}) {
    const what = `${method} ${p}`;
    if (S.exited) throw new Fail(`${what} failed: your server had already crashed (${S.crashText() || 'it stopped'})`);
    const headers = {};
    let body;
    if (opt.form) { headers['content-type'] = 'application/x-www-form-urlencoded'; body = new URLSearchParams(Object.entries(opt.form).map(([k, v]) => [k, String(v)])).toString(); }
    if (opt.json !== undefined) { headers['content-type'] = 'application/json'; body = JSON.stringify(opt.json); }
    const ac = new AbortController();
    const tm = setTimeout(() => ac.abort(), opt.timeout || 4000);
    let r, text;
    try {
      r = await fetch(base + p, { method, headers, body, signal: ac.signal, redirect: 'manual' });
      text = await r.text();
    } catch (e) {
      clearTimeout(tm);
      await sleep(150);
      if (S.exited) throw new Fail(`your server crashed while answering ${what}: ${S.crashText() || 'it stopped'}`);
      if (e.name === 'AbortError') throw new Fail(`${what} never answered. Every route must end with res.json(), res.send() or res.status(...).json(...).`);
      throw new Fail(`${what} failed: ${errLine(e.cause || e)}`);
    }
    clearTimeout(tm);
    const hs = {}; r.headers.forEach((v, k) => { hs[k] = v; });
    return {
      status: r.status, text, headers: hs,
      json() { try { return JSON.parse(text); } catch (e) { throw new Fail(`${what} did not answer valid JSON. It answered: ${show(clip(text, 90))}`); } },
    };
  }
  const api = {
    S,
    req: (method, p, opt) => request(method, p, opt),
    form(p, obj) { return request('POST', p, { form: obj }); },
    async getJson(p) {
      const r = await request('GET', p);
      ok(r.status >= 200 && r.status < 300, `GET ${p} should answer 200, it answered ${r.status}${r.status === 404 ? ' (no route for this path?)' : ''}`);
      const j = r.json();
      ok(Array.isArray(j), `GET ${p} should answer a JSON array [...], it answered ${clip(r.text, 90)}`);
      return j;
    },
    async sendJson(method, p, body) { const r = await request(method, p, { json: body }); let data; try { data = r.text ? JSON.parse(r.text) : undefined; } catch (e) { data = undefined; } return { status: r.status, data, text: r.text, r }; },
    async formCheck(action, fields) {
      const r = await request('GET', '/');
      ok(r.status === 200, `GET / should show the page with the form, it answered ${r.status}`);
      const d = parseHTML(r.text);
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

/* ---------- setup.sh, like the lab: once, before the tests ---------- */
function runSetup(dir, onLog) {
  return new Promise(resolve => {
    if (!fs.existsSync(path.join(dir, 'setup.sh'))) return resolve({ ok: true });
    const child = runShFile('setup.sh', { cwd: dir, env: process.env });
    let out = '';
    const take = d => { out += d; if (onLog) onLog(d.toString()); };
    child.stdout.on('data', take); child.stderr.on('data', take);
    const tm = setTimeout(() => killTree(child), 180000);
    child.on('exit', code => { clearTimeout(tm); resolve({ ok: code === 0, code, out }); });
  });
}

/* ---------- one test, then a whole suite ---------- */
async function runOne(q, t, dir, mongoBase) {
  let server = null, pg = null;
  const ctx = {
    page: async () => {
      if (pg) pg.close();
      const code = fs.existsSync(path.join(dir, 'script.js')) ? fs.readFileSync(path.join(dir, 'script.js'), 'utf8') : '';
      pg = await loadPage(q.html, code);
      return pg;
    },
    boot: async () => {
      if (server) { server.kill(); await server.dropDb(); }
      server = await bootServer(dir, mongoBase, q.seed);
      if (server.startError) throw new Fail(server.startError);
      return serverAPI(server);
    },
  };
  let res;
  try {
    let tm;
    await Promise.race([t.run(ctx), new Promise((_, rej) => { tm = setTimeout(() => rej(new Fail('the test took more than 20 seconds. Is a route never answering, or a loop never ending?')), 20000); })]).finally(() => clearTimeout(tm));
    res = { pass: true };
  } catch (e) {
    const msg = e instanceof Fail || (e && e.constructor && e.constructor.name === 'Fail') ? e.message : `checking your work hit an error: ${errLine(e)}`;
    res = { pass: false, msg, hint: hint(msg + ' ' + (server ? server.crashText() : '')) };
  } finally {
    if (server) { server.kill(); await server.dropDb(); }
    if (pg) pg.close();
  }
  res.logs = server ? server.logs.slice(-60) : pg ? pg.logs.slice(-60) : [];
  return res;
}

// onEvent({type:'setup'|'setup-log'|'start'|'result'|'done', ...})
async function runSuite(q, dir, mongoBase, { all = true, setup = true, onEvent = () => {} } = {}) {
  const tests = q.tests.filter(x => all || !x.hidden);
  if (setup) {
    onEvent({ type: 'setup' });
    const s = await runSetup(dir, d => onEvent({ type: 'setup-log', text: d }));
    if (!s.ok) onEvent({ type: 'setup-log', text: `\nsh setup.sh ended with exit code ${s.code}\n` });
  }
  onEvent({ type: 'start', total: tests.length, names: tests.map(x => ({ name: x.name, hidden: !!x.hidden })) });
  const out = [];
  for (let i = 0; i < tests.length; i++) {
    const t = tests[i];
    const r = await runOne(q, t, dir, mongoBase);
    r.name = t.name; r.hidden = !!t.hidden; r.index = i;
    out.push(r);
    onEvent({ type: 'result', ...r });
  }
  const passed = out.filter(r => r.pass).length;
  onEvent({ type: 'done', passed, total: out.length, all });
  return out;
}

module.exports = { Q, LAB, runSuite, runOne, loadPage, bootServer, serverAPI };
