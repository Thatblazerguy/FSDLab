// FSD Lab Practice: a VS Code look-alike for the lab exercises.
// Serves the editor UI, reads and writes your lab folders, runs real terminals (bash) and real tests.
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const net = require('net');
const express = require('express');
const { WebSocketServer } = require('ws');
const pty = require('node-pty');
const { MongoClient } = require('mongodb');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { Q, runSuite } = require('./runner');
const W = require('./workspace');
const PLAT = require('./platform');

const APP_PORT = Number(process.env.FSD_PORT || 4321);
const ROOT = __dirname; // packages live in app/node_modules, so the exercise folders cannot see them (like the lab)
const PROGRESS = path.join(W.ROOT, '.progress.json');
const HIDE = new Set(['.DS_Store', '.progress.json', '.mongo-data']);

let MONGO_URI_BASE = null;   // e.g. mongodb://127.0.0.1:27018/
let mongoPort = null;

// ---------- helpers ----------
const portFree = p => new Promise(res => { const s = net.createServer().once('error', () => res(false)).once('listening', () => s.close(() => res(true))).listen(p, '127.0.0.1'); });
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const progress = () => readJSON(PROGRESS, {});
function saveProgress(id, patch) { const p = progress(); p[id] = { ...(p[id] || {}), ...patch }; fs.writeFileSync(PROGRESS, JSON.stringify(p, null, 2)); }

function safePath(q, rel) {
  const base = W.dirOf(q);
  const p = path.resolve(base, rel || '.');
  if (p !== base && !p.startsWith(base + path.sep)) throw Object.assign(new Error('That path is outside the exercise folder.'), { code: 400 });
  return p;
}
const isGiven = (q, rel) => W.givenFiles(q).includes(rel);

function tree(dir, base) {
  const out = [];
  let names = [];
  try { names = fs.readdirSync(dir); } catch { return out; }
  for (const n of names) {
    if (HIDE.has(n)) continue;
    const full = path.join(dir, n);
    const rel = path.relative(base, full).split(path.sep).join('/');
    let st; try { st = fs.statSync(full); } catch { continue; }
    if (st.isDirectory()) out.push({ name: n, path: rel, dir: true, children: n === 'node_modules' ? null : tree(full, base) });
    else out.push({ name: n, path: rel, dir: false });
  }
  out.sort((a, b) => (b.dir - a.dir) || a.name.localeCompare(b.name));
  return out;
}

// ---------- app ----------
const app = express();
app.use(express.json({ limit: '2mb' }));
app.use('/', express.static(path.join(__dirname, 'ui')));
app.use('/vendor/monaco', express.static(path.join(ROOT, 'node_modules/monaco-editor/min')));
app.use('/vendor/xterm', express.static(path.join(ROOT, 'node_modules/@xterm/xterm')));
app.use('/vendor/xterm-fit', express.static(path.join(ROOT, 'node_modules/@xterm/addon-fit/lib')));
app.use('/vendor/codicons', express.static(path.join(ROOT, 'node_modules/@vscode/codicons/dist')));

const qOr404 = (req, res) => { const q = W.byId(req.params.id); if (!q) res.status(404).json({ error: 'No such exercise' }); return q; };
const wrap = fn => (req, res) => { try { fn(req, res); } catch (e) { res.status(e.code === 400 ? 400 : 500).json({ error: e.message }); } };

app.get('/api/info', (req, res) => res.json({ mongo: MONGO_URI_BASE, mongoPort, practicePort: W.PRACTICE_PORT, root: W.ROOT }));

const listening = p => new Promise(res => { const s = net.connect(p, '127.0.0.1'); s.once('connect', () => { s.destroy(); res(true); }); s.once('error', () => res(false)); setTimeout(() => { s.destroy(); res(false); }, 400); });
app.get('/api/ports', async (req, res) => {
  const ports = [W.PRACTICE_PORT, W.PRACTICE_PORT + 1, W.PRACTICE_PORT + 2];
  res.json({ ports: await Promise.all(ports.map(async (p, i) => ({ name: `HOSTABLE_PORT_${i + 1}`, port: p, open: await listening(p) }))), mongo: { port: mongoPort, open: mongoPort ? await listening(mongoPort) : false } });
});

