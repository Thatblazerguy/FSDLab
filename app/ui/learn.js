/* Learn view: lessons (ui/learn/*.md), runnable examples, quizzes, a random quiz and the
   checklist of mistakes the tests catch. Uses the helpers in app.js ($, esc, store, S, openExercise…). */
'use strict';

const LESSONS = [
  { id: 'start', group: 'START HERE', title: 'How to learn with this app', mins: 3, icon: 'compass' },
  { id: 'inputs', group: 'CLOSURES', title: 'Reading what the user typed', mins: 8 },
  { id: 'dom', group: 'CLOSURES', title: 'The page: elements and clicks', mins: 6 },
  { id: 'closures', group: 'CLOSURES', title: 'Closures from zero', mins: 10 },
  { id: 'closure-patterns', group: 'CLOSURES', title: 'The closure patterns of the lab', mins: 10 },
  { id: 'express', group: 'FORM + CRUD', title: 'Express in one sitting', mins: 10 },
  { id: 'forms', group: 'FORM + CRUD', title: 'HTML forms to your server', mins: 6 },
  { id: 'mongo', group: 'FORM + CRUD', title: 'MongoDB with the official driver', mins: 12 },
  { id: 'status', group: 'FORM + CRUD', title: 'Status codes and checks', mins: 6 },
  { id: 'lab', group: 'BEFORE THE TEST', title: 'How the lab runs your work', mins: 6 },
  { id: 'syntax', group: 'BEFORE THE TEST', title: 'Syntax reference', icon: 'symbol-keyword', noDone: true },
  { id: 'cheatsheet', group: 'BEFORE THE TEST', title: 'Cheat sheet', icon: 'book', noDone: true },
  { id: 'mistakes', group: 'BEFORE THE TEST', title: 'Mistakes the tests catch', icon: 'warning', noDone: true },
  { id: 'drills', group: 'PRACTICE', title: 'Syntax drills (fill the gap)', icon: 'edit', noDone: true },
  { id: 'quiz', group: 'PRACTICE', title: 'Random quiz (5 questions)', icon: 'question', noDone: true },
  { id: 'random', group: 'PRACTICE', title: 'Random exercise', icon: 'arrow-swap', action: true },
];
const lessonById = id => LESSONS.find(l => l.id === id);
const LEARN = { src: {}, done: new Set(store.get('learn.done', [])), quizBest: store.get('learn.quizBest', 0) };

// ---------------------------------------------------------------- lesson files
async function lessonSource(id) {
  if (!LEARN.src[id]) {
    const r = await fetch(`/learn/${id}.md`);
    if (!r.ok) throw new Error('Lesson not found: ' + id);
    LEARN.src[id] = await r.text();
  }
  return LEARN.src[id];
}

// Quizzes are written in the lesson as
//   :::quiz
//   ? question            (one or more questions)
//   - wrong option
//   + right option
//   > why
//   :::
function parseLesson(md, lessonId) {
  const quiz = [];
  const body = md.replace(/^:::quiz\n([\s\S]*?)\n:::\s*$/gm, (m, block) => {
    let q = null;
    for (const line of block.split('\n')) {
      if (line.startsWith('? ')) { q = { q: line.slice(2), options: [], why: '', lesson: lessonId }; quiz.push(q); }
      else if (!q) continue;
      else if (line.startsWith('- ') || line.startsWith('+ ')) q.options.push({ text: line.slice(2), right: line[0] === '+' });
      else if (line.startsWith('> ')) q.why += (q.why ? ' ' : '') + line.slice(2);
    }
    return '';
  });
  return { body, quiz };
}

const inlineMd = s => renderMarkdown(s).replace(/^<p>|<\/p>$/g, '');
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------------------------------------------------------------- sidebar
function renderLearnList() {
  const box = $('#learn-list'); if (!box) return;
  const active = S.active?.kind === 'learn' ? S.active.lesson : null;
  const real = LESSONS.filter(l => !l.noDone && !l.action);
  const doneN = real.filter(l => LEARN.done.has(l.id)).length;
  let html = `<div class="learn-progress"><div class="bar"><span style="width:${Math.round(100 * doneN / real.length)}%"></span></div><span>${doneN} of ${real.length} lessons done</span></div>`;
  let group = '';
  for (const l of LESSONS) {
    if (l.group !== group) { group = l.group; html += `<div class="ex-group">${group}</div>`; }
    const icon = l.icon ? `<i class="codicon codicon-${l.icon} pend"></i>`
      : LEARN.done.has(l.id) ? '<i class="codicon codicon-pass-filled ok" title="Done"></i>' : '<i class="codicon codicon-circle-large-outline pend" title="Not done yet"></i>';
    const meta = l.mins ? `<span class="mins">${l.mins} min</span>` : l.id === 'quiz' && LEARN.quizBest ? `<span class="mins">best ${LEARN.quizBest}/5</span>` : '';
    html += `<div class="ex lesson${active === l.id ? ' current' : ''}" data-lesson="${l.id}">${icon}<span class="t" title="${esc(l.title)}">${esc(l.title)}</span>${meta}</div>`;
  }
  box.innerHTML = html;
  box.querySelectorAll('[data-lesson]').forEach(x => x.onclick = () => openLesson(x.dataset.lesson));
}

