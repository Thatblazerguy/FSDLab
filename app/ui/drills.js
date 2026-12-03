/* Syntax drills: fill the gap in a real line of lab code. Used by the app's Learn view
   and by the website (shared, like learn.js). Spaces and " versus ' do not matter. */
'use strict';

const DRILL_GROUPS = [
  { id: 'basics', title: 'JavaScript basics' },
  { id: 'input', title: 'Reading input' },
  { id: 'page', title: 'The page' },
  { id: 'closure', title: 'Closures' },
  { id: 'express', title: 'Express' },
  { id: 'mongo', title: 'MongoDB' },
  { id: 'status', title: 'Status codes' },
];

// t: the task, c: code with __ for the gap, a: accepted answers, w: why (shown once answered)
const DRILLS = [
  // JavaScript basics
  { g: 'basics', t: 'A variable that will change (a counter starting at 0).', c: '__ count = 0;', a: ['let'], w: '<code>let</code> can get a new value later; <code>const</code> cannot.' },
  { g: 'basics', t: 'A list that never gets a new value.', c: 'const days = ["Monday", "Tuesday"];\n__ total = days.length;', a: ['const'], w: 'Use <code>const</code> by default.' },
  { g: 'basics', t: 'Compare value and type.', c: 'if (n __ 7) return "Sunday";', a: ['==='], w: '<code>===</code> is the safe comparison; <code>==</code> converts types first.' },
  { g: 'basics', t: 'Either one is true (or).', c: 'if (n < 1 __ n > 7) return "Bad Number";', a: ['||'], w: '<code>||</code> is or, <code>&amp;&amp;</code> is and.' },
  { g: 'basics', t: 'Give the answer back to whoever called the function.', c: 'function double(x) {\n  __ x * 2;\n}', a: ['return'], w: 'Without <code>return</code> the caller gets <code>undefined</code>. <code>console.log</code> only prints.' },
  { g: 'basics', t: 'Loop over every item of the array.', c: 'for (const item __ list) {\n  total += item.price;\n}', a: ['of'], w: '<code>for … of</code> gives the items; <code>for … in</code> gives the positions.' },
  { g: 'basics', t: 'Keep only the items with quantity under 10.', c: 'const low = list.__(x => x.quantity < 10);', a: ['filter'], w: '<code>filter</code> makes a new array of the items that pass the test.' },
  { g: 'basics', t: 'Get the first item whose id is IT01.', c: 'const one = list.__(x => x.id === "IT01");', a: ['find'], w: '<code>find</code> gives one item, or <code>undefined</code>.' },
  { g: 'basics', t: 'An arrow function that doubles x.', c: 'const double = (x) __ x * 2;', a: ['=>'], w: 'The arrow <code>=&gt;</code> with no braces returns the value after it.' },
  { g: 'basics', t: 'Add one to count.', c: 'count__;', a: ['++', '+=1'], w: '<code>count++</code> is short for <code>count = count + 1</code>.' },
  { g: 'basics', t: 'Put the total inside the text (template).', c: 'const text = `Total: __`;', a: ['${total}'], w: 'Inside backticks, <code>${…}</code> puts a value into the text.' },

  // Reading input
  { g: 'input', t: 'Turn the typed text into a number.', c: 'const n = __(text);', a: ['Number'], w: '<code>Number("12")</code> is 12, <code>Number("abc")</code> is NaN, and <code>Number("")</code> is 0.' },
  { g: 'input', t: 'True when n is not a number.', c: 'if (__(n)) return "Bad Number";', a: ['isNaN', 'Number.isNaN'], w: '<code>isNaN</code> catches "abc" but not the empty box, which becomes 0.' },
  { g: 'input', t: 'Remove the spaces at both ends, to catch an empty box.', c: 'if (text.__() === "") return "Bad Number";', a: ['trim'], w: '"   ".trim() is "", so a box with only spaces counts as empty.' },
  { g: 'input', t: 'Cut off the decimal part: 6.9 becomes 6.', c: 'const whole = Math.__(n);', a: ['trunc'], w: '<code>Math.trunc</code> cuts toward 0. <code>Math.floor(-0.5)</code> would give -1.' },
  { g: 'input', t: 'Exactly two decimals: 800 becomes "800.00".', c: 'return "Final Price: " + final.__(2);', a: ['toFixed'], w: '<code>toFixed</code> gives text, so use it only when showing the value.' },
  { g: 'input', t: '7 becomes "007".', c: 'const id = String(count).__(3, "0");', a: ['padStart'], w: 'Fills on the left up to 3 characters.' },
  { g: 'input', t: 'Only whole numbers.', c: 'if (!Number.__(qty)) return "Invalid Item";', a: ['isInteger'], w: 'False for 2.5, NaN and text.' },
  { g: 'input', t: 'Exactly 4 digits.', c: 'if (!/^\\d__$/.test(pin)) return "Invalid PIN";', a: ['{4}'], w: '<code>\\d</code> is a digit and <code>{4}</code> means exactly four; <code>^</code> and <code>$</code> pin the start and end.' },
  { g: 'input', t: 'Make the branch capitals.', c: 'const code = branch.trim().__();', a: ['toUpperCase'], w: '" ise " becomes "ISE".' },

  // The page
  { g: 'page', t: 'Find the element with id price.', c: 'const box = document.__("price");', a: ['getElementById'], w: 'No # here: that is only for <code>querySelector("#price")</code>.' },
  { g: 'page', t: 'Run code every time the button is clicked.', c: 'btn.__("click", function () {\n  show();\n});', a: ['addEventListener'], w: 'Pass the function itself; do not call it.' },
  { g: 'page', t: 'The event for a button press.', c: 'btn.addEventListener("__", show);', a: ['click'], w: 'Just "click", not "onclick".' },
  { g: 'page', t: 'Read what is typed in an input box.', c: 'const typed = document.getElementById("dayNumber").__;', a: ['value'], w: 'Inputs use <code>.value</code>, always text.' },
  { g: 'page', t: 'Write into a <span id="monthName">.', c: 'document.getElementById("monthName").__ = answer;', a: ['textContent'], w: 'A span, p or div uses <code>.textContent</code>; an input uses <code>.value</code>.' },

  // Closures
  { g: 'closure', t: 'The outer function gives back the inner one.', c: 'function createCounter() {\n  let n = 0;\n  __ function () {\n    n++;\n    return n;\n  };\n}', a: ['return'], w: 'Returning the inner function is what makes the closure.' },
  { g: 'closure', t: 'Private state that changes on every call.', c: 'function ticketCounter() {\n  __ tickets = 0;\n  return function book() { … };\n}', a: ['let'], w: 'It is declared inside, so every counter gets its own.' },
  { g: 'closure', t: 'Make ONE counter for the page.', c: 'const book = __;\n\nbtn.addEventListener("click", function () {\n  status.textContent = book();\n});', a: ['ticketCounter()'], w: 'Make it outside the click. Inside, every click would get a new counter starting at 0.' },
  { g: 'closure', t: 'Use the converter made by createDayConverter.', c: 'const convert = createDayConverter();\nconst answer = __("3");', a: ['convert'], w: '<code>convert</code> is the returned inner function; call it with the typed text.' },
  { g: 'closure', t: 'A method on the returned object that reads the private balance.', c: 'return {\n  getBalance() {\n    __ balance;\n  }\n};', a: ['return'], w: 'Methods return values; the balance itself stays private.' },
  { g: 'closure', t: 'An empty Map.', c: 'const lines = __ Map();', a: ['new'], w: '<code>new Map()</code> makes a fresh, empty Map.' },
  { g: 'closure', t: 'Is this name in the Map already?', c: 'if (lines.__(name)) lines.get(name).qty += qty;', a: ['has'], w: '<code>has</code>, <code>get</code>, <code>set</code>, <code>delete</code>.' },

  // Express
  { g: 'express', t: 'Load Express.', c: "const express = __('express');", a: ['require'], w: 'The lab uses <code>require</code>, not <code>import</code>.' },
  { g: 'express', t: 'The port the lab gives your server.', c: 'const port = Number(process.env.__) || 3000;', a: ['HOSTABLE_PORT_1'], w: 'The lab picks the port; a fixed port fails there.' },
  { g: 'express', t: 'Read form posts into req.body.', c: 'app.use(express.__({ extended: false }));', a: ['urlencoded'], w: 'Without it, <code>req.body</code> is undefined for form posts.' },
  { g: 'express', t: 'Read JSON bodies into req.body.', c: 'app.use(express.__());', a: ['json'], w: 'Needed for PUT and POST with JSON, like the tests send.' },
  { g: 'express', t: 'A route for GET /items.', c: "app.__('/items', async (req, res) => {\n  res.json(await items.find({}).toArray());\n});", a: ['get'], w: 'One method per verb: get, post, put, delete.' },
  { g: 'express', t: 'The :itemId part of /items/:itemId.', c: 'const id = req.__.itemId;', a: ['params'], w: 'Path parts are <code>req.params</code>; ?name=value parts are <code>req.query</code>.' },
  { g: 'express', t: 'The company in /internships?company=Infosys.', c: 'const company = req.__.company;', a: ['query'], w: 'Missing query values are <code>undefined</code>.' },
  { g: 'express', t: 'A form field named price.', c: 'const price = Number(req.__.price);', a: ['body'], w: 'Form values arrive as text: convert numbers.' },
  { g: 'express', t: 'Answer with JSON.', c: 'res.__(all);', a: ['json'], w: 'Every route must answer exactly once.' },
  { g: 'express', t: 'Start the server.', c: 'app.__(port, () => console.log("ready"));', a: ['listen'], w: 'Use the port from <code>HOSTABLE_PORT_1</code>.' },

  // MongoDB
  { g: 'mongo', t: 'The database address from the lab.', c: 'const client = new MongoClient(process.env.__);', a: ['MONGODB_URI'], w: 'Every student gets a different address, so never write one in the code.' },
  { g: 'mongo', t: 'The lab database: no name.', c: "const items = client.__.collection('items');", a: ['db()'], w: 'A named database is empty in the lab; <code>db()</code> uses the one in the address.' },
  { g: 'mongo', t: 'Store one record.', c: 'await items.__(item);', a: ['insertOne'], w: 'It adds <code>_id</code> to your object: delete it before answering.' },
  { g: 'mongo', t: 'find gives a cursor: make it an array.', c: 'const all = await items.find({}).__();', a: ['toArray'], w: 'Forgetting it gives a "circular structure" error.' },
  { g: 'mongo', t: 'Quantity less than 10.', c: 'items.find({ quantity: { __: 10 } })', a: ['$lt'], w: '<code>$lt</code> less than, <code>$lte</code> at most. 10 is not "less than 10".' },
  { g: 'mongo', t: 'Change the status field.', c: 'await complaints.updateOne({ complaintId }, { __: { status: "Resolved" } });', a: ['$set'], w: 'Updates need an operator such as <code>$set</code>.' },
  { g: 'mongo', t: 'Add 1 to occupiedBeds.', c: 'await hospitals.updateOne({ hospitalId }, { __: { occupiedBeds: 1 } });', a: ['$inc'], w: 'A negative number takes away.' },
  { g: 'mongo', t: 'Add the stars to the ratings array.', c: 'await movies.updateOne({ movieId }, { __: { ratings: stars } });', a: ['$push'], w: 'Adds one value to the end of the array.' },
  { g: 'mongo', t: 'Highest salary first.', c: 'employees.find({}).sort({ salary: __ })', a: ['-1'], w: '-1 is highest first; 1 is lowest or A to Z first.' },
  { g: 'mongo', t: 'Leave _id out of the answer.', c: 'const hideId = { projection: { _id: __ } };', a: ['0'], w: '0 leaves a field out, 1 keeps it.' },
  { g: 'mongo', t: 'How many employees in CSE?', c: 'const n = await employees.__({ dept: "CSE" });', a: ['countDocuments'], w: 'Gives 0 when none match.' },
  { g: 'mongo', t: 'Did the update find no record with that id?', c: 'if (r.__ === 0) return res.status(404).json({ error: "Not found" });', a: ['matchedCount'], w: '<code>matchedCount</code> counts matches; <code>modifiedCount</code> counts changes.' },

  // Status codes
  { g: 'status', t: 'Something new was stored.', c: 'res.status(__).json(item);', a: ['201'], w: '201 Created.' },
  { g: 'status', t: 'The input is wrong.', c: 'return res.status(__).json({ error: "Invalid status" });', a: ['400'], w: '400 Bad Request: check before you change anything.' },
  { g: 'status', t: 'No record has that id.', c: 'return res.status(__).json({ error: "Not found" });', a: ['404'], w: '404 Not Found.' },
  { g: 'status', t: 'The id is already used.', c: 'return res.status(__).json({ error: "Duplicate regId" });', a: ['409'], w: '409 Conflict: fine input that clashes with what is stored.' },
  { g: 'status', t: 'Stop the route after answering.', c: 'if (!found) __ res.status(404).json({ error: "Not found" });', a: ['return'], w: 'Without <code>return</code> the route goes on and answers twice.' },
];
DRILLS.forEach((d, i) => { d.id = d.g + ':' + i; });

