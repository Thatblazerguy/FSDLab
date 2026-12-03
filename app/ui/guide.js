// Guided mode: the open exercise broken into small steps, each with what to do, why,
// a hint, a code shape, and a check that runs only that step's tests.
// Loaded after app.js and learn.js (shares their globals: S, $, esc, store, api, notify, ...).

const GUIDE = { running: null, open: null, results: {}, shown: {} };

function guidedMode() { return store.get('mode', 'guided') === 'guided'; }
function startView() { return guidedMode() && S.q && S.q.guide && S.q.guide.length ? 'guide' : 'explorer'; }
function guideDone() { return new Set((S.q && S.q.progress && S.q.progress.guide) || []); }

function setMode(m) {
  store.set('mode', m);
  renderMode();
  if (m === 'guided' && S.q) setView('guide');
  else if (m === 'exam' && !$('#view-guide').hidden) setView('explorer');
  notify('info', m === 'guided'
    ? '<b>Guided mode:</b> the exercise is split into small steps, each checked on its own. Run Tests and Submit still work as usual.'
    : '<b>Exam mode:</b> no steps, just the brief and the tests, like the real lab. The Guide is still in the side bar if you need it.');
}
function renderMode() {
  const el = $('#sb-mode'); if (!el) return;
  const g = guidedMode();
  el.innerHTML = `<i class="codicon codicon-${g ? 'mortar-board' : 'watch'}"></i> ${g ? 'Guided' : 'Exam'}`;
  el.title = g ? 'Guided mode: step-by-step help. Click for Exam mode.' : 'Exam mode: like the real lab. Click for Guided mode.';
}

function guideOpenStep() {
  const g = S.q.guide, done = guideDone();
  let i = GUIDE.open && GUIDE.open.q === S.q.id ? GUIDE.open.i : store.get('guideOpen.' + S.q.id, null);
  if (i === null || i === undefined || i >= g.length) { i = g.findIndex((_, k) => !done.has(k)); if (i < 0) i = -1; }
  return i;
}
function setOpenStep(i) { GUIDE.open = { q: S.q.id, i }; store.set('guideOpen.' + S.q.id, i); renderGuide(); }

function renderGuide() {
  const box = $('#guide-box'); if (!box) return;
  if (!S.q) { box.innerHTML = '<div class="g-empty">Open an exercise to see its steps.<br><br><button class="btn" data-g="switch">Open an exercise…</button></div>'; wireGuide(box); return; }
  const q = S.q, g = q.guide || [];
  if (!g.length) { box.innerHTML = '<div class="g-empty">This exercise has no guided steps.</div>'; return; }
  const done = guideDone(), open = guideOpenStep();
  const n = g.filter((_, i) => done.has(i)).length;
  let html = `<div class="g-head"><div class="g-title"><span class="code">${esc(q.code)}</span> ${esc(q.title)}</div>
    <div class="learn-progress"><div class="bar"><span style="width:${Math.round(100 * n / g.length)}%"></span></div><span>${n} of ${g.length} steps done</span></div>
    <div class="g-how">Build it piece by piece. Do one step in the editor, save, then <b>Check this step</b>. Each check runs only that step's tests.</div>
    <div class="g-links"><a data-g="brief">Open the brief</a> · <a data-g="main">Open ${q.kind === 'crud' ? 'server.js' : 'script.js'}</a></div></div>`;
  g.forEach((s, i) => {
    const isDone = done.has(i), isOpen = i === open;
    const icon = isDone ? '<i class="codicon codicon-pass-filled ok"></i>' : GUIDE.running === i ? '<i class="codicon codicon-loading spin run"></i>' : isOpen ? '<i class="codicon codicon-circle-large-filled run"></i>' : '<i class="codicon codicon-circle-large-outline pend"></i>';
    html += `<div class="g-step${isOpen ? ' open' : ''}${isDone ? ' done' : ''}" data-i="${i}">
      <div class="g-step-h" data-g="toggle" data-i="${i}">${icon}<span class="g-n">${i + 1}</span><span class="g-t">${esc(s.t)}</span><i class="codicon codicon-chevron-${isOpen ? 'down' : 'right'} g-chev"></i></div>`;
    if (isOpen) html += stepBody(s, i);
    html += '</div>';
  });
  if (n === g.length) html += `<div class="g-final"><b>Every step is done.</b> Now do what the lab does: run the visible tests, then Submit to run the hidden ones too.
    <div class="g-btns"><button class="btn" data-g="run"><i class="codicon codicon-run-all"></i> Run Tests</button><button class="btn primary" data-g="submit"><i class="codicon codicon-debug-alt"></i> Submit</button></div>
    <div class="g-how">To practise for the real test, switch to <a data-g="exam">Exam mode</a> and try the next exercise without the steps.</div></div>`;
  box.innerHTML = html;
  wireGuide(box);
}

