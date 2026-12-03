// Creates one lab folder per question, laid out like the lab's practice zips.
// Existing files are never overwritten, so your work is safe when the app restarts.
'use strict';
const fs = require('fs');
const path = require('path');
const { Q } = require('./runner');

const ROOT = path.join(__dirname, '..', 'workspace');
const PRACTICE_PORT = 8001;           // HOSTABLE_PORT_1 in the terminals
const MONGO_PORT = 27018;             // the practice MongoDB

const folderName = q => `${q.code} - ${q.title}`.replace(/[\\/:*?"<>|]/g, '');
const dirOf = q => path.join(ROOT, folderName(q));
const byId = id => Q.find(q => q.id === id);

const SETUP = `# setup.sh -- every step that builds your work or gets it ready to run goes here.
# The lab always runs it once, as \`sh setup.sh\` from this folder, before your work is run or started;
# you can run it the same way. Leave it without commands when nothing is needed.
`;
const START = cmd => `# start.sh -- the command that starts your work and keeps it running. setup.sh has always run before it: do not build here.
# The lab runs it as \`sh start.sh\` from this folder before every check, with the port to listen on in HOSTABLE_PORT_1.
# Your work keeps running in this file, not in the background: the lab stops it after the checks.
${cmd}
`;
const TEST = id => `#!/bin/sh
# runs the practice tests for this exercise (type ./test in a terminal in this folder)
here="$(cd "$(dirname "$0")" && pwd)"
exec node "$here/../../app/cli-test.js" ${id} "$here" "$@"
`;

function htmlToMd(h) {
  return String(h)
    .replace(/<code>([\s\S]*?)<\/code>/g, (m, c) => '`' + c + '`')
    .replace(/<\/?(b|strong)>/g, '**').replace(/<\/?(i|em)>/g, '*')
    .replace(/<p>/g, '').replace(/<\/p>\s*/g, '\n\n').replace(/<br\s*\/?>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    .trim();
}

const LESSON_TITLES = {
  inputs: 'Reading what the user typed', dom: 'The page: elements and clicks', closures: 'Closures from zero',
  'closure-patterns': 'The closure patterns of the lab', express: 'Express in one sitting', forms: 'HTML forms to your server',
  mongo: 'MongoDB with the official driver', status: 'Status codes and checks', lab: 'How the lab runs your work',
};

function briefMd(q) {
  const L = [];
  L.push(`# ${q.title}`, '', `*${q.kind === 'closure' ? 'Closures' : 'Form + CRUD'} · ${q.code}${q.sample ? ' · your teacher’s sample lab' : ''}*`, '');
  L.push('## Overview', '', htmlToMd(q.overview), '');
  L.push('## Rules', '', ...q.rules.map(r => '- ' + htmlToMd(r)), '');
  L.push('## The files you start from', '');
  if (q.kind === 'closure') L.push('You write `script.js`. Given ready to use, as it is: `index.html`.', '');
  else L.push('You write `server.js` and `public/index.html`. Given: `package.json` (express and mongodb). Remember `npm install` in `setup.sh`.', '');
  L.push('## Names your work must use', '', 'The tests find these parts of your work by these exact names.', '', ...q.names.map(([n, d]) => `- \`${n}\`: ${htmlToMd(d)}`), '');
  L.push('## Worked examples', '');
  for (const x of q.examples) L.push(`### ${x.t}`, '', '**Input**', '', '```', x.i, '```', '', '**Output**', '', '```', x.o, '```', '', x.w, '');
  if (q.keys && q.keys.length) L.push('## Key takeaways', '', ...q.keys.map(k => '- ' + htmlToMd(k)), '');
  if (q.learn && q.learn.length) L.push('## Learn first', '', 'Lessons in the **Learn** view (the graduation-cap icon on the left) that this exercise builds on: ' + q.learn.map(id => '**' + (LESSON_TITLES[id] || id) + '**').join(', ') + '.', '');
  L.push('## Running and testing', '', '- Terminal: `sh setup.sh`, then `sh start.sh` (it listens on `$HOSTABLE_PORT_1`).', '- Tests: `./test` in this folder, or the **Testing** view (Run = visible tests, Submit = visible + hidden).', '');
  return L.join('\n');
}

function filesFor(q) {
  const f = {};
  if (q.kind === 'closure') {
    f['index.html'] = q.html;
    f['script.js'] = q.starter['script.js'];
    f['start.sh'] = START('exec python3 -m http.server "${HOSTABLE_PORT_1:-8000}"');
  } else {
    f['package.json'] = q.pkg;
    f['server.js'] = q.starter['server.js'];
    f['public/index.html'] = q.starter['public/index.html'];
    f['start.sh'] = START('exec node server.js');
  }
  f['setup.sh'] = SETUP;
  f['Brief.md'] = briefMd(q);
  f['.env'] = `HOSTABLE_PORT_1=${PRACTICE_PORT}\nHOSTABLE_PORT_2=${PRACTICE_PORT + 1}\nHOSTABLE_PORT_3=${PRACTICE_PORT + 2}\nMONGODB_URI=mongodb://127.0.0.1:${MONGO_PORT}/${q.id}\n`;
  f['test'] = TEST(q.id);
  // Windows without Git Bash: `test` (or .\test in PowerShell) runs this one
  if (process.platform === 'win32') f['test.cmd'] = `@echo off\r\nnode "%~dp0..\\..\\app\\cli-test.js" ${q.id} "%~dp0." %*\r\n`;
  return f;
}

function ensure() {
  fs.mkdirSync(ROOT, { recursive: true });
  for (const q of Q) {
    const d = dirOf(q);
    for (const [rel, text] of Object.entries(filesFor(q))) {
      const p = path.join(d, rel);
      if (fs.existsSync(p)) continue;
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, text);
      if (rel === 'test') fs.chmodSync(p, 0o755);
    }
  }
}

// files the student starts from (used by "Reset file")
function starterOf(q, rel) {
  if (q.starter && rel in q.starter) return q.starter[rel];
  const f = filesFor(q);
  return rel in f ? f[rel] : null;
}
const givenFiles = q => (q.kind === 'closure' ? ['index.html'] : ['package.json']);

module.exports = { ROOT, PRACTICE_PORT, MONGO_PORT, ensure, dirOf, folderName, byId, starterOf, givenFiles, filesFor };
