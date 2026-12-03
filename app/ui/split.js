// Split editor: a second editor group on the right, like VS Code's "Split Editor Right".
// It shows files (and the Brief preview) with its own tabs. Both groups share the same file
// models, so typing in one shows in the other at once, and ⌘S saves the file you are typing in.
// Open it with ⌘\, the split button at the top right of the tabs, "Open to the Side" on a tab
// or in the Explorer, ⌥-click on a file, or ⌘↵ in Go to File (⌘P).
// ⌘1 / ⌘2 move the focus between the two groups. Loaded after app.js.

const SPLIT = { tabs: [], active: null, focus: 'main', editor: null };

function setupSplit() {
  // wrap the main editor part so the two groups sit side by side
  const main = $('#editor-part');
  const row = document.createElement('div'); row.id = 'editors';
  main.parentNode.insertBefore(row, main);
  row.append(main);
  // split button next to the main tabs
  const bar = document.createElement('div'); bar.className = 'tabbar';
  main.insertBefore(bar, $('#tabs')); bar.append($('#tabs'));
  bar.insertAdjacentHTML('beforeend', '<div class="tab-actions"><button class="icon-btn" id="split-btn" title="Split Editor Right (⌘\\)"><i class="codicon codicon-split-horizontal"></i></button></div>');
  row.insertAdjacentHTML('beforeend', `<div class="sash vertical" id="sash-split" hidden></div>
    <div id="split-part" hidden>
      <div class="tabbar"><div id="split-tabs"></div><div class="tab-actions"><button class="icon-btn" id="split-close" title="Close Split Editor"><i class="codicon codicon-close"></i></button></div></div>
      <div id="split-crumbs"></div>
      <div class="split-stack"><div id="split-monaco" class="pane"></div><div id="split-preview" class="pane md" hidden></div></div>
    </div>`);
  $('#split-btn').onclick = () => splitRight();
  $('#split-close').onclick = () => closeSplit();
  const w = store.get('splitW', null); if (w) $('#split-part').style.width = w + 'px';
  sash($('#sash-split'), e => {
    const r = $('#editors').getBoundingClientRect();
    const w = Math.max(220, Math.min(r.width - 220, r.right - e.clientX));
    $('#split-part').style.width = w + 'px'; store.set('splitW', w);
  });

  SPLIT.editor = monaco.editor.create($('#split-monaco'), { ...S.edOpts, model: null, minimap: { enabled: false } });
  const ed = SPLIT.editor;
  ed.onDidFocusEditorText(() => setGroupFocus('split'));
  monacoEditor.onDidFocusEditorText(() => setGroupFocus('main'));
  $('#split-part').addEventListener('mousedown', () => setGroupFocus('split'), true);
  $('#editor-part').addEventListener('mousedown', () => setGroupFocus('main'), true);
  ed.onDidChangeCursorPosition(e => { if (SPLIT.focus === 'split') $('#sb-pos').textContent = `Ln ${e.position.lineNumber}, Col ${e.position.column}`; });
  // the model was thrown away (e.g. "Don't Save" in the other group): load the file again
  ed.onDidChangeModel(e => { if (!e.newModelUrl && SPLIT.active?.kind === 'file' && !SPLIT.switching) setTimeout(() => SPLIT.active && splitActivate(SPLIT.active), 0); });
}

function splitOpen() { return !$('#split-part').hidden; }
function setGroupFocus(g) {
  if (g === 'split' && !splitOpen()) g = 'main';
  SPLIT.focus = g;
  $('#editor-part').classList.toggle('group-inactive', g === 'split' && splitOpen());
  $('#split-part').classList.toggle('group-inactive', g === 'main');
  if (g === 'split' && SPLIT.active?.kind === 'file') {
    const m = S.models.get(SPLIT.active.path);
    if (m) $('#sb-lang').textContent = LANG_NAME[m.model.getLanguageId()] || m.model.getLanguageId();
    const pos = SPLIT.editor.getPosition(); if (pos) $('#sb-pos').textContent = `Ln ${pos.lineNumber}, Col ${pos.column}`;
  } else if (g === 'main' && S.active?.kind === 'file') {
    const m = S.models.get(S.active.path);
    if (m) $('#sb-lang').textContent = LANG_NAME[m.model.getLanguageId()] || m.model.getLanguageId();
    const pos = monacoEditor.getPosition(); if (pos) $('#sb-pos').textContent = `Ln ${pos.lineNumber}, Col ${pos.column}`;
  }
}
// the tab and editor you are working in (used by ⌘S, undo, find, snippets …)
function focusedTab() { return SPLIT.focus === 'split' && splitOpen() && SPLIT.active ? SPLIT.active : S.active; }
function focusedEditor() {
  if (SPLIT.focus === 'split' && splitOpen()) return SPLIT.active?.kind === 'file' ? SPLIT.editor : null;
  return S.active?.kind === 'file' ? monacoEditor : null;
}