// ---------------------------------------------------------------- open / render
function openLesson(id, { activate: act = true } = {}) {
  const l = lessonById(id); if (!l) return;
  if (l.action) return openRandomExercise();
  addTab({ key: 'learn:' + id, kind: 'learn', lesson: id, title: l.title }, act);
}

async function renderLesson(t) {
  const pane = $('#learn');
  const id = t.lesson;
  pane.onscroll = null;
  try {
    if (id === 'quiz') await renderRandomQuiz(pane, t);
    else if (id === 'mistakes') await renderMistakes(pane);
    else if (id === 'drills') renderDrills(pane);
    else if (id === 'answer') await renderAnswerPage(pane);
    else {
      const { body, quiz } = parseLesson(await lessonSource(id), id);
      const l = lessonById(id);
      const i = LESSONS.findIndex(x => x.id === id);
      const next = LESSONS.slice(i + 1).find(x => !x.action && !['quiz', 'mistakes', 'drills'].includes(x.id));
      const practise = S.qs.filter(q => (q.learn || []).includes(id));
      pane.innerHTML = `<div class="lesson-head"><span class="crumb"><i class="codicon codicon-mortar-board"></i> Learn · ${esc(l.group.toLowerCase())}</span>${l.mins ? `<span class="crumb">${l.mins} min read</span>` : ''}</div>
        ${renderMarkdown(body)}
        ${quiz.length ? `<h2>Check yourself</h2><div class="quiz" id="lesson-quiz"></div>` : ''}
        ${practise.length ? `<h2>Practise with</h2><div class="practise">${practise.map(q => `<div class="wlink" data-open="${q.id}"><i class="codicon codicon-${q.progress?.submitted ? 'pass-filled ok' : 'beaker'}"></i>${esc(q.code)} · ${esc(q.title)}</div>`).join('')}</div>` : ''}
        <div class="lesson-foot">
          ${l.noDone ? '' : `<button class="btn ${LEARN.done.has(id) ? 'secondary' : 'primary'}" data-done><i class="codicon codicon-${LEARN.done.has(id) ? 'pass-filled' : 'check'}"></i>${LEARN.done.has(id) ? 'Done' : 'Mark as done'}</button>`}
          ${next ? `<button class="btn secondary" data-next="${next.id}">Next: ${esc(next.title)}<i class="codicon codicon-arrow-right"></i></button>` : ''}
        </div>`;
      wireRunnable(pane);
      if (quiz.length) renderQuiz($('#lesson-quiz'), quiz);
      pane.querySelector('[data-done]')?.addEventListener('click', () => { LEARN.done.has(id) ? LEARN.done.delete(id) : LEARN.done.add(id); store.set('learn.done', [...LEARN.done]); renderLesson(t); renderLearnList(); });
    }
  } catch (e) {
    pane.innerHTML = `<p class="bad">Could not load this lesson: ${esc(e.message)}</p>`;
  }
  pane.querySelectorAll('[data-open]').forEach(x => x.onclick = () => openExercise(x.dataset.open));
  pane.querySelectorAll('[data-next]').forEach(x => x.onclick = () => openLesson(x.dataset.next));
  pane.querySelectorAll('[data-lesson-link]').forEach(x => x.onclick = () => openLesson(x.dataset.lessonLink));
  pane.scrollTop = t.scroll || 0;
  pane.onscroll = () => { t.scroll = pane.scrollTop; };
  renderLearnList();
}

