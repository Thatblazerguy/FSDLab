// npm run selftest: every reference solution must pass all tests, every starter must fail a visible
// test, every planted mistake must fail at least one test, and every test must belong to a guided step. Runs in a temporary folder.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { Q, runSuite } = require('./runner');
const { filesFor } = require('./workspace');

const only = process.argv[2];
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'fsdlab-selftest-'));
const NM = path.join(__dirname, 'node_modules');

function mutate(files, m) {
  const f = { ...files };
  let s = f[m.f];
  if (m.swap) {
    const A = s.indexOf(m.swap[0]), B = s.indexOf(m.swap[1]), E = s.indexOf('\napp.listen');
    if (A < 0 || B < 0 || E < 0) return null;
    s = s.slice(0, A) + s.slice(B, E) + '\n' + s.slice(A, B) + s.slice(E);
  } else {
    if (!s.includes(m.a)) return null;
    s = s.replace(m.a, m.b);
  }
  if (m.end) s += m.end;
  f[m.f] = s;
  return f;
}

let n = 0;
function folder(q, files) {
  const d = path.join(TMP, `${q.id}-${++n}`);
  const all = { ...filesFor(q), ...files };
  for (const [rel, text] of Object.entries(all)) { const p = path.join(d, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); }
  if (q.kind === 'crud') fs.symlinkSync(NM, path.join(d, 'node_modules'));
  return d;
}

(async () => {
  const mongo = await MongoMemoryServer.create();
  const base = mongo.getUri();
  let bad = 0;
  for (const q of Q) {
    if (only && q.id !== only) continue;
    const sol = await runSuite(q, folder(q, q.solution), base, { setup: false });
    const solFails = sol.filter(r => !r.pass);
    console.log(`${q.code} solution: ${sol.length - solFails.length}/${sol.length}` + (solFails.length ? '  <-- ' + solFails.map(r => r.name + ': ' + r.msg).join(' | ') : ''));
    if (solFails.length) bad++;
    // Guided steps: every test belongs to a step, and the guide's own checks pass with the solution
    const covered = new Set((q.guide || []).flatMap(g => g.checks));
    const uncovered = q.tests.filter(t => !covered.has(t));
    const own = [...covered].filter(c => !q.tests.includes(c));
    const gr = await runSuite({ ...q, tests: own }, folder(q, q.solution), base, { setup: false });
    const gFails = gr.filter(r => !r.pass);
    console.log(`   guide: ${(q.guide || []).length} steps, ${uncovered.length ? 'tests in no step: ' + uncovered.map(t => t.name).join(' | ') + '  <--' : 'every test in a step'}, step checks ${gr.length - gFails.length}/${gr.length}` + (gFails.length ? '  <-- ' + gFails.map(r => r.name + ': ' + r.msg).join(' | ') : ''));
    if (!q.guide || uncovered.length || gFails.length) bad++;
    const st = await runSuite(q, folder(q, q.starter), base, { setup: false, all: false });
    const stOk = st.some(r => !r.pass);
    console.log(`   starter fails a visible test: ${stOk}`);
    if (!stOk) bad++;
    for (const m of q.mutants || []) {
      const f = mutate(q.solution, m);
      if (!f) { console.log(`   mutant "${m.why}": could not apply  <--`); bad++; continue; }
      const r = await runSuite(q, folder(q, f), base, { setup: false });
      const first = r.find(x => !x.pass);
      console.log(`   mutant "${m.why}": ${first ? 'caught by "' + first.name + '": ' + first.msg.slice(0, 110) : 'NOT CAUGHT  <--'}`);
      if (!first) bad++;
    }
  }
  await mongo.stop();
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(bad ? `\nSELFTEST FAILED (${bad} problems)` : '\nSELFTEST OK');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
