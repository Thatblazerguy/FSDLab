// Code Helper: ready-made syntax for the lab, three ways.
//  1. A side bar view: search, read what each piece does, Insert at the cursor or Copy.
//  2. Autocomplete in the editor: type a short prefix (like "route" or "closure") and press Tab.
//  3. Hover help: rest the mouse on insertOne, textContent, req.params ... to see what it does.
// Loaded after app.js (shares S, $, esc, store, notify, monacoEditor ...).
// In the code below, {{1:name}} marks a spot Tab jumps to, and {{0}} where the cursor ends.

const HELPER_GROUPS = [
  { id: 'basics', title: 'JavaScript basics', kinds: ['closure', 'crud'] },
  { id: 'input', title: 'Reading input', kinds: ['closure'] },
  { id: 'page', title: 'The page (DOM)', kinds: ['closure'] },
  { id: 'closure', title: 'Closures', kinds: ['closure'] },
  { id: 'express', title: 'Express routes', kinds: ['crud'] },
  { id: 'form', title: 'The HTML form', kinds: ['crud'] },
  { id: 'mongo', title: 'MongoDB', kinds: ['crud'] },
  { id: 'status', title: 'Status codes and errors', kinds: ['crud'] },
  { id: 'files', title: 'Lab files', kinds: ['crud'] },
];
// lesson id (used by the Guide steps) -> helper group
const HELPER_FOR_LESSON = { inputs: 'input', dom: 'page', closures: 'closure', 'closure-patterns': 'closure', express: 'express', forms: 'form', mongo: 'mongo', status: 'status', lab: 'files' };

