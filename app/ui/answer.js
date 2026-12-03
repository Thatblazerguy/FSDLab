// Full Answer page: the complete reference answer for the open exercise, which of your last
// failures it fixes (with the Guide step for each), how it is built, and per file:
// Compare with mine (side by side), Use in my editor (undo with ⌘Z) and Copy.
// Also: "how to fix" links from failed tests to their Guide step.
// Loaded after app.js, learn.js, guide.js (shares S, $, esc, api, ask, notify, addTab …).

function stepOfTest(name) {
  const g = (S.q && S.q.guide) || [];
  const i = g.findIndex(s => s.checks.includes(name));
  return i < 0 ? null : { i, s: g[i] };
}
function openGuideStep(i) { GUIDE.open = { q: S.q.id, i }; store.set('guideOpen.' + S.q.id, i); setView('guide'); }
function openAnswer() {
  if (!S.q) return notify('info', 'Open an exercise first.');
  addTab({ key: 'learn:answer', kind: 'learn', lesson: 'answer', title: 'Full Answer' });
}
function fixLinkHtml(name) {
  const st = stepOfTest(name);
  return st ? `<a class="lnk" data-step="${st.i}">How to fix it: Guide step ${st.i + 1}, ${esc(st.s.t)}</a>` : '';
}

// the tests that failed in the last Run Tests / Submit and in the Guide checks
function lastFailures() {
  const names = new Set();
  for (const [n, r] of Object.entries(S.tests.results || {})) if (r && !r.pass) names.add(n);
  for (const [k, v] of Object.entries(GUIDE.results || {})) if (k.startsWith(S.q.id + ':')) for (const [n, r] of Object.entries(v.byName || {})) if (!r.pass) names.add(n);
  return [...names];
}

async function renderAnswerPage(pane) {
  const q = S.q;
  if (!q) { pane.innerHTML = '<p>Open an exercise first.</p>'; return; }
  pane.innerHTML = '<p class="d"><i class="codicon codicon-loading spin"></i> Loading the answer…</p>';
  const { files } = await api('GET', `/api/q/${q.id}/solution`);
  const sol = { ...files };
  if (q.kind === 'crud') sol['setup.sh'] = 'npm install\n';
  const paths = Object.keys(sol);
  const failed = lastFailures();
  const code = {};
  for (const p of paths) { try { code[p] = await monaco.editor.colorize(sol[p], langOf(p), { tabSize: 2 }); } catch { code[p] = esc(sol[p]); } }
  pane.innerHTML = `<div class="lesson-head"><span class="crumb"><i class="codicon codicon-lightbulb"></i> Full answer · ${esc(q.code)} ${esc(q.title)}</span></div>
    <h1>Full answer</h1>
    <p>The complete reference answer${q.kind === 'crud' ? ', every file you write' : ''}. <b>Compare with mine</b> opens it next to your file with the differences highlighted; <b>Use in my editor</b> puts it in your file (not saved until you press ⌘S, and ⌘Z undoes it).</p>
    ${failed.length ? `<blockquote><b>Your last run failed ${failed.length} test${failed.length > 1 ? 's' : ''}:</b><ul>${failed.map(n => { const st = stepOfTest(n); return `<li>${esc(n)}${st ? ` · <a class="lnk" data-step="${st.i}">step ${st.i + 1}: ${esc(st.s.t)}</a>` : ''}</li>`; }).join('')}</ul>Find those parts in the answer below, or open the step for what to do and why.</blockquote>` : ''}
    <p class="d">Tip: read it, close it, and write it again yourself. Typing it from memory is what makes it stick for the test.</p>
    ${q.guide && q.guide.length ? `<details class="ans-steps"><summary><b>How the answer is built</b> (${q.guide.length} steps)</summary><ol>${q.guide.map((s, i) => `<li><a class="lnk" data-step="${i}">${esc(s.t)}</a>. ${s.do.replace(/<\/?p>/g, ' ')}</li>`).join('')}</ol></details>` : ''}
    ${paths.map(p => `<div class="ans-file">
      <div class="ans-head"><span class="ans-name"><i class="codicon codicon-file-code"></i> ${esc(p)}</span>
        <span class="ans-btns">
          ${p === 'setup.sh' ? '' : `<button class="btn secondary" data-cmp="${esc(p)}"><i class="codicon codicon-diff"></i>Compare with mine</button>`}
          <button class="btn secondary" data-use="${esc(p)}"><i class="codicon codicon-arrow-left"></i>Use in my editor</button>
          <button class="btn secondary" data-copy="${esc(p)}"><i class="codicon codicon-copy"></i>Copy</button>
        </span></div>
      <pre class="ans-code">${code[p]}</pre>
    </div>`).join('')}
    <div class="lesson-foot">
      <button class="btn primary" data-run><i class="codicon codicon-run-all"></i>Run Tests</button>
      <button class="btn secondary" data-guide><i class="codicon codicon-list-ordered"></i>Open the Guide</button>
    </div>`;
  pane.querySelectorAll('[data-step]').forEach(a => a.onclick = () => openGuideStep(Number(a.dataset.step)));
  pane.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => navigator.clipboard.writeText(sol[b.dataset.copy]).then(() => notify('info', 'Copied.', { timeout: 2000 })));
  pane.querySelectorAll('[data-cmp]').forEach(b => b.onclick = () => compareAnswer(b.dataset.cmp, sol[b.dataset.cmp]));
  pane.querySelectorAll('[data-use]').forEach(b => b.onclick = () => useAnswer(b.dataset.use, sol[b.dataset.use]));
  pane.querySelector('[data-run]').onclick = () => runTests(false);
  pane.querySelector('[data-guide]').onclick = () => setView('guide');
  const x = S.qs.find(z => z.id === q.id); if (x) { x.progress = { ...(x.progress || {}), peeked: true }; renderExercises(); }
}

async function compareAnswer(p, text) {
  await ensureModel(p);
  const key = 'diff:' + p;
  let t = tabFor(key);
  if (!t) {
    const original = monaco.editor.createModel(text, langOf(p), monaco.Uri.parse(`ref:///${S.q.id}/${p}`));
    t = addTab({ key, kind: 'diff', path: p, title: p.split('/').pop(), original }, false);
  }
  activate(t);
}

async function useAnswer(p, text) {
  const r = await ask(`Put the answer in ${p}?`, 'It replaces what is in the file now. Nothing is saved until you press ⌘S, and ⌘Z in the file undoes it.', ['Use the Answer', 'Cancel'], 'lightbulb');
  if (r !== 0) return;
  const m = await ensureModel(p);
  if (m.readOnly) return notify('info', `${esc(p)} is given by the lab and cannot be changed.`);
  m.model.pushStackElement();
  m.model.pushEditOperations([], [{ range: m.model.getFullModelRange(), text }], () => null);
  m.model.pushStackElement();
  await openFile(p);
  notify('info', `<b>${esc(p)}</b> now holds the answer (not saved yet). Press ⌘S to save it and run the tests, or ⌘Z to undo.`, { timeout: 6000 });
}

// clicks on "how to fix" links in TEST RESULTS and the Testing view
for (const sel of ['#results', '#test-tree']) {
  document.querySelector(sel)?.addEventListener('click', e => {
    const a = e.target.closest('[data-step],[data-answer]'); if (!a || !S.q) return;
    if (a.dataset.answer !== undefined) openAnswer(); else openGuideStep(Number(a.dataset.step));
  });
}

COMMANDS.push(
  { id: 'learn.drills', title: 'Learn: Syntax Drills (fill the gap)', run: () => openLesson('drills') },
);