app.get('/api/questions', (req, res) => {
  const p = progress();
  res.json(Q.map(q => ({ id: q.id, code: q.code, kind: q.kind, title: q.title, sample: !!q.sample, extra: !!q.extra, learn: q.learn || [], folder: W.folderName(q), progress: p[q.id] || {} })));
});

// the planted mistakes the self-test proves the tests catch: a checklist for the Learn view
app.get('/api/mistakes', (req, res) => {
  res.json(Q.map(q => ({ id: q.id, code: q.code, kind: q.kind, title: q.title, mistakes: (q.mutants || []).map(m => m.why) })));
});

// Guided mode: the steps without their test functions
function guideMeta(q) {
  return (q.guide || []).map(g => ({ t: g.t, learn: g.learn || null, do: g.do, why: g.why, hint: g.hint, shape: g.shape || null, checks: g.checks.map(c => c.name) }));
}

app.get('/api/q/:id', wrap((req, res) => {
  const q = qOr404(req, res); if (!q) return;
  res.json({ id: q.id, code: q.code, kind: q.kind, title: q.title, learn: q.learn || [], folder: W.folderName(q), dir: W.dirOf(q), given: W.givenFiles(q), editable: q.editable, tree: tree(W.dirOf(q), W.dirOf(q)), progress: progress()[q.id] || {}, tests: q.tests.map(t => ({ name: t.name, hidden: !!t.hidden })), guide: guideMeta(q) });
}));

app.get('/api/q/:id/file', wrap((req, res) => {
  const q = qOr404(req, res); if (!q) return;
  const p = safePath(q, req.query.path);
  if (!fs.existsSync(p)) return res.status(404).json({ error: 'File not found' });
  res.json({ path: req.query.path, text: fs.readFileSync(p, 'utf8'), readOnly: isGiven(q, req.query.path) });
}));

app.put('/api/q/:id/file', wrap((req, res) => {
  const q = qOr404(req, res); if (!q) return;
  const rel = req.body.path;
  if (isGiven(q, rel)) return res.status(403).json({ error: `${rel} is given by the lab: use it as it is.` });
  const p = safePath(q, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, String(req.body.text ?? ''));
  if (rel === 'test') fs.chmodSync(p, 0o755);
  res.json({ ok: true });
}));

app.post('/api/q/:id/new', wrap((req, res) => {
  const q = qOr404(req, res); if (!q) return;
  const p = safePath(q, req.body.path);
  if (fs.existsSync(p)) return res.status(409).json({ error: 'A file or folder with that name already exists.' });
  if (req.body.dir) fs.mkdirSync(p, { recursive: true });
  else { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, ''); }
  res.json({ ok: true });
}));

app.post('/api/q/:id/rename', wrap((req, res) => {
  const q = qOr404(req, res); if (!q) return;
  if (isGiven(q, req.body.from)) return res.status(403).json({ error: 'Given files keep their names.' });
  const a = safePath(q, req.body.from), b = safePath(q, req.body.to);
  if (fs.existsSync(b)) return res.status(409).json({ error: 'That name is already used.' });
  fs.mkdirSync(path.dirname(b), { recursive: true });
  fs.renameSync(a, b);
  res.json({ ok: true });
}));