// ---------------------------------------------------------------- runnable examples
function wireRunnable(root) {
  root.querySelectorAll('pre > code[data-lang="js run"]').forEach(code => {
    const pre = code.parentElement;
    const original = code.textContent;
    code.setAttribute('contenteditable', 'plaintext-only');
    code.spellcheck = false;
    code.title = 'You can edit this code, then click Run';
    const wrap = document.createElement('div'); wrap.className = 'runnable';
    pre.replaceWith(wrap);
    const bar = document.createElement('div'); bar.className = 'run-bar';
    bar.innerHTML = '<span class="lang">JavaScript · editable</span><button class="btn small" data-reset title="Put the original code back"><i class="codicon codicon-discard"></i>Reset</button><button class="btn small primary" data-run><i class="codicon codicon-play"></i>Run</button>';
    const outEl = document.createElement('pre'); outEl.className = 'run-out'; outEl.hidden = true;
    wrap.append(bar, pre, outEl);
    bar.querySelector('[data-run]').onclick = () => runSnippet(code.textContent, outEl);
    bar.querySelector('[data-reset]').onclick = () => { code.textContent = original; outEl.hidden = true; };
    code.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); runSnippet(code.textContent, outEl); }
      else if (e.key === 'Tab') { e.preventDefault(); document.execCommand('insertText', false, '  '); }
      e.stopPropagation();   // keep the workbench shortcuts out of the editable code
    });
  });
}

// Runs lesson code in a Web Worker: no access to the app, and stopped after 2 seconds.
const WORKER_SRC = `
const fmt = v => typeof v === 'string' ? v : typeof v === 'number' || typeof v === 'boolean' || v === undefined || v === null ? String(v)
  : typeof v === 'function' ? '[Function' + (v.name ? ': ' + v.name : '') + ']'
  : (() => { try { return JSON.stringify(v, (k, x) => x === undefined ? '__undef__' : typeof x === 'function' ? '__fn__' : x).replace(/"__undef__"/g, 'undefined').replace(/"__fn__"/g, '[Function]'); } catch (e) { return String(v); } })();
const say = t => (...a) => postMessage({ t, s: a.map(fmt).join(' ') });
const console = { log: say('log'), info: say('log'), warn: say('log'), error: say('err'), table: say('log') };
const report = err => postMessage({ t: 'err', s: (err && err.name ? err.name + ': ' + err.message : String(err)) });
// wait for timers (and the awaits after them) before saying "done", so async examples finish
const realTimeout = self.setTimeout.bind(self);
let pending = 0, ran = false;
const check = () => realTimeout(() => { if (ran && pending === 0) postMessage({ t: 'done' }); }, 0);
self.setTimeout = (f, ms, ...a) => { pending++; return realTimeout(() => { pending--; try { f(...a); } catch (err) { report(err); } check(); }, ms); };
self.onunhandledrejection = e => { e.preventDefault(); report(e.reason); };
onmessage = e => {
  try { new Function('console', e.data)(console); } catch (err) { report(err); }
  ran = true; check();
};`;
let workerUrl = null;
function runSnippet(code, outEl) {
  workerUrl = workerUrl || URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
  const w = new Worker(workerUrl);
  outEl.hidden = false; outEl.innerHTML = '';
  let any = false;
  const add = (cls, s) => { any = true; const d = document.createElement('div'); d.className = cls; d.textContent = s; outEl.append(d); };
  const stop = setTimeout(() => { w.terminate(); add('err', 'Stopped: still running after 2 seconds. Is there a loop that never ends?'); }, 2000);
  w.onmessage = e => {
    if (e.data.t === 'done') { clearTimeout(stop); w.terminate(); if (!any) add('dim', '(nothing printed: add console.log(...) to see a value)'); }
    else add(e.data.t === 'err' ? 'err' : 'log', e.data.s);
  };
  w.onerror = e => { e.preventDefault(); clearTimeout(stop); w.terminate(); add('err', e.message || 'SyntaxError'); };
  w.postMessage(code);
}