const DRILL = { group: store.get('drills.group', 'basics'), right: new Set(store.get('drills.right', [])), tries: {} };
const drillNorm = s => String(s).replace(/\s+/g, '').replace(/"/g, "'").replace(/;$/, '');

function renderDrills(pane) {
  const g = DRILL.group;
  const list = DRILLS.filter(d => d.g === g);
  const total = DRILLS.length, done = DRILLS.filter(d => DRILL.right.has(d.id)).length;
  const chip = x => { const n = DRILLS.filter(d => d.g === x.id), r = n.filter(d => DRILL.right.has(d.id)).length; return `<span class="h-chip${x.id === g ? ' on' : ''}${r === n.length ? ' full' : ''}" data-dg="${x.id}">${esc(x.title)} <b>${r}/${n.length}</b></span>`; };
  pane.innerHTML = `<div class="lesson-head"><span class="crumb"><i class="codicon codicon-mortar-board"></i> Learn · practice</span><span class="crumb">${done} of ${total} drills right</span></div>
    <h1>Syntax drills</h1>
    <p>Each line is real lab code with one gap. Type what goes in the gap and press <kbd>Enter</kbd>. Spaces and <code>"</code> versus <code>'</code> do not matter. Stuck? <b>Show answer</b> fills it in and explains it.</p>
    <div class="h-chips d-chips">${DRILL_GROUPS.map(chip).join('')}</div>
    <div id="drill-list">${list.map(drillCard).join('')}</div>
    <div class="lesson-foot">
      <button class="btn secondary" data-dreset><i class="codicon codicon-debug-restart"></i>Clear this topic</button>
      ${(() => { const i = DRILL_GROUPS.findIndex(x => x.id === g); const n = DRILL_GROUPS[i + 1]; return n ? `<button class="btn primary" data-dg="${n.id}">Next: ${esc(n.title)}<i class="codicon codicon-arrow-right"></i></button>` : ''; })()}
    </div>`;
  pane.querySelectorAll('[data-dg]').forEach(x => x.onclick = () => { DRILL.group = x.dataset.dg; store.set('drills.group', DRILL.group); renderDrills(pane); pane.scrollTop = 0; });
  pane.querySelector('[data-dreset]').onclick = () => { for (const d of list) { DRILL.right.delete(d.id); delete DRILL.tries[d.id]; } store.set('drills.right', [...DRILL.right]); renderDrills(pane); };
  pane.querySelectorAll('.d-card').forEach(card => {
    const d = DRILLS.find(x => x.id === card.dataset.id);
    const inp = card.querySelector('input');
    const check = () => drillCheck(card, d, inp.value);
    card.querySelector('[data-dcheck]').onclick = check;
    card.querySelector('[data-dshow]').onclick = () => drillShow(card, d);
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); check(); } };
    inp.oninput = () => { inp.style.width = Math.max(4, inp.value.length + 1) + 'ch'; };
  });
  const first = pane.querySelector('.d-card:not(.right) input'); if (first && !('ontouchstart' in window)) first.focus({ preventScroll: true });
}