const SNIPPETS = [
  // ---------------- JavaScript basics
  { g: 'basics', p: 'const', t: 'Variables: const and let', d: '<code>const</code> for a value that never gets a new value, <code>let</code> for one that changes (a counter, a total).',
    c: `const {{1:name}} = {{2:"Asha"}};
let {{3:count}} = {{4:0}};{{0}}` },
  { g: 'basics', p: 'if', t: 'if / else if / else', d: 'Check the bad cases first. <code>===</code> compares value and type; <code>&&</code> is and, <code>||</code> is or.',
    c: `if ({{1:n < 1 || n > 7}}) {
  {{2:return "Bad Number";}}
} else if ({{3:n === 7}}) {
  {{4}}
} else {
  {{0}}
}` },
  { g: 'basics', p: 'guard', t: 'Early return (guard)', d: 'Leave the function as soon as you know the answer, so the rest only handles good input.',
    c: `if ({{1:isNaN(n)}}) return {{2:"Bad Number"}};{{0}}` },
  { g: 'basics', p: 'fn', t: 'Function', d: 'A named function. <code>return</code> gives the answer back to whoever called it; <code>console.log</code> only prints.',
    c: `function {{1:name}}({{2:text}}) {
  {{0}}
  return {{3:result}};
}` },
  { g: 'basics', p: 'arrow', t: 'Arrow function', d: 'A short function, handy inside <code>filter</code>, <code>map</code> and routes.',
    c: `const {{1:double}} = ({{2:x}}) => {{3:x * 2}};{{0}}` },
  { g: 'basics', p: 'forof', t: 'Loop over an array: for … of', d: 'Goes through every item in order. Use <code>let total = 0</code> before it to add things up.',
    c: `let {{1:total}} = 0;
for (const {{2:item}} of {{3:list}}) {
  {{1:total}} += {{4:item.price}};
}{{0}}` },
  { g: 'basics', p: 'filter', t: 'Array: filter, map, find', d: '<code>filter</code> keeps items that pass a test; <code>map</code> changes each item; <code>find</code> gives the first match or <code>undefined</code>.',
    c: `const {{1:low}} = {{2:list}}.filter(x => {{3:x.quantity < 10}});
const names = {{2:list}}.map(x => x.name);
const first = {{2:list}}.find(x => x.id === {{4:"IT01"}});{{0}}` },
  { g: 'basics', p: 'obj', t: 'Object', d: 'Named values. Read with <code>obj.key</code>, add or change with <code>obj.key = value</code>, remove with <code>delete obj.key</code>.',
    c: `const {{1:item}} = {
  {{2:name}}: {{3:"Pen"}},
  {{4:price}}: {{5:10}}
};{{0}}` },
  { g: 'basics', p: 'tpl', t: 'Join text', d: 'Two ways to build text. Both give the same result; copy spaces and punctuation from the brief exactly.',
    c: `const a = "Total: " + {{1:total}};
const b = \`Total: \${{{1:total}}}\`;{{0}}` },

  // ---------------- Reading input
  { g: 'input', p: 'num', t: 'Text to number', d: 'Everything typed arrives as text. <code>Number("12")</code> is 12, <code>Number("abc")</code> is <code>NaN</code>, and <code>Number("")</code> is <b>0</b>.',
    c: `const {{1:n}} = Number({{2:text}});{{0}}` },
  { g: 'input', p: 'badnum', t: 'Reject empty or not-a-number', d: 'An empty box (or only spaces) becomes 0, so check it before <code>isNaN</code>.',
    c: `if (String({{1:text}}).trim() === "" || isNaN(Number({{1:text}}))) {
  return {{2:"Bad Number"}};
}{{0}}` },
  { g: 'input', p: 'range', t: 'Range check', d: 'Outside 1 to 7. Use <code>&lt;</code>/<code>&gt;</code> or <code>&lt;=</code>/<code>&gt;=</code> exactly as the brief says.',
    c: `if ({{1:n}} < {{2:1}} || {{1:n}} > {{3:7}}) return {{4:"Bad Number"}};{{0}}` },
  { g: 'input', p: 'trunc', t: 'Drop the decimal part', d: '<code>Math.trunc(6.9)</code> is 6 and <code>Math.trunc(-0.5)</code> is -0. Check the brief: before or after the range check?',
    c: `const {{1:whole}} = Math.trunc({{2:n}});{{0}}` },
  { g: 'input', p: 'fixed', t: 'Two decimals', d: '<code>toFixed(2)</code> gives <b>text</b> with exactly 2 decimals: <code>(800).toFixed(2)</code> is "800.00".',
    c: `{{1:final}}.toFixed({{2:2}}){{0}}` },
  { g: 'input', p: 'round1', t: 'Round to 1 decimal (stays a number)', d: 'Use this when the answer must stay a number, like an average in JSON.',
    c: `Math.round({{1:x}} * 10) / 10{{0}}` },
  { g: 'input', p: 'pad', t: 'Pad with zeros', d: '<code>String(7).padStart(3, "0")</code> is "007".',
    c: `String({{1:count}}).padStart({{2:3}}, "0"){{0}}` },
  { g: 'input', p: 'isint', t: 'Whole number check', d: '<code>Number.isInteger(2.5)</code> and <code>Number.isInteger(NaN)</code> are both false.',
    c: `if (!Number.isInteger({{1:qty}}) || {{1:qty}} < {{2:1}}) return {{3:"Invalid Item"}};{{0}}` },
  { g: 'input', p: 'regex', t: 'Pattern check (regex)', d: '<code>^</code> start, <code>$</code> end, <code>\\d</code> a digit, <code>[A-Z]</code> a capital, <code>{4}</code> exactly 4, <code>{2,4}</code> 2 to 4.',
    c: `if (!/^\\d{4}$/.test({{1:typed}})) return {{2:"Invalid PIN"}};{{0}}` },
  { g: 'input', p: 'clean', t: 'Tidy typed text', d: 'Remove spaces at both ends, then make it capitals (or lower case).',
    c: `const {{1:branch}} = String({{2:text}}).trim().toUpperCase();{{0}}` },

  // ---------------- The page
  { g: 'page', p: 'click', t: 'Button click', d: 'Runs the function every time the button is clicked. Read the boxes <b>inside</b> the function.',
    c: `document.getElementById("{{1:convertBtn}}").addEventListener("click", function () {
  {{0}}
});` },
  { g: 'page', p: 'readval', t: 'Read an input box', d: '<code>&lt;input&gt;</code> elements use <code>.value</code>, which is always text.',
    c: `const {{1:typed}} = document.getElementById("{{2:dayNumber}}").value;{{0}}` },
  { g: 'page', p: 'setval', t: 'Write into an input box', d: 'Use <code>.value</code> for an <code>&lt;input&gt;</code> (even a readonly one).',
    c: `document.getElementById("{{1:dayName}}").value = {{2:answer}};{{0}}` },
  { g: 'page', p: 'settext', t: 'Write into a span, p or div', d: 'Use <code>.textContent</code> for anything that is not an input.',
    c: `document.getElementById("{{1:message}}").textContent = {{2:answer}};{{0}}` },
  { g: 'page', p: 'page', t: 'Whole page wiring', d: 'Make the closure <b>once</b>, outside the click; read, work out, show inside it.',
    c: `const {{1:convert}} = {{2:createDayConverter}}();

document.getElementById("{{3:convertBtn}}").addEventListener("click", function () {
  const typed = document.getElementById("{{4:dayNumber}}").value;
  document.getElementById("{{5:dayName}}").{{6:value}} = {{1:convert}}(typed);
});{{0}}` },

  // ---------------- Closures
  { g: 'closure', p: 'closure', t: 'Closure returning a function', d: 'The outer function runs once and keeps its variables; the returned function keeps using them. Nothing outside can reach them.',
    c: `function {{1:createDayConverter}}() {
  const {{2:days}} = [{{3:"Monday", "Tuesday"}}];
  return function ({{4:text}}) {
    {{0}}
  };
}` },
  { g: 'closure', p: 'counter', t: 'Counter closure', d: 'Private <code>let</code> state that changes on every call. Each call of the outer function makes a new, separate counter.',
    c: `function {{1:ticketCounter}}() {
  let {{2:count}} = 0;
  return function {{3:book}}() {
    if ({{2:count}} === {{4:5}}) return {{5:"Sold Out"}};
    {{2:count}}++;
    return {{6:"Total: " + count}};
  };
}{{0}}` },
  { g: 'closure', p: 'closobj', t: 'Closure returning an object of methods', d: 'Several actions sharing one private value. Do not put the private value on the object.',
    c: `function {{1:createAccount}}({{2:openingBalance}}) {
  let {{3:balance}} = {{2:openingBalance}};
  return {
    {{4:deposit}}({{5:text}}) {
      {{0}}
      return "OK";
    },
    {{6:getBalance}}() {
      return {{3:balance}};
    }
  };
}` },
  { g: 'closure', p: 'factory', t: 'Factory with a parameter', d: 'The parameter is remembered by the returned function: <code>makeDiscounter(20)</code> and <code>makeDiscounter(50)</code> each keep their own.',
    c: `function {{1:makeDiscounter}}({{2:percent}}) {
  return function ({{3:priceText}}) {
    {{0}}
  };
}` },
  { g: 'closure', p: 'map', t: 'Private Map (name → value)', d: '<code>has</code>, <code>get</code>, <code>set</code>, <code>delete</code>; loop with <code>for (const v of m.values())</code>.',
    c: `const {{1:lines}} = new Map();
if ({{1:lines}}.has({{2:name}})) {{1:lines}}.get({{2:name}}).{{3:qty}} += {{4:qty}};
else {{1:lines}}.set({{2:name}}, { {{5:price, qty}} });{{0}}` },
  { g: 'closure', p: 'perkey', t: 'One closure per key', d: 'Make each closure the first time a key is seen, then reuse it.',
    c: `const {{1:generators}} = {};
if (!{{1:generators}}[{{2:branch}}]) {{1:generators}}[{{2:branch}}] = {{3:makeIdGenerator}}({{2:branch}});
const next = {{1:generators}}[{{2:branch}}]();{{0}}` },

  // ---------------- Express
  { g: 'express', p: 'server', t: 'Server skeleton (the lab way)', d: 'The lab gives the port in <code>HOSTABLE_PORT_1</code> and the database in <code>MONGODB_URI</code>. Use <code>client.db()</code> with no name.',
    c: `const express = require('express');
const { MongoClient } = require('mongodb');
const path = require('path');

const app = express();
const port = Number(process.env.HOSTABLE_PORT_1) || 3000;

app.use(express.urlencoded({ extended: false }));   // form data -> req.body
app.use(express.json());                            // JSON data -> req.body
app.use(express.static(path.join(__dirname, 'public')));  // GET / -> public/index.html

const client = new MongoClient(process.env.MONGODB_URI);
const {{1:items}} = client.db().collection('{{1:items}}');
const hideId = { projection: { _id: 0 } };

{{0}}

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});` },
  { g: 'express', p: 'get', t: 'GET route: list as JSON', d: 'Every route must answer once: <code>res.json(...)</code>. <code>find</code> needs <code>.toArray()</code>.',
    c: `app.get('/{{1:items}}', async (req, res) => {
  const all = await {{1:items}}.find({}, hideId).toArray();
  res.json(all);
});{{0}}` },
  { g: 'express', p: 'post', t: 'POST route: store from the form', d: 'Form fields arrive as text in <code>req.body</code>: convert numbers with <code>Number()</code>. <code>insertOne</code> adds <code>_id</code>, so delete it before answering.',
    c: `app.post('/{{1:items}}', async (req, res) => {
  const {{2:item}} = {
    {{3:itemId}}: req.body.{{3:itemId}},
    {{4:price}}: Number(req.body.{{4:price}})
  };
  await {{1:items}}.insertOne({{2:item}});
  delete {{2:item}}._id;
  res.status(201).json({{2:item}});
});{{0}}` },
  { g: 'express', p: 'param', t: 'Route with :param', d: '<code>/items/IT01</code> matches <code>/items/:itemId</code>, and <code>req.params.itemId</code> is "IT01". Write fixed paths like <code>/items/low-stock</code> <b>above</b> it.',
    c: `app.get('/{{1:items}}/:{{2:itemId}}', async (req, res) => {
  const one = await {{1:items}}.findOne({ {{2:itemId}}: req.params.{{2:itemId}} }, hideId);
  if (!one) return res.status(404).json({ error: '{{3:Not found}}' });
  res.json(one);
});{{0}}` },
  { g: 'express', p: 'query', t: 'Filters from ?query', d: '<code>/internships?company=Infosys</code> gives <code>req.query.company</code>. Missing ones are <code>undefined</code>, so add each only when given.',
    c: `const filter = {};
if (req.query.{{1:company}}) filter.{{1:company}} = req.query.{{1:company}};
if (req.query.{{2:status}}) filter.{{2:status}} = req.query.{{2:status}};
const list = await {{3:internships}}.find(filter, hideId).toArray();{{0}}` },
  { g: 'express', p: 'put', t: 'PUT route with a JSON body', d: 'JSON bodies (from <code>fetch</code> or the tests) arrive in <code>req.body</code> thanks to <code>express.json()</code>.',
    c: `app.put('/{{1:complaints}}/:{{2:complaintId}}', async (req, res) => {
  const r = await {{1:complaints}}.updateOne({ {{2:complaintId}}: req.params.{{2:complaintId}} }, { $set: { {{3:status}}: req.body.{{3:status}} } });
  if (r.matchedCount === 0) return res.status(404).json({ error: '{{4:Not found}}' });
  res.json(await {{1:complaints}}.findOne({ {{2:complaintId}}: req.params.{{2:complaintId}} }, hideId));
});{{0}}` },
  { g: 'express', p: 'del', t: 'DELETE route', d: 'Answer JSON, not a redirect. <code>deletedCount</code> says how many were removed.',
    c: `app.delete('/{{1:items}}/:{{2:itemId}}', async (req, res) => {
  const r = await {{1:items}}.deleteOne({ {{2:itemId}}: req.params.{{2:itemId}} });
  res.json({ deleted: r.deletedCount });
});{{0}}` },

  // ---------------- The form
  { g: 'form', p: 'form', l: 'html', t: 'Form that posts to the server', d: 'Each field needs a <code>name</code>: that name becomes the key in <code>req.body</code>. An <code>id</code> alone is never sent.',
    c: `<form method="post" action="/{{1:items}}">
  {{2:Item ID}}: <input name="{{3:itemId}}"><br><br>
  {{0}}
  <button type="submit">Save</button>
</form>` },
  { g: 'form', p: 'input', l: 'html', t: 'Text field', d: 'One field per name.', c: `{{1:Name}}: <input name="{{2:name}}"><br><br>{{0}}` },
  { g: 'form', p: 'inputnum', l: 'html', t: 'Number field', d: 'The value still arrives as text: convert it on the server.', c: `{{1:Price}}: <input type="number" name="{{2:price}}"><br><br>{{0}}` },
  { g: 'form', p: 'page', l: 'html', t: 'Basic page', d: 'The whole of <code>public/index.html</code>.',
    c: `<!DOCTYPE html>
<html>
<head>
  <title>{{1:Inventory}}</title>
</head>
<body>
  <h1>{{1:Inventory}}</h1>
  {{0}}
</body>
</html>` },

  // ---------------- MongoDB
  { g: 'mongo', p: 'insert', t: 'insertOne', d: 'Adds one record. It also puts an <code>_id</code> on your object: <code>delete obj._id</code> before answering it.',
    c: `await {{1:items}}.insertOne({{2:item}});
delete {{2:item}}._id;{{0}}` },
  { g: 'mongo', p: 'findall', t: 'find: everything', d: '<code>hideId</code> leaves <code>_id</code> out. Always end with <code>.toArray()</code>.',
    c: `const {{1:all}} = await {{2:items}}.find({}, hideId).toArray();{{0}}` },
  { g: 'mongo', p: 'findlt', t: 'find with a comparison', d: '<code>$lt</code> less than, <code>$lte</code> at most, <code>$gt</code> more than, <code>$gte</code> at least, <code>$ne</code> not equal.',
    c: `const {{1:low}} = await {{2:items}}.find({ {{3:quantity}}: { {{4:$lt}}: {{5:10}} } }, hideId).toArray();{{0}}` },
  { g: 'mongo', p: 'findone', t: 'findOne', d: 'One record or <code>null</code>. Use it to check something exists before changing it.',
    c: `const {{1:one}} = await {{2:items}}.findOne({ {{3:itemId}}: {{4:req.params.itemId}} }, hideId);
if (!{{1:one}}) return res.status(404).json({ error: '{{5:Not found}}' });{{0}}` },
  { g: 'mongo', p: 'set', t: 'updateOne with $set', d: 'Change fields of one record. <code>matchedCount === 0</code> means nothing had that id.',
    c: `const r = await {{1:items}}.updateOne({ {{2:itemId}}: {{3:id}} }, { $set: { {{4:status}}: {{5:'Resolved'}} } });
if (r.matchedCount === 0) return res.status(404).json({ error: '{{6:Not found}}' });{{0}}` },
  { g: 'mongo', p: 'inc', t: '$inc: add to a number', d: 'Adds in the database; use a negative number to take away.',
    c: `await {{1:hospitals}}.updateOne({ {{2:hospitalId}}: {{3:id}} }, { $inc: { {{4:occupiedBeds}}: {{5:1}} } });{{0}}` },
  { g: 'mongo', p: 'push', t: '$push: add to an array', d: 'Adds one value to the end of an array field.',
    c: `await {{1:movies}}.updateOne({ {{2:movieId}}: {{3:id}} }, { $push: { {{4:ratings}}: {{5:stars}} } });{{0}}` },
  { g: 'mongo', p: 'many', t: 'updateMany', d: 'Changes every record that matches. <code>modifiedCount</code> says how many changed.',
    c: `const r = await {{1:employees}}.updateMany({ {{2:dept}}: {{3:req.params.dept}} }, { $inc: { {{4:salary}}: {{5:amount}} } });
res.json({ updated: r.modifiedCount });{{0}}` },
  { g: 'mongo', p: 'delmany', t: 'deleteOne / deleteMany', d: 'Both answer <code>deletedCount</code>.',
    c: `const r = await {{1:students}}.{{2:deleteMany}}({ {{3:examFee}}: {{4:0}} });
res.json({ deleted: r.deletedCount });{{0}}` },
  { g: 'mongo', p: 'count', t: 'countDocuments', d: 'How many match. Gives 0 when none do, no special case needed.',
    c: `const {{1:count}} = await {{2:employees}}.countDocuments({ {{3:dept}}: {{4:req.params.dept}} });{{0}}` },
  { g: 'mongo', p: 'sort', t: 'sort and limit', d: '<code>-1</code> is highest first, <code>1</code> A to Z / lowest first. Several keys are used in order. <code>limit</code> needs a number.',
    c: `const {{1:top}} = await {{2:employees}}.find({}, hideId).sort({ {{3:salary}}: -1 }).limit({{4:n}}).toArray();{{0}}` },
  { g: 'mongo', p: 'search', t: 'Text search ($regex)', d: 'Finds the text anywhere in the field; <code>i</code> ignores capitals.',
    c: `const {{1:found}} = await {{2:movies}}.find({ {{3:title}}: { $regex: {{4:q}}, $options: 'i' } }, hideId).toArray();{{0}}` },

  // ---------------- Status codes
  { g: 'status', p: 's201', t: '201 Created', d: 'After storing something new.', c: `res.status(201).json({{1:item}});{{0}}` },
  { g: 'status', p: 's400', t: '400 Bad input', d: 'Check the input <b>before</b> changing anything. The <code>return</code> stops the route.',
    c: `if ({{1:!allowed.includes(status)}}) return res.status(400).json({ error: '{{2:Invalid status}}' });{{0}}` },
  { g: 'status', p: 's404', t: '404 Not found', d: 'When the id in the path matches nothing.',
    c: `if (!{{1:found}}) return res.status(404).json({ error: '{{2:Not found}}' });{{0}}` },
  { g: 'status', p: 's409', t: '409 Conflict (duplicate)', d: 'The input is fine but clashes with what is stored.',
    c: `if (await {{1:registrations}}.findOne({ {{2:regId}}: {{3:req.body.regId}} })) {
  return res.status(409).json({ error: '{{4:Duplicate regId}}' });
}{{0}}` },
  { g: 'status', p: 'allowed', t: 'Allowed values list', d: 'One list, checked with <code>includes</code>.',
    c: `const allowed = [{{1:'In Progress', 'Resolved'}}];
if (!allowed.includes({{2:req.body.status}})) return res.status(400).json({ error: '{{3:Invalid status}}' });{{0}}` },

  // ---------------- Lab files
  { g: 'files', p: 'setup', l: 'shell', t: 'setup.sh', d: 'Runs once before the tests. Without <code>npm install</code>, express and mongodb are not found.',
    c: `npm install{{0}}` },
  { g: 'files', p: 'start', l: 'shell', t: 'start.sh', d: 'Starts your server and keeps it running (do not add &amp; at the end).',
    c: `exec node server.js{{0}}` },
];