function stepBody(s, i) {
  const lesson = s.learn && typeof LESSONS !== 'undefined' ? LESSONS.find(l => l.id === s.learn) : null;
  const shown = GUIDE.shown[S.q.id + ':' + i] || {};
  const res = GUIDE.results[S.q.id + ':' + i];
  let h = `<div class="g-body">
    <div class="g-sec"><div class="g-lbl">What to do</div>${s.do}</div>
    <div class="g-sec g-why"><div class="g-lbl">Why</div>${s.why}<div class="g-refs">${lesson ? `<a class="g-lesson" data-g="lesson" data-l="${lesson.id}"><i class="codicon codicon-mortar-board"></i> Lesson: ${esc(lesson.title)}</a>` : ''}<a class="g-lesson" data-g="syntax" data-l="${s.learn || ''}"><i class="codicon codicon-symbol-snippet"></i> Syntax for this step</a></div></div>`;
  if (shown.hint) h += `<div class="g-sec g-hint"><div class="g-lbl">Hint</div>${s.hint}</div>`;
  if (shown.shape && s.shape) h += `<div class="g-sec"><div class="g-lbl">Code shape <a class="g-copy" data-g="copy" data-i="${i}">Copy</a></div><pre class="g-code">${esc(s.shape)}</pre><div class="g-note">The shape only. Fill in the parts marked …</div></div>`;
  h += `<div class="g-btns">
    <button class="btn primary" data-g="check" data-i="${i}" ${GUIDE.running !== null ? 'disabled' : ''}><i class="codicon codicon-${GUIDE.running === i ? 'loading spin' : 'beaker'}"></i> ${GUIDE.running === i ? 'Checking…' : 'Check this step'}</button>
    ${shown.hint ? '' : `<button class="btn" data-g="hint" data-i="${i}"><i class="codicon codicon-lightbulb"></i> Hint</button>`}
    ${s.shape && !shown.shape ? `<button class="btn" data-g="shape" data-i="${i}"><i class="codicon codicon-symbol-structure"></i> Code shape</button>` : ''}
  </div>`;
  h += `<div class="g-checks"><div class="g-lbl">This step is checked by</div>` + s.checks.map(name => {
    const r = res && res.byName[name];
    const ic = r ? (r.pass ? '<i class="codicon codicon-pass ok"></i>' : '<i class="codicon codicon-error bad"></i>') : GUIDE.running === i ? '<i class="codicon codicon-loading spin run"></i>' : '<i class="codicon codicon-circle-large-outline pend"></i>';
    return `<div class="g-check">${ic}<span>${esc(name)}${r && !r.pass ? `<span class="g-msg">${esc(r.msg)}</span>${r.hint ? `<span class="g-tip">Hint: ${esc(r.hint)}</span>` : ''}` : ''}</span></div>`;
  }).join('') + '</div>';
  if (res && res.note) h += `<div class="g-note">${res.note}</div><div class="g-btns"><button class="btn" data-g="answer"><i class="codicon codicon-lightbulb"></i> Show the full answer</button></div>`;
  if (s.setup && GUIDE.running === i) h += '<div class="g-note">Running sh setup.sh first (npm install can take a minute the first time).</div>';
  return h + '</div>';
}

function wireGuide(box) {
  box.querySelectorAll('[data-g]').forEach(el => el.onclick = e => {
    e.stopPropagation();
    const i = Number(el.dataset.i), k = S.q ? S.q.id + ':' + i : '';
    switch (el.dataset.g) {
      case 'toggle': setOpenStep(guideOpenStep() === i ? -1 : i); break;
      case 'check': checkStep(i); break;
      case 'hint': (GUIDE.shown[k] = GUIDE.shown[k] || {}).hint = true; renderGuide(); break;
      case 'shape': (GUIDE.shown[k] = GUIDE.shown[k] || {}).shape = true; renderGuide(); break;
      case 'copy': navigator.clipboard.writeText(S.q.guide[i].shape).then(() => notify('info', 'Code shape copied. Paste it where it belongs and fill in the gaps.', { timeout: 3000 })); break;
      case 'lesson': openLesson(el.dataset.l); break;
      case 'syntax': openHelper(HELPER_FOR_LESSON[el.dataset.l] || null); break;
      case 'brief': runCmd('brief.open'); break;
      case 'main': runCmd('open.main'); break;
      case 'switch': runCmd('exercise.switch'); break;
      case 'run': runTests(false); break;
      case 'submit': runTests(true); break;
      case 'exam': setMode('exam'); break;
      case 'answer': openAnswer(); break;
    }
  });
}

