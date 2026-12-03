/* The website's exercise pages: brief, an editor to write the answer, the real tests run in
   the browser (bank/engine.js has an in-page copy of Express and the MongoDB driver), and the
   full answer with a side-by-side comparison whenever you want it, offered as soon as a test fails.
   Routes: #/exercise/<id> (brief), #/exercise/<id>/code, #/exercise/<id>/answer. */
'use strict';

const BANK = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));
const WS = { id: null, files: {}, path: null, editor: null, models: {}, diffs: [], running: false, results: null, saveT: null };

// ---------------------------------------------------------------- files and progress (this browser only)
function siteFiles(x) {
  const saved = store.get('site.files.' + x.id, null);
  const files = {};
  for (const p of x.editable) files[p] = saved && typeof saved[p] === 'string' ? saved[p] : x.files[p];
  return files;
}
function allFiles(x) { return { ...x.files, ...WS.files }; }
function saveFiles() { store.set('site.files.' + WS.id, WS.files); }
function siteProgress(id) { return store.get('site.progress', {})[id] || {}; }
function setSiteProgress(id, patch) {
  const p = store.get('site.progress', {}); p[id] = { ...(p[id] || {}), ...patch }; store.set('site.progress', p);
  const x = S.qs.find(q => q.id === id); if (x) x.progress = p[id];
}

// ---------------------------------------------------------------- Monaco (loaded only when needed)
let monacoReady = null;
function loadMonaco() {
  if (monacoReady) return monacoReady;
  monacoReady = new Promise((resolve, reject) => {
    window.MonacoEnvironment = { getWorkerUrl: () => '/vendor/monaco/vs/base/worker/workerMain.js' };
    const s = document.createElement('script');
    s.src = '/vendor/monaco/vs/loader.js';
    s.onload = () => {
      window.require.config({ paths: { vs: '/vendor/monaco/vs' } });
      window.require(['vs/editor/editor.main'], () => {
        monaco.editor.defineTheme('dark-modern', {
          base: 'vs-dark', inherit: true,
          rules: [{ token: 'comment', foreground: '6A9955' }, { token: 'keyword', foreground: '569CD6' }, { token: 'string', foreground: 'CE9178' }, { token: 'number', foreground: 'B5CEA8' }],
          colors: { 'editor.background': '#1F1F1F', 'editor.foreground': '#CCCCCC', 'editorLineNumber.foreground': '#6E7681', 'editorGutter.background': '#1F1F1F', 'editorWidget.background': '#202020', 'diffEditor.insertedTextBackground': '#2ea04333', 'diffEditor.removedTextBackground': '#f8514933' },
        });
        const js = monaco.languages.typescript.javascriptDefaults;
        js.setDiagnosticsOptions({ noSemanticValidation: true, noSyntaxValidation: false });
        js.setCompilerOptions({ target: monaco.languages.typescript.ScriptTarget.ES2020, allowNonTsExtensions: true, allowJs: true });
        setupHelperEditor();   // snippets (prefix + Tab) and hover help, from helper.js
        resolve();
      }, reject);
    };
    s.onerror = () => reject(new Error('Could not load the editor.'));
    document.head.append(s);
  });
  return monacoReady;
}
const langOfPath = p => p.endsWith('.html') ? 'html' : p.endsWith('.sh') ? 'shell' : p.endsWith('.json') ? 'json' : 'javascript';
const EDITOR_OPTS = { theme: 'dark-modern', automaticLayout: true, fontFamily: 'Menlo, Monaco, "Courier New", monospace', fontSize: 13, lineHeight: 20, tabSize: 2, minimap: { enabled: false }, scrollBeyondLastLine: false, fixedOverflowWidgets: true, bracketPairColorization: { enabled: true }, renderLineHighlight: 'all', padding: { top: 6 } };

function disposeWorkspace() {
  clearTimeout(WS.saveT);
  if (WS.editor) { WS.editor.dispose(); WS.editor = null; monacoEditor = null; }
  for (const m of Object.values(WS.models)) m.dispose();
  WS.models = {};
  for (const d of WS.diffs) { const m = d.getModel(); d.dispose(); if (m) { m.original.dispose(); m.modified.dispose(); } }
  WS.diffs = [];
}