function drillCard(d) {
  const [a, b] = d.c.split('__');
  const right = DRILL.right.has(d.id);
  const w = Math.max(4, d.a[0].length + 1);
  return `<div class="d-card${right ? ' right' : ''}" data-id="${d.id}">
    <div class="d-task">${right ? '<i class="codicon codicon-pass-filled ok"></i>' : '<i class="codicon codicon-circle-large-outline pend"></i>'} ${esc(d.t)}</div>
    <pre class="d-code">${esc(a)}<input class="d-gap" spellcheck="false" autocomplete="off" autocapitalize="off" style="width:${w}ch" value="${right ? esc(d.a[0]) : ''}" ${right ? 'readonly' : ''} aria-label="The missing code">${esc(b)}</pre>
    <div class="d-row">${right ? '' : '<button class="btn primary" data-dcheck>Check</button><button class="btn secondary" data-dshow>Show answer</button>'}<span class="d-msg">${right ? d.w : ''}</span></div>
  </div>`;
}

function drillCheck(card, d, val) {
  if (!val.trim()) return;
  const msg = card.querySelector('.d-msg');
  if (d.a.some(x => drillNorm(x) === drillNorm(val))) {
    DRILL.right.add(d.id); store.set('drills.right', [...DRILL.right]);
    card.classList.add('right'); card.classList.remove('wrong');
    card.querySelector('.d-task i').className = 'codicon codicon-pass-filled ok';
    card.querySelector('input').readOnly = true;
    card.querySelectorAll('.d-row .btn').forEach(b => b.remove());
    msg.innerHTML = `<b class="ok">Right.</b> ${d.w}`;
    const chip = document.querySelector(`.d-chips [data-dg="${d.g}"] b`);
    if (chip) { const n = DRILLS.filter(x => x.g === d.g); chip.textContent = `${n.filter(x => DRILL.right.has(x.id)).length}/${n.length}`; }
    const next = [...document.querySelectorAll('.d-card:not(.right) input')][0]; if (next) next.focus({ preventScroll: false });
  } else {
    const t = DRILL.tries[d.id] = (DRILL.tries[d.id] || 0) + 1;
    card.classList.add('wrong');
    const ans = d.a[0];
    msg.innerHTML = t === 1 ? '<b class="bad">Not quite.</b> Try again.' : `<b class="bad">Not quite.</b> Hint: it starts with <code>${esc(ans[0])}</code> and is ${ans.length} characters long.`;
  }
}

function drillShow(card, d) {
  const inp = card.querySelector('input');
  inp.value = d.a[0]; inp.style.width = Math.max(4, d.a[0].length + 1) + 'ch'; inp.readOnly = true;
  card.classList.add('shown');
  card.querySelectorAll('.d-row .btn').forEach(b => b.remove());
  card.querySelector('.d-msg').innerHTML = `<b>Answer: <code>${esc(d.a[0])}</code></b>${d.a.length > 1 ? ` (or <code>${d.a.slice(1).map(esc).join('</code>, <code>')}</code>)` : ''}. ${d.w} <a class="d-again">Try it again later</a>`;
  card.querySelector('.d-again').onclick = () => renderDrills($('#learn'));
}