// ---------- convert {{n:text}} markers
function snippetToMonaco(c) {
  return c.replace(/\\/g, '\\\\').replace(/\$/g, '\\$')
    .replace(/\{\{(\d+):([^}]*(?:\}(?!\})[^}]*)*)\}\}/g, (_, n, t) => '${' + n + ':' + t.replace(/\}/g, '\\}') + '}')
    .replace(/\{\{(\d+)\}\}/g, (_, n) => '$' + n);
}
function snippetToText(c) {
  return c.replace(/\{\{\d+:([^}]*(?:\}(?!\})[^}]*)*)\}\}/g, '$1').replace(/\{\{\d+\}\}/g, '');
}

// ---------- hover help: what a word does
const HOVER = {
  getElementById: ['document.getElementById("id")', 'Finds the element with that id on the page, or null if there is none.'],
  addEventListener: ['el.addEventListener("click", function () { … })', 'Runs the function every time the event happens.'],
  textContent: ['el.textContent', 'The text inside a span, p or div. Inputs use .value instead.'],
  value: ['input.value', 'What is typed in an input box, always as text. (On a Map, values() gives every value.)'],
  trim: ['text.trim()', 'The text without spaces at the start and end.'],
  toUpperCase: ['text.toUpperCase()', 'The text in capitals.'],
  Number: ['Number(text)', 'Turns text into a number. "abc" gives NaN, and "" or "   " gives 0.'],
  isNaN: ['isNaN(x)', 'True when x is not a number (NaN). Does not catch the empty box: Number("") is 0.'],
  isInteger: ['Number.isInteger(x)', 'True only for whole numbers: false for 2.5, NaN and text.'],
  trunc: ['Math.trunc(x)', 'Cuts off the decimal part: 6.9 → 6, -0.5 → -0.'],
  round: ['Math.round(x)', 'Nearest whole number. Math.round(x * 10) / 10 rounds to 1 decimal.'],
  toFixed: ['n.toFixed(2)', 'Text with exactly that many decimals: (800).toFixed(2) is "800.00".'],
  padStart: ['text.padStart(3, "0")', 'Fills on the left up to the length: "7" → "007".'],
  test: ['/pattern/.test(text)', 'True when the text matches the pattern.'],
  includes: ['list.includes(x)', 'True when the array (or text) contains x.'],
  filter: ['list.filter(x => test)', 'A new array with only the items that pass the test.'],
  map: ['list.map(x => change)', 'A new array with each item changed.'],
  find: ['list.find(x => test)  ·  collection.find(filter, options)', 'Array: the first match or undefined. MongoDB: matching records; end with .toArray().'],
  forEach: ['list.forEach(x => { … })', 'Runs code for each item; gives back nothing.'],
  push: ['list.push(x)', 'Adds x to the end of the array.'],
  has: ['map.has(key)', 'True when the Map has that key.'],
  set: ['map.set(key, value)', 'Stores the value under the key.'],
  return: ['return value', 'Ends the function and gives the value back. Without it the caller gets undefined.'],
  express: ['const app = express()', 'Makes the web server app.'],
  urlencoded: ['app.use(express.urlencoded({ extended: false }))', 'Reads form posts into req.body.'],
  json: ['express.json()  ·  res.json(data)', 'express.json() reads JSON bodies into req.body. res.json(data) answers with JSON.'],
  static: ['app.use(express.static(path.join(__dirname, "public")))', 'Serves the files in public/, so GET / shows public/index.html.'],
  listen: ['app.listen(port, () => …)', 'Starts the server on the port. In the lab, the port is process.env.HOSTABLE_PORT_1.'],
  HOSTABLE_PORT_1: ['process.env.HOSTABLE_PORT_1', 'The port the lab tells your server to use. Text: wrap it in Number().'],
  MONGODB_URI: ['process.env.MONGODB_URI', 'The database address the lab gives you. Use client.db() with no name.'],
  params: ['req.params.id', 'The parts of the path written with a colon in the route: /items/:id.'],
  query: ['req.query.name', 'Values after ? in the address: /items?name=Pen. Missing ones are undefined.'],
  body: ['req.body.field', 'What the form or JSON sent. Form values are always text.'],
  status: ['res.status(404).json({ … })', 'Sets the answer code. Put return before it inside an if, to stop the route.'],
  redirect: ['res.redirect("/")', 'Sends the browser to another address. The lab APIs answer JSON instead.'],
  MongoClient: ['new MongoClient(process.env.MONGODB_URI)', 'The connection to MongoDB (official driver, not mongoose).'],
  db: ['client.db()', 'The database. With no name it uses the one in the address, as the lab needs.'],
  collection: ["client.db().collection('items')", 'One collection: a list of records like a table.'],
  insertOne: ['await col.insertOne(obj)', 'Stores one record and adds _id to obj. Delete obj._id before answering it.'],
  insertMany: ['await col.insertMany([a, b])', 'Stores several records.'],
  findOne: ['await col.findOne(filter, hideId)', 'One record or null.'],
  toArray: ['await cursor.toArray()', 'Turns the result of find() into an array you can answer.'],
  updateOne: ['await col.updateOne(filter, { $set: { … } })', 'Changes the first match. Look at matchedCount to know if anything matched.'],
  updateMany: ['await col.updateMany(filter, { $inc: { … } })', 'Changes every match. modifiedCount says how many.'],
  deleteOne: ['await col.deleteOne(filter)', 'Removes the first match. deletedCount is 1 or 0.'],
  deleteMany: ['await col.deleteMany(filter)', 'Removes every match. deletedCount says how many.'],
  countDocuments: ['await col.countDocuments(filter)', 'How many records match: 0 if none.'],
  sort: ['.sort({ field: -1 })', '-1 highest first, 1 lowest / A to Z first. Several keys are used in order.'],
  limit: ['.limit(n)', 'At most n records. n must be a number.'],
  projection: ['{ projection: { _id: 0 } }', 'Which fields to leave out (0) or keep (1).'],
  matchedCount: ['r.matchedCount', 'How many records the update matched. 0 means no such id: answer 404.'],
  modifiedCount: ['r.modifiedCount', 'How many records the update actually changed.'],
  deletedCount: ['r.deletedCount', 'How many records were removed.'],
  $set: ['{ $set: { field: value } }', 'Sets fields to new values.'],
  $inc: ['{ $inc: { field: 1 } }', 'Adds to a number field (negative takes away).'],
  $push: ['{ $push: { list: value } }', 'Adds a value to the end of an array field.'],
  $lt: ['{ field: { $lt: 10 } }', 'Less than. $lte: at most. $gt: more than. $gte: at least.'],
  $lte: ['{ field: { $lte: 10 } }', 'At most (less than or equal).'],
  $gt: ['{ field: { $gt: 10 } }', 'More than.'],
  $gte: ['{ field: { $gte: 10 } }', 'At least (more than or equal).'],
  $ne: ['{ field: { $ne: value } }', 'Not equal.'],
  $regex: ["{ field: { $regex: text, $options: 'i' } }", 'Text found anywhere in the field; i ignores capitals.'],
  async: ['async (req, res) => { … }', 'Lets you use await inside the function.'],
  await: ['await promise', 'Waits for the database before going on. Only inside an async function.'],
};