// ---------------------------------------------------------------- the exercise page
function showExercise(id, tab = 'brief') {
  const x = S.qs.find(q => q.id === id), q = BANK[id];
  if (!['brief', 'code', 'answer'].includes(tab)) tab = 'brief';
  disposeWorkspace();
  if (WS.id !== id) { WS.results = null; WS.path = null; }
  WS.id = id; WS.files = siteFiles(x);
  S.q = x; S.active = tab === 'code' ? { kind: 'file', id } : { kind: 'exercise', id };
  document.title = `${x.code} ${x.title} · FSD Lab Learn`;
  const pane = $('#learn');
  pane.onscroll = null;
  const p = siteProgress(id);
  const status = p.submitted ? '<span class="ok"><i class="codicon codicon-pass-filled"></i> Submitted: every test passed</span>' : p.visiblePassed ? '<span class="ok"><i class="codicon codicon-pass"></i> Visible tests pass: try Submit</span>' : '';
  pane.innerHTML = `<div class="lesson-head"><span class="crumb"><i class="codicon codicon-beaker"></i> Exercise · ${x.kind === 'crud' ? 'Form + CRUD' : 'Closures'}</span>${status ? `<span class="crumb">${status}</span>` : ''}</div>
    <h1 class="ex-h1">${esc(x.code)} · ${esc(x.title)}</h1>
    <div class="ex-tabs" role="tablist">
      <a class="ex-tab${tab === 'brief' ? ' on' : ''}" href="#/exercise/${id}"><i class="codicon codicon-book"></i> Brief</a>
      <a class="ex-tab${tab === 'code' ? ' on' : ''}" href="#/exercise/${id}/code"><i class="codicon codicon-code"></i> Write &amp; test</a>
      <a class="ex-tab${tab === 'answer' ? ' on' : ''}" href="#/exercise/${id}/answer"><i class="codicon codicon-lightbulb"></i> Full answer</a>
    </div>
    <div id="ex-body"></div>`;
  const body = $('#ex-body');
  if (tab === 'brief') renderBrief(body, x, q);
  else if (tab === 'code') renderCode(body, x, q);
  else renderAnswer(body, x, q);
  pane.scrollTop = 0;
  renderLearnList();
  renderExerciseList();
}