function showSplit(on) {
  $('#split-part').hidden = !on; $('#sash-split').hidden = !on;
  $('#split-btn').closest('.tab-actions').classList.toggle('split-on', on);
  if (!on) setGroupFocus('main');
}

// ⌘\ : open what you are looking at (or the main file) in the right-hand group
async function splitRight() {
  if (!S.q) return notify('info', 'Open an exercise first.');
  const t = focusedTab();
  if (t && (t.kind === 'file' || t.kind === 'preview')) return openToSide(t.path, t.kind);
  return openToSide(S.q.editable[0], 'file');
}

async function openToSide(p, kind = 'file') {
  if (!S.q || !p) return;
  if (p === 'Brief.md' && kind === 'file' && !S.models.has(p)) kind = 'preview';
  if (kind === 'file') await ensureModel(p);
  const key = kind + ':' + p;
  let t = SPLIT.tabs.find(x => x.key === key);
  if (!t) {
    t = { key, kind, path: p, title: (kind === 'preview' ? 'Preview ' : '') + p.split('/').pop(), readOnly: kind === 'file' && S.models.get(p).readOnly };
    const i = SPLIT.active ? SPLIT.tabs.indexOf(SPLIT.active) + 1 : SPLIT.tabs.length;
    SPLIT.tabs.splice(i, 0, t);
  }
  showSplit(true);
  await splitActivate(t);
  setGroupFocus('split');
  return t;
}

async function splitActivate(t) {
  if (SPLIT.active && SPLIT.active.kind === 'file' && SPLIT.active !== t && SPLIT.editor.getModel()) SPLIT.active.vs = SPLIT.editor.saveViewState();
  SPLIT.active = t;
  $('#split-monaco').hidden = t.kind !== 'file';
  $('#split-preview').hidden = t.kind !== 'preview';
  if (t.kind === 'file') {
    const m = await ensureModel(t.path);
    SPLIT.switching = true;
    SPLIT.editor.setModel(m.model);
    SPLIT.switching = false;
    SPLIT.editor.updateOptions({ readOnly: !!m.readOnly, readOnlyMessage: { value: `**${t.path}** is given by the lab: use it as it is.` } });
    if (t.vs) SPLIT.editor.restoreViewState(t.vs);
    SPLIT.editor.focus();
  } else {
    SPLIT.switching = true; SPLIT.editor.setModel(null); SPLIT.switching = false;
    let md;
    if (S.models.has(t.path)) md = S.models.get(t.path).model.getValue();
    else try { md = (await api('GET', `/api/q/${S.q.id}/file?path=${encodeURIComponent(t.path)}`)).text; } catch { md = (await api('GET', `/api/q/${S.q.id}/brief`)).md; }
    const pv = $('#split-preview');
    pv.innerHTML = renderMarkdown(md); pv.scrollTop = t.scroll || 0;
    pv.onscroll = () => { t.scroll = pv.scrollTop; };
  }
  renderSplitTabs(); rememberSplit();
}

function renderSplitTabs() {
  const box = $('#split-tabs'); box.innerHTML = '';
  for (const t of SPLIT.tabs) {
    const el = document.createElement('div');
    el.className = 'tab' + (t === SPLIT.active ? ' active' : '') + (t.kind === 'file' && isDirty(t.path) ? ' dirty' : '');
    const icon = t.kind === 'preview' ? '<span class="ficon fi-md"><i class="codicon codicon-open-preview"></i></span>' : fileIcon(t.path.split('/').pop());
    el.innerHTML = `${icon}<span class="tlabel">${esc(t.title)}</span>${t.readOnly ? '<i class="codicon codicon-lock lock" title="Read-only"></i>' : ''}<span class="tclose" title="Close"><i class="codicon codicon-close"></i><i class="codicon codicon-circle-filled dot"></i></span>`;
    el.title = `${S.q.folder}/${t.path}`;
    el.onmousedown = e => { if (e.button === 1) { e.preventDefault(); splitCloseTab(t); } };
    el.onclick = e => { if (e.target.closest('.tclose')) splitCloseTab(t); else splitActivate(t); };
    el.oncontextmenu = e => { e.preventDefault(); showMenu(e.clientX, e.clientY, [
      { label: 'Close', run: () => splitCloseTab(t) }, { label: 'Close Others', run: () => SPLIT.tabs.filter(x => x !== t).forEach(x => splitCloseTab(x)) }, { label: 'Close All', run: () => closeSplit() }, '-',
      { label: 'Move to the Left Group', run: async () => { await (t.kind === 'preview' ? openPreview(t.path) : openFile(t.path)); splitCloseTab(t, true); } },
      { label: 'Reveal in Explorer View', run: () => reveal(t.path) }, { label: 'Copy Path', run: () => navigator.clipboard.writeText(`${S.q.dir}/${t.path}`) },
    ]); };
    t.el = el; box.append(el);
  }
  if (SPLIT.active?.el) SPLIT.active.el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const t = SPLIT.active, c = $('#split-crumbs');
  if (!t || !S.q) { c.innerHTML = ''; return; }
  const parts = t.path.split('/');
  c.innerHTML = [esc(S.q.folder), ...parts.map((p, i) => (i === parts.length - 1 ? fileIcon(p) : '') + esc(p))].join('<i class="codicon codicon-chevron-right"></i>')
    + (t.readOnly ? '<span class="ro"><i class="codicon codicon-lock"></i>read-only</span>' : '');
}