// ---------- side bar view
const HELPER = { q: '', group: null, all: false };

function helperGroups() {
  if (HELPER.all || !S.q) return HELPER_GROUPS;
  return HELPER_GROUPS.filter(g => g.kinds.includes(S.q.kind));
}
function renderHelper() {
  const box = $('#helper-list'); if (!box) return;
  const groups = helperGroups();
  if (HELPER.group && !groups.find(g => g.id === HELPER.group)) HELPER.group = null;
  const words = HELPER.q.toLowerCase().split(/\s+/).filter(Boolean);
  const match = s => !words.length || words.every(w => (s.t + ' ' + s.p + ' ' + s.d + ' ' + s.c).toLowerCase().includes(w));
  const chips = `<div class="h-chips"><span class="h-chip${!HELPER.group ? ' on' : ''}" data-hg="">All topics</span>` + groups.map(g => `<span class="h-chip${HELPER.group === g.id ? ' on' : ''}" data-hg="${g.id}">${esc(g.title)}</span>`).join('') + '</div>';
  let html = chips, n = 0;
  for (const g of groups) {
    if (HELPER.group && g.id !== HELPER.group) continue;
    const list = SNIPPETS.filter(s => s.g === g.id && match(s));
    if (!list.length) continue;
    html += `<div class="ex-group">${esc(g.title)}</div>`;
    for (const s of list) {
      const i = SNIPPETS.indexOf(s); n++;
      html += `<div class="h-card">
        <div class="h-top"><span class="h-t">${esc(s.t)}</span><span class="h-p" title="Type this in the editor and press Tab">${esc(s.p)} ⇥</span></div>
        <div class="h-d">${s.d}</div>
        <pre class="h-code">${esc(snippetToText(s.c))}</pre>
        <div class="h-btns"><button class="btn" data-hi="${i}" title="Insert at the cursor in the open file"><i class="codicon codicon-insert"></i> Insert</button><button class="btn" data-hc="${i}"><i class="codicon codicon-copy"></i> Copy</button></div>
      </div>`;
    }
  }
  if (!n) html += '<div class="g-empty">Nothing matches. Try another word, or <a data-hall>search every topic</a>.</div>';
  box.innerHTML = html;
  box.querySelectorAll('[data-hg]').forEach(x => x.onclick = () => { HELPER.group = x.dataset.hg || null; renderHelper(); });
  box.querySelectorAll('[data-hi]').forEach(x => x.onclick = () => insertSnippet(SNIPPETS[x.dataset.hi]));
  box.querySelectorAll('[data-hc]').forEach(x => x.onclick = () => navigator.clipboard.writeText(snippetToText(SNIPPETS[x.dataset.hc].c)).then(() => notify('info', 'Copied.', { timeout: 2000 })));
  box.querySelectorAll('[data-hall]').forEach(x => x.onclick = () => { HELPER.all = true; HELPER.group = null; syncHelperScope(); renderHelper(); });
  const sc = $('#helper-scope');
  if (sc) sc.textContent = HELPER.all || !S.q ? 'Every topic' : `For ${S.q.kind === 'crud' ? 'Form + CRUD' : 'closures'}`;
}
function syncHelperScope() { const b = $('#helper-scope'); if (b) b.classList.toggle('on', !HELPER.all); }