function renderBrief(body, x, q) {
  // the desktop brief ends with "Learn first" and "Running and testing": replaced by links that work here
  const brief = x.brief.replace(/^# .*\n/, '').replace(/\n## (Learn first|Running and testing)\n[\s\S]*?(?=\n## |$)/g, '');
  const lessons = (x.learn || []).map(lessonById).filter(Boolean);
  body.innerHTML = `${renderMarkdown(brief)}
    ${lessons.length ? `<h2>Learn first</h2><div class="practise">${lessons.map(l => `<div class="wlink" data-lesson-link="${l.id}"><i class="codicon codicon-mortar-board"></i>${esc(l.title)}</div>`).join('')}</div>` : ''}
    ${q.guide ? `<h2>Built in ${q.guide.length} steps</h2><ol class="ex-steps">${q.guide.map(s => `<li>${esc(s.t)}</li>`).join('')}</ol>` : ''}
    <div class="lesson-foot">
      <a class="btn primary" href="#/exercise/${x.id}/code"><i class="codicon codicon-code"></i>Write it and run the tests</a>
      <button class="btn secondary" data-random><i class="codicon codicon-arrow-swap"></i>Another random exercise</button>
    </div>`;
  body.querySelectorAll('[data-lesson-link]').forEach(e => e.onclick = () => openLesson(e.dataset.lessonLink));
  body.querySelector('[data-random]').onclick = () => openRandomExercise();
}

// ---------------------------------------------------------------- Write & test
async function renderCode(body, x, q) {
  const paths = [...x.editable, ...x.given];
  if (!WS.path || !paths.includes(WS.path)) WS.path = x.editable[0];
  body.innerHTML = `<div class="ws">
    <div class="ws-bar">
      <div class="ws-files">${paths.map(p => `<button class="ws-file${p === WS.path ? ' on' : ''}" data-file="${esc(p)}">${esc(p)}${x.given.includes(p) ? ' <i class="codicon codicon-lock" title="Given by the lab: read only"></i>' : ''}</button>`).join('')}</div>
      <div class="ws-actions">
        <button class="btn secondary" data-reset title="Put the starter code back in this file"><i class="codicon codicon-discard"></i>Reset file</button>
        <button class="btn secondary" data-run title="Run the visible tests (⌘Enter)"><i class="codicon codicon-run-all"></i>Run Tests</button>
        <button class="btn primary" data-submit title="Run every test, hidden ones too, like the lab"><i class="codicon codicon-debug-alt"></i>Submit</button>
      </div>
    </div>
    <div class="ws-editor" id="ws-editor"><div class="ws-loading"><i class="codicon codicon-loading spin"></i> Loading the editor…</div></div>
    <div class="ws-tip"><i class="codicon codicon-symbol-snippet"></i> Type a prefix like <code>closure</code>, <code>post</code> or <code>findlt</code> and press <kbd>Tab</kbd>. Rest the mouse on <code>insertOne</code>, <code>textContent</code> … to see what they do. All the syntax: <a href="#/helper">Code helper</a> · <a href="#/learn/drills">Syntax drills</a>.</div>
    <div id="ws-results"></div>
  </div>`;
  renderResults();
  body.querySelectorAll('[data-file]').forEach(b => b.onclick = () => { WS.path = b.dataset.file; body.querySelectorAll('.ws-file').forEach(e => e.classList.toggle('on', e === b)); showFile(x); });
  body.querySelector('[data-run]').onclick = () => runSiteTests(false);
  body.querySelector('[data-submit]').onclick = () => runSiteTests(true);
  body.querySelector('[data-reset]').onclick = () => {
    if (!x.editable.includes(WS.path)) return notify('info', 'That file is given by the lab and cannot be changed.');
    if (!confirm(`Put the starter code back in ${WS.path}? What you wrote in it will be lost.`)) return;
    WS.files[WS.path] = x.files[WS.path]; saveFiles();
    if (WS.models[WS.path]) WS.models[WS.path].setValue(x.files[WS.path]);
  };
  try { await loadMonaco(); } catch (e) { $('#ws-editor').innerHTML = `<p class="bad" style="padding:12px">${esc(e.message)}</p>`; return; }
  if (S.active?.kind !== 'file' || WS.id !== x.id || !$('#ws-editor')) return;  // the page changed while loading
  $('#ws-editor').innerHTML = '';
  WS.editor = monaco.editor.create($('#ws-editor'), { ...EDITOR_OPTS, model: null });
  monacoEditor = WS.editor;
  WS.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runSiteTests(false));
  showFile(x);
}

function showFile(x) {
  if (!WS.editor) return;
  const p = WS.path;
  if (!WS.models[p]) {
    const m = monaco.editor.createModel(x.editable.includes(p) ? WS.files[p] : x.files[p], langOfPath(p));
    if (x.editable.includes(p)) m.onDidChangeContent(() => { WS.files[p] = m.getValue(); clearTimeout(WS.saveT); WS.saveT = setTimeout(saveFiles, 400); });
    WS.models[p] = m;
  }
  WS.editor.setModel(WS.models[p]);
  WS.editor.updateOptions({ readOnly: !x.editable.includes(p) });
  WS.editor.focus();
}