async function splitCloseTab(t, force) {
  // the file stays open in the left group? then the changes are still there: no need to ask
  if (!force && t.kind === 'file' && isDirty(t.path) && !S.tabs.some(x => x.kind === 'file' && x.path === t.path)) {
    const r = await ask(`Do you want to save the changes you made to ${t.title}?`, 'Your changes will be lost if you don\'t save them.', ['Save', 'Don\'t Save', 'Cancel'], 'warning');
    if (r === 2) return;
    if (r === 0) await save(t.path);
    else { SPLIT.switching = true; SPLIT.editor.setModel(null); SPLIT.switching = false; const m = S.models.get(t.path); m.model.dispose(); S.models.delete(t.path); }
  }
  const i = SPLIT.tabs.indexOf(t); if (i < 0) return;
  SPLIT.tabs.splice(i, 1);
  if (SPLIT.active === t) {
    SPLIT.active = null;
    const next = SPLIT.tabs[Math.min(i, SPLIT.tabs.length - 1)];
    if (next) await splitActivate(next);
    else { closeSplit(true); return; }
  } else renderSplitTabs();
  rememberSplit();
}

// close the whole right-hand group (the files stay open in the left group if they are there)
function closeSplit(quiet) {
  if (SPLIT.editor) { SPLIT.switching = true; SPLIT.editor.setModel(null); SPLIT.switching = false; }
  SPLIT.tabs = []; SPLIT.active = null;
  if ($('#split-tabs')) { renderSplitTabs(); showSplit(false); }
  if (!quiet) rememberSplit();
  if (S.active?.kind === 'file') monacoEditor.focus();
}
// a file was renamed or deleted
function splitClosePath(p) { for (const t of SPLIT.tabs.filter(t => t.path === p || t.path.startsWith(p + '/'))) splitCloseTab(t, true); }

function rememberSplit() { if (S.q) store.set('split.' + S.q.id, { list: SPLIT.tabs.map(t => t.key), active: SPLIT.active?.key }); }
async function restoreSplit() {
  const saved = store.get('split.' + S.q.id, null);
  if (!saved || !saved.list.length) return;
  for (const key of saved.list) {
    const [kind, ...rest] = key.split(':'); const p = rest.join(':');
    try {
      if (kind === 'file') await ensureModel(p);
      SPLIT.tabs.push({ key, kind, path: p, title: (kind === 'preview' ? 'Preview ' : '') + p.split('/').pop(), readOnly: kind === 'file' && S.models.get(p).readOnly });
    } catch {}
  }
  if (!SPLIT.tabs.length) return;
  showSplit(true);
  await splitActivate(SPLIT.tabs.find(t => t.key === saved.active) || SPLIT.tabs[0]);
  setGroupFocus('main');
  if (S.active?.kind === 'file') monacoEditor.focus();
}

function focusGroup(g) {
  if (g === 'split') { if (!splitOpen()) return splitRight(); setGroupFocus('split'); if (SPLIT.active?.kind === 'file') SPLIT.editor.focus(); }
  else { setGroupFocus('main'); if (S.active?.kind === 'file') monacoEditor.focus(); }
}

// setupSplit() runs from setupMonaco() in app.js, once Monaco has loaded
COMMANDS.push(
  { id: 'split.right', title: 'View: Split Editor Right', key: '⌘\\', run: () => splitRight() },
  { id: 'split.close', title: 'View: Close Split Editor', run: () => closeSplit() },
  { id: 'split.focus1', title: 'View: Focus Left Editor Group', key: '⌘1', run: () => focusGroup('main') },
  { id: 'split.focus2', title: 'View: Focus Right Editor Group', key: '⌘2', run: () => focusGroup('split') },
  { id: 'split.brief', title: 'View: Open Brief to the Side', run: () => openToSide('Brief.md', 'preview') },
);
Object.assign(KEYS, { 'cmd+Backslash': 'split.right', 'cmd+Digit1': 'split.focus1', 'cmd+Digit2': 'split.focus2' });
