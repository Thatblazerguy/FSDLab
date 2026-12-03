/* FSD Lab Practice: the VS Code look-alike workbench. */
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const store = { get(k, d) { try { const v = localStorage.getItem('fsdlab.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('fsdlab.' + k, JSON.stringify(v)); } catch {} } };

async function api(method, url, body) {
  const r = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}

const S = {
  qs: [], q: null, info: {}, tree: [], expanded: new Set(), selected: null, inline: null,
  models: new Map(),          // path -> { model, saved }
  tabs: [], active: null, history: [],
  terms: [], activeTerm: null, termSeq: 0,
  tests: { names: [], results: {}, running: false, all: false, summary: null },
  autosave: store.get('autosave', false), wrap: store.get('wrap', false),
};
let monacoEditor, diffEditor;

// ---------------------------------------------------------------- icons & languages
function fileIcon(name) {
  const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  if (name === 'test') return '<span class="ficon fi-test"><i class="codicon codicon-beaker"></i></span>';
  if (name === '.env') return '<span class="ficon fi-env"><i class="codicon codicon-gear"></i></span>';
  const m = { js: ['fi-js', 'JS'], mjs: ['fi-js', 'JS'], html: ['fi-html', '&lt;&gt;'], json: ['fi-json', '{}'], md: ['fi-md', 'M↓'], sh: ['fi-sh', '$_'], css: ['fi-css', '#'] }[ext];
  return m ? `<span class="ficon ${m[0]}">${m[1]}</span>` : '<span class="ficon fi-file"><i class="codicon codicon-file"></i></span>';
}
function langOf(p) {
  const n = p.split('/').pop();
  if (n === 'test' || n.endsWith('.sh')) return 'shell';
  if (n === '.env') return 'ini';
  const ext = n.split('.').pop();
  return { js: 'javascript', mjs: 'javascript', html: 'html', json: 'json', md: 'markdown', css: 'css', txt: 'plaintext' }[ext] || 'plaintext';
}
const LANG_NAME = { javascript: 'JavaScript', html: 'HTML', json: 'JSON', markdown: 'Markdown', css: 'CSS', shell: 'Shell Script', ini: 'Properties', plaintext: 'Plain Text' };

// ---------------------------------------------------------------- notifications & dialogs
function notify(kind, html, { buttons = [], timeout = 7000 } = {}) {
  const icon = { info: 'info" style="color:#3794ff', ok: 'pass-filled" style="color:#73c991', err: 'error" style="color:#f14c4c', warn: 'warning" style="color:#cca700' }[kind] || 'info';
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<i class="codicon codicon-${icon}"></i><div class="tx">${html}${buttons.length ? '<div class="tbtns"></div>' : ''}</div><button class="icon-btn"><i class="codicon codicon-close"></i></button>`;
  const close = () => t.remove();
  t.querySelector('.icon-btn').onclick = close;
  buttons.forEach((b, i) => { const x = document.createElement('button'); x.textContent = b.label; if (i) x.className = 'sec'; x.onclick = () => { close(); b.run(); }; t.querySelector('.tbtns').append(x); });
  $('#toasts').append(t);
  while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
  if (timeout) setTimeout(close, timeout);
  return t;
}
function ask(title, text, buttons, icon = 'info') {
  return new Promise(res => {
    $('#dialog-title').textContent = title;
    $('#dialog-text').innerHTML = text;
    $('.dialog-icon').className = `codicon codicon-${icon} dialog-icon`;
    const box = $('#dialog-buttons');
    box.innerHTML = '';
    const done = v => { $('#dialog').hidden = true; document.removeEventListener('keydown', onKey, true); res(v); };
    buttons.forEach((b, i) => { const x = document.createElement('button'); x.textContent = b; if (i === 0) x.className = 'primary'; x.onclick = () => done(i); box.append(x); });
    const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(buttons.length - 1); } };
    document.addEventListener('keydown', onKey, true);
    $('#dialog').hidden = false;
    box.firstChild.focus();
  });
}

// ---------------------------------------------------------------- monaco
require.config({ paths: { vs: '/vendor/monaco/vs' } });
require(['vs/editor/editor.main'], boot);

function setupMonaco() {
  monaco.editor.defineTheme('dark-modern', {
    base: 'vs-dark', inherit: true,
    rules: [{ token: 'comment', foreground: '6A9955' }, { token: 'keyword', foreground: '569CD6' }, { token: 'string', foreground: 'CE9178' }, { token: 'number', foreground: 'B5CEA8' }, { token: 'tag', foreground: '569CD6' }, { token: 'attribute.name', foreground: '9CDCFE' }, { token: 'attribute.value', foreground: 'CE9178' }, { token: 'delimiter.html', foreground: '808080' }],
    colors: {
      'editor.background': '#1F1F1F', 'editor.foreground': '#CCCCCC', 'editorLineNumber.foreground': '#6E7681', 'editorLineNumber.activeForeground': '#CCCCCC',
      'editor.lineHighlightBorder': '#282828', 'editorIndentGuide.background1': '#404040', 'editorIndentGuide.activeBackground1': '#707070',
      'editorGutter.background': '#1F1F1F', 'editorWidget.background': '#202020', 'editorWidget.border': '#313131', 'input.background': '#313131',
      'minimap.background': '#1F1F1F', 'scrollbarSlider.background': '#79797966', 'editorOverviewRuler.border': '#010409', 'focusBorder': '#0078D4',
      'editorStickyScroll.background': '#1F1F1F', 'diffEditor.insertedTextBackground': '#2ea04333', 'diffEditor.removedTextBackground': '#f8514933',
    },
  });
  const js = monaco.languages.typescript.javascriptDefaults;
  js.setDiagnosticsOptions({ noSemanticValidation: true, noSyntaxValidation: false });
  js.setCompilerOptions({ target: monaco.languages.typescript.ScriptTarget.ES2020, allowNonTsExtensions: true, allowJs: true, checkJs: false });
  const opts = {
    theme: 'dark-modern', automaticLayout: true, fontFamily: 'Menlo, Monaco, "Courier New", monospace', fontSize: 13, lineHeight: 20,
    tabSize: 2, insertSpaces: true, minimap: { enabled: true, renderCharacters: false, scale: 1 }, smoothScrolling: true, cursorBlinking: 'smooth',
    cursorSmoothCaretAnimation: 'on', renderLineHighlight: 'all', bracketPairColorization: { enabled: true }, guides: { bracketPairs: 'active' },
    stickyScroll: { enabled: true }, scrollBeyondLastLine: true, padding: { top: 4 }, fixedOverflowWidgets: true, wordWrap: S.wrap ? 'on' : 'off',
    'semanticHighlighting.enabled': true, linkedEditing: true, autoClosingTags: true,
  };
  S.edOpts = opts;
  monacoEditor = monaco.editor.create($('#monaco'), { ...opts, model: null });
  diffEditor = monaco.editor.createDiffEditor($('#diff'), { ...opts, originalEditable: false, renderSideBySide: true, enableSplitViewResizing: true, minimap: { enabled: false } });
  monacoEditor.onDidChangeCursorPosition(e => { $('#sb-pos').textContent = `Ln ${e.position.lineNumber}, Col ${e.position.column}`; });
  monacoEditor.onDidChangeCursorSelection(e => {
    const m = monacoEditor.getModel(); if (!m) return;
    const sel = e.selection; const n = m.getValueInRange(sel).length;
    $('#sb-pos').textContent = `Ln ${sel.positionLineNumber}, Col ${sel.positionColumn}` + (n ? ` (${n} selected)` : '');
  });
  monaco.editor.onDidChangeMarkers(() => renderProblems());
  setupHelperEditor();
  setupSplit();
}

// ---------------------------------------------------------------- boot
async function boot() {
  setupMonaco();
  localizeKeys();
  buildMenus();
  bindUI();
  try {
    S.info = await api('GET', '/api/info');
    S.qs = await api('GET', '/api/questions');
  } catch (e) { notify('err', 'Could not reach the FSD Lab Practice server. Start it with <code>npm start</code>.', { timeout: 0 }); return; }
  $('#sb-mongo').innerHTML = `<i class="codicon codicon-database"></i> MongoDB :${S.info.mongoPort || '—'}`;
  if (!S.info.mongo) $('#sb-mongo').classList.add('err');
  renderExercises();
  setAutosave(S.autosave);
  const last = store.get('last', null);
  if (last && S.qs.find(q => q.id === last)) await openExercise(last);
  else { showWelcome(); setView('learn'); if (!store.get('learn.seen', false)) { store.set('learn.seen', true); openLesson('start'); } }
  pollPorts();
  setInterval(pollPorts, 4000);
  setInterval(() => { if (S.q && document.hasFocus()) refreshTree(); }, 3000);
}

// ---------------------------------------------------------------- exercises
async function openExercise(id) {
  if (S.q && S.q.id === id) return;
  if (S.q) { await saveAll(true); rememberTabs(); }
  for (const t of S.terms.slice()) killTerminal(t, true);
  closeSplit(true);
  for (const { model } of S.models.values()) model.dispose();
  S.models.clear(); S.tabs = []; S.active = null; S.history = [];
  diffEditor.setModel(null); monacoEditor.setModel(null);
  S.q = await api('GET', `/api/q/${id}`);
  S.tree = S.q.tree;
  S.expanded = new Set(store.get('expanded.' + id, ['public']));
  S.selected = null;
  store.set('last', id);
  document.title = `${S.q.folder} — FSD Lab Practice`;
  $('#cc-label').textContent = S.q.folder;
  $('#root-name').textContent = S.q.folder.toUpperCase();
  resetTests();
  renderTree(); renderExercises(); renderLabNotes(); renderTestView();
  setView(startView());
  // reopen the tabs from last time, or the brief + files you write
  const saved = store.get('tabs.' + id, null);
  const want = saved && saved.list.length ? saved.list : ['preview:Brief.md', ...S.q.editable.map(p => 'file:' + p)];
  for (const key of want) {
    const [kind, ...rest] = key.split(':'); const p = rest.join(':');
    try {
      if (kind === 'file') await openFile(p, { activate: false });
      else if (kind === 'preview') await openPreview(p, { activate: false });
      else if (kind === 'browser') openBrowser(p, { activate: false });
      else if (kind === 'learn') openLesson(p, { activate: false });
    } catch {}
  }
  const act = (saved && S.tabs.find(t => t.key === saved.active)) || S.tabs.find(t => t.kind === 'file' && S.q.editable.includes(t.path)) || S.tabs[0];
  if (act) activate(act); else showWelcome();
  await restoreSplit();
  newTerminal();
}

function renderExercises() {
  const box = $('#exercise-list');
  const group = (title, kind) => `<div class="ex-group">${title}</div>` + S.qs.filter(q => q.kind === kind).map(q => {
    const p = q.progress || {};
    const icon = p.submitted ? '<i class="codicon codicon-pass-filled ok" title="All tests passed (submitted)"></i>'
      : p.visiblePassed ? '<i class="codicon codicon-pass ok" title="Visible tests passed: try Submit"></i>'
      : p.lastRun ? '<i class="codicon codicon-error bad" title="Some tests failed"></i>'
      : '<i class="codicon codicon-circle-large-outline pend" title="Not tried yet"></i>';
    const peek = p.peeked ? ' <i class="codicon codicon-eye pend" title="You looked at the reference solution"></i>' : '';
    return `<div class="ex${S.q && S.q.id === q.id ? ' current' : ''}" data-id="${q.id}">${icon}<span class="code">${q.code}</span><span class="t" title="${esc(q.title)}">${esc(q.title)}</span>${peek}${q.sample ? '<span class="sample">sample</span>' : ''}${q.extra ? '<span class="new" title="An extra practice exercise">new</span>' : ''}</div>`;
  }).join('');
  box.innerHTML = group('CLOSURES · script.js', 'closure') + group('FORM + CRUD · server.js + public/index.html', 'crud');
  box.querySelectorAll('.ex').forEach(x => x.onclick = () => openExercise(x.dataset.id));
}

function renderLabNotes() {
  const crud = S.q.kind === 'crud';
  $('#lab-notes').innerHTML = crud
    ? `<p>The lab runs <code>sh setup.sh</code> once, then <code>sh start.sh</code> (<code>exec node server.js</code>).</p><p><code>setup.sh</code> is empty: add <code>npm install</code> to it, or express and mongodb will not be found.</p><p>Listen on <code>process.env.HOSTABLE_PORT_1</code> and connect with <code>process.env.MONGODB_URI</code>, using <code>client.db()</code> with no name.</p><p><code>package.json</code> is given (read-only).</p>`
    : `<p>The lab runs <code>sh setup.sh</code> once, then <code>sh start.sh</code>, which serves this folder with <code>python3 -m http.server</code> on <code>HOSTABLE_PORT_1</code>.</p><p><code>index.html</code> is given (read-only): you write <code>script.js</code>.</p>`;
  const learn = (S.q.learn || []).map(id => typeof lessonById === 'function' && lessonById(id)).filter(Boolean);
  if (learn.length) $('#lab-notes').innerHTML += `<p class="learn-links"><b>Learn first:</b> ${learn.map(l => `<a data-lesson-link="${l.id}">${esc(l.title)}</a>`).join(' · ')}</p>`;
  document.querySelectorAll('#lab-notes [data-lesson-link]').forEach(a => { a.onclick = () => openLesson(a.dataset.lessonLink); });
}

// ---------------------------------------------------------------- explorer tree
async function refreshTree() {
  try {
    const q = await api('GET', `/api/q/${S.q.id}`);
    if (!S.q || q.id !== S.q.id) return;
    if (JSON.stringify(q.tree) !== JSON.stringify(S.tree)) { S.tree = q.tree; renderTree(); }
  } catch {}
}
function renderTree() {
  const rows = [];
  const walk = (items, depth, parent) => {
    if (S.inline && S.inline.parent === parent && !S.inline.rename) rows.push(inlineRow(depth));
    for (const it of items) {
      if (S.inline && S.inline.rename === it.path) { rows.push(inlineRow(depth, it)); continue; }
      const open = it.dir && S.expanded.has(it.path);
      const pad = 8 + depth * 8;
      const guides = Array.from({ length: depth }, (_, d) => `<span class="guide" style="left:${16 + d * 8}px"></span>`).join('');
      const dirty = !it.dir && S.models.has(it.path) && isDirty(it.path);
      const given = !it.dir && S.q.given.includes(it.path);
      rows.push(`<div class="row${S.selected === it.path ? ' selected' : ''}${dirty ? ' dirty' : ''}" data-path="${esc(it.path)}" data-dir="${it.dir ? 1 : 0}" style="padding-left:${pad}px">${guides}<span class="twisty">${it.dir ? `<i class="codicon codicon-chevron-${open ? 'down' : 'right'}"></i>` : ''}</span>${it.dir ? '' : fileIcon(it.name)}<span class="label${it.name.startsWith('.') || it.name === 'node_modules' ? ' dim' : ''}">${esc(it.name)}</span>${given ? '<span class="badge-r" title="Given by the lab: read-only"><i class="codicon codicon-lock" style="font-size:12px"></i></span>' : dirty ? '<span class="badge-r mod">●</span>' : ''}</div>`);
      if (open && it.children) walk(it.children, depth + 1, it.path);
    }
  };
  walk(S.tree, 0, '');
  $('#tree').innerHTML = rows.join('') || '<div class="empty">This folder is empty.</div>';
  const inp = $('#tree input.inline');
  if (inp) { inp.focus(); if (S.inline.rename) { const n = inp.value; const dot = n.lastIndexOf('.'); inp.setSelectionRange(0, dot > 0 ? dot : n.length); } }
}
function inlineRow(depth, it) {
  const pad = 8 + depth * 8;
  const icon = S.inline.dir ? '<span class="ficon fi-folder"><i class="codicon codicon-folder"></i></span>' : fileIcon(it ? it.name : 'x');
  return `<div class="row" style="padding-left:${pad}px"><span class="twisty"></span>${icon}<input class="inline" value="${it ? esc(it.name) : ''}"></div>`;
}
function findNode(p, items = S.tree) { for (const it of items) { if (it.path === p) return it; if (it.children) { const f = findNode(p, it.children); if (f) return f; } } return null; }

async function commitInline(value) {
  const inl = S.inline; S.inline = null;
  value = (value || '').trim();
  if (!value) return renderTree();
  try {
    if (inl.rename) {
      const to = (inl.rename.includes('/') ? inl.rename.slice(0, inl.rename.lastIndexOf('/') + 1) : '') + value;
      if (to !== inl.rename) {
        await saveAll(true);
        await api('POST', `/api/q/${S.q.id}/rename`, { from: inl.rename, to });
        for (const t of S.tabs.filter(t => t.path === inl.rename || (t.path || '').startsWith(inl.rename + '/'))) closeTab(t, true);
        splitClosePath(inl.rename);
        await refreshTree();
        if (!findNode(to)?.dir) await openFile(to);
      }
    } else {
      const p = (inl.parent ? inl.parent + '/' : '') + value;
      await api('POST', `/api/q/${S.q.id}/new`, { path: p, dir: inl.dir });
      if (inl.parent) S.expanded.add(inl.parent);
      await refreshTree();
      S.selected = p;
      if (!inl.dir) await openFile(p);
    }
  } catch (e) { notify('err', esc(e.message)); }
  renderTree();
}
function startInline(kind, target) {
  if (!S.q) return;
  setView('explorer');
  if (kind === 'rename') { if (!target) return; S.inline = { rename: target }; return renderTree(); }
  let parent = '';
  const sel = target ?? S.selected;
  if (sel) { const n = findNode(sel); parent = n && n.dir ? n.path : sel.includes('/') ? sel.slice(0, sel.lastIndexOf('/')) : ''; }
  if (parent) S.expanded.add(parent);
  S.inline = { parent, dir: kind === 'folder' };
  renderTree();
}
async function deletePath(p) {
  const ok = await ask(`Are you sure you want to delete '${p.split('/').pop()}'?`, 'It is moved to <code>workspace/.deleted</code>, so you can get it back from there.', ['Move to .deleted', 'Cancel'], 'warning');
  if (ok !== 0) return;
  try {
    await api('POST', `/api/q/${S.q.id}/delete`, { path: p });
    for (const t of S.tabs.filter(t => t.path === p || (t.path || '').startsWith(p + '/'))) closeTab(t, true);
    splitClosePath(p);
    for (const k of [...S.models.keys()]) if (k === p || k.startsWith(p + '/')) { S.models.get(k).model.dispose(); S.models.delete(k); }
    await refreshTree();
  } catch (e) { notify('err', esc(e.message)); }
}

// ---------------------------------------------------------------- models, tabs, editor
const isDirty = p => { const m = S.models.get(p); return !!m && !m.readOnly && m.model.getAlternativeVersionId() !== m.saved; };
async function ensureModel(p) {
  if (S.models.has(p)) return S.models.get(p);
  const f = await api('GET', `/api/q/${S.q.id}/file?path=${encodeURIComponent(p)}`);
  const uri = monaco.Uri.parse(`file:///${S.q.id}/${p.split('/').map(encodeURIComponent).join('/')}`);
  const old = monaco.editor.getModel(uri); if (old) old.dispose();
  const model = monaco.editor.createModel(f.text, langOf(p), uri);
  const entry = { model, saved: model.getAlternativeVersionId(), readOnly: f.readOnly };
  let timer;
  model.onDidChangeContent(() => {
    updateDirty(p);
    if (S.autosave) { clearTimeout(timer); timer = setTimeout(() => save(p, true), 800); }
  });
  S.models.set(p, entry);
  return entry;
}
function updateDirty(p) {
  for (const t of [...S.tabs, ...SPLIT.tabs]) if (t.path === p && t.kind === 'file') t.el?.classList.toggle('dirty', isDirty(p));
  const row = $(`#tree .row[data-path="${CSS.escape(p)}"]`);
  if (row) { const d = isDirty(p); row.classList.toggle('dirty', d); const b = row.querySelector('.badge-r'); if (d && !b) row.insertAdjacentHTML('beforeend', '<span class="badge-r mod">●</span>'); if (!d && b && b.classList.contains('mod')) b.remove(); }
}
async function save(p, quiet) {
  const m = S.models.get(p);
  if (!m || m.readOnly) return;
  try {
    const v = m.model.getAlternativeVersionId();
    await api('PUT', `/api/q/${S.q.id}/file`, { path: p, text: m.model.getValue() });
    m.saved = v; updateDirty(p);
  } catch (e) { if (!quiet || true) notify('err', `Could not save ${esc(p)}: ${esc(e.message)}`); }
}
async function saveAll(quiet) { for (const p of S.models.keys()) if (isDirty(p)) await save(p, quiet); }

function tabFor(key) { return S.tabs.find(t => t.key === key); }
function addTab(t, activateIt = true) {
  const ex = tabFor(t.key);
  if (ex) { if (activateIt) activate(ex); return ex; }
  const i = S.active ? S.tabs.indexOf(S.active) + 1 : S.tabs.length;
  S.tabs.splice(i, 0, t);
  renderTabs();
  if (activateIt) activate(t);
  return t;
}
async function openFile(p, { activate: act = true, line } = {}) {
  if (p === 'Brief.md' && !line) return openPreview(p, { activate: act });
  const m = await ensureModel(p);
  const t = addTab({ key: 'file:' + p, kind: 'file', path: p, title: p.split('/').pop(), readOnly: m.readOnly }, act);
  if (line && act) { monacoEditor.revealLineInCenter(line); monacoEditor.setPosition({ lineNumber: line, column: 1 }); monacoEditor.focus(); }
  return t;
}
async function openPreview(p = 'Brief.md', { activate: act = true } = {}) {
  return addTab({ key: 'preview:' + p, kind: 'preview', path: p, title: 'Preview ' + p.split('/').pop() }, act);
}
function openBrowser(url, { activate: act = true } = {}) {
  url = url || `http://localhost:${S.info.practicePort || 8001}/`;
  const t = tabFor('browser:' + url) || S.tabs.find(t => t.kind === 'browser');
  if (t) { t.url = url; if (act) { activate(t); loadBrowser(url); } return t; }
  return addTab({ key: 'browser:' + url, kind: 'browser', url, title: 'Simple Browser' }, act);
}
function renderTabs() {
  const box = $('#tabs'); box.innerHTML = '';
  const names = {}; S.tabs.forEach(t => { names[t.title] = (names[t.title] || 0) + 1; });
  for (const t of S.tabs) {
    const el = document.createElement('div');
    el.className = 'tab' + (t === S.active ? ' active' : '') + (t.path && t.kind === 'file' && isDirty(t.path) ? ' dirty' : '');
    const icon = t.kind === 'learn' ? '<span class="ficon" style="color:#4daafc"><i class="codicon codicon-mortar-board"></i></span>' : t.kind === 'preview' ? '<span class="ficon fi-md"><i class="codicon codicon-open-preview"></i></span>' : t.kind === 'browser' ? '<span class="ficon" style="color:#3794ff"><i class="codicon codicon-globe"></i></span>' : t.kind === 'diff' ? '<span class="ficon" style="color:#cca700"><i class="codicon codicon-diff"></i></span>' : fileIcon(t.title);
    const desc = t.kind === 'file' && names[t.title] > 1 && t.path.includes('/') ? `<span class="tdesc">${esc(t.path.slice(0, t.path.lastIndexOf('/')))}</span>` : t.kind === 'diff' ? '<span class="tdesc">Reference ↔ Yours</span>' : '';
    el.innerHTML = `${icon}<span class="tlabel">${esc(t.title)}</span>${desc}${t.readOnly ? '<i class="codicon codicon-lock lock" title="Read-only"></i>' : ''}<span class="tclose" title="Close"><i class="codicon codicon-close"></i><i class="codicon codicon-circle-filled dot"></i></span>`;
    el.title = t.kind === 'file' ? `${S.q.folder}/${t.path}` : t.title;
    el.onmousedown = e => { if (e.button === 1) { e.preventDefault(); closeTab(t); } };
    el.onclick = e => { if (e.target.closest('.tclose')) closeTab(t); else activate(t); };
    el.oncontextmenu = e => { e.preventDefault(); showMenu(e.clientX, e.clientY, [
      ...(t.kind === 'file' || t.kind === 'preview' ? [{ label: 'Open to the Side', key: '⌘\\', run: () => openToSide(t.path, t.kind) }, '-'] : []),
      { label: 'Close', run: () => closeTab(t) }, { label: 'Close Others', run: () => S.tabs.filter(x => x !== t).forEach(x => closeTab(x)) }, { label: 'Close All', run: () => S.tabs.slice().forEach(x => closeTab(x)) }, '-',
      ...(t.path ? [{ label: 'Reveal in Explorer View', run: () => reveal(t.path) }, { label: 'Copy Path', run: () => navigator.clipboard.writeText(`${S.q.dir}/${t.path}`) }] : []),
    ]); };
    t.el = el;
    box.append(el);
  }
  if (S.active?.el) S.active.el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function activate(t) {
  if (S.active && S.active.kind === 'file' && S.active !== t) S.active.vs = monacoEditor.saveViewState();
  S.active = t;
  S.history = S.history.filter(x => x !== t); S.history.push(t);
  for (const id of ['monaco', 'diff', 'preview', 'browser', 'learn', 'welcome']) $('#' + id).hidden = true;
  const showSB = on => ['#sb-pos', '#sb-indent', '#sb-enc', '#sb-eol', '#sb-lang'].forEach(s => { $(s).hidden = !on; });
  showSB(false);
  if (t.kind === 'file') {
    const m = S.models.get(t.path);
    $('#monaco').hidden = false;
    monacoEditor.setModel(m.model);
    monacoEditor.updateOptions({ readOnly: !!m.readOnly, readOnlyMessage: { value: `**${t.path}** is given by the lab: use it as it is.` } });
    if (t.vs) monacoEditor.restoreViewState(t.vs);
    monacoEditor.focus();
    showSB(true);
    $('#sb-lang').textContent = LANG_NAME[m.model.getLanguageId()] || m.model.getLanguageId();
    const pos = monacoEditor.getPosition(); if (pos) $('#sb-pos').textContent = `Ln ${pos.lineNumber}, Col ${pos.column}`;
    S.selected = t.path; markSelected();
  } else if (t.kind === 'diff') {
    $('#diff').hidden = false;
    diffEditor.setModel({ original: t.original, modified: S.models.get(t.path).model });
  } else if (t.kind === 'preview') {
    $('#preview').hidden = false;
    renderPreview(t);
  } else if (t.kind === 'learn') {
    $('#learn').hidden = false;
    renderLesson(t);
  } else if (t.kind === 'browser') {
    $('#browser').hidden = false;
    $('#br-url').value = t.url;
    if ($('#br-frame').dataset.url !== t.url) loadBrowser(t.url);
  }
  renderTabs(); renderBreadcrumbs(); rememberTabs();
}
async function renderPreview(t) {
  let md;
  if (S.models.has(t.path)) md = S.models.get(t.path).model.getValue();
  else try { md = (await api('GET', `/api/q/${S.q.id}/file?path=${encodeURIComponent(t.path)}`)).text; } catch { md = (await api('GET', `/api/q/${S.q.id}/brief`)).md; }
  $('#preview').innerHTML = renderMarkdown(md);
  $('#preview').scrollTop = t.scroll || 0;
  $('#preview').onscroll = () => { t.scroll = $('#preview').scrollTop; };
}
function loadBrowser(url) { $('#br-frame').dataset.url = url; $('#br-frame').src = url; $('#br-url').value = url; }
async function closeTab(t, force) {
  if (!force && t.kind === 'file' && isDirty(t.path)) {
    const r = await ask(`Do you want to save the changes you made to ${t.title}?`, 'Your changes will be lost if you don\'t save them.', ['Save', 'Don\'t Save', 'Cancel'], 'warning');
    if (r === 2) return;
    if (r === 0) await save(t.path);
    else { const m = S.models.get(t.path); m.model.dispose(); S.models.delete(t.path); }
  }
  if (t.kind === 'diff' && t.original) {
    // detach it from the diff editor first, or Monaco throws "TextModel got disposed before DiffEditorWidget model got reset"
    const dm = diffEditor.getModel();
    if (dm && dm.original === t.original) diffEditor.setModel(null);
    t.original.dispose();
  }
  const i = S.tabs.indexOf(t); if (i < 0) return;
  S.tabs.splice(i, 1);
  S.history = S.history.filter(x => x !== t);
  if (S.active === t) {
    S.active = null;
    const next = S.history[S.history.length - 1] || S.tabs[Math.min(i, S.tabs.length - 1)];
    if (next) activate(next); else { renderTabs(); showWelcome(); }
  } else renderTabs();
  rememberTabs();
}
function rememberTabs() {
  if (!S.q) return;
  store.set('tabs.' + S.q.id, { list: S.tabs.filter(t => t.kind !== 'diff').map(t => t.kind === 'browser' ? 'browser:' + t.url : t.key), active: S.active?.key });
  store.set('expanded.' + S.q.id, [...S.expanded]);
}
function renderBreadcrumbs() {
  const t = S.active; const b = $('#breadcrumbs');
  if (!t || t.kind === 'browser') { b.innerHTML = ''; b.style.display = t ? 'none' : ''; return; }
  b.style.display = '';
  if (t.kind === 'learn') { b.innerHTML = `<i class="codicon codicon-mortar-board"></i> Learn<i class="codicon codicon-chevron-right"></i>${esc(t.title)}`; return; }
  if (!S.q) { b.innerHTML = ''; return; }
  const parts = (t.path || '').split('/');
  const crumbs = [esc(S.q.folder), ...parts.map((p, i) => (i === parts.length - 1 ? fileIcon(p) : '') + esc(p))];
  b.innerHTML = crumbs.join('<i class="codicon codicon-chevron-right"></i>') + (t.readOnly ? '<span class="ro"><i class="codicon codicon-lock"></i>Given by the lab: read-only</span>' : '') + (t.kind === 'diff' ? '<span class="ro"><i class="codicon codicon-diff"></i>Left: reference solution · Right: your file (you can edit it)</span>' : '');
}
function markSelected() { $$('#tree .row').forEach(r => r.classList.toggle('selected', r.dataset.path === S.selected)); }
function reveal(p) {
  setView('explorer');
  const parts = p.split('/'); for (let i = 1; i < parts.length; i++) S.expanded.add(parts.slice(0, i).join('/'));
  S.selected = p; renderTree();
}
function showWelcome() {
  for (const id of ['monaco', 'diff', 'preview', 'browser', 'learn']) $('#' + id).hidden = true;
  if (typeof renderLearnList === 'function') renderLearnList();
  $('#breadcrumbs').innerHTML = '';
  ['#sb-pos', '#sb-indent', '#sb-enc', '#sb-eol', '#sb-lang'].forEach(s => { $(s).hidden = true; });
  const w = $('#welcome'); w.hidden = false;
  const q = S.q;
  w.innerHTML = `<div class="welcome-inner"><h1>FSD Lab Practice</h1><div class="sub">${q ? esc(q.folder) : 'Closures and Form + CRUD, with real tests'}</div>
    <h3>Start</h3>
    ${q ? `<div class="wlink" data-cmd="brief.open"><i class="codicon codicon-book"></i>Open the brief</div>
    <div class="wlink" data-cmd="open.main"><i class="codicon codicon-file-code"></i>Open ${q.kind === 'crud' ? 'server.js' : 'script.js'}</div>
    <div class="wlink" data-cmd="terminal.start"><i class="codicon codicon-play"></i>Run sh setup.sh &amp;&amp; sh start.sh in a terminal</div>
    <div class="wlink" data-cmd="tests.run"><i class="codicon codicon-beaker"></i>Run the tests</div>` : ''}
    <div class="wlink" data-cmd="exercise.switch"><i class="codicon codicon-folder-opened"></i>Open an exercise…</div>
    <div class="wlink" data-cmd="exercise.random"><i class="codicon codicon-arrow-swap"></i>Open a random exercise you have not finished</div>
    <h3>Learn</h3>
    <div class="wlink" data-cmd="view.guide"><i class="codicon codicon-list-ordered"></i>${q ? 'Build this exercise step by step (Guide)' : 'Guided mode: build each exercise step by step'}</div>
    <div class="wlink" data-cmd="learn.start"><i class="codicon codicon-mortar-board"></i>Start learning: closures, Express and MongoDB from zero</div>
    <div class="wlink" data-cmd="learn.drills"><i class="codicon codicon-edit"></i>Syntax drills: fill the gap in real lab code</div>
    <div class="wlink" data-cmd="view.helper"><i class="codicon codicon-symbol-snippet"></i>Code Helper: all the syntax, ready to insert</div>
    <div class="wlink" data-cmd="learn.quiz"><i class="codicon codicon-question"></i>Take a random quiz</div>
    <div class="wlink" data-cmd="learn.cheatsheet"><i class="codicon codicon-book"></i>Open the cheat sheet</div>
    <h3>Keyboard shortcuts</h3>
    <div class="keys">
      <span><kbd>⇧⌘P</kbd></span><span>Command Palette</span>
      <span><kbd>⌘P</kbd></span><span>Go to File</span>
      <span><kbd>⌃R</kbd></span><span>Open Exercise</span>
      <span><kbd>⌘S</kbd> / <kbd>⌥⌘S</kbd></span><span>Save / Save All</span>
      <span><kbd>⌃\`</kbd></span><span>Show or hide the terminal</span>
      <span><kbd>⌃⇧\`</kbd></span><span>New terminal</span>
      <span><kbd>⌘'</kbd></span><span>Run Tests (visible)</span>
      <span><kbd>⇧⌘'</kbd></span><span>Submit (visible + hidden)</span>
      <span><kbd>⌘B</kbd> / <kbd>⌘J</kbd></span><span>Toggle side bar / panel</span>
      <span><kbd>⇧⌥F</kbd></span><span>Format Document</span>
    </div></div>`;
  w.querySelectorAll('[data-cmd]').forEach(x => x.onclick = () => runCmd(x.dataset.cmd));
}

// ---------------------------------------------------------------- reference solution, reset
async function showSolution({ direct = false } = {}) {
  if (!S.q) return;
  const r = direct ? 0 : await ask('Show the reference solution?', 'Try the tests and the hints first: the lab will not show you one. The exercise is marked as peeked.', ['Show Solution', 'Cancel'], 'eye');
  if (r !== 0) return;
  const { files } = await api('GET', `/api/q/${S.q.id}/solution`);
  let first;
  for (const [p, text] of Object.entries(files)) {
    await ensureModel(p);
    const key = 'diff:' + p;
    let t = tabFor(key);
    if (!t) {
      const original = monaco.editor.createModel(text, langOf(p), monaco.Uri.parse(`ref:///${S.q.id}/${p}`));
      t = addTab({ key, kind: 'diff', path: p, title: p.split('/').pop(), original }, false);
    }
    first = first || t;
  }
  if (first) activate(first);
  const q = S.qs.find(x => x.id === S.q.id); if (q) { q.progress = { ...(q.progress || {}), peeked: true }; renderExercises(); }
}
async function resetFile(p) {
  p = p || (S.active && S.active.path);
  if (!p) return notify('info', 'Open a file first.');
  const r = await ask(`Reset ${p} to its starting version?`, 'Your current version is copied to <code>workspace/.deleted</code> first.', ['Reset', 'Cancel'], 'discard');
  if (r !== 0) return;
  try {
    const { text } = await api('POST', `/api/q/${S.q.id}/reset`, { path: p });
    const m = S.models.get(p);
    if (m) { m.model.pushEditOperations([], [{ range: m.model.getFullModelRange(), text }], () => null); m.saved = m.model.getAlternativeVersionId(); updateDirty(p); }
    notify('info', `${esc(p)} is back to its starting version.`);
    refreshTree();
  } catch (e) { notify('err', esc(e.message)); }
}

// ---------------------------------------------------------------- terminals
const TERM_THEME = { background: '#181818', foreground: '#cccccc', cursor: '#aeafad', selectionBackground: '#264f78', black: '#000000', red: '#cd3131', green: '#0dbc79', yellow: '#e5e510', blue: '#2472c8', magenta: '#bc3fbc', cyan: '#11a8cd', white: '#e5e5e5', brightBlack: '#666666', brightRed: '#f14c4c', brightGreen: '#23d18b', brightYellow: '#f5f543', brightBlue: '#3b8eea', brightMagenta: '#d670d6', brightCyan: '#29b8db', brightWhite: '#e5e5e5' };
function newTerminal(cmd, name) {
  if (!S.q) return;
  showPanel('terminal', true);
  const wrap = document.createElement('div'); wrap.className = 'term-wrap';
  $('#term-host').append(wrap);
  const term = new Terminal({ fontFamily: 'Menlo, Monaco, "Courier New", monospace', fontSize: 12, lineHeight: 1.2, cursorBlink: true, theme: TERM_THEME, scrollback: 5000, macOptionIsMeta: true });
  const fit = new FitAddon.FitAddon(); term.loadAddon(fit); term.open(wrap);
  try { fit.fit(); } catch {}
  const t = { id: ++S.termSeq, name: name || 'bash', term, fit, wrap, ws: null, exited: false };
  const ws = new WebSocket(`ws://${location.host}/ws/term?q=${S.q.id}&cols=${term.cols}&rows=${term.rows}`);
  t.ws = ws;
  let refresh;
  ws.onmessage = e => { term.write(e.data); clearTimeout(refresh); refresh = setTimeout(refreshTree, 1200); };
  ws.onopen = () => { if (cmd) setTimeout(() => ws.send(cmd + '\r'), 250); };
  ws.onclose = () => { t.exited = true; renderTermList(); };
  term.onData(d => { if (ws.readyState === 1) ws.send(d); });
  term.onResize(({ cols, rows }) => { if (ws.readyState === 1) ws.send(`\x00resize:${cols}x${rows}`); });
  term.attachCustomKeyEventHandler(e => !(e.type === 'keydown' && (modKey(e) && ['KeyS', 'KeyP', 'KeyB', 'KeyJ', 'Quote', 'Backslash'].includes(e.code) || (e.ctrlKey && (e.code === 'Backquote' || e.code === 'KeyR')))));
  S.terms.push(t);
  selectTerminal(t);
  return t;
}
function selectTerminal(t) {
  S.activeTerm = t;
  for (const x of S.terms) x.wrap.hidden = x !== t;
  renderTermList();
  requestAnimationFrame(() => { try { t.fit.fit(); } catch {} t.term.focus(); });
}
function killTerminal(t, silent) {
  t = t || S.activeTerm; if (!t) return;
  try { t.ws.close(); } catch {}
  t.term.dispose(); t.wrap.remove();
  S.terms = S.terms.filter(x => x !== t);
  if (S.activeTerm === t) { S.activeTerm = null; if (S.terms.length) selectTerminal(S.terms[S.terms.length - 1]); }
  if (!silent) renderTermList();
}
function renderTermList() {
  const box = $('#term-list');
  box.hidden = S.terms.length < 2;
  box.innerHTML = S.terms.map(t => `<div class="tl-item${t === S.activeTerm ? ' active' : ''}" data-id="${t.id}"><i class="codicon codicon-terminal"></i>${esc(t.name)}${t.exited ? ' <span style="color:#8b8b8b">(exited)</span>' : ''}<button class="icon-btn x" title="Kill"><i class="codicon codicon-trash"></i></button></div>`).join('');
  box.querySelectorAll('.tl-item').forEach(el => {
    const t = S.terms.find(x => x.id === Number(el.dataset.id));
    el.onclick = e => { if (e.target.closest('.x')) killTerminal(t); else selectTerminal(t); };
  });
  requestAnimationFrame(fitTerm);
}
function fitTerm() { const t = S.activeTerm; if (t && !$('#pp-terminal').hidden && !$('#panel').classList.contains('hidden-bar')) try { t.fit.fit(); } catch {} }
function startServerInTerminal() {
  if (!S.q) return;
  const t = newTerminal('sh setup.sh && sh start.sh', 'start.sh');
  notify('info', `Starting your work on port ${S.info.practicePort}. When it is running, open it in the Simple Browser.`, { buttons: [{ label: 'Open Simple Browser', run: () => openBrowser() }] });
  return t;
}

// ---------------------------------------------------------------- panel
function showPanel(which, noAutoTerm) {
  $('#panel').classList.remove('hidden-bar');
  if (which) {
    $$('.ptab').forEach(b => b.classList.toggle('active', b.dataset.ptab === which));
    $$('.ppane').forEach(p => { p.hidden = p.id !== 'pp-' + which; });
    $('#term-actions').style.display = which === 'terminal' ? '' : 'none';
    if (which === 'terminal') { if (!S.terms.length && S.q && !noAutoTerm) newTerminal(); else requestAnimationFrame(() => { fitTerm(); S.activeTerm?.term.focus(); }); }
    if (which === 'ports') pollPorts();
  }
}
function togglePanel(which) {
  const p = $('#panel');
  const cur = $('.ptab.active')?.dataset.ptab;
  if (p.classList.contains('hidden-bar')) showPanel(which || cur);
  else if (which && which !== cur) showPanel(which);
  else { p.classList.add('hidden-bar'); monacoEditor.focus(); }
}
const out = (box, html) => { const el = $(box); el.insertAdjacentHTML('beforeend', html); el.scrollTop = el.scrollHeight; };
const log = html => out('#output', html + '\n');

function renderProblems() {
  if (!S.q) return;
  const markers = monaco.editor.getModelMarkers({}).filter(m => m.resource.scheme === 'file' && m.resource.path.startsWith(`/${S.q.id}/`) && m.severity >= monaco.MarkerSeverity.Warning);
  const err = markers.filter(m => m.severity === monaco.MarkerSeverity.Error).length;
  const warn = markers.filter(m => m.severity === monaco.MarkerSeverity.Warning).length;
  $('#sb-err').textContent = err; $('#sb-warn').textContent = warn;
  $('#prob-count').hidden = !markers.length; $('#prob-count').textContent = markers.length;
  if (!markers.length) { $('#problems').innerHTML = '<div class="empty">No problems have been detected in the workspace.</div>'; return; }
  const by = {};
  for (const m of markers) { const p = decodeURIComponent(m.resource.path.slice(S.q.id.length + 2)); (by[p] = by[p] || []).push(m); }
  $('#problems').innerHTML = Object.entries(by).map(([p, ms]) => `<div class="prow file">${fileIcon(p.split('/').pop())}${esc(p)} <span class="ptab"><span class="count">${ms.length}</span></span></div>` + ms.map(m => `<div class="prow" data-p="${esc(p)}" data-l="${m.startLineNumber}"><i class="codicon codicon-${m.severity === 8 ? 'error bad' : 'warning'}" ${m.severity === 8 ? '' : 'style="color:#cca700"'}></i>${esc(m.message)} <span class="where">[Ln ${m.startLineNumber}, Col ${m.startColumn}]</span></div>`).join('')).join('');
  $$('#problems .prow[data-p]').forEach(r => r.onclick = () => openFile(r.dataset.p, { line: Number(r.dataset.l) }));
}
async function pollPorts() {
  try {
    const r = await api('GET', '/api/ports');
    const p1 = r.ports[0];
    $('#sb-ports').innerHTML = `<i class="codicon codicon-radio-tower"${p1.open ? ' style="color:#73c991"' : ''}></i> ${p1.port}${p1.open ? ' · running' : ''}`;
    $('#sb-ports').title = p1.open ? `Something is listening on HOSTABLE_PORT_1 (${p1.port}). Click to open it.` : `Nothing is listening on HOSTABLE_PORT_1 (${p1.port}) yet. Run sh start.sh in a terminal.`;
    $('#ports').innerHTML = `<table class="ports"><tr><th>Name</th><th>Port</th><th>Address</th><th>Status</th></tr>${r.ports.map(p => `<tr><td>${p.name}</td><td>${p.port}</td><td><a data-url="http://localhost:${p.port}/">localhost:${p.port}</a></td><td>${p.open ? '<span class="ok">● listening</span>' : '<span class="pend">○ free</span>'}</td></tr>`).join('')}<tr><td>MONGODB_URI</td><td>${r.mongo.port || '—'}</td><td><code>mongodb://127.0.0.1:${r.mongo.port}/${S.q ? S.q.id : '&lt;exercise&gt;'}</code></td><td>${r.mongo.open ? '<span class="ok">● running</span>' : '<span class="bad">● stopped</span>'}</td></tr></table><div class="empty">Your terminals already have these in the environment. The tests use their own free ports and a fresh database each time, like the lab.</div>`;
    $$('#ports a[data-url]').forEach(a => a.onclick = () => openBrowser(a.dataset.url));
  } catch {}
}

// ---------------------------------------------------------------- tests
function resetTests() {
  S.tests = { names: (S.q?.tests || []).map(t => ({ ...t })), results: {}, running: false, all: false, summary: null };
  const p = S.q?.progress?.lastRun;
  updateTestStatus(p ? { passed: p.passed, total: p.total, all: p.all } : null);
}
function renderTestView() {
  const T = S.tests;
  const vis = T.names.filter(t => !t.hidden), hid = T.names.filter(t => t.hidden);
  const row = (t, i, hiddenIdx) => {
    const r = T.results[t.name];
    const running = T.running && !r && T.queue && T.queue.includes(t.name);
    const icon = r ? (r.pass ? '<i class="codicon codicon-pass-filled ok"></i>' : '<i class="codicon codicon-error bad"></i>') : running ? '<i class="codicon codicon-loading spin run"></i>' : t.hidden ? '<i class="codicon codicon-lock pend"></i>' : '<i class="codicon codicon-circle-large-outline pend"></i>';
    const name = t.hidden && !r ? `<span class="hidden-name">Hidden test ${hiddenIdx + 1}</span>` : esc(t.name);
    const msg = r && !r.pass ? `<span class="tmsg">${esc(r.msg)}${r.hint ? `<br><span style="color:#cca700">Hint: ${esc(r.hint)}</span>` : ''}${typeof fixLinkHtml === 'function' && fixLinkHtml(t.name) ? `<br>${fixLinkHtml(t.name)}` : ''}</span>` : '';
    return `<div class="trow">${icon}<span class="tname">${name}${msg}</span></div>`;
  };
  const sum = T.summary;
  $('#test-summary').innerHTML = !S.q ? 'Open an exercise to see its tests.'
    : T.running ? `<i class="codicon codicon-loading spin run"></i> Running ${T.all ? 'all tests' : 'visible tests'}…`
    : sum ? `${sum.passed}/${sum.total} passed · ${sum.all ? 'Submit (visible + hidden)' : 'visible tests'}<div class="bar"><i style="width:${(100 * sum.passed / sum.total).toFixed(0)}%"></i></div>`
    : `${vis.length} visible and ${hid.length} hidden tests. <b>Run Tests</b> runs the visible ones; <b>Submit</b> runs them all, like the lab.`;
  const anyFail = Object.values(T.results || {}).some(r => r && !r.pass);
  if (anyFail && !T.running) $('#test-summary').innerHTML += '<div class="t-answer"><a class="lnk" data-answer><i class="codicon codicon-lightbulb"></i> Show the full answer</a></div>';
  $('#test-tree').innerHTML = S.q ? `<div class="trow group">Visible tests</div>${vis.map((t, i) => row(t, i)).join('')}<div class="trow group">Hidden tests</div>${hid.map((t, i) => row(t, i, i)).join('')}` : '';
}
function updateTestStatus(sum) {
  const b = $('#test-badge');
  if (!sum) { $('#sb-tests-text').textContent = 'Tests'; b.hidden = true; return; }
  const ok = sum.passed === sum.total;
  $('#sb-tests-text').innerHTML = `<span class="${ok ? 'ok' : 'bad'}">${ok ? '✓' : '✗'}</span> ${sum.passed}/${sum.total}${sum.all ? '' : ' visible'}`;
  b.hidden = false; b.textContent = ok ? '✓' : String(sum.total - sum.passed); b.className = 'ab-badge ' + (ok ? 'pass' : 'fail');
}
async function runTests(all) {
  if (!S.q) return notify('info', 'Open an exercise first.');
  if (S.tests.running) return notify('info', 'The tests are already running.');
  await saveAll(true);
  const T = S.tests;
  T.running = true; T.all = all; T.results = {}; T.summary = null;
  T.queue = T.names.filter(t => all || !t.hidden).map(t => t.name);
  $('#tb-run').disabled = $('#tb-submit').disabled = true;
  $('#statusbar').classList.add('testing');
  $('#sb-tests-text').innerHTML = '<i class="codicon codicon-loading spin"></i> Running tests…';
  setView('testing');
  showPanel('results');
  $('#results').innerHTML = '';
  const q = S.q;
  out('#results', `<span class="b">${esc(q.code)} ${esc(q.title)}</span> <span class="d">· ${all ? 'Submit: visible + hidden tests' : 'Run Tests: visible tests'} · ${new Date().toLocaleTimeString()}</span>\n`);
  renderTestView();
  const ws = new WebSocket(`ws://${location.host}/ws/test?q=${q.id}&all=${all ? 1 : 0}`);
  let hiddenSeen = 0;
  ws.onmessage = e => {
    const ev = JSON.parse(e.data);
    if (ev.type === 'setup') out('#results', '<span class="c">$ sh setup.sh</span>\n');
    else if (ev.type === 'setup-log') out('#results', `<span class="d">${esc(ev.text.replace(/\x1b\[[0-9;]*m/g, ''))}</span>`);
    else if (ev.type === 'start') out('#results', `\n<span class="c">$ sh start.sh</span> <span class="d">(restarted for each test, on a free port, with a fresh database)</span>\nRunning ${ev.total} tests\n\n`);
    else if (ev.type === 'result') {
      T.results[ev.name] = ev;
      const label = ev.hidden ? `${esc(ev.name)} <span class="d">[hidden ${++hiddenSeen}]</span>` : esc(ev.name);
      out('#results', `  ${ev.pass ? '<span class="g">✓ PASS</span>' : '<span class="r">✗ FAIL</span>'}  ${label}\n` + (ev.pass ? '' : `          ${esc(ev.msg)}\n` + (ev.hint ? `          <span class="y">Hint: ${esc(ev.hint)}</span>\n` : '') + (ev.logs && ev.logs.length ? `          <span class="d">${q.kind === 'crud' ? 'server output' : 'console'}: ${esc([].concat(ev.logs).slice(-4).join(' | ')).slice(0, 400)}</span>\n` : '') + (fixLinkHtml(ev.name) ? `          ${fixLinkHtml(ev.name)}\n` : '')));
      renderTestView();
    } else if (ev.type === 'done') {
      T.summary = { passed: ev.passed, total: ev.total, all: ev.all };
      const ok = ev.passed === ev.total;
      out('#results', `\n${ok ? `<span class="g">All ${ev.total} tests passed.</span>` : `<span class="r">${ev.passed} of ${ev.total} tests passed.</span>`}\n`);
      updateTestStatus(T.summary);
      if (ok && all) notify('ok', `<b>${esc(q.code)} submitted:</b> all ${ev.total} tests passed, hidden ones too.`);
      else if (ok) notify('ok', `All ${ev.total} visible tests passed. Now <b>Submit</b> to run the hidden tests too.`, { buttons: [{ label: 'Submit', run: () => runTests(true) }] });
      else {
        out('#results', `<span class="y">Stuck?</span> <a class="lnk" data-answer>Show the full answer</a> <span class="d">(what each failure needs, and the answer next to your file)</span>\n`);
        notify('err', `${ev.passed} of ${ev.total} tests passed. The failures, hints and how to fix them are in TEST RESULTS.`, { buttons: [{ label: 'Show Results', run: () => showPanel('results') }, { label: 'Full Answer', run: () => openAnswer() }] });
      }
    } else if (ev.type === 'progress') {
      const x = S.qs.find(z => z.id === q.id); if (x) x.progress = ev.progress;
      renderExercises();
    } else if (ev.type === 'error') { out('#results', `<span class="r">${esc(ev.text)}</span>\n`); notify('err', esc(ev.text)); }
  };
  ws.onclose = () => {
    T.running = false; T.queue = null;
    $('#tb-run').disabled = $('#tb-submit').disabled = false;
    $('#statusbar').classList.remove('testing');
    if (!T.summary) updateTestStatus(null);
    renderTestView();
  };
}

// ---------------------------------------------------------------- views & layout
function setView(v) {
  $$('.ab-item[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === v));
  $$('#sidebar .view').forEach(s => { s.hidden = s.id !== 'view-' + v; });
  $('#sidebar').classList.remove('hidden-bar');
  if (v === 'testing') renderTestView();
  if (v === 'learn') renderLearnList();
  if (v === 'helper') { renderHelper(); const sb = $('#sidebar'); if (sb.offsetWidth < 340) { sb.style.width = '360px'; requestAnimationFrame(fitTerm); } }
  if (v === 'guide') { renderGuide(); const sb = $('#sidebar'); if (sb.offsetWidth < 340) { sb.style.width = '360px'; requestAnimationFrame(fitTerm); } }
}
function toggleSidebar() { $('#sidebar').classList.toggle('hidden-bar'); requestAnimationFrame(fitTerm); }

function sash(el, onMove) {
  el.addEventListener('mousedown', e => {
    e.preventDefault(); el.classList.add('active');
    const mv = ev => onMove(ev); const up = () => { el.classList.remove('active'); window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); fitTerm(); };
    window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
  });
}

// ---------------------------------------------------------------- quick input
let Qk = null;
function fuzzy(text, q) {
  if (!q) return { score: 0, html: esc(text) };
  const t = text.toLowerCase(), s = q.toLowerCase();
  const i = t.indexOf(s);
  if (i >= 0) return { score: 100 - i, html: esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + s.length)) + '</mark>' + esc(text.slice(i + s.length)) };
  let j = 0, html = '';
  for (const c of text) { if (j < s.length && c.toLowerCase() === s[j]) { html += '<mark>' + esc(c) + '</mark>'; j++; } else html += esc(c); }
  return j === s.length ? { score: 1, html } : null;
}
function openQuick(mode, value = '') {
  Qk = { mode, items: [], idx: 0 };
  $('#quick').hidden = false;
  const inp = $('#quick-input');
  inp.value = mode === 'cmd' ? '>' + value : value;
  inp.placeholder = mode === 'lesson' ? 'Select a lesson to open' : mode === 'exercise' ? 'Select an exercise to open' : mode === 'file' ? 'Search files by name (type > for commands)' : '';
  renderQuick();
  inp.focus();
}
function closeQuick() { $('#quick').hidden = true; Qk = null; focusedEditor()?.focus(); }
function allFiles(items = S.tree, acc = []) { for (const it of items) { if (it.dir) { if (it.children) allFiles(it.children, acc); } else acc.push(it.path); } return acc; }
function renderQuick() {
  let v = $('#quick-input').value;
  if (Qk.mode !== 'exercise' && Qk.mode !== 'lesson') Qk.mode = v.startsWith('>') ? 'cmd' : 'file';
  if (Qk.mode === 'cmd') v = v.slice(1).trim();
  let items = [];
  if (Qk.mode === 'cmd') items = COMMANDS.filter(c => !c.hide).map(c => ({ label: c.title, key: c.key, run: () => runCmd(c.id) }));
  else if (Qk.mode === 'file') items = S.q ? allFiles().map(p => ({ label: p.split('/').pop(), desc: p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '', icon: fileIcon(p.split('/').pop()), run: () => openFile(p), side: () => openToSide(p) })) : [];
  else if (Qk.mode === 'lesson') items = LESSONS.map(l => ({ label: l.title, desc: l.group.toLowerCase(), icon: `<i class="codicon codicon-${LEARN.done.has(l.id) ? 'pass-filled ok' : (l.icon || 'mortar-board')}"></i>`, run: () => { setView('learn'); openLesson(l.id); } }));
  else items = S.qs.map(q => ({ label: `${q.code} - ${q.title}`, desc: q.kind === 'crud' ? 'Form + CRUD' : 'Closures', icon: `<i class="codicon codicon-${q.progress?.submitted ? 'pass-filled ok' : 'folder'}"></i>`, key: S.q?.id === q.id ? 'current' : q.sample ? 'sample' : '', run: () => openExercise(q.id) }));
  const shown = items.map(it => ({ it, f: fuzzy(it.label + (it.desc && Qk.mode === 'file' ? '' : ''), v) })).filter(x => x.f);
  if (v) shown.sort((a, b) => b.f.score - a.f.score);
  Qk.items = shown.map(x => x.it);
  Qk.idx = Math.min(Qk.idx, Math.max(0, Qk.items.length - 1));
  $('#quick-list').innerHTML = shown.length ? shown.map((x, i) => `<div class="qi${i === Qk.idx ? ' active' : ''}" data-i="${i}">${x.it.icon || ''}<span>${x.f.html}</span>${x.it.desc ? `<span class="qd">${esc(x.it.desc)}</span>` : ''}${x.it.key ? `<span class="qk">${esc(x.it.key)}</span>` : ''}</div>`).join('') : `<div class="qempty">${Qk.mode === 'cmd' ? 'No matching commands' : 'No matching results'}</div>`;
  $$('#quick-list .qi').forEach(el => { el.onmousedown = e => { e.preventDefault(); pickQuick(Number(el.dataset.i)); }; });
}
function pickQuick(i) { const it = Qk && Qk.items[i]; closeQuick(); if (it) it.run(); }

// ---------------------------------------------------------------- menus
function showMenu(x, y, items, anchor) {
  const layer = $('#menu-layer');
  layer.innerHTML = '';
  layer.hidden = false;
  const m = document.createElement('div'); m.className = 'menu';
  for (const it of items) {
    if (it === '-') { m.insertAdjacentHTML('beforeend', '<div class="msep"></div>'); continue; }
    const d = document.createElement('div');
    d.className = 'mi' + (it.checked ? ' checked' : '') + (it.disabled ? ' disabled' : '');
    d.innerHTML = `<span>${esc(it.label)}</span>${it.key ? `<span class="mk">${esc(keyLabel(it.key))}</span>` : ''}`;
    d.onclick = () => { hideMenu(); it.run && it.run(); };
    m.append(d);
  }
  layer.append(m);
  const r = m.getBoundingClientRect();
  m.style.left = Math.min(x, innerWidth - r.width - 6) + 'px';
  m.style.top = Math.min(y, innerHeight - r.height - 6) + 'px';
  layer.onmousedown = e => { if (e.target === layer) hideMenu(); };
  layer.oncontextmenu = e => { e.preventDefault(); hideMenu(); };
  S.menuAnchor = anchor || null;
}
function hideMenu() { $('#menu-layer').hidden = true; $$('.menu-title').forEach(b => b.classList.remove('open')); S.menuAnchor = null; }
const cmdItem = (id, label) => { const c = COMMANDS.find(x => x.id === id); return { label: label || c.menu || c.title, key: c.key, run: () => runCmd(id), get checked() { return c.checked && c.checked(); } }; };
function menuDefs() {
  return {
    File: [cmdItem('file.new', 'New File…'), cmdItem('folder.new', 'New Folder…'), '-', cmdItem('exercise.switch', 'Open Exercise…'), cmdItem('exercise.random', 'Open Random Exercise'), '-', cmdItem('file.save', 'Save'), cmdItem('file.saveAll', 'Save All'), '-', { ...cmdItem('autosave.toggle', 'Auto Save'), checked: S.autosave }, '-', cmdItem('file.reset', 'Reset File to Starter…'), cmdItem('editor.close', 'Close Editor')],
    Edit: [cmdItem('edit.undo', 'Undo'), cmdItem('edit.redo', 'Redo'), '-', cmdItem('edit.find', 'Find'), cmdItem('edit.replace', 'Replace'), '-', cmdItem('edit.comment', 'Toggle Line Comment'), cmdItem('editor.format', 'Format Document')],
    View: [cmdItem('palette', 'Command Palette…'), '-', cmdItem('view.explorer', 'Explorer'), cmdItem('view.guide', 'Guide'), cmdItem('view.helper', 'Code Helper'), cmdItem('view.testing', 'Testing'), cmdItem('view.exercises', 'Exercises'), cmdItem('view.learn', 'Learn'), '-', cmdItem('view.problems', 'Problems'), cmdItem('view.output', 'Output'), cmdItem('tests.output', 'Test Results'), cmdItem('terminal.toggle', 'Terminal'), cmdItem('view.ports', 'Ports'), '-', cmdItem('sidebar.toggle', 'Toggle Primary Side Bar'), cmdItem('panel.toggle', 'Toggle Panel'), { ...cmdItem('wrap.toggle', 'Word Wrap'), checked: S.wrap }],
    Go: [cmdItem('quickopen', 'Go to File…'), cmdItem('edit.gotoLine', 'Go to Line…'), '-', cmdItem('nav.back', 'Back'), cmdItem('nav.fwd', 'Forward')],
    Run: [cmdItem('guide.check', 'Check Current Guide Step'), cmdItem('solution.full', 'Show the Full Answer'), '-', cmdItem('tests.run', 'Run Tests (visible)'), cmdItem('tests.submit', 'Submit (visible + hidden)'), '-', cmdItem('mode.guided', 'Guided Mode'), cmdItem('mode.exam', 'Exam Mode'), '-', cmdItem('terminal.start', 'Run setup.sh and start.sh'), cmdItem('browser.open', 'Open Simple Browser')],
    Terminal: [cmdItem('terminal.new', 'New Terminal'), cmdItem('terminal.start', 'Run setup.sh and start.sh'), '-', cmdItem('terminal.clear', 'Clear Terminal'), cmdItem('terminal.kill', 'Kill Terminal')],
    Help: [cmdItem('help.welcome', 'Welcome'), cmdItem('brief.open', 'Open Brief'), cmdItem('help.lab', 'How the Lab Runs Your Work'), '-', cmdItem('learn.start', 'Start Learning'), cmdItem('learn.open', 'Open Lesson…'), cmdItem('learn.drills', 'Syntax Drills'), cmdItem('learn.quiz', 'Random Quiz'), cmdItem('learn.cheatsheet', 'Cheat Sheet'), cmdItem('learn.mistakes', 'Mistakes the Tests Catch'), '-', cmdItem('solution.show', 'Show Reference Solution…'), '-', cmdItem('help.keys', 'Keyboard Shortcuts')],
  };
}
function buildMenus() {
  const bar = $('#menubar');
  const burger = document.createElement('button'); burger.className = 'menu-title menu-burger'; burger.innerHTML = '<i class="codicon codicon-menu"></i>'; burger.title = 'Application Menu';
  burger.onmousedown = e => { e.preventDefault(); if (S.menuAnchor === burger) return hideMenu(); const r = burger.getBoundingClientRect(); const defs = menuDefs(); showMenu(r.left, r.bottom + 2, Object.keys(defs).map(n => ({ label: n + '  ›', run: () => setTimeout(() => { showMenu(r.left + 12, r.bottom + 2, defs[n], burger); burger.classList.add('open'); }) })), burger); burger.classList.add('open'); };
  bar.append(burger);
  for (const name of ['File', 'Edit', 'View', 'Go', 'Run', 'Terminal', 'Help']) {
    const b = document.createElement('button'); b.className = 'menu-title'; b.textContent = name;
    const open = () => { hideMenu(); b.classList.add('open'); const r = b.getBoundingClientRect(); showMenu(r.left, r.bottom + 2, menuDefs()[name], b); b.classList.add('open'); };
    b.onmousedown = e => { e.preventDefault(); if (S.menuAnchor === b) hideMenu(); else open(); };
    b.onmouseenter = () => { if (S.menuAnchor && S.menuAnchor !== b) open(); };
    bar.append(b);
  }
  // keep the menubar clickable while a menu is open
  $('#menu-layer').addEventListener('mousemove', e => {
    const el = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList?.contains('menu-title'));
    if (el && S.menuAnchor && el !== S.menuAnchor) el.onmouseenter();
  });
}

// ---------------------------------------------------------------- commands
const ed = id => () => { const e = focusedEditor(); if (e) { e.focus(); e.trigger('menu', id, null); } };
const COMMANDS = [
  { id: 'palette', title: 'Show All Commands', key: '⇧⌘P', run: () => openQuick('cmd'), hide: true },
  { id: 'quickopen', title: 'Go to File…', key: '⌘P', run: () => openQuick('file') },
  { id: 'exercise.switch', title: 'File: Open Exercise…', key: '⌃R', run: () => openQuick('exercise') },
  { id: 'tests.run', title: 'Test: Run Tests (visible)', key: "⌘'", run: () => runTests(false) },
  { id: 'tests.submit', title: 'Test: Submit (visible + hidden tests)', key: "⇧⌘'", run: () => runTests(true) },
  { id: 'tests.output', title: 'Test: Show Test Results', run: () => showPanel('results') },
  { id: 'terminal.start', title: 'Terminal: Run sh setup.sh && sh start.sh', run: startServerInTerminal },
  { id: 'browser.open', title: 'Simple Browser: Show localhost:8001', run: () => openBrowser() },
  { id: 'brief.open', title: 'Help: Open Brief', run: () => openPreview('Brief.md') },
  { id: 'open.main', title: 'Open Main File', hide: true, run: () => S.q && openFile(S.q.editable[0]) },
  { id: 'solution.show', title: 'Help: Show Reference Solution…', run: showSolution },
  { id: 'solution.full', title: 'Run: Show the Full Answer', run: () => openAnswer() },
  { id: 'file.save', title: 'File: Save', key: '⌘S', run: () => { const t = focusedTab(); if (t?.path && t.kind !== 'preview') save(t.path); } },
  { id: 'file.saveAll', title: 'File: Save All', key: '⌥⌘S', run: () => saveAll() },
  { id: 'file.new', title: 'File: New File…', run: () => startInline('file') },
  { id: 'folder.new', title: 'File: New Folder…', run: () => startInline('folder') },
  { id: 'file.reset', title: 'File: Reset File to Starter…', run: () => resetFile() },
  { id: 'autosave.toggle', title: 'File: Toggle Auto Save', run: () => setAutosave(!S.autosave), checked: () => S.autosave },
  { id: 'editor.close', title: 'View: Close Editor', run: () => S.active && closeTab(S.active) },
  { id: 'editor.format', title: 'Format Document', key: '⇧⌥F', run: ed('editor.action.formatDocument') },
  { id: 'edit.undo', title: 'Undo', key: '⌘Z', run: ed('undo'), hide: true },
  { id: 'edit.redo', title: 'Redo', key: '⇧⌘Z', run: ed('redo'), hide: true },
  { id: 'edit.find', title: 'Find', key: '⌘F', run: ed('actions.find'), hide: true },
  { id: 'edit.replace', title: 'Replace', key: '⌥⌘F', run: ed('editor.action.startFindReplaceAction'), hide: true },
  { id: 'edit.comment', title: 'Toggle Line Comment', key: '⌘/', run: ed('editor.action.commentLine') },
  { id: 'edit.gotoLine', title: 'Go to Line/Column…', key: '⌃G', run: ed('editor.action.gotoLine') },
  { id: 'wrap.toggle', title: 'View: Toggle Word Wrap', key: '⌥Z', run: () => { S.wrap = !S.wrap; store.set('wrap', S.wrap); monacoEditor.updateOptions({ wordWrap: S.wrap ? 'on' : 'off' }); } },
  { id: 'view.explorer', title: 'View: Show Explorer', key: '⇧⌘E', run: () => setView('explorer') },
  { id: 'view.testing', title: 'View: Show Testing', run: () => setView('testing') },
  { id: 'view.exercises', title: 'View: Show Exercises', run: () => setView('exercises') },
  { id: 'view.learn', title: 'View: Show Learn', run: () => setView('learn') },
  { id: 'learn.start', title: 'Learn: Start Learning', run: () => { setView('learn'); openLesson('start'); } },
  { id: 'learn.open', title: 'Learn: Open Lesson…', run: () => openQuick('lesson') },
  { id: 'learn.quiz', title: 'Learn: Random Quiz', run: () => { setView('learn'); openLesson('quiz'); } },
  { id: 'learn.cheatsheet', title: 'Learn: Cheat Sheet', run: () => openLesson('cheatsheet') },
  { id: 'learn.mistakes', title: 'Learn: Mistakes the Tests Catch', run: () => openLesson('mistakes') },
  { id: 'exercise.random', title: 'File: Open Random Exercise', run: () => openRandomExercise() },
  { id: 'view.problems', title: 'View: Show Problems', key: '⇧⌘M', run: () => showPanel('problems') },
  { id: 'view.output', title: 'View: Show Output', run: () => showPanel('output') },
  { id: 'view.ports', title: 'View: Show Ports', run: () => showPanel('ports') },
  { id: 'sidebar.toggle', title: 'View: Toggle Primary Side Bar', key: '⌘B', run: toggleSidebar },
  { id: 'panel.toggle', title: 'View: Toggle Panel', key: '⌘J', run: () => togglePanel() },
  { id: 'panel.clear', title: 'Clear', hide: true, run: () => { const w = $('.ptab.active')?.dataset.ptab; if (w === 'terminal') S.activeTerm?.term.clear(); else if (w === 'results') $('#results').innerHTML = ''; else if (w === 'output') $('#output').innerHTML = ''; } },
  { id: 'panel.max', title: 'View: Maximize Panel', hide: true, run: () => { const p = $('#panel'); const max = p.dataset.max === '1'; p.style.height = max ? (p.dataset.h || '260px') : ($('#right').clientHeight - 40) + 'px'; if (!max) p.dataset.h = p.style.height === '' ? '260px' : p.dataset.h || '260px'; p.dataset.max = max ? '0' : '1'; $('#max-icon').className = `codicon codicon-chevron-${max ? 'up' : 'down'}`; requestAnimationFrame(fitTerm); } },
  { id: 'terminal.toggle', title: 'View: Toggle Terminal', key: '⌃`', run: () => togglePanel('terminal') },
  { id: 'terminal.new', title: 'Terminal: Create New Terminal', key: '⌃⇧`', run: () => newTerminal() },
  { id: 'terminal.kill', title: 'Terminal: Kill the Active Terminal', run: () => killTerminal() },
  { id: 'terminal.clear', title: 'Terminal: Clear', run: () => S.activeTerm?.term.clear() },
  { id: 'explorer.refresh', title: 'File: Refresh Explorer', run: refreshTree },
  { id: 'explorer.collapse', title: 'Collapse Folders in Explorer', run: () => { S.expanded.clear(); renderTree(); rememberTabs(); } },
  { id: 'nav.back', title: 'Go Back', key: '⌃-', run: () => { const h = S.history; if (h.length > 1) { const cur = h.pop(); h.unshift(cur); activate(h[h.length - 1]); } } },
  { id: 'nav.fwd', title: 'Go Forward', key: '⌃⇧-', run: () => { const h = S.history; if (h.length > 1) activate(h[0]); } },
  { id: 'help.welcome', title: 'Help: Welcome', run: () => { S.active = null; renderTabs(); showWelcome(); } },
  { id: 'help.keys', title: 'Help: Keyboard Shortcuts', run: () => { S.active = null; renderTabs(); showWelcome(); } },
  { id: 'help.lab', title: 'Help: How the Lab Runs Your Work', run: () => { setView('explorer'); $('#lab-notes').hidden = false; $('#outline-header').classList.remove('collapsed'); $('#outline-header .codicon').className = 'codicon codicon-chevron-down'; } },
  { id: 'window.reload', title: 'Developer: Reload Window', run: async () => { await saveAll(true); location.reload(); } },
];
function runCmd(id) { const c = COMMANDS.find(x => x.id === id); if (c) c.run(); }
function setAutosave(on) {
  S.autosave = on; store.set('autosave', on);
  $('#sb-autosave').textContent = `Auto Save: ${on ? 'On' : 'Off'}`;
  if (on) saveAll(true);
}

const KEYS = {
  'cmd+shift+KeyP': 'palette', 'cmd+KeyP': 'quickopen', 'ctrl+KeyR': 'exercise.switch', 'cmd+KeyS': 'file.save', 'cmd+alt+KeyS': 'file.saveAll',
  'cmd+KeyB': 'sidebar.toggle', 'cmd+KeyJ': 'panel.toggle', 'ctrl+Backquote': 'terminal.toggle', 'ctrl+shift+Backquote': 'terminal.new',
  'cmd+Quote': 'tests.run', 'cmd+shift+Quote': 'tests.submit', 'cmd+shift+KeyE': 'view.explorer', 'cmd+shift+KeyM': 'view.problems',
  'alt+KeyZ': 'wrap.toggle', 'ctrl+Minus': 'nav.back', 'ctrl+shift+Minus': 'nav.fwd',
};
// Windows / Linux: Ctrl does what ⌘ does on a Mac, and the shortcut labels say Ctrl
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform);
const modKey = e => (IS_MAC ? e.metaKey : e.ctrlKey);
const keyLabel = s => (IS_MAC || !s ? s : s.replace(/⇧⌘/g, 'Ctrl+Shift+').replace(/⌥⌘/g, 'Ctrl+Alt+').replace(/⌘/g, 'Ctrl+').replace(/⌃⇧/g, 'Ctrl+Shift+').replace(/⌃/g, 'Ctrl+').replace(/⇧/g, 'Shift+').replace(/⌥/g, 'Alt+').replace(/↵/g, 'Enter').replace(/⌫/g, 'Backspace'));
function localizeKeys() {
  if (IS_MAC) return;
  for (const c of COMMANDS) c.key = keyLabel(c.key);
  for (const el of document.querySelectorAll('[title]')) el.title = keyLabel(el.title);
  for (const el of document.querySelectorAll('kbd')) el.textContent = keyLabel(el.textContent);
}
function keyFor(e) {
  const id = KEYS[keyName(e)];
  if (id || IS_MAC || !e.ctrlKey || e.metaKey) return id;
  return KEYS[keyName({ metaKey: true, ctrlKey: false, altKey: e.altKey, shiftKey: e.shiftKey, code: e.code })];
}
function keyName(e) { return [e.metaKey && 'cmd', e.ctrlKey && 'ctrl', e.altKey && 'alt', e.shiftKey && 'shift', e.code].filter(Boolean).join('+'); }

// ---------------------------------------------------------------- wiring
function bindUI() {
  window.addEventListener('keydown', e => {
    if (!$('#dialog').hidden) return;
    if (Qk) {
      if (e.key === 'Escape') { e.preventDefault(); closeQuick(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); Qk.idx = (Qk.idx + (e.key === 'ArrowDown' ? 1 : -1) + Qk.items.length) % Math.max(1, Qk.items.length); renderQuick(); $('#quick-list .qi.active')?.scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter') { e.preventDefault(); const it = modKey(e) && Qk.items[Qk.idx]; if (it && it.side) { closeQuick(); it.side(); } else pickQuick(Qk.idx); }
      return;
    }
    if (!$('#menu-layer').hidden && e.key === 'Escape') { hideMenu(); return; }
    const id = keyFor(e);
    if (id) { e.preventDefault(); e.stopPropagation(); runCmd(id); }
  }, true);
  window.addEventListener('beforeunload', e => { if ([...S.models.keys()].some(isDirty)) { e.preventDefault(); e.returnValue = ''; } });

  $('#quick-input').addEventListener('input', () => { Qk.idx = 0; renderQuick(); });
  $('#quick').addEventListener('mousedown', e => { if (e.target.id === 'quick') closeQuick(); });

  $$('.ab-item[data-view]').forEach(b => b.onclick = () => {
    const sb = $('#sidebar');
    if (b.classList.contains('active') && !sb.classList.contains('hidden-bar')) toggleSidebar(); else setView(b.dataset.view);
  });
  $('#ab-help').onclick = () => runCmd('help.keys');
  $('#ab-gear').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); showMenu(r.right + 4, r.top - 120, [cmdItem('palette', 'Command Palette…'), '-', { ...cmdItem('autosave.toggle', 'Auto Save'), checked: S.autosave }, { ...cmdItem('wrap.toggle', 'Word Wrap'), checked: S.wrap }, '-', cmdItem('help.keys', 'Keyboard Shortcuts'), cmdItem('window.reload', 'Reload Window')]); };
  $('#command-center').onclick = () => openQuick('exercise');
  $('#tb-run').onclick = () => runTests(false);
  $('#tb-submit').onclick = () => runTests(true);
  $('#tb-sidebar').onclick = toggleSidebar;
  $('#tb-panel').onclick = () => togglePanel();
  $('#nav-back').onclick = () => runCmd('nav.back');
  $('#nav-fwd').onclick = () => runCmd('nav.fwd');
  document.addEventListener('click', e => { const b = e.target.closest('[data-cmd]'); if (b && !b.closest('#welcome')) runCmd(b.dataset.cmd); });

  $$('.ptab').forEach(b => b.onclick = () => showPanel(b.dataset.ptab));
  $('#sb-problems').onclick = () => showPanel('problems');
  $('#sb-ports').onclick = () => showPanel('ports');
  $('#sb-mongo').onclick = () => showPanel('ports');
  $('#sb-tests').onclick = () => setView('testing');
  $('#sb-autosave').onclick = () => setAutosave(!S.autosave);
  $('#helper-search').oninput = e => { HELPER.q = e.target.value; renderHelper(); };
  $('#helper-scope').onclick = () => { HELPER.all = !HELPER.all; HELPER.group = null; syncHelperScope(); renderHelper(); };
  renderMode(); $('#sb-mode').onclick = () => setMode(guidedMode() ? 'exam' : 'guided');
  $('#sb-bell').onclick = () => notify('info', 'No new notifications.', { timeout: 2500 });
  $('#sb-lang').onclick = () => notify('info', 'The language follows the file name.', { timeout: 2500 });
  $('.sb-remote').onclick = () => openQuick('cmd');

  $('#outline-header').onclick = () => { const h = $('#outline-header'); const c = h.classList.toggle('collapsed'); $('#lab-notes').hidden = c; h.querySelector('.codicon').className = `codicon codicon-chevron-${c ? 'right' : 'down'}`; };
  $('#explorer-root').onclick = e => { if (e.target.closest('.pane-actions')) return; const t = $('#tree'); t.hidden = !t.hidden; $('#explorer-root > .codicon').className = `codicon codicon-chevron-${t.hidden ? 'right' : 'down'}`; };

  const tree = $('#tree');
  tree.addEventListener('click', e => {
    const r = e.target.closest('.row'); if (!r || !r.dataset.path) return;
    const p = r.dataset.path;
    S.selected = p;
    if (r.dataset.dir === '1') { if (p === 'node_modules') { notify('info', 'node_modules holds the packages <code>npm install</code> downloaded. You never edit it.', { timeout: 4000 }); markSelected(); return; } S.expanded.has(p) ? S.expanded.delete(p) : S.expanded.add(p); renderTree(); rememberTabs(); }
    else { markSelected(); if (e.altKey) openToSide(p); else openFile(p); }
  });
  tree.addEventListener('contextmenu', e => {
    e.preventDefault();
    const r = e.target.closest('.row'); const p = r?.dataset.path;
    if (p) { S.selected = p; markSelected(); }
    const isDir = r?.dataset.dir === '1';
    const given = p && S.q.given.includes(p);
    const hasStarter = p && !isDir && (S.q.editable.includes(p) || ['setup.sh', 'start.sh', 'test', '.env', 'Brief.md'].includes(p));
    showMenu(e.clientX, e.clientY, [
      ...(p && !isDir ? [{ label: 'Open', run: () => openFile(p) }, { label: 'Open to the Side', key: '⌥click', run: () => openToSide(p) }, ...(p.endsWith('.md') ? [{ label: 'Open as Text', run: () => openFile(p, { line: 1 }) }] : []), '-'] : []),
      { label: 'New File…', run: () => startInline('file', p || '') }, { label: 'New Folder…', run: () => startInline('folder', p || '') }, '-',
      { label: 'Open in Integrated Terminal', run: () => { const dir = !p ? '' : isDir ? p : p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : ''; newTerminal(dir ? `cd ${JSON.stringify(dir)}` : '', 'bash'); } },
      ...(p ? ['-', { label: 'Copy Path', run: () => navigator.clipboard.writeText(`${S.q.dir}/${p}`) }, { label: 'Copy Relative Path', run: () => navigator.clipboard.writeText(p) }, '-',
        { label: 'Rename…', key: '↵', disabled: given, run: () => startInline('rename', p) }, { label: 'Delete', key: '⌘⌫', disabled: given, run: () => deletePath(p) },
        ...(hasStarter ? ['-', { label: 'Reset to Starter…', run: () => resetFile(p) }] : [])] : []),
    ]);
  });
  tree.addEventListener('keydown', e => {
    if (e.target.matches('input.inline')) {
      if (e.key === 'Enter') { e.preventDefault(); commitInline(e.target.value); }
      else if (e.key === 'Escape') { e.preventDefault(); S.inline = null; renderTree(); }
      return;
    }
    if (!S.selected) return;
    const given = S.q.given.includes(S.selected);
    if (e.key === 'Enter' && !given) { e.preventDefault(); startInline('rename', S.selected); }
    else if ((e.key === 'Backspace' && modKey(e)) || e.key === 'Delete') { if (!given) { e.preventDefault(); deletePath(S.selected); } }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const rows = $$('#tree .row[data-path]'); const i = rows.findIndex(r => r.dataset.path === S.selected);
      const n = rows[Math.max(0, Math.min(rows.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (n) { S.selected = n.dataset.path; markSelected(); }
    } else if (e.key === ' ' ) { e.preventDefault(); const n = findNode(S.selected); if (n && !n.dir) openFile(n.path); }
  });
  tree.addEventListener('focusout', e => { if (e.target.matches('input.inline') && S.inline) commitInline(e.target.value); });

  // simple browser
  $('#br-reload').onclick = () => loadBrowser($('#br-url').value);
  $('#br-back').onclick = () => { try { $('#br-frame').contentWindow.history.back(); } catch {} };
  $('#br-fwd').onclick = () => { try { $('#br-frame').contentWindow.history.forward(); } catch {} };
  $('#br-ext').onclick = () => window.open($('#br-url').value, '_blank');
  $('#br-url').addEventListener('keydown', e => { if (e.key === 'Enter') { let u = e.target.value.trim(); if (!/^https?:/.test(u)) u = 'http://' + u; if (S.active?.kind === 'browser') S.active.url = u; loadBrowser(u); rememberTabs(); } });

  // sashes
  sash($('#sash-sidebar'), e => { const w = Math.max(170, Math.min(innerWidth * 0.5, e.clientX - 48)); $('#sidebar').style.width = w + 'px'; store.set('sidebarW', w); });
  sash($('#sash-panel'), e => { const r = $('#right').getBoundingClientRect(); const h = Math.max(80, Math.min(r.height - 80, r.bottom - e.clientY)); $('#panel').style.height = h + 'px'; store.set('panelH', h); });
  const sw = store.get('sidebarW', 0); if (sw) $('#sidebar').style.width = sw + 'px';
  const ph = store.get('panelH', 0); if (ph) $('#panel').style.height = ph + 'px';
  new ResizeObserver(() => fitTerm()).observe($('#term-host'));
  log('<span class="d">FSD Lab Practice started.</span>');
}