// one test, like app/runner.js runOne, but in this page
async function runOneBrowser(q, t, files) {
  let server = null, pg = null;
  const ctx = {
    page: async () => { if (pg && pg.close) pg.close(); pg = await LAB.loadPage(q.html, files['script.js'] || ''); return pg; },
    boot: async () => {
      if (server) server.kill();
      server = await LAB.bootServer(files, q.seed);
      if (server.startError) throw new LAB.Fail(`server.js stopped with an error as it started: ${LAB.errLine(server.startError)}`);
      return LAB.serverAPI(server);
    },
  };
  let res;
  try {
    let tm;
    await Promise.race([t.run(ctx), new Promise((_, rej) => { tm = setTimeout(() => rej(new LAB.Fail('the test took more than 20 seconds. Is a route never answering, or a loop never ending?')), 20000); })]).finally(() => clearTimeout(tm));
    res = { pass: true };
  } catch (e) {
    const msg = e instanceof LAB.Fail ? e.message : `checking your work hit an error: ${LAB.errLine(e)}`;
    const logs = server ? server.logs.map(l => l.m).join(' ') : '';
    res = { pass: false, msg, hint: LAB.hint(msg + ' ' + logs) };
  } finally {
    if (server) server.kill();
  }
  const logs = server ? server.logs : pg && pg.logs ? pg.logs : [];
  res.logs = logs.slice(-4).map(l => (typeof l === 'string' ? l : l.m));
  if (pg && pg.close) pg.close();
  return res;
}

