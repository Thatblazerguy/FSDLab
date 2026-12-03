/* The static Learn site: gives learn.js, drills.js and helper.js the few workbench helpers they use
   ($, esc, store, S, api, notify, addTab, openExercise …) and routes by the URL hash:
   #/learn/<lesson>, #/exercise/<id>[/code|/answer] and #/helper. No server: the tests run in the
   page (practice.js), and lessons and data are plain files. */
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const store = { get(k, d) { try { const v = localStorage.getItem('fsdlab.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('fsdlab.' + k, JSON.stringify(v)); } catch {} } };
const S = { qs: [], q: null, active: null };
const COMMANDS = [];          // helper.js adds palette commands; the site has no palette
const LANG_NAME = { javascript: 'JavaScript', html: 'HTML', shell: 'Shell Script', json: 'JSON' };
let monacoEditor = null;      // the exercise editor, once Monaco has loaded (practice.js)

async function api(method, url) {
  const file = { '/api/mistakes': '/data/mistakes.json' }[url] || url;
  const r = await fetch(file);
  if (!r.ok) throw new Error(r.statusText);
  return r.json();
}

function notify(kind, html, { timeout = 4000 } = {}) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<i class="codicon codicon-info" style="color:#3794ff"></i><div class="tx">${html}</div>`;
  $('#toasts').append(t);
  setTimeout(() => t.remove(), timeout);
}

// learn.js opens lessons and exercises through these two
function addTab(t) { go('#/learn/' + t.lesson); }
function openExercise(id) { go('#/exercise/' + id); }
function setView() {}
function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }

// ---------------------------------------------------------------- pages
async function route() {
  const m = location.hash.match(/^#\/(learn|exercise|helper)(?:\/([\w-]+))?(?:\/(\w+))?/) || [];
  closeDrawer();
  if (m[1] === 'helper') return showHelperPage();
  if (m[1] === 'exercise' && S.qs.some(q => q.id === m[2])) return showExercise(m[2], m[3]);
  disposeWorkspace();
  const l = m[1] === 'learn' && lessonById(m[2]);
  const id = l && !l.action ? l.id : 'start';
  S.q = null;
  S.active = { key: 'learn:' + id, kind: 'learn', lesson: id, title: lessonById(id).title };
  document.title = `${lessonById(id).title} · FSD Lab Learn`;
  renderExerciseList();
  await renderLesson(S.active);
}

function renderExerciseList() {
  const box = $('#ex-list');
  const cur = S.active?.id || null;
  const icon = q => q.progress?.submitted ? '<i class="codicon codicon-pass-filled ok" title="Submitted: every test passed"></i>' : q.progress?.visiblePassed ? '<i class="codicon codicon-pass ok" title="Visible tests pass"></i>' : '<i class="codicon codicon-circle-large-outline pend"></i>';
  const group = (title, kind) => `<div class="ex-group">${title}</div>` + S.qs.filter(q => q.kind === kind).map(q =>
    `<a class="ex${cur === q.id ? ' current' : ''}" href="#/exercise/${q.id}">${icon(q)}<span class="code">${q.code}</span><span class="t" title="${esc(q.title)}">${esc(q.title)}</span>${q.sample ? '<span class="sample">sample</span>' : ''}${q.extra ? '<span class="new">new</span>' : ''}</a>`).join('');
  box.innerHTML = group('CLOSURES', 'closure') + group('FORM + CRUD', 'crud');
}

// ---------------------------------------------------------------- phone-width drawer
function openDrawer() { $('#site-side').classList.add('open'); $('#side-scrim').hidden = false; }
function closeDrawer() { $('#site-side').classList.remove('open'); $('#side-scrim').hidden = true; }

window.addEventListener('DOMContentLoaded', async () => {
  $('#menu-btn').onclick = () => ($('#site-side').classList.contains('open') ? closeDrawer() : openDrawer());
  $('#side-scrim').onclick = closeDrawer;
  $('#tool-helper').onclick = () => go('#/helper');
  $('#tool-drills').onclick = () => go('#/learn/drills');
  try { S.qs = await api('GET', '/data/exercises.json'); const pr = store.get('site.progress', {}); for (const q of S.qs) q.progress = pr[q.id] || {}; }
  catch (e) { $('#learn').innerHTML = `<p class="bad">Could not load the exercise list: ${esc(e.message)}</p>`; }
  window.addEventListener('hashchange', route);
  route();
});