// ---------------------------------------------------------------- quizzes
function renderQuiz(box, questions, { onFinish } = {}) {
  let answered = 0, right = 0;
  box.innerHTML = questions.map((q, i) => {
    const opts = shuffle(q.options.map((o, k) => ({ ...o, k })));
    return `<div class="qcard" data-q="${i}">
      <div class="qtext"><span class="qn">${i + 1}</span>${inlineMd(q.q)}</div>
      <div class="qopts">${opts.map(o => `<button class="qopt" data-right="${o.right ? 1 : 0}">${inlineMd(o.text)}</button>`).join('')}</div>
      <div class="qwhy" hidden></div>
      ${q.lesson && onFinish ? `<div class="qfrom">From: <a data-lesson-link="${q.lesson}">${esc(lessonById(q.lesson)?.title || q.lesson)}</a></div>` : ''}
    </div>`;
  }).join('') + '<div class="qscore" hidden></div>';
  box.querySelectorAll('.qcard').forEach((card, i) => {
    card.querySelectorAll('.qopt').forEach(btn => btn.onclick = () => {
      if (card.classList.contains('answered')) return;
      card.classList.add('answered');
      const ok = btn.dataset.right === '1';
      btn.classList.add(ok ? 'right' : 'wrong');
      card.querySelector('.qopt[data-right="1"]').classList.add('right');
      const why = card.querySelector('.qwhy');
      why.hidden = false;
      why.innerHTML = `<b class="${ok ? 'ok' : 'bad'}">${ok ? 'Right.' : 'Not quite.'}</b> ${inlineMd(questions[i].why || '')}`;
      answered++; if (ok) right++;
      if (answered === questions.length) {
        const s = box.querySelector('.qscore'); s.hidden = false;
        s.innerHTML = `<b>${right} / ${questions.length}</b> ${right === questions.length ? 'All right. Well done.' : right >= questions.length / 2 ? 'Good. Re-read the ones you missed.' : 'Read the lesson once more, then try again.'}`;
        if (onFinish) onFinish(right, s);
      }
    });
  });
  box.querySelectorAll('[data-lesson-link]').forEach(x => x.onclick = () => openLesson(x.dataset.lessonLink));
}

async function renderRandomQuiz(pane, t) {
  const ids = LESSONS.filter(l => !l.action && !['quiz', 'mistakes', 'drills'].includes(l.id)).map(l => l.id);
  const all = [];
  for (const id of ids) { try { all.push(...parseLesson(await lessonSource(id), id).quiz); } catch {} }
  const pick = shuffle(all).slice(0, 5);
  pane.innerHTML = `<div class="lesson-head"><span class="crumb"><i class="codicon codicon-mortar-board"></i> Learn · practice</span><span class="crumb">${all.length} questions in the pool</span></div>
    <h1>Random quiz</h1>
    <p>Five questions picked at random from every lesson. Each question says which lesson it comes from, so you know what to re-read.${LEARN.quizBest ? ` Your best so far: <b>${LEARN.quizBest} / 5</b>.` : ''}</p>
    <div class="quiz" id="random-quiz"></div>
    <div class="lesson-foot"><button class="btn primary" data-again><i class="codicon codicon-debug-restart"></i>New random quiz</button></div>`;
  renderQuiz($('#random-quiz'), pick, { onFinish: right => { if (right > LEARN.quizBest) { LEARN.quizBest = right; store.set('learn.quizBest', right); renderLearnList(); } } });
  pane.querySelector('[data-again]').onclick = () => { t.scroll = 0; renderLesson(t); };
}

async function renderMistakes(pane) {
  const list = await api('GET', '/api/mistakes');
  const group = (kind, title) => list.filter(q => q.kind === kind && q.mistakes.length).map(q => `
    <div class="mistake-ex"><div class="mh"><a data-open="${q.id}">${esc(q.code)} · ${esc(q.title)}</a></div>
    <ul>${q.mistakes.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>`).join('');
  pane.innerHTML = `<div class="lesson-head"><span class="crumb"><i class="codicon codicon-mortar-board"></i> Learn · before the test</span></div>
    <h1>Mistakes the tests catch</h1>
    <p>Each line below is a real mistake that was planted in a working answer, and the tests caught it: the answer lost marks. They are the mistakes students make most. Before you submit, read the list for your exercise and make sure your work does not make the same one.</p>
    <blockquote>The same mistakes come back across exercises: <b>numbers stored as text</b>, <b>$lte instead of $lt</b>, <b>a named database</b>, <b>a global variable instead of a closure</b>, <b>textContent on an input</b>, <b>a missing 404</b>, <b>console.log instead of return</b>.</blockquote>
    <h2>Closures</h2><div class="mistakes">${group('closure')}</div>
    <h2>Form + CRUD</h2><div class="mistakes">${group('crud')}</div>`;
}

// ---------------------------------------------------------------- random exercise
function openRandomExercise() {
  const pool = S.qs.filter(q => !q.progress?.submitted && q.id !== S.q?.id);
  const from = pool.length ? pool : S.qs.filter(q => q.id !== S.q?.id);
  const q = from[Math.floor(Math.random() * from.length)];
  if (!q) return;
  notify('info', `Random pick: <b>${esc(q.code)} · ${esc(q.title)}</b>${pool.length ? '' : ' (you have submitted every exercise, so this is a repeat)'}.`, { timeout: 4000 });
  openExercise(q.id);
}