function insertSnippet(s) {
  const lang = s.l || 'javascript';
  const edr = focusedEditor();
  if (!edr) {
    const want = lang === 'html' ? 'public/index.html' : lang === 'shell' ? (s.p === 'start' ? 'start.sh' : 'setup.sh') : S.q && S.q.kind === 'crud' ? 'server.js' : 'script.js';
    return notify('info', `Open a file first (for this one, <code>${want}</code>) and put the cursor where the code goes. Or use Copy.`);
  }
  const fileLang = edr.getModel().getLanguageId();
  if (fileLang !== lang) notify('info', `Heads up: this is ${lang === 'html' ? 'HTML' : lang === 'shell' ? 'a shell line' : 'JavaScript'}, and the open file is ${LANG_NAME[fileLang] || fileLang}.`, { timeout: 4000 });
  edr.focus();
  edr.getContribution('snippetController2').insert(snippetToMonaco(s.c));
}

function openHelper(group) {
  if (group) { HELPER.group = group; HELPER.q = ''; const inp = $('#helper-search'); if (inp) inp.value = ''; if (!helperGroups().find(g => g.id === group)) HELPER.all = true; syncHelperScope(); }
  setView('helper');
}

// ---------- editor: autocomplete and hovers (called once Monaco has loaded)
function setupHelperEditor() {
  const forLang = lang => SNIPPETS.filter(s => (s.l || 'javascript') === lang);
  for (const lang of ['javascript', 'html', 'shell']) {
    monaco.languages.registerCompletionItemProvider(lang, {
      provideCompletionItems(model, pos) {
        const w = model.getWordUntilPosition(pos);
        const range = { startLineNumber: pos.lineNumber, endLineNumber: pos.lineNumber, startColumn: w.startColumn, endColumn: w.endColumn };
        return { suggestions: forLang(lang).map(s => ({
          label: { label: s.p, description: s.t },
          kind: monaco.languages.CompletionItemKind.Snippet,
          detail: 'FSD Lab: ' + s.t,
          documentation: { value: s.d.replace(/<\/?code>/g, '`').replace(/<\/?b>/g, '**').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') + '\n\n```' + (lang === 'shell' ? 'sh' : lang === 'html' ? 'html' : 'js') + '\n' + snippetToText(s.c) + '\n```' },
          insertText: snippetToMonaco(s.c),
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          sortText: '~' + s.p,
          range,
        })) };
      },
    });
  }
  monaco.languages.registerHoverProvider('javascript', {
    provideHover(model, pos) {
      const line = model.getLineContent(pos.lineNumber);
      // words may start with $ ($set, $lt): look around the cursor ourselves
      let a = pos.column - 1, b = pos.column - 1;
      while (a > 0 && /[\w$]/.test(line[a - 1])) a--;
      while (b < line.length && /[\w$]/.test(line[b])) b++;
      const word = line.slice(a, b);
      const h = HOVER[word] || HOVER[word.replace(/^\$+/, '$')];
      if (!h) return null;
      return {
        range: new monaco.Range(pos.lineNumber, a + 1, pos.lineNumber, b + 1),
        contents: [{ value: '**FSD Lab helper**' }, { value: '```js\n' + h[0] + '\n```' }, { value: h[1] }],
      };
    },
  });
}

COMMANDS.push(
  { id: 'view.helper', title: 'View: Show Code Helper (syntax snippets)', run: () => setView('helper') },
);