app.post('/api/q/:id/delete', wrap((req, res) => {
  const q = qOr404(req, res); if (!q) return;
  if (isGiven(q, req.body.path)) return res.status(403).json({ error: 'Given files cannot be deleted.' });
  const p = safePath(q, req.body.path);
  if (p === W.dirOf(q)) return res.status(400).json({ error: 'Cannot delete the exercise folder.' });
  // moved to the Trash-like folder workspace/.deleted, so nothing is lost for good
  const bin = path.join(W.ROOT, '.deleted', `${q.id}-${Date.now()}`, req.body.path);
  fs.mkdirSync(path.dirname(bin), { recursive: true });
  fs.renameSync(p, bin);
  res.json({ ok: true });
}));

app.post('/api/q/:id/reset', wrap((req, res) => {
  const q = qOr404(req, res); if (!q) return;
  const rel = req.body.path;
  const text = W.starterOf(q, rel);
  if (text == null) return res.status(400).json({ error: `${rel} has no starting version.` });
  const p = safePath(q, rel);
  if (fs.existsSync(p)) { const bak = path.join(W.ROOT, '.deleted', `${q.id}-${Date.now()}`, rel); fs.mkdirSync(path.dirname(bak), { recursive: true }); fs.copyFileSync(p, bak); }
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text);
  res.json({ ok: true, text });
}));

app.get('/api/q/:id/solution', wrap((req, res) => {
  const q = qOr404(req, res); if (!q) return;
  saveProgress(q.id, { peeked: true });
  res.json({ files: q.solution });
}));

app.get('/api/q/:id/brief', wrap((req, res) => {
  const q = qOr404(req, res); if (!q) return;
  const p = path.join(W.dirOf(q), 'Brief.md');
  res.json({ md: fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : W.filesFor(q)['Brief.md'] });
}));

// ---------- websockets: terminals and tests ----------
const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });
server.on('upgrade', (req, sock, head) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname !== '/ws/term' && u.pathname !== '/ws/test') return sock.destroy();
  wss.handleUpgrade(req, sock, head, ws => (u.pathname === '/ws/term' ? terminal(ws, u) : tests(ws, u)));
});

function termEnv(q) {
  const env = { ...process.env };
  delete env.npm_config_prefix;
  Object.assign(env, {
    TERM: 'xterm-256color', COLORTERM: 'truecolor', LANG: env.LANG || 'en_US.UTF-8',
    BASH_SILENCE_DEPRECATION_WARNING: '1',
    PS1: '\\[\\e[32m\\]student@fsd-lab\\[\\e[0m\\]:\\[\\e[34m\\]\\W\\[\\e[0m\\]$ ',
    HOSTABLE_PORT_1: String(W.PRACTICE_PORT), HOSTABLE_PORT_2: String(W.PRACTICE_PORT + 1), HOSTABLE_PORT_3: String(W.PRACTICE_PORT + 2),
  });
  if (q && MONGO_URI_BASE) env.MONGODB_URI = MONGO_URI_BASE + q.id;
  return env;
}

const terms = new Set();
function terminal(ws, u) {
  const q = W.byId(u.searchParams.get('q'));
  const cwd = q ? W.dirOf(q) : W.ROOT;
  const sh = PLAT.terminalShell();
  const p = pty.spawn(sh.file, sh.args, { name: 'xterm-256color', cols: Number(u.searchParams.get('cols')) || 100, rows: Number(u.searchParams.get('rows')) || 20, cwd, env: termEnv(q) });
  terms.add(p);
  p.onData(d => { if (ws.readyState === 1) ws.send(d); });
  p.onExit(({ exitCode }) => { terms.delete(p); if (ws.readyState === 1) { ws.send(`\r\n\x1b[2m[process exited with code ${exitCode}]\x1b[0m\r\n`); ws.close(); } });
  ws.on('message', m => {
    const s = m.toString();
    if (s.startsWith('\x00resize:')) { const [c, r] = s.slice(8).split('x').map(Number); if (c > 0 && r > 0) try { p.resize(c, r); } catch {} return; }
    p.write(s);
  });
  ws.on('close', () => { if (!PLAT.IS_WIN) try { process.kill(-p.pid, 'SIGHUP'); } catch {} try { p.kill(); } catch {} });
}