async function checkStep(i) {
  if (!S.q) return;
  if (GUIDE.running !== null || S.tests.running) return notify('info', 'A check is already running.');
  await saveAll(true);
  const q = S.q, s = q.guide[i], key = q.id + ':' + i;
  GUIDE.running = i; GUIDE.results[key] = { byName: {} };
  renderGuide();
  out('#results', `<span class="b">${esc(q.code)} step ${i + 1}: ${esc(s.t)}</span> <span class="d">· ${new Date().toLocaleTimeString()}</span>\n`);
  const ws = new WebSocket(`ws://${location.host}/ws/test?q=${q.id}&step=${i}`);
  let passed = null;
  ws.onmessage = e => {
    const ev = JSON.parse(e.data);
    if (ev.type === 'setup') out('#results', '<span class="c">$ sh setup.sh</span>\n');
    else if (ev.type === 'setup-log') out('#results', `<span class="d">${esc(ev.text.replace(/\x1b\[[0-9;]*m/g, ''))}</span>`);
    else if (ev.type === 'result') {
      GUIDE.results[key].byName[ev.name] = ev;
      out('#results', `  ${ev.pass ? '<span class="g">✓ PASS</span>' : '<span class="r">✗ FAIL</span>'}  ${esc(ev.name)}\n` + (ev.pass ? '' : `          ${esc(ev.msg)}\n` + (ev.hint ? `          <span class="y">Hint: ${esc(ev.hint)}</span>\n` : '') + (ev.logs && ev.logs.length ? `          <span class="d">${q.kind === 'crud' ? 'server output' : 'console'}: ${esc([].concat(ev.logs).slice(-4).join(' | ')).slice(0, 400)}</span>\n` : '')));
      if (S.q === q) renderGuide();
    } else if (ev.type === 'done') {
      passed = ev.passed === ev.total;
      out('#results', `\n${passed ? '<span class="g">Step passed.</span>' : `<span class="r">${ev.passed} of ${ev.total} checks passed.</span>`}\n\n`);
    } else if (ev.type === 'progress') {
      q.progress = ev.progress;
      const x = S.qs.find(z => z.id === q.id); if (x) x.progress = ev.progress;
      renderExercises();
    } else if (ev.type === 'error') { out('#results', `<span class="r">${esc(ev.text)}</span>\n`); notify('err', esc(ev.text)); }
  };
  ws.onclose = () => {
    GUIDE.running = null;
    if (S.q !== q) return;
    if (passed) {
      const next = q.guide.findIndex((_, k) => k > i && !guideDone().has(k));
      const first = q.guide.findIndex((_, k) => !guideDone().has(k));
      const to = next >= 0 ? next : first;
      notify('ok', to >= 0 ? `<b>Step ${i + 1} done.</b> On to step ${to + 1}: ${esc(q.guide[to].t)}.` : '<b>All steps done.</b> Now Run Tests, then Submit.', { timeout: 4000 });
      setOpenStep(to);
    } else {
      if (passed === false) GUIDE.results[key].note = 'Fix the first failing check above, save, and check again. The full output is in TEST RESULTS.';
      renderGuide();
    }
  };
}

// command palette and menu entries
COMMANDS.push(
  { id: 'view.guide', title: 'View: Show Guide (step by step)', run: () => setView('guide') },
  { id: 'guide.check', title: 'Guide: Check Current Step', run: () => { if (!S.q) return; const i = guideOpenStep(); if (i >= 0) { setView('guide'); checkStep(i); } else notify('info', 'Open a step in the Guide first.'); } },
  { id: 'mode.guided', title: 'Mode: Guided (step by step)', run: () => setMode('guided'), checked: () => guidedMode() },
  { id: 'mode.exam', title: 'Mode: Exam (like the real lab)', run: () => setMode('exam'), checked: () => !guidedMode() },
);