async function runSiteTests(all) {
  if (WS.running) return;
  const x = S.qs.find(q => q.id === WS.id), q = BANK[WS.id];
  saveFiles();
  const files = allFiles(x);
  const tests = q.tests.filter(t => all || !t.hidden);
  WS.running = true;
  WS.results = { all, list: tests.map(t => ({ t, name: t.name, hidden: !!t.hidden, r: null })), done: false };
  document.querySelectorAll('[data-run],[data-submit]').forEach(b => b.disabled = true);
  renderResults();
  for (const row of WS.results.list) {
    row.r = await runOneBrowser(q, row.t, files);
    if (WS.id !== x.id) break;
    renderResults();
  }
  WS.running = false;
  WS.results.done = true;
  const passed = WS.results.list.filter(r => r.r && r.r.pass).length;
  if (passed === tests.length) setSiteProgress(x.id, all ? { submitted: true, visiblePassed: true } : { visiblePassed: true });
  document.querySelectorAll('[data-run],[data-submit]').forEach(b => b.disabled = false);
  renderResults();
  renderExerciseList();
  const box = $('#ws-results'); if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function stepFor(q, t) { const i = (q.guide || []).findIndex(s => s.checks.includes(t)); return i < 0 ? null : { i, s: q.guide[i] }; }

function renderResults() {
  const box = $('#ws-results'); if (!box) return;
  const R = WS.results;
  if (!R) { box.innerHTML = '<div class="ws-empty">Run Tests checks the visible tests. Submit runs every test, the hidden ones too, like the lab. The tests run right here in your browser.</div>'; return; }
  const x = S.qs.find(q => q.id === WS.id), q = BANK[WS.id];
  const doneN = R.list.filter(r => r.r).length, passN = R.list.filter(r => r.r && r.r.pass).length, failN = doneN - passN;
  let head;
  if (!R.done) head = `<div class="ws-sum"><i class="codicon codicon-loading spin"></i> Running ${R.all ? 'every test' : 'the visible tests'}… ${doneN} of ${R.list.length}</div>`;
  else if (!failN) head = `<div class="ws-sum good"><i class="codicon codicon-pass-filled"></i> <b>All ${R.list.length} ${R.all ? 'tests passed, hidden ones too.' : 'visible tests passed.'}</b> ${R.all ? 'This exercise is done.' : 'Now Submit to run the hidden tests.'}</div>`;
  else head = `<div class="ws-sum badbox"><div><i class="codicon codicon-error"></i> <b>${passN} of ${R.list.length} tests passed.</b> Each failure below says what went wrong, how to fix it, and which part of the answer it is about.</div>
    <div class="ws-sum-btns"><a class="btn primary" href="#/exercise/${x.id}/answer"><i class="codicon codicon-lightbulb"></i>Show the full answer</a></div></div>`;
  const setupWarn = x.kind === 'crud' && !/\bnpm\s+(install|i|ci)\b/.test(WS.files['setup.sh'] || '')
    ? `<div class="ws-warn"><i class="codicon codicon-warning"></i> <span><b>setup.sh</b> has no <code>npm install</code>. Here the packages are always there, but in the lab every test would fail with "Cannot find module 'express'". Add the line <code>npm install</code> to setup.sh.</span></div>` : '';
  let hiddenN = 0;
  box.innerHTML = head + setupWarn + '<div class="ws-list">' + R.list.map(row => {
    const label = esc(row.name) + (row.hidden ? ` <span class="d">[hidden ${++hiddenN}]</span>` : '');
    if (!row.r) return `<div class="ws-row"><i class="codicon codicon-${R.done ? 'circle-slash pend' : 'loading spin run'}"></i><span>${label}</span></div>`;
    if (row.r.pass) return `<div class="ws-row"><i class="codicon codicon-pass ok"></i><span>${label}</span></div>`;
    const st = stepFor(q, row.t);
    return `<div class="ws-row fail"><i class="codicon codicon-error bad"></i><div class="ws-fail">
      <div>${label}</div>
      <div class="ws-msg">${esc(row.r.msg)}</div>
      ${row.r.hint ? `<div class="ws-hint">Hint: ${esc(row.r.hint)}</div>` : ''}
      ${row.r.logs && row.r.logs.length ? `<div class="ws-logs">${x.kind === 'crud' ? 'server output' : 'console'}: ${esc(row.r.logs.join(' | ')).slice(0, 300)}</div>` : ''}
      ${st ? `<details class="ws-how"><summary>How to fix it (step ${st.i + 1}: ${esc(st.s.t)})</summary><div class="ws-step">${st.s.do}<div class="ws-why">${st.s.why}</div><div class="ws-hint2"><b>Hint:</b> ${st.s.hint}</div>${st.s.shape ? `<pre>${esc(st.s.shape)}</pre>` : ''}</div></details>` : ''}
      <a class="ws-ans" href="#/exercise/${x.id}/answer"><i class="codicon codicon-lightbulb"></i> See the full answer</a>
    </div></div>`;
  }).join('') + '</div>';
}

// ---------------------------------------------------------------- Full answer
async function renderAnswer(body, x, q) {
  const sol = { ...q.solution };
  if (x.kind === 'crud') sol['setup.sh'] = 'npm install\n';
  const paths = Object.keys(sol);
  setSiteProgress(x.id, { peeked: true });
  const failed = WS.results && WS.results.done && WS.id === x.id ? WS.results.list.filter(r => r.r && !r.r.pass) : [];
  body.innerHTML = `<div class="ans-intro">
      <p>This is the complete reference answer${x.kind === 'crud' ? ': every file you write' : ''}. ${paths.length > 0 ? 'Each file is shown next to yours: <b>yours on the left, the answer on the right</b>, with the differences highlighted.' : ''}</p>
      ${failed.length ? `<blockquote><b>Your last run failed ${failed.length} test${failed.length > 1 ? 's' : ''}:</b><ul>${failed.map(r => { const st = stepFor(q, r.t); return `<li>${esc(r.name)}${st ? ` <span class="d">(step ${st.i + 1}: ${esc(st.s.t)})</span>` : ''}</li>`; }).join('')}</ul>Look for those parts in the answer below.</blockquote>` : ''}
      <p class="d">Tip: read it, close it, and write it yourself again. Typing it from memory is what makes it stick for the test.</p>
    </div>
    ${q.guide ? `<details class="ans-steps"><summary><b>How the answer is built</b> (${q.guide.length} steps)</summary><ol>${q.guide.map(s => `<li><b>${esc(s.t)}.</b> ${s.do.replace(/<\/?p>/g, ' ')}</li>`).join('')}</ol></details>` : ''}
    ${paths.map((p, i) => `<div class="ans-file">
      <div class="ans-head"><span class="ans-name"><i class="codicon codicon-file-code"></i> ${esc(p)}</span>
        <span class="ans-btns"><button class="btn secondary" data-copy="${i}"><i class="codicon codicon-copy"></i>Copy</button><button class="btn secondary" data-use="${i}" title="Replace your ${esc(p)} with the answer"><i class="codicon codicon-arrow-left"></i>Use in my editor</button></span></div>
      <div class="ans-labels"><span>Yours</span><span>The answer</span></div>
      <div class="ans-diff" id="ans-diff-${i}"><pre class="ans-plain">${esc(sol[p])}</pre></div>
    </div>`).join('')}
    <div class="lesson-foot"><a class="btn primary" href="#/exercise/${x.id}/code"><i class="codicon codicon-code"></i>Back to my code</a></div>`;
  body.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => navigator.clipboard.writeText(sol[paths[b.dataset.copy]]).then(() => notify('info', 'Copied.')));
  body.querySelectorAll('[data-use]').forEach(b => b.onclick = () => {
    const p = paths[b.dataset.use];
    if (!confirm(`Replace your ${p} with the answer? Your version is kept: the button changes to Undo.`)) return;
    const backup = store.get('site.backup.' + x.id, {});
    backup[p] = WS.files[p] ?? ''; store.set('site.backup.' + x.id, backup);
    WS.files[p] = sol[p]; saveFiles();
    notify('info', `${esc(p)} now holds the answer. Run the tests to see them pass.`);
    renderAnswer(body, x, q);
  });
  // Undo for files replaced earlier
  const backup = store.get('site.backup.' + x.id, {});
  body.querySelectorAll('[data-use]').forEach(b => {
    const p = paths[b.dataset.use];
    if (p in backup && WS.files[p] === sol[p]) {
      b.innerHTML = '<i class="codicon codicon-discard"></i>Undo: put mine back';
      b.onclick = () => { WS.files[p] = backup[p]; delete backup[p]; store.set('site.backup.' + x.id, backup); saveFiles(); renderAnswer(body, x, q); };
    }
  });
  try { await loadMonaco(); } catch { return; }
  if (S.active?.kind !== 'exercise' || WS.id !== x.id) return;
  for (const d of WS.diffs) { const m = d.getModel(); d.dispose(); if (m) { m.original.dispose(); m.modified.dispose(); } }
  WS.diffs = [];
  // side by side only when there is room for two readable columns
  const narrow = ($('#ans-diff-0') || body).clientWidth < 760;
  paths.forEach((p, i) => {
    const el = $('#ans-diff-' + i); if (!el) return;
    const mine = WS.files[p] ?? '', ans = sol[p];
    const lines = Math.max(mine.split('\n').length, ans.split('\n').length);
    el.innerHTML = '';
    el.style.height = Math.min(640, Math.max(90, lines * 19 + 16)) + 'px';
    const d = monaco.editor.createDiffEditor(el, { ...EDITOR_OPTS, readOnly: true, originalEditable: false, renderSideBySide: !narrow, useInlineViewWhenSpaceIsLimited: false, enableSplitViewResizing: true, scrollBeyondLastLine: false, renderOverviewRuler: false });
    d.setModel({ original: monaco.editor.createModel(mine, langOfPath(p)), modified: monaco.editor.createModel(ans, langOfPath(p)) });
    WS.diffs.push(d);
  });
  if (narrow) body.querySelectorAll('.ans-labels').forEach(e => { e.classList.add('one'); e.innerHTML = '<span><span class="bad">Red lines: yours</span> · <span class="ok">green lines: the answer</span></span>'; });
}

// ---------------------------------------------------------------- Code helper page
function showHelperPage() {
  disposeWorkspace();
  S.q = null; S.active = { kind: 'helper' };
  document.title = 'Code helper · FSD Lab Learn';
  const pane = $('#learn');
  pane.onscroll = null;
  pane.innerHTML = `<div class="lesson-head"><span class="crumb"><i class="codicon codicon-symbol-snippet"></i> Code helper</span><span class="crumb">${SNIPPETS.length} pieces of syntax</span></div>
    <h1>Code helper</h1>
    <p>Ready-made syntax for everything the lab asks, each with what it does. Copy what you need, or type its prefix in the editor of an exercise and press <kbd>Tab</kbd>. To practise typing it yourself, try the <a href="#/learn/drills">syntax drills</a>.</p>
    <div class="h-search site-h-search"><input id="helper-search" type="text" placeholder="Search: insertOne, click, regex, 404…" spellcheck="false" value="${esc(HELPER.q)}"></div>
    <div id="helper-list" class="site-helper"></div>`;
  HELPER.all = true;
  $('#helper-search').oninput = e => { HELPER.q = e.target.value; renderHelper(); };
  renderHelper();
  pane.scrollTop = 0;
  renderLearnList();
  renderExerciseList();
}