let testBusy = false;
async function tests(ws, u) {
  const q = W.byId(u.searchParams.get('q'));
  const all = u.searchParams.get('all') === '1';
  const stepParam = u.searchParams.get('step');
  const send = o => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
  if (!q) { send({ type: 'error', text: 'No such exercise' }); return ws.close(); }
  if (testBusy) { send({ type: 'error', text: 'Tests are already running. Wait for them to finish.' }); return ws.close(); }
  testBusy = true;
  try {
    if (stepParam !== null) {
      // Guided mode: run only this step's checks
      const i = Number(stepParam);
      const g = (q.guide || [])[i];
      if (!g) throw new Error('No such step');
      const dir = W.dirOf(q);
      const setup = !!g.setup || (q.kind !== 'closure' && !fs.existsSync(path.join(dir, 'node_modules')));
      const out = await runSuite({ ...q, tests: g.checks }, dir, MONGO_URI_BASE || 'mongodb://127.0.0.1:1/', { all: true, setup, onEvent: send });
      if (out.every(r => r.pass)) {
        const done = new Set((progress()[q.id] || {}).guide || []);
        done.add(i);
        saveProgress(q.id, { guide: [...done].sort((a, b) => a - b) });
      }
      send({ type: 'progress', progress: progress()[q.id] });
      return;
    }
    const out = await runSuite(q, W.dirOf(q), MONGO_URI_BASE || 'mongodb://127.0.0.1:1/', { all, onEvent: send });
    const passed = out.filter(r => r.pass).length;
    const patch = { lastRun: { passed, total: out.length, all, at: new Date().toISOString() } };
    if (passed === out.length) patch[all ? 'submitted' : 'visiblePassed'] = true;
    saveProgress(q.id, patch);
    send({ type: 'progress', progress: progress()[q.id] });
  } catch (e) {
    send({ type: 'error', text: String(e && e.stack || e) });
  } finally {
    testBusy = false;
    ws.close();
  }
}

// ---------- start ----------
async function startMongo() {
  const dbPath = path.join(W.ROOT, '.mongo-data');
  fs.mkdirSync(dbPath, { recursive: true });
  const port = (await portFree(W.MONGO_PORT)) ? W.MONGO_PORT : undefined;
  const m = await MongoMemoryServer.create({ instance: { port, dbPath, storageEngine: 'wiredTiger', ip: '127.0.0.1' } });
  mongoPort = Number(new URL(m.getUri()).port);
  MONGO_URI_BASE = `mongodb://127.0.0.1:${mongoPort}/`;
  // R6 starts with stored employees, like the lab's database
  for (const q of Q) {
    if (!q.seed) continue;
    const c = new MongoClient(MONGO_URI_BASE + q.id);
    await c.connect();
    for (const [coll, docs] of Object.entries(q.seed)) {
      if ((await c.db().collection(coll).countDocuments()) === 0) await c.db().collection(coll).insertMany(docs.map(d => ({ ...d })));
    }
    await c.close();
  }
  return m;
}

(async () => {
  W.ensure();
  if (!(await portFree(APP_PORT))) {
    console.log(`FSD Lab Practice is already running: http://localhost:${APP_PORT}`);
    process.exit(0);
  }
  let mongo = null;
  try { mongo = await startMongo(); console.log(`Practice MongoDB: ${MONGO_URI_BASE}<exercise id>`); }
  catch (e) { console.error('Could not start the practice MongoDB:', e.message); }
  server.listen(APP_PORT, '127.0.0.1', () => console.log(`FSD Lab Practice: http://localhost:${APP_PORT}`));
  const stop = async () => { for (const p of terms) { if (!PLAT.IS_WIN) try { process.kill(-p.pid, 'SIGHUP'); } catch {} try { p.kill(); } catch {} } if (mongo) await mongo.stop({ doCleanup: false }).catch(() => {}); process.exit(0); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
})();
