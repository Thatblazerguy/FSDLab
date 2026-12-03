/* ============================================================
   Question bank: briefs, files, tests, reference solutions and
   planted mistakes (used by the #selftest page).
   ============================================================ */
const QUESTIONS = (() => {
  const { ok, eq, has, byKey, Fail, show } = LAB;

  const page = (title, body) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
</head>
<body>
  <h1>${title}</h1>
${body}
  <script src="script.js"></script>
</body>
</html>
`;

  const serverStarter = (todos) => `const express = require('express');
const { MongoClient } = require('mongodb');
const path = require('path');

const app = express();
const port = Number(process.env.HOSTABLE_PORT_1) || 3000;

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// TODO: connect to MongoDB with process.env.MONGODB_URI and use client.db()

${todos.map(t => '// TODO: ' + t).join('\n')}

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
`;
  const serverHead = (coll, name) => `const express = require('express');
const { MongoClient } = require('mongodb');
const path = require('path');

const app = express();
const port = Number(process.env.HOSTABLE_PORT_1) || 3000;

app.use(express.urlencoded({ extended: false }));   // form data -> req.body
app.use(express.json());                            // JSON data -> req.body
app.use(express.static(path.join(__dirname, 'public')));  // GET / -> public/index.html

const client = new MongoClient(process.env.MONGODB_URI);
const ${name} = client.db().collection('${coll}');
const hideId = { projection: { _id: 0 } };
`;
  const serverTail = `
app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
`;
  const htmlStarter = (title, what) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
</head>
<body>
  <h1>${title}</h1>
  <!-- TODO: ${what} -->
</body>
</html>
`;
  const formPage = (title, action, fields) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
</head>
<body>
  <h1>${title}</h1>
  <form method="post" action="${action}">
${fields.map(([n, label, type]) => `    ${label}: <input name="${n}"${type ? ` type="${type}"` : ''}><br><br>`).join('\n')}
    <button type="submit">Save</button>
  </form>
</body>
</html>
`;
  const pkg = name => `{
  "name": "${name}",
  "private": true,
  "dependencies": {
    "express": "^4",
    "mongodb": "^6"
  }
}
`;

  const Q = [];

  /* ======================= C1 ======================= */
  Q.push({
    id: 'c1', code: 'C1', kind: 'closure', title: 'Day Number to Day Name', sample: true,
    overview: `<p>Write a page that turns a day number into the day's name, Monday being day 1. The page <code>index.html</code> is given: a text box <code>dayNumber</code>, a button <code>convertBtn</code> and a box <code>dayName</code>. Write <code>script.js</code> so that clicking <code>convertBtn</code> reads what was typed in <code>dayNumber</code> and writes the answer into <code>dayName</code>.</p>
<p>Use a closure: write a function <code>createDayConverter()</code> that keeps the list of day names inside it and returns a function. The returned function takes the text the user typed and returns the day name or <code>Bad Number</code>. The page uses that returned function.</p>`,
    rules: ['1 is Monday, 2 Tuesday, 3 Wednesday, 4 Thursday, 5 Friday, 6 Saturday, 7 Sunday.', 'A number less than 1 or greater than 7 gives <code>Bad Number</code>.', 'Anything that is not a number (such as <code>abc</code>, or an empty box) gives <code>Bad Number</code>.', 'A decimal from 1 to 7 (inclusive) has its decimal part cut off first: <code>6.9</code> gives the name for 6. A decimal above 7, such as <code>7.5</code>, is greater than 7 and gives <code>Bad Number</code>.'],
    names: [['createDayConverter', 'the function that returns the converter'], ['Bad Number', 'the text for a number outside 1 to 7 or anything that is not a number'], ['script.js', 'your script, loaded by the given index.html']],
    examples: [{ t: 'A whole number', i: 'Type 4 in dayNumber and click Convert', o: 'Thursday', w: '4 is from 1 to 7.' }, { t: 'A decimal inside the range', i: 'Type 6.9 and click Convert', o: 'Saturday', w: 'The decimal part is cut off, leaving 6.' }, { t: 'Outside the range', i: 'Type 8 and click Convert', o: 'Bad Number', w: '8 is greater than 7.' }],
    keys: ['<code>Number()</code> gives <code>NaN</code> for text that is not a number, and <b>0</b> for an empty box.', 'Check the range on the number <b>as typed</b>, then use <code>Math.trunc()</code>.'],
    html: page('Day Number to Day Name', `  <div>
    <label for="dayNumber">Day Number:</label>
    <input type="text" id="dayNumber" name="dayNumber">
    <button type="button" id="convertBtn">Convert</button>
  </div>
  <div>
    <label for="dayName">Day Name:</label>
    <input type="text" id="dayName" name="dayName" readonly>
  </div>`),
    starter: { 'script.js': `// Write createDayConverter() here: it keeps the list of day names and returns a function
// that turns what the user typed into a day name or "Bad Number".
// When #convertBtn is clicked, read #dayNumber and write the result into #dayName.
` },
    solution: { 'script.js': `// Outer function: keeps the list of day names private
function createDayConverter() {
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  // Inner function (the closure): uses "days" from the outer function
  return function (text) {
    const num = Number(text);                      // "abc" -> NaN

    if (String(text).trim() === "" || isNaN(num)) return "Bad Number";
    if (num < 1 || num > 7) return "Bad Number";   // range on the number as typed
    return days[Math.trunc(num) - 1];              // 6.9 -> 6 -> Saturday
  };
}

const convert = createDayConverter();

document.getElementById("convertBtn").addEventListener("click", function () {
  const typed = document.getElementById("dayNumber").value;
  document.getElementById("dayName").value = convert(typed);   // <input> uses .value
});
` },
    mutants: [
      { why: 'Math.trunc before the range check', f: 'script.js', a: 'const num = Number(text);', b: 'const num = Math.trunc(Number(text));' },
      { why: 'parseInt instead of Number', f: 'script.js', a: 'const num = Number(text);', b: 'const num = parseInt(text);' },
      { why: 'textContent on an <input>', f: 'script.js', a: 'document.getElementById("dayName").value =', b: 'document.getElementById("dayName").textContent =' },
      { why: 'day list outside the closure', f: 'script.js', a: 'function createDayConverter() {\n  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];', b: 'const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];\nfunction createDayConverter() {' },
      { why: 'everything inside DOMContentLoaded', f: 'script.js', a: '// Outer function: keeps the list of day names private\nfunction', b: 'document.addEventListener("DOMContentLoaded", () => {\nfunction', end: '\n});\n' },
    ],
    tests: (() => {
      const chk = (pairs) => async t => { const p = await t.page(); for (const [i, w] of pairs) await p.check('dayNumber', 'convertBtn', 'dayName', i, w, 'Convert'); };
      return [
        { name: 'Whole numbers 2, 4 and 6', run: chk([['2', 'Tuesday'], ['4', 'Thursday'], ['6', 'Saturday']]) },
        { name: 'First and last day: 1 and 7', run: chk([['1', 'Monday'], ['7', 'Sunday']]) },
        { name: 'Below the range: 0 and -3', run: chk([['0', 'Bad Number'], ['-3', 'Bad Number']]) },
        { name: 'Above the range: 8 and 100', run: chk([['8', 'Bad Number'], ['100', 'Bad Number']]) },
        { name: 'Not a number: abc and an empty box', hidden: true, run: chk([['abc', 'Bad Number'], ['', 'Bad Number'], ['   ', 'Bad Number']]) },
        { name: 'Decimals in range: 6.9 and 1.5', run: chk([['6.9', 'Saturday'], ['1.5', 'Monday']]) },
        { name: 'Decimals at the edges: 7.0, 7.5 and 0.5', hidden: true, run: chk([['7.0', 'Sunday'], ['7.5', 'Bad Number'], ['0.5', 'Bad Number']]) },
        { name: 'createDayConverter() returns a working converter', run: async t => { const p = await t.page(); const f = p.fn('createDayConverter'); const c = f(); ok(typeof c === 'function', 'createDayConverter() should return a function, it returned ' + show(c)); eq(c('3'), 'Wednesday', 'createDayConverter()("3")'); eq(c('9'), 'Bad Number', 'createDayConverter()("9")'); } },
        { name: 'The day list is kept inside createDayConverter', hidden: true, run: async t => { const p = await t.page(); const f = p.fn('createDayConverter'); ok(/Sunday/.test(f.toString()), 'the list of day names must be written inside createDayConverter (a closure keeps it private)'); } },
      ];
    })(),
  });

  /* ======================= C2 ======================= */
  Q.push({
    id: 'c2', code: 'C2', kind: 'closure', title: 'Month Number to Month Name',
    overview: `<p>The page has a text box <code>monthNumber</code>, a button <code>showBtn</code> and a <code>&lt;span id="monthName"&gt;</code>. Clicking <b>Show</b> reads the month number and shows the month's name in the span.</p>
<p>Write <code>createMonthConverter()</code>. It keeps the 12 month names inside it and returns a function that takes the typed text and returns the month name or <code>Bad Number</code>.</p>
<p><b>Read carefully: this rule is not the same as the Day Number lab.</b> Here the decimal part is removed <b>first</b>, and then the range is checked.</p>`,
    rules: ['1 is January … 12 is December.', 'Remove the decimal part first: <code>3.7</code> becomes 3 (March), <code>12.9</code> becomes 12 (December), <code>0.7</code> becomes 0.', 'After that, less than 1 or greater than 12 gives <code>Bad Number</code>.', 'Anything that is not a number, including an empty box, gives <code>Bad Number</code>.'],
    names: [['createMonthConverter', 'the function that returns the converter'], ['monthName', 'a <span>: write it with textContent'], ['Bad Number', 'the text for anything that is not a month']],
    examples: [{ t: 'A decimal', i: 'Type 3.7 and click Show', o: 'March', w: 'The decimal part is removed first, leaving 3.' }, { t: 'A decimal just above 12', i: 'Type 12.9 and click Show', o: 'December', w: '12.9 becomes 12 before the range is checked.' }, { t: 'Out of range', i: 'Type 13 and click Show', o: 'Bad Number', w: '13 is greater than 12.' }],
    keys: ['The output is a <code>&lt;span&gt;</code>, so use <code>.textContent</code>, not <code>.value</code>.', 'The order of “cut the decimal” and “check the range” changes the answer for 12.9 and 0.7.'],
    html: page('Month Number to Month Name', `  <input type="text" id="monthNumber">
  <button type="button" id="showBtn">Show</button>
  <p>Month: <span id="monthName"></span></p>`),
    starter: { 'script.js': `// Write createMonthConverter() here.
// When #showBtn is clicked, read #monthNumber and show the month in the <span id="monthName">.
` },
    solution: { 'script.js': `function createMonthConverter() {
  const months = ["January", "February", "March", "April", "May", "June",
                  "July", "August", "September", "October", "November", "December"];

  return function (text) {
    if (String(text).trim() === "" || isNaN(Number(text))) return "Bad Number";
    const num = Math.trunc(Number(text));      // remove the decimal part FIRST
    if (num < 1 || num > 12) return "Bad Number";
    return months[num - 1];
  };
}

const toMonth = createMonthConverter();

document.getElementById("showBtn").addEventListener("click", function () {
  const typed = document.getElementById("monthNumber").value;
  document.getElementById("monthName").textContent = toMonth(typed);   // <span> uses textContent
});
` },
    mutants: [
      { why: 'range checked before removing the decimal', f: 'script.js', a: 'const num = Math.trunc(Number(text));      // remove the decimal part FIRST\n    if (num < 1 || num > 12) return "Bad Number";', b: 'if (Number(text) < 1 || Number(text) > 12) return "Bad Number";\n    const num = Math.trunc(Number(text));' },
      { why: '.value on a <span>', f: 'script.js', a: 'document.getElementById("monthName").textContent =', b: 'document.getElementById("monthName").value =' },
      { why: 'no isNaN check', f: 'script.js', a: 'String(text).trim() === "" || isNaN(Number(text))', b: 'String(text).trim() === ""' },
    ],
    tests: (() => {
      const chk = pairs => async t => { const p = await t.page(); for (const [i, w] of pairs) await p.check('monthNumber', 'showBtn', 'monthName', i, w, 'Show'); };
      return [
        { name: 'Whole months 1, 6 and 12', run: chk([['1', 'January'], ['6', 'June'], ['12', 'December']]) },
        { name: 'Out of range: 0 and 13', run: chk([['0', 'Bad Number'], ['13', 'Bad Number']]) },
        { name: 'A decimal inside the range: 3.7', run: chk([['3.7', 'March']]) },
        { name: 'Decimals near the edges: 12.9, 0.7 and -0.5', hidden: true, run: chk([['12.9', 'December'], ['0.7', 'Bad Number'], ['-0.5', 'Bad Number']]) },
        { name: 'Not a number: abc, empty box, spaces', hidden: true, run: chk([['abc', 'Bad Number'], ['', 'Bad Number'], ['  ', 'Bad Number']]) },
        { name: 'createMonthConverter() returns a converter', run: async t => { const p = await t.page(); const c = p.fn('createMonthConverter')(); ok(typeof c === 'function', 'createMonthConverter() should return a function'); eq(c('5'), 'May', 'createMonthConverter()("5")'); } },
        { name: 'The month list is kept inside createMonthConverter', hidden: true, run: async t => { const p = await t.page(); ok(/December/.test(p.fn('createMonthConverter').toString()), 'the month names must be written inside createMonthConverter'); } },
      ];
    })(),
  });

  /* ======================= C3 ======================= */
  Q.push({
    id: 'c3', code: 'C3', kind: 'closure', title: 'Ticket Booking Counter',
    overview: `<p>A show has only <b>5 tickets</b>. The page has a button <code>bookBtn</code> and a paragraph <code>status</code>.</p>
<p>Write <code>ticketCounter()</code>. It sets <code>tickets = 0</code> and returns an inner function <code>bookTicket()</code>. Each call to <code>bookTicket()</code> books one ticket and <b>returns</b> the message. Every click of <b>Book Ticket</b> shows the returned message in <code>status</code>.</p>`,
    rules: ['A booking returns <code>Ticket booked. Total tickets: N</code>, where N is the new total.', 'After 5 tickets, a booking returns <code>Sold Out</code> and the count stays at 5.', 'Each call to <code>ticketCounter()</code> starts its own separate count at 0.', 'The count must be private: no global <code>tickets</code> variable.'],
    names: [['ticketCounter', 'the outer function; returns the booking function'], ['Ticket booked. Total tickets: N', 'the message for a booking'], ['Sold Out', 'the message once 5 tickets are booked']],
    examples: [{ t: 'Three clicks', i: 'Click Book Ticket 3 times', o: 'Ticket booked. Total tickets: 3', w: 'Each click adds one to the count kept in the closure.' }, { t: 'Sixth click', i: 'Click Book Ticket 6 times', o: 'Sold Out', w: 'Only 5 tickets exist.' }],
    keys: ['The inner function must <b>return</b> the message so the tests can call it directly.', 'Make one counter for the page with <code>const book = ticketCounter();</code> and call <code>book()</code> on every click.'],
    html: page('Ticket Booking', `  <button type="button" id="bookBtn">Book Ticket</button>
  <p id="status">No tickets booked</p>`),
    starter: { 'script.js': `// Write ticketCounter() here: it keeps the count and returns bookTicket().
// Each click on #bookBtn shows the returned message in #status.
` },
    solution: { 'script.js': `function ticketCounter() {
  let tickets = 0;                          // private count

  return function bookTicket() {
    if (tickets === 5) return "Sold Out";
    tickets++;
    return "Ticket booked. Total tickets: " + tickets;
  };
}

const book = ticketCounter();               // one counter for the page

document.getElementById("bookBtn").addEventListener("click", function () {
  document.getElementById("status").textContent = book();
});
` },
    mutants: [
      { why: 'global count', f: 'script.js', a: 'function ticketCounter() {\n  let tickets = 0;                          // private count', b: 'let tickets = 0;\nfunction ticketCounter() {' },
      { why: 'off-by-one limit', f: 'script.js', a: 'if (tickets === 5)', b: 'if (tickets === 6)' },
      { why: 'console.log instead of return', f: 'script.js', a: 'return "Ticket booked. Total tickets: " + tickets;', b: 'console.log("Ticket booked. Total tickets: " + tickets);' },
      { why: 'new counter on every click', f: 'script.js', a: 'textContent = book();', b: 'textContent = ticketCounter()();' },
    ],
    tests: (() => {
      const clicks = async (p, n) => { p.requireScript(); for (let i = 0; i < n; i++) await p.click('bookBtn'); return p.read('status'); };
      return [
        { name: 'One click books ticket 1', run: async t => { const p = await t.page(); eq(await clicks(p, 1), 'Ticket booked. Total tickets: 1', '#status after 1 click'); } },
        { name: 'Three clicks show a total of 3', run: async t => { const p = await t.page(); eq(await clicks(p, 3), 'Ticket booked. Total tickets: 3', '#status after 3 clicks'); } },
        { name: 'Fifth ticket books, sixth is Sold Out', hidden: true, run: async t => { const p = await t.page(); eq(await clicks(p, 5), 'Ticket booked. Total tickets: 5', '#status after 5 clicks'); eq(await clicks(p, 1), 'Sold Out', '#status after 6 clicks'); eq(await clicks(p, 1), 'Sold Out', '#status after 7 clicks'); } },
        { name: 'ticketCounter() returns a booking function', run: async t => { const p = await t.page(); const b = p.fn('ticketCounter')(); ok(typeof b === 'function', 'ticketCounter() should return a function'); eq(b(), 'Ticket booked. Total tickets: 1', 'first call of the returned function'); eq(b(), 'Ticket booked. Total tickets: 2', 'second call'); } },
        { name: 'Each counter is separate', hidden: true, run: async t => { const p = await t.page(); const tc = p.fn('ticketCounter'); const a = tc(); a(); a(); const b = tc(); eq(b(), 'Ticket booked. Total tickets: 1', 'a new counter after another booked 2'); eq(a(), 'Ticket booked. Total tickets: 3', 'the first counter again'); } },
        { name: 'The count is private', hidden: true, run: async t => { const p = await t.page(); p.requireScript(); ok(!p.hasGlobal('tickets'), 'tickets is a global variable; declare it inside ticketCounter()'); } },
      ];
    })(),
  });

  /* ======================= C4 ======================= */
  Q.push({
    id: 'c4', code: 'C4', kind: 'closure', title: 'Bank Account',
    overview: `<p>Write <code>createAccount(openingBalance)</code>. It keeps the balance <b>private</b> and returns an object with three methods: <code>deposit(text)</code>, <code>withdraw(text)</code> and <code>getBalance()</code>. Both <code>deposit</code> and <code>withdraw</code> take the text typed by the user.</p>
<p>The page makes one account with <code>createAccount(1000)</code>. It has a text box <code>amount</code>, buttons <code>depositBtn</code> and <code>withdrawBtn</code>, a paragraph <code>message</code> and a paragraph <code>balance</code>. After each click, <code>message</code> shows what the method returned and <code>balance</code> shows <code>Balance: </code> followed by <code>getBalance()</code>.</p>`,
    rules: ['An amount must be a number greater than 0, otherwise the method returns <code>Invalid Amount</code> and the balance does not change. This includes <code>0</code>, negative numbers, <code>abc</code> and an empty box. Decimals are allowed.', 'Withdrawing more than the balance returns <code>Insufficient Funds</code> and changes nothing. Withdrawing exactly the whole balance is allowed.', 'A deposit or withdrawal that works returns <code>OK</code>.', '<code>getBalance()</code> returns the balance as a <b>number</b>.', 'The balance is private: <code>account.balance</code> is <code>undefined</code>, and setting it does not change the real balance.'],
    names: [['createAccount', 'the function that makes an account'], ['deposit, withdraw, getBalance', 'the three methods'], ['OK / Invalid Amount / Insufficient Funds', 'the three answers'], ['Balance: N', 'the text in #balance']],
    examples: [{ t: 'Deposit', i: 'Type 500, click Deposit', o: 'message: OK\nbalance: Balance: 1500', w: '1000 + 500.' }, { t: 'Too much', i: 'Type 5000, click Withdraw', o: 'message: Insufficient Funds\nbalance: Balance: 1000', w: 'You cannot take out more than 1000.' }],
    keys: ['Return an <b>object of functions</b>; they all share the same private <code>balance</code>.', 'Write a small helper inside the closure to read and check the amount once.'],
    html: page('Bank Account', `  <input type="text" id="amount">
  <button type="button" id="depositBtn">Deposit</button>
  <button type="button" id="withdrawBtn">Withdraw</button>
  <p id="message"></p>
  <p id="balance">Balance: 1000</p>`),
    starter: { 'script.js': `// Write createAccount(openingBalance) here: it returns { deposit, withdraw, getBalance }.
// The page uses createAccount(1000). After each click, show the returned text in #message
// and "Balance: " + getBalance() in #balance.
` },
    solution: { 'script.js': `function createAccount(openingBalance) {
  let balance = openingBalance;                 // private

  function readAmount(text) {                   // null when the amount is not allowed
    const amount = Number(text);
    if (String(text).trim() === "" || isNaN(amount) || amount <= 0) return null;
    return amount;
  }

  return {
    deposit(text) {
      const a = readAmount(text);
      if (a === null) return "Invalid Amount";
      balance += a;
      return "OK";
    },
    withdraw(text) {
      const a = readAmount(text);
      if (a === null) return "Invalid Amount";
      if (a > balance) return "Insufficient Funds";
      balance -= a;
      return "OK";
    },
    getBalance() {
      return balance;
    }
  };
}

const account = createAccount(1000);

function show(result) {
  document.getElementById("message").textContent = result;
  document.getElementById("balance").textContent = "Balance: " + account.getBalance();
}

document.getElementById("depositBtn").addEventListener("click", function () {
  show(account.deposit(document.getElementById("amount").value));
});
document.getElementById("withdrawBtn").addEventListener("click", function () {
  show(account.withdraw(document.getElementById("amount").value));
});
` },
    mutants: [
      { why: 'cannot withdraw the whole balance', f: 'script.js', a: 'if (a > balance)', b: 'if (a >= balance)' },
      { why: '0 accepted as an amount', f: 'script.js', a: 'amount <= 0) return null;', b: 'amount < 0) return null;' },
      { why: 'balance exposed on the object', f: 'script.js', a: '  return {\n    deposit(text) {', b: '  return {\n    balance: balance,\n    deposit(text) {' },
      { why: 'no Number() on the amount', f: 'script.js', a: 'const amount = Number(text);', b: 'const amount = text;' },
    ],
    tests: (() => {
      const act = async (p, btn, amt) => { p.requireScript(); p.type('amount', amt); await p.click(btn); return [p.read('message'), p.read('balance')]; };
      return [
        { name: 'Deposit 500 on the page', run: async t => { const p = await t.page(); eq(await act(p, 'depositBtn', '500'), ['OK', 'Balance: 1500'], '[#message, #balance] after depositing 500'); } },
        { name: 'Withdraw 300 on the page', run: async t => { const p = await t.page(); eq(await act(p, 'withdrawBtn', '300'), ['OK', 'Balance: 700'], '[#message, #balance] after withdrawing 300'); } },
        { name: 'Withdraw more than the balance', run: async t => { const p = await t.page(); eq(await act(p, 'withdrawBtn', '5000'), ['Insufficient Funds', 'Balance: 1000'], '[#message, #balance] after withdrawing 5000'); } },
        { name: 'Withdraw exactly the whole balance', hidden: true, run: async t => { const p = await t.page(); eq(await act(p, 'withdrawBtn', '1000'), ['OK', 'Balance: 0'], '[#message, #balance] after withdrawing 1000'); } },
        { name: 'Invalid amounts: abc, empty, -50 and 0', hidden: true, run: async t => { const p = await t.page(); for (const a of ['abc', '', '-50', '0']) for (const b of ['depositBtn', 'withdrawBtn']) eq(await act(p, b, a), ['Invalid Amount', 'Balance: 1000'], `[#message, #balance] for ${show(a)} with #${b}`); } },
        { name: 'createAccount() methods work directly', run: async t => { const p = await t.page(); const acc = p.fn('createAccount')(200); ok(acc && typeof acc.deposit === 'function', 'createAccount() should return an object with deposit, withdraw and getBalance'); eq(acc.deposit('50.5'), 'OK', 'deposit("50.5")'); eq(acc.getBalance(), 250.5, 'getBalance() after depositing 50.5 into 200'); eq(acc.withdraw('0.5'), 'OK', 'withdraw("0.5")'); eq(acc.getBalance(), 250, 'getBalance()'); } },
        { name: 'The balance is private', hidden: true, run: async t => { const p = await t.page(); const acc = p.fn('createAccount')(300); eq(acc.balance, undefined, 'account.balance'); acc.balance = 99999; eq(acc.getBalance(), 300, 'getBalance() after setting account.balance = 99999'); } },
        { name: 'Two accounts are separate', hidden: true, run: async t => { const p = await t.page(); const mk = p.fn('createAccount'); const a = mk(100), b = mk(100); a.deposit('50'); eq([a.getBalance(), b.getBalance()], [150, 100], '[a, b] balances after depositing 50 into a'); } },
      ];
    })(),
  });

  /* ======================= C5 ======================= */
  Q.push({
    id: 'c5', code: 'C5', kind: 'closure', title: 'Student Marks (Private CIE and SEE)',
    overview: `<p>Write <code>createStudent(usn, subjectCode, subjectName, cie, see)</code>. All five values arrive as typed text. The CIE and SEE marks must stay <b>private</b>. It returns an object with <code>getTotal()</code> and <code>getDetails()</code>.</p>
<p>The page has text boxes <code>usn</code>, <code>subjectCode</code>, <code>subjectName</code>, <code>cie</code> and <code>see</code>, a button <code>totalBtn</code> and a paragraph <code>result</code>. Clicking <b>Show Total</b> shows <code>getDetails()</code> in <code>result</code>.</p>`,
    rules: ['CIE and SEE must each be a number from 0 to 50 (decimals allowed). Anything else, including an empty box, makes the marks invalid.', '<code>getTotal()</code> returns CIE + SEE as a <b>number</b>, or <code>null</code> when the marks are invalid.', '<code>getDetails()</code> returns <code>USN: 1MS23CS001, Subject: 23CSL57 - Full Stack Development, Total: 85</code>, or <code>Invalid Marks</code>.', '<code>student.cie</code> and <code>student.see</code> are <code>undefined</code>.'],
    names: [['createStudent', 'the function that makes a student'], ['getTotal, getDetails', 'the two methods'], ['Invalid Marks', 'the text for bad marks']],
    examples: [{ t: 'Valid marks', i: 'USN 1MS23CS001, code 23CSL57, name Full Stack Development, CIE 40, SEE 45', o: 'USN: 1MS23CS001, Subject: 23CSL57 - Full Stack Development, Total: 85', w: '40 + 45 = 85.' }, { t: 'CIE too high', i: 'CIE 51, SEE 45', o: 'Invalid Marks', w: 'CIE can be at most 50.' }],
    keys: ['Convert with <code>Number()</code> before adding, or <code>"40" + "45"</code> gives <code>"4045"</code>.', 'Spaces and punctuation in the output text must match exactly.'],
    html: page('Student Marks', `  USN: <input type="text" id="usn"><br>
  Subject Code: <input type="text" id="subjectCode"><br>
  Subject Name: <input type="text" id="subjectName"><br>
  CIE Marks: <input type="text" id="cie"><br>
  SEE Marks: <input type="text" id="see"><br>
  <button type="button" id="totalBtn">Show Total</button>
  <p id="result"></p>`),
    starter: { 'script.js': `// Write createStudent(usn, subjectCode, subjectName, cie, see) here.
// It returns { getTotal, getDetails } and keeps cie and see private.
// Clicking #totalBtn shows getDetails() in #result.
` },
    solution: { 'script.js': `function createStudent(usn, subjectCode, subjectName, cie, see) {
  const cieMarks = Number(cie), seeMarks = Number(see);           // private

  const valid = (text, n) => String(text).trim() !== "" && !isNaN(n) && n >= 0 && n <= 50;
  const marksOk = valid(cie, cieMarks) && valid(see, seeMarks);

  return {
    getTotal() {
      return marksOk ? cieMarks + seeMarks : null;
    },
    getDetails() {
      if (!marksOk) return "Invalid Marks";
      return "USN: " + usn + ", Subject: " + subjectCode + " - " + subjectName +
             ", Total: " + (cieMarks + seeMarks);
    }
  };
}

document.getElementById("totalBtn").addEventListener("click", function () {
  const v = id => document.getElementById(id).value;
  const student = createStudent(v("usn"), v("subjectCode"), v("subjectName"), v("cie"), v("see"));
  document.getElementById("result").textContent = student.getDetails();
});
` },
    mutants: [
      { why: '50 not allowed', f: 'script.js', a: 'n <= 50', b: 'n < 50' },
      { why: 'no Number() (text is joined)', f: 'script.js', a: 'const cieMarks = Number(cie), seeMarks = Number(see);', b: 'const cieMarks = cie, seeMarks = see;' },
      { why: 'marks exposed', f: 'script.js', a: '  return {\n    getTotal() {', b: '  return {\n    cie: cieMarks, see: seeMarks,\n    getTotal() {' },
    ],
    tests: (() => {
      const fill = async (p, u, c, n, ci, se) => { p.requireScript(); p.type('usn', u); p.type('subjectCode', c); p.type('subjectName', n); p.type('cie', ci); p.type('see', se); await p.click('totalBtn'); return p.read('result'); };
      return [
        { name: 'Valid marks on the page', run: async t => { const p = await t.page(); eq(await fill(p, '1MS23CS001', '23CSL57', 'Full Stack Development', '40', '45'), 'USN: 1MS23CS001, Subject: 23CSL57 - Full Stack Development, Total: 85', '#result'); } },
        { name: 'getTotal() returns a number', run: async t => { const p = await t.page(); const s = p.fn('createStudent')('1MS23CS002', '23CS51', 'DBMS', '30', '42'); eq(s.getTotal(), 72, 'getTotal()'); } },
        { name: 'Edges: 50 + 50 and 0 + 0', hidden: true, run: async t => { const p = await t.page(); eq(await fill(p, 'A1', 'S1', 'Maths', '50', '50'), 'USN: A1, Subject: S1 - Maths, Total: 100', '#result for 50 and 50'); eq(await fill(p, 'A1', 'S1', 'Maths', '0', '0'), 'USN: A1, Subject: S1 - Maths, Total: 0', '#result for 0 and 0'); } },
        { name: 'Invalid marks: 51, -1, abc, empty', run: async t => { const p = await t.page(); for (const [c, s] of [['51', '40'], ['40', '-1']]) eq(await fill(p, 'A1', 'S1', 'Maths', c, s), 'Invalid Marks', `#result for CIE ${show(c)}, SEE ${show(s)}`); } },
        { name: 'Invalid marks: text and empty boxes', hidden: true, run: async t => { const p = await t.page(); for (const [c, s] of [['abc', '40'], ['40', ''], ['', '']]) eq(await fill(p, 'A1', 'S1', 'Maths', c, s), 'Invalid Marks', `#result for CIE ${show(c)}, SEE ${show(s)}`); const st = p.fn('createStudent')('A', 'B', 'C', '60', '10'); eq(st.getTotal(), null, 'getTotal() for invalid marks'); } },
        { name: 'Decimal marks: 40.5 + 45', hidden: true, run: async t => { const p = await t.page(); eq(await fill(p, 'A1', 'S1', 'Maths', '40.5', '45'), 'USN: A1, Subject: S1 - Maths, Total: 85.5', '#result'); } },
        { name: 'CIE and SEE are private', hidden: true, run: async t => { const p = await t.page(); const s = p.fn('createStudent')('A', 'B', 'C', '20', '30'); eq([s.cie, s.see], [undefined, undefined], '[student.cie, student.see]'); ok(!JSON.stringify(s).includes('20'), 'the marks can be seen on the returned object; keep them in variables inside createStudent'); } },
      ];
    })(),
  });

  /* ======================= C6 ======================= */
  Q.push({
    id: 'c6', code: 'C6', kind: 'closure', title: 'Discount Calculator',
    overview: `<p>Write a factory <code>makeDiscounter(percent)</code>. It remembers the percent and returns a function that takes the typed price and returns the final price after the discount.</p>
<p>The page offers a festival discount of <b>20%</b>: it uses <code>makeDiscounter(20)</code>. It has a text box <code>price</code>, a button <code>applyBtn</code> and a read-only box <code>finalPrice</code>.</p>`,
    rules: ['Final price = price − price × percent ÷ 100, shown with exactly 2 decimals: <code>Final Price: 800.00</code>.', 'A price that is not a number, is empty, or is negative gives <code>Invalid Price</code>. A price of 0 is allowed.', 'Every discounter keeps its own percent: <code>makeDiscounter(10)</code> and <code>makeDiscounter(50)</code> do not affect each other.'],
    names: [['makeDiscounter', 'the factory function'], ['Final Price: N', 'the answer, N with 2 decimals'], ['Invalid Price', 'the answer for a bad price'], ['finalPrice', 'an <input>: write it with .value']],
    examples: [{ t: 'On the page', i: 'Type 1000, click Apply', o: 'Final Price: 800.00', w: '20% of 1000 is 200.' }, { t: 'Another discounter', i: 'makeDiscounter(25)("200")', o: 'Final Price: 150.00', w: 'The returned function remembers 25.' }],
    keys: ['<code>toFixed(2)</code> gives exactly two decimals as text.', 'The outer function’s parameter is part of the closure too.'],
    html: page('Festival Discount', `  Price: <input type="text" id="price">
  <button type="button" id="applyBtn">Apply</button><br>
  <input type="text" id="finalPrice" readonly>`),
    starter: { 'script.js': `// Write makeDiscounter(percent) here: it returns a function that takes the typed price.
// The page uses makeDiscounter(20). Clicking #applyBtn writes the answer into #finalPrice.
` },
    solution: { 'script.js': `function makeDiscounter(percent) {
  return function (priceText) {
    const price = Number(priceText);
    if (String(priceText).trim() === "" || isNaN(price) || price < 0) return "Invalid Price";
    const final = price - (price * percent) / 100;
    return "Final Price: " + final.toFixed(2);
  };
}

const festival = makeDiscounter(20);

document.getElementById("applyBtn").addEventListener("click", function () {
  const typed = document.getElementById("price").value;
  document.getElementById("finalPrice").value = festival(typed);
});
` },
    mutants: [
      { why: 'no toFixed(2)', f: 'script.js', a: 'final.toFixed(2)', b: 'final' },
      { why: 'negative prices allowed', f: 'script.js', a: ' || price < 0) return', b: ') return' },
      { why: 'percent hard-coded', f: 'script.js', a: '(price * percent) / 100', b: '(price * 20) / 100' },
    ],
    tests: (() => {
      const chk = pairs => async t => { const p = await t.page(); for (const [i, w] of pairs) await p.check('price', 'applyBtn', 'finalPrice', i, w, 'Apply'); };
      return [
        { name: '20% off 1000 on the page', run: chk([['1000', 'Final Price: 800.00']]) },
        { name: 'Two decimals: 49.99', run: chk([['49.99', 'Final Price: 39.99']]) },
        { name: 'Invalid prices: abc, empty, -5', hidden: true, run: chk([['abc', 'Invalid Price'], ['', 'Invalid Price'], ['-5', 'Invalid Price']]) },
        { name: 'A price of 0', hidden: true, run: chk([['0', 'Final Price: 0.00']]) },
        { name: 'makeDiscounter(25) works directly', run: async t => { const p = await t.page(); const d = p.fn('makeDiscounter')(25); ok(typeof d === 'function', 'makeDiscounter(25) should return a function'); eq(d('200'), 'Final Price: 150.00', 'makeDiscounter(25)("200")'); } },
        { name: 'Each discounter keeps its own percent', hidden: true, run: async t => { const p = await t.page(); const mk = p.fn('makeDiscounter'); const d10 = mk(10), d50 = mk(50); eq(d10('100'), 'Final Price: 90.00', 'makeDiscounter(10)("100")'); eq(d50('100'), 'Final Price: 50.00', 'makeDiscounter(50)("100")'); eq(d10('59.9'), 'Final Price: 53.91', 'makeDiscounter(10)("59.9") again'); } },
      ];
    })(),
  });

  /* ======================= C7 ======================= */
  Q.push({
    id: 'c7', code: 'C7', kind: 'closure', title: 'PIN Lock', extra: true,
    overview: `<p>A locker opens with a 4-digit PIN. After <b>3 wrong PINs</b> it locks for good. The page has a text box <code>pin</code>, a button <code>unlockBtn</code> and a paragraph <code>message</code>.</p>
<p>Write <code>createLock(pin)</code>. It remembers the correct PIN and how many wrong tries were made, and returns a function that takes the typed text and returns the message. The page uses <code>createLock("4321")</code>.</p>`,
    rules: ['The correct PIN returns <code>Access Granted</code> and sets the count of wrong tries back to 0.', 'A wrong PIN returns <code>Wrong PIN. Attempts left: N</code> (N is 2 after the first wrong PIN, 1 after the second).', 'The third wrong PIN in a row returns <code>Locked</code>. From then on <b>everything</b> returns <code>Locked</code>, even the correct PIN.', 'Text that is not exactly 4 digits (after trimming spaces), such as <code>12</code>, <code>abcd</code>, <code>12345</code> or an empty box, returns <code>Invalid PIN</code> and does <b>not</b> count as a wrong try.', 'Each call to <code>createLock()</code> makes its own separate lock.'],
    names: [['createLock', 'the outer function; returns the function that checks a PIN'], ['Access Granted / Wrong PIN. Attempts left: N / Locked / Invalid PIN', 'the four answers'], ['message', 'a <p>: write it with textContent']],
    examples: [{ t: 'Correct PIN', i: 'Type 4321, click Unlock', o: 'Access Granted', w: 'It matches the PIN given to createLock.' }, { t: 'One wrong PIN', i: 'Type 1111, click Unlock', o: 'Wrong PIN. Attempts left: 2', w: 'One of the 3 tries is used up.' }, { t: 'Three wrong PINs', i: 'Type 1111, 2222, 3333 (clicking Unlock each time)', o: 'Locked', w: 'The third wrong PIN locks it.' }],
    keys: ['Keep <b>two</b> private variables: the wrong-try count and whether it is locked.', 'Check the format first (<code>/^\\d{4}$/</code>), so bad text never uses up a try.', 'Compare text with text: the PIN <code>"0123"</code> would lose its 0 as a number.'],
    html: page('PIN Lock', `  <input type="text" id="pin" placeholder="4-digit PIN">
  <button type="button" id="unlockBtn">Unlock</button>
  <p id="message"></p>`),
    starter: { 'script.js': `// Write createLock(pin) here: it keeps the wrong-try count private and returns a function
// that takes the typed text and returns the message.
// The page uses createLock("4321"). Clicking #unlockBtn shows the message in #message.
` },
    solution: { 'script.js': `function createLock(pin) {
  let wrong = 0;          // private: wrong tries in a row
  let locked = false;     // private: true after 3 wrong tries

  return function tryPin(text) {
    const typed = String(text).trim();
    if (locked) return "Locked";
    if (!/^\\d{4}$/.test(typed)) return "Invalid PIN";    // not 4 digits: not counted
    if (typed === pin) {
      wrong = 0;
      return "Access Granted";
    }
    wrong++;
    if (wrong === 3) {
      locked = true;
      return "Locked";
    }
    return "Wrong PIN. Attempts left: " + (3 - wrong);
  };
}

const unlock = createLock("4321");

document.getElementById("unlockBtn").addEventListener("click", function () {
  const typed = document.getElementById("pin").value;
  document.getElementById("message").textContent = unlock(typed);
});
` },
    mutants: [
      { why: 'count shared by every lock', f: 'script.js', a: 'function createLock(pin) {\n  let wrong = 0;          // private: wrong tries in a row', b: 'let wrong = 0;\nfunction createLock(pin) {' },
      { why: 'locks after 4 wrong tries', f: 'script.js', a: 'if (wrong === 3) {', b: 'if (wrong === 4) {' },
      { why: 'bad text uses up a try', f: 'script.js', a: '    if (!/^\\d{4}$/.test(typed)) return "Invalid PIN";    // not 4 digits: not counted\n', b: '' },
      { why: 'correct PIN does not reset the count', f: 'script.js', a: '      wrong = 0;\n      return "Access Granted";', b: '      return "Access Granted";' },
      { why: 'correct PIN opens a locked lock', f: 'script.js', a: '    if (locked) return "Locked";\n', b: '' },
    ],
    tests: (() => {
      const tries = async (p, list) => { p.requireScript(); let last; for (const x of list) { p.type('pin', x); await p.click('unlockBtn'); last = p.read('message'); } return last; };
      return [
        { name: 'The correct PIN opens it', run: async t => { const p = await t.page(); eq(await tries(p, ['4321']), 'Access Granted', '#message after typing 4321'); } },
        { name: 'One wrong PIN leaves 2 attempts', run: async t => { const p = await t.page(); eq(await tries(p, ['1111']), 'Wrong PIN. Attempts left: 2', '#message after one wrong PIN'); eq(await tries(p, ['2222']), 'Wrong PIN. Attempts left: 1', '#message after a second wrong PIN'); } },
        { name: 'Three wrong PINs lock it', run: async t => { const p = await t.page(); eq(await tries(p, ['1111', '2222', '3333']), 'Locked', '#message after three wrong PINs'); } },
        { name: 'Once locked, even the correct PIN is Locked', hidden: true, run: async t => { const p = await t.page(); await tries(p, ['1111', '2222', '3333']); eq(await tries(p, ['4321']), 'Locked', '#message for the correct PIN after locking'); eq(await tries(p, ['ab']), 'Locked', '#message for bad text after locking'); } },
        { name: 'Bad text is Invalid PIN and does not count', hidden: true, run: async t => { const p = await t.page(); for (const x of ['12', 'abcd', '12345', '', '   ', '12a4']) eq(await tries(p, [x]), 'Invalid PIN', `#message for ${show(x)}`); eq(await tries(p, ['1111']), 'Wrong PIN. Attempts left: 2', '#message for the first real wrong PIN after 6 bad texts'); } },
        { name: 'The correct PIN resets the wrong count', hidden: true, run: async t => { const p = await t.page(); await tries(p, ['1111', '2222', '4321']); eq(await tries(p, ['3333']), 'Wrong PIN. Attempts left: 2', '#message for a wrong PIN after 2 wrong and then the correct one'); } },
        { name: 'createLock() returns a working checker', run: async t => { const p = await t.page(); const f = p.fn('createLock')('0007'); ok(typeof f === 'function', 'createLock("0007") should return a function'); eq(f(' 0007 '), 'Access Granted', 'createLock("0007")(" 0007 ")'); eq(f('7'), 'Invalid PIN', 'createLock("0007")("7")'); } },
        { name: 'Each lock is separate', hidden: true, run: async t => { const p = await t.page(); const mk = p.fn('createLock'); const a = mk('1234'), b = mk('1234'); a('0000'); a('0000'); eq(b('0000'), 'Wrong PIN. Attempts left: 2', 'a new lock after another lock had 2 wrong tries'); eq(a('0000'), 'Locked', 'the first lock on its third wrong try'); eq(b('1234'), 'Access Granted', 'the second lock is still open'); } },
      ];
    })(),
  });

  /* ======================= C8 ======================= */
  Q.push({
    id: 'c8', code: 'C8', kind: 'closure', title: 'Shopping Cart', extra: true,
    overview: `<p>Write <code>createCart()</code>. It keeps the cart's lines <b>private</b> and returns an object with four methods: <code>addItem(name, price, qty)</code>, <code>removeItem(name)</code>, <code>getTotal()</code> and <code>getCount()</code>. The three values for <code>addItem</code> arrive as typed text.</p>
<p>The page has text boxes <code>itemName</code>, <code>itemPrice</code> and <code>itemQty</code>, buttons <code>addBtn</code> and <code>removeBtn</code>, a paragraph <code>message</code> and a paragraph <code>summary</code>. After each click, <code>message</code> shows what the method returned and <code>summary</code> shows <code>Items: 3, Total: 30.00</code> (the count, then the total with 2 decimals).</p>`,
    rules: ['<code>addItem</code> returns <code>Added</code>. The name must not be empty, the price must be a number greater than 0, and the quantity must be a <b>whole</b> number of at least 1. Otherwise it returns <code>Invalid Item</code> and the cart does not change.', 'Adding a name that is already in the cart adds to its quantity (the first price is kept).', '<code>removeItem(name)</code> removes that whole line and returns <code>Removed</code>; a name that is not in the cart returns <code>Not in Cart</code>. Remove uses the <code>itemName</code> box.', '<code>getTotal()</code> returns the sum of price × quantity as a <b>number</b>; <code>getCount()</code> returns the total quantity as a number.', 'The lines are private: the returned object has only the four methods.'],
    names: [['createCart', 'the function that makes a cart'], ['addItem, removeItem, getTotal, getCount', 'the four methods'], ['Added / Removed / Invalid Item / Not in Cart', 'the answers'], ['Items: N, Total: T', 'the text in #summary, T with 2 decimals']],
    examples: [{ t: 'Add pens', i: 'Name Pen, price 10, qty 3, click Add', o: 'message: Added\nsummary: Items: 3, Total: 30.00', w: '3 × 10.' }, { t: 'Add the same item again', i: 'Name Pen, price 10, qty 2, click Add', o: 'summary: Items: 5, Total: 50.00', w: 'Pen now has quantity 5.' }, { t: 'Half a pen', i: 'Name Pen, price 10, qty 2.5, click Add', o: 'message: Invalid Item', w: 'Quantity must be a whole number.' }],
    keys: ['A <code>Map</code> (or an object) inside the closure holds the lines; all four methods share it.', '<code>Number.isInteger(n)</code> is true only for whole numbers.', 'Keep <code>getTotal()</code> a number and format it with <code>toFixed(2)</code> only on the page.'],
    html: page('Shopping Cart', `  Item: <input type="text" id="itemName"><br>
  Price: <input type="text" id="itemPrice"><br>
  Quantity: <input type="text" id="itemQty"><br>
  <button type="button" id="addBtn">Add</button>
  <button type="button" id="removeBtn">Remove</button>
  <p id="message"></p>
  <p id="summary">Items: 0, Total: 0.00</p>`),
    starter: { 'script.js': `// Write createCart() here: it returns { addItem, removeItem, getTotal, getCount }.
// The page makes one cart. After each click, show the returned text in #message
// and "Items: " + count + ", Total: " + total (2 decimals) in #summary.
` },
    solution: { 'script.js': `function createCart() {
  const lines = new Map();   // private: name -> { price, qty }

  return {
    addItem(name, priceText, qtyText) {
      const n = String(name).trim();
      const price = Number(priceText);
      const qty = Number(qtyText);
      if (n === "" || String(priceText).trim() === "" || isNaN(price) || price <= 0) return "Invalid Item";
      if (!Number.isInteger(qty) || qty < 1) return "Invalid Item";
      if (lines.has(n)) lines.get(n).qty += qty;
      else lines.set(n, { price: price, qty: qty });
      return "Added";
    },
    removeItem(name) {
      const n = String(name).trim();
      if (!lines.has(n)) return "Not in Cart";
      lines.delete(n);
      return "Removed";
    },
    getTotal() {
      let total = 0;
      for (const line of lines.values()) total += line.price * line.qty;
      return total;
    },
    getCount() {
      let count = 0;
      for (const line of lines.values()) count += line.qty;
      return count;
    }
  };
}

const cart = createCart();
const val = id => document.getElementById(id).value;

function show(result) {
  document.getElementById("message").textContent = result;
  document.getElementById("summary").textContent =
    "Items: " + cart.getCount() + ", Total: " + cart.getTotal().toFixed(2);
}

document.getElementById("addBtn").addEventListener("click", function () {
  show(cart.addItem(val("itemName"), val("itemPrice"), val("itemQty")));
});
document.getElementById("removeBtn").addEventListener("click", function () {
  show(cart.removeItem(val("itemName")));
});
` },
    mutants: [
      { why: 'decimal quantity allowed', f: 'script.js', a: 'if (!Number.isInteger(qty) || qty < 1)', b: 'if (isNaN(qty) || qty < 1)' },
      { why: 'same item replaces the line', f: 'script.js', a: '      if (lines.has(n)) lines.get(n).qty += qty;\n      else lines.set(n, { price: price, qty: qty });', b: '      lines.set(n, { price: price, qty: qty });' },
      { why: 'one cart shared by everyone', f: 'script.js', a: 'function createCart() {\n  const lines = new Map();   // private: name -> { price, qty }', b: 'const lines = new Map();\nfunction createCart() {' },
      { why: 'total without 2 decimals', f: 'script.js', a: 'cart.getTotal().toFixed(2)', b: 'cart.getTotal()' },
      { why: 'getTotal() returns text', f: 'script.js', a: '      return total;', b: '      return total.toFixed(2);' },
    ],
    tests: (() => {
      const add = async (p, n, pr, q) => { p.requireScript(); p.type('itemName', n); p.type('itemPrice', pr); p.type('itemQty', q); await p.click('addBtn'); return [p.read('message'), p.read('summary')]; };
      const rem = async (p, n) => { p.requireScript(); p.type('itemName', n); await p.click('removeBtn'); return [p.read('message'), p.read('summary')]; };
      return [
        { name: 'Add one item on the page', run: async t => { const p = await t.page(); eq(await add(p, 'Pen', '10', '3'), ['Added', 'Items: 3, Total: 30.00'], '[#message, #summary] after adding 3 pens at 10'); } },
        { name: 'Two different items', run: async t => { const p = await t.page(); await add(p, 'Pen', '10', '3'); eq(await add(p, 'Book', '120.5', '2'), ['Added', 'Items: 5, Total: 271.00'], '[#message, #summary] after adding 2 books at 120.5'); } },
        { name: 'The same item twice adds to its quantity', hidden: true, run: async t => { const p = await t.page(); await add(p, 'Pen', '10', '2'); eq(await add(p, 'Pen', '10', '3'), ['Added', 'Items: 5, Total: 50.00'], '[#message, #summary] after adding Pen twice'); } },
        { name: 'Remove takes out the whole line', run: async t => { const p = await t.page(); await add(p, 'Pen', '10', '3'); await add(p, 'Book', '100', '1'); eq(await rem(p, 'Pen'), ['Removed', 'Items: 1, Total: 100.00'], '[#message, #summary] after removing Pen'); } },
        { name: 'Removing something not in the cart', hidden: true, run: async t => { const p = await t.page(); await add(p, 'Book', '100', '1'); eq(await rem(p, 'Pen'), ['Not in Cart', 'Items: 1, Total: 100.00'], '[#message, #summary] after removing Pen that was never added'); } },
        { name: 'Invalid items change nothing', hidden: true, run: async t => { const p = await t.page(); for (const [n, pr, q] of [['', '10', '1'], ['  ', '10', '1'], ['Pen', 'abc', '1'], ['Pen', '', '1'], ['Pen', '-5', '1'], ['Pen', '0', '1'], ['Pen', '10', '0'], ['Pen', '10', '2.5'], ['Pen', '10', '']]) eq(await add(p, n, pr, q), ['Invalid Item', 'Items: 0, Total: 0.00'], `[#message, #summary] for name ${show(n)}, price ${show(pr)}, qty ${show(q)}`); } },
        { name: 'createCart() methods work directly', run: async t => { const p = await t.page(); const c = p.fn('createCart')(); ok(c && typeof c.addItem === 'function', 'createCart() should return an object with addItem, removeItem, getTotal and getCount'); eq(c.addItem('Ink', '25', '4'), 'Added', 'addItem("Ink", "25", "4")'); eq(c.getTotal(), 100, 'getTotal()'); eq(c.getCount(), 4, 'getCount()'); } },
        { name: 'Carts are separate and private', hidden: true, run: async t => { const p = await t.page(); const mk = p.fn('createCart'); const a = mk(), b = mk(); a.addItem('Pen', '10', '1'); eq([a.getCount(), b.getCount()], [1, 0], '[a, b] counts after adding to a'); ok(!JSON.stringify(a).includes('Pen'), 'the cart lines can be seen on the returned object; keep them inside createCart'); } },
      ];
    })(),
  });

  /* ======================= C9 ======================= */
  Q.push({
    id: 'c9', code: 'C9', kind: 'closure', title: 'Roll Number Generator', extra: true,
    overview: `<p>The office gives every new student a roll number such as <code>CSE-001</code>. Each branch counts on its own.</p>
<p>Write <code>makeIdGenerator(prefix)</code>. It returns a function that gives the next roll number each time it is called: <code>CSE-001</code>, <code>CSE-002</code>, … The page has a text box <code>branch</code>, a button <code>generateBtn</code> and a paragraph <code>lastId</code>. Clicking <b>Generate</b> shows the next roll number for the branch typed.</p>`,
    rules: ['The prefix is trimmed and turned into capitals: <code>makeIdGenerator(" ise ")</code> gives <code>ISE-001</code>.', 'The number always has 3 digits: <code>001</code> … <code>999</code>. After <code>999</code>, every call returns <code>Limit Reached</code>.', 'On the page, a branch must be 2 to 4 letters (after trimming, any case). Anything else shows <code>Invalid Branch</code> and uses up no number.', 'Each branch keeps its own count on the page: CSE, CSE, ECE, CSE gives CSE-001, CSE-002, ECE-001, CSE-003.', 'Each call to <code>makeIdGenerator()</code> starts its own count at 0.'],
    names: [['makeIdGenerator', 'the factory; returns the function that gives the next roll number'], ['PREFIX-NNN', 'the roll number format'], ['Limit Reached / Invalid Branch', 'the two other answers']],
    examples: [{ t: 'First two', i: 'Type CSE, click Generate twice', o: 'CSE-002', w: 'The second number for CSE.' }, { t: 'Another branch', i: 'Then type ece and click Generate', o: 'ECE-001', w: 'ECE has its own count, and the branch is shown in capitals.' }, { t: 'Not a branch', i: 'Type CSE1 and click Generate', o: 'Invalid Branch', w: 'Only letters are allowed.' }],
    keys: ['<code>String(7).padStart(3, "0")</code> gives <code>"007"</code>.', 'Keep one generator per branch on the page, in an object: <code>gens[branch] = gens[branch] || makeIdGenerator(branch)</code>.'],
    html: page('Roll Number Generator', `  Branch: <input type="text" id="branch">
  <button type="button" id="generateBtn">Generate</button>
  <p>Roll number: <span id="lastId"></span></p>`),
    starter: { 'script.js': `// Write makeIdGenerator(prefix) here: it returns a function that gives the next roll number.
// Clicking #generateBtn shows the next roll number for the branch in #branch, in <span id="lastId">.
` },
    solution: { 'script.js': `function makeIdGenerator(prefix) {
  const code = String(prefix).trim().toUpperCase();
  let count = 0; // private

  return function next() {
    if (count === 999) return "Limit Reached";
    count++;
    return code + "-" + String(count).padStart(3, "0");
  };
}

const generators = {};   // one generator per branch

document.getElementById("generateBtn").addEventListener("click", function () {
  const branch = document.getElementById("branch").value.trim().toUpperCase();
  const out = document.getElementById("lastId");
  if (!/^[A-Z]{2,4}$/.test(branch)) {
    out.textContent = "Invalid Branch";
    return;
  }
  if (!generators[branch]) generators[branch] = makeIdGenerator(branch);
  out.textContent = generators[branch]();
});
` },
    mutants: [
      { why: 'no zero padding', f: 'script.js', a: 'String(count).padStart(3, "0")', b: 'count' },
      { why: 'one count for every generator', f: 'script.js', a: 'function makeIdGenerator(prefix) {\n  const code = String(prefix).trim().toUpperCase();\n  let count = 0; // private', b: 'let count = 0;\nfunction makeIdGenerator(prefix) {\n  const code = String(prefix).trim().toUpperCase();' },
      { why: 'prefix not in capitals', f: 'script.js', a: 'const code = String(prefix).trim().toUpperCase();', b: 'const code = String(prefix).trim();' },
      { why: 'new generator on every click', f: 'script.js', a: 'if (!generators[branch]) generators[branch] = makeIdGenerator(branch);', b: 'generators[branch] = makeIdGenerator(branch);' },
      { why: 'limit off by one', f: 'script.js', a: 'if (count === 999)', b: 'if (count === 1000)' },
    ],
    tests: (() => {
      const gen = async (p, list) => { p.requireScript(); let last; for (const b of list) { p.type('branch', b); await p.click('generateBtn'); last = p.read('lastId'); } return last; };
      return [
        { name: 'First and second roll numbers', run: async t => { const p = await t.page(); eq(await gen(p, ['CSE']), 'CSE-001', '#lastId after one click'); eq(await gen(p, ['CSE']), 'CSE-002', '#lastId after a second click'); } },
        { name: 'Each branch counts on its own', run: async t => { const p = await t.page(); eq(await gen(p, ['CSE', 'CSE', 'ECE']), 'ECE-001', '#lastId for ECE after two CSE'); eq(await gen(p, ['CSE']), 'CSE-003', '#lastId for CSE again'); } },
        { name: 'Lower case and spaces: " ise "', hidden: true, run: async t => { const p = await t.page(); eq(await gen(p, [' ise ']), 'ISE-001', '#lastId for " ise "'); eq(await gen(p, ['ISE']), 'ISE-002', '#lastId for ISE next'); } },
        { name: 'Invalid branches use up no number', hidden: true, run: async t => { const p = await t.page(); for (const b of ['', 'C', 'CSE1', 'COMPS', 'C S', '12']) eq(await gen(p, [b]), 'Invalid Branch', `#lastId for ${show(b)}`); eq(await gen(p, ['CSE']), 'CSE-001', '#lastId for CSE after the invalid ones'); } },
        { name: 'makeIdGenerator() works directly', run: async t => { const p = await t.page(); const g = p.fn('makeIdGenerator')('mech'); ok(typeof g === 'function', 'makeIdGenerator("mech") should return a function'); eq(g(), 'MECH-001', 'first call'); eq(g(), 'MECH-002', 'second call'); } },
        { name: 'Always 3 digits: 010 and 100', hidden: true, run: async t => { const p = await t.page(); const g = p.fn('makeIdGenerator')('AI'); let last; for (let i = 0; i < 10; i++) last = g(); eq(last, 'AI-010', 'the 10th roll number'); for (let i = 0; i < 90; i++) last = g(); eq(last, 'AI-100', 'the 100th roll number'); } },
        { name: 'After 999: Limit Reached', hidden: true, run: async t => { const p = await t.page(); const g = p.fn('makeIdGenerator')('EEE'); let last; for (let i = 0; i < 999; i++) last = g(); eq(last, 'EEE-999', 'the 999th roll number'); eq(g(), 'Limit Reached', 'the 1000th call'); eq(g(), 'Limit Reached', 'the 1001st call'); } },
        { name: 'Each generator is separate', hidden: true, run: async t => { const p = await t.page(); const mk = p.fn('makeIdGenerator'); const a = mk('CSE'); a(); a(); const b = mk('CSE'); eq(b(), 'CSE-001', 'a new generator after another gave 2'); eq(a(), 'CSE-003', 'the first generator again'); } },
      ];
    })(),
  });

  /* ======================= C10 ======================= */
  Q.push({
    id: 'c10', code: 'C10', kind: 'closure', title: 'Number to Number Word', extra: true,
    overview: `<p>Write a page that turns a single digit into its word: <code>4</code> becomes <code>Four</code>. The page has a text box <code>number</code>, a button <code>convertBtn</code> and a read-only box <code>word</code>.</p>
<p>Write <code>createNumberToWord()</code>. It keeps the ten words inside it and returns a function that takes the typed text and returns the word or <code>Bad Number</code>. Clicking <b>Convert</b> shows the answer in <code>word</code>.</p>`,
    rules: ['0 is Zero, 1 One, 2 Two, 3 Three, 4 Four, 5 Five, 6 Six, 7 Seven, 8 Eight, 9 Nine.', 'Only <b>whole</b> numbers from 0 to 9 have a word. A decimal such as <code>2.5</code> gives <code>Bad Number</code>.', 'Less than 0 or greater than 9 gives <code>Bad Number</code>.', 'Anything that is not a number, including an empty box or only spaces, gives <code>Bad Number</code>.'],
    names: [['createNumberToWord', 'the function that returns the converter'], ['word', 'an <input>: write it with .value'], ['Bad Number', 'the text for anything that is not a digit 0 to 9']],
    examples: [{ t: 'A digit', i: 'Type 7 and click Convert', o: 'Seven', w: '7 is a whole number from 0 to 9.' }, { t: 'Zero', i: 'Type 0 and click Convert', o: 'Zero', w: '0 is in the range: it is the first word in the list.' }, { t: 'A decimal', i: 'Type 2.5 and click Convert', o: 'Bad Number', w: 'Only whole numbers have a word.' }],
    keys: ['The list starts at Zero, so the digit itself is the index: <code>words[num]</code>, not <code>words[num - 1]</code>.', '<code>Number.isInteger(n)</code> is false for <code>NaN</code> and for decimals, so one check covers both.', '<code>Number("")</code> is <b>0</b>, and 0 is a real answer here (Zero), so check for an empty box <b>first</b>.'],
    html: page('Number to Number Word', `  <div>
    <label for="number">Number:</label>
    <input type="text" id="number" name="number">
    <button type="button" id="convertBtn">Convert</button>
  </div>
  <div>
    <label for="word">Word:</label>
    <input type="text" id="word" name="word" readonly>
  </div>`),
    starter: { 'script.js': `// Write createNumberToWord() here: it keeps the ten words and returns a function
// that turns what the user typed into a word or "Bad Number".
// When #convertBtn is clicked, read #number and write the result into #word.
` },
    solution: { 'script.js': `function createNumberToWord() {
  const words = ["Zero", "One", "Two", "Three", "Four",
                 "Five", "Six", "Seven", "Eight", "Nine"];   // private list

  return function (text) {
    if (String(text).trim() === "") return "Bad Number";   // Number("") would be 0 (Zero)
    const num = Number(text);
    if (!Number.isInteger(num)) return "Bad Number";        // "abc" (NaN) and 2.5
    if (num < 0 || num > 9) return "Bad Number";
    return words[num];                                      // the list starts at Zero
  };
}

const toWord = createNumberToWord();

document.getElementById("convertBtn").addEventListener("click", function () {
  const typed = document.getElementById("number").value;
  document.getElementById("word").value = toWord(typed);   // <input> uses .value
});
` },
    mutants: [
      { why: 'empty box becomes Zero', f: 'script.js', a: '    if (String(text).trim() === "") return "Bad Number";   // Number("") would be 0 (Zero)\n', b: '' },
      { why: 'index off by one', f: 'script.js', a: 'return words[num];', b: 'return words[num - 1];' },
      { why: 'decimals allowed', f: 'script.js', a: 'if (!Number.isInteger(num)) return "Bad Number";', b: 'if (isNaN(num)) return "Bad Number";' },
      { why: 'textContent on an <input>', f: 'script.js', a: 'document.getElementById("word").value =', b: 'document.getElementById("word").textContent =' },
      { why: 'word list outside the closure', f: 'script.js', a: 'function createNumberToWord() {\n  const words = ["Zero", "One", "Two", "Three", "Four",\n                 "Five", "Six", "Seven", "Eight", "Nine"];   // private list', b: 'const words = ["Zero", "One", "Two", "Three", "Four",\n                 "Five", "Six", "Seven", "Eight", "Nine"];\nfunction createNumberToWord() {' },
    ],
    tests: (() => {
      const chk = pairs => async t => { const p = await t.page(); for (const [i, w] of pairs) await p.check('number', 'convertBtn', 'word', i, w, 'Convert'); };
      return [
        { name: 'Digits 1, 5 and 9', run: chk([['1', 'One'], ['5', 'Five'], ['9', 'Nine']]) },
        { name: 'Zero is a digit too', run: chk([['0', 'Zero']]) },
        { name: 'Out of range: 10, -1 and 25', run: chk([['10', 'Bad Number'], ['-1', 'Bad Number'], ['25', 'Bad Number']]) },
        { name: 'Decimals are Bad Number: 2.5 and 9.9', hidden: true, run: chk([['2.5', 'Bad Number'], ['9.9', 'Bad Number'], ['0.4', 'Bad Number']]) },
        { name: 'Not a number: abc, empty box, spaces', hidden: true, run: chk([['abc', 'Bad Number'], ['', 'Bad Number'], ['   ', 'Bad Number']]) },
        { name: 'createNumberToWord() returns a converter', run: async t => { const p = await t.page(); const c = p.fn('createNumberToWord')(); ok(typeof c === 'function', 'createNumberToWord() should return a function, it returned ' + show(c)); eq(c('3'), 'Three', 'createNumberToWord()("3")'); eq(c('12'), 'Bad Number', 'createNumberToWord()("12")'); } },
        { name: 'The word list is kept inside createNumberToWord', hidden: true, run: async t => { const p = await t.page(); ok(/Nine/.test(p.fn('createNumberToWord').toString()), 'the ten words must be written inside createNumberToWord (a closure keeps them private)'); } },
      ];
    })(),
  });

  /* ======================= C11 ======================= */
  Q.push({
    id: 'c11', code: 'C11', kind: 'closure', title: 'Month Number to Days in Month', extra: true,
    overview: `<p>The page has a text box <code>monthNumber</code>, a button <code>showBtn</code> and a <code>&lt;span id="days"&gt;</code>. Clicking <b>Show</b> shows how many days that month has.</p>
<p>Write <code>createDaysInMonth()</code>. It keeps the day counts of the 12 months inside it and returns a function that takes the typed text and returns the number of days (a <b>number</b>, such as <code>31</code>) or the text <code>Bad Number</code>.</p>`,
    rules: ['January 31, February <b>28</b> (not a leap year), March 31, April 30, May 31, June 30, July 31, August 31, September 30, October 31, November 30, December 31.', 'Remove the decimal part <b>first</b>: <code>2.9</code> becomes 2 (28 days), <code>12.5</code> becomes 12 (31 days), <code>0.5</code> becomes 0.', 'After that, less than 1 or greater than 12 gives <code>Bad Number</code>.', 'Anything that is not a number, including an empty box, gives <code>Bad Number</code>.', 'For a real month the function returns a <b>number</b> (<code>30</code>, not <code>"30"</code>).'],
    names: [['createDaysInMonth', 'the function that returns the converter'], ['days', 'a <span>: write it with textContent'], ['Bad Number', 'the text for anything that is not a month']],
    examples: [{ t: 'A 30-day month', i: 'Type 4 and click Show', o: '30', w: 'April has 30 days.' }, { t: 'February', i: 'Type 2 and click Show', o: '28', w: 'Not a leap year.' }, { t: 'A decimal', i: 'Type 12.5 and click Show', o: '31', w: 'The decimal part is removed first, leaving 12 (December).' }],
    keys: ['Keep the counts in one array of 12 numbers, in month order: <code>[31, 28, 31, …]</code>.', 'Like C2: cut the decimal with <code>Math.trunc</code> <b>before</b> the range check.', 'A <code>&lt;span&gt;</code> shows a number fine with <code>.textContent</code>; keep the function returning a number.'],
    html: page('Days in a Month', `  <input type="text" id="monthNumber">
  <button type="button" id="showBtn">Show</button>
  <p>Days: <span id="days"></span></p>`),
    starter: { 'script.js': `// Write createDaysInMonth() here.
// When #showBtn is clicked, read #monthNumber and show the number of days in <span id="days">.
` },
    solution: { 'script.js': `function createDaysInMonth() {
  // January ... December (February 28: not a leap year)
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  return function (text) {
    if (String(text).trim() === "" || isNaN(Number(text))) return "Bad Number";
    const month = Math.trunc(Number(text));     // remove the decimal part FIRST
    if (month < 1 || month > 12) return "Bad Number";
    return days[month - 1];                     // a number, such as 31
  };
}

const daysIn = createDaysInMonth();

document.getElementById("showBtn").addEventListener("click", function () {
  const typed = document.getElementById("monthNumber").value;
  document.getElementById("days").textContent = daysIn(typed);   // <span> uses textContent
});
` },
    mutants: [
      { why: 'February with 29 days', f: 'script.js', a: '[31, 28, 31, 30,', b: '[31, 29, 31, 30,' },
      { why: 'April with 31 days', f: 'script.js', a: '[31, 28, 31, 30, 31,', b: '[31, 28, 31, 31, 31,' },
      { why: 'range checked before removing the decimal', f: 'script.js', a: 'const month = Math.trunc(Number(text));     // remove the decimal part FIRST\n    if (month < 1 || month > 12) return "Bad Number";', b: 'if (Number(text) < 1 || Number(text) > 12) return "Bad Number";\n    const month = Math.trunc(Number(text));' },
      { why: '.value on a <span>', f: 'script.js', a: 'document.getElementById("days").textContent =', b: 'document.getElementById("days").value =' },
      { why: 'answer as text', f: 'script.js', a: 'return days[month - 1];', b: 'return String(days[month - 1]);' },
      { why: 'day counts outside the closure', f: 'script.js', a: 'function createDaysInMonth() {\n  // January ... December (February 28: not a leap year)\n  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];', b: 'const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];\nfunction createDaysInMonth() {' },
    ],
    tests: (() => {
      const chk = pairs => async t => { const p = await t.page(); for (const [i, w] of pairs) await p.check('monthNumber', 'showBtn', 'days', i, w, 'Show'); };
      return [
        { name: 'Months with 31 days: 1, 7 and 12', run: chk([['1', '31'], ['7', '31'], ['12', '31']]) },
        { name: 'Months with 30 days: 4, 6, 9 and 11', run: chk([['4', '30'], ['6', '30'], ['9', '30'], ['11', '30']]) },
        { name: 'February has 28', run: chk([['2', '28']]) },
        { name: 'Out of range: 0 and 13', run: chk([['0', 'Bad Number'], ['13', 'Bad Number']]) },
        { name: 'Decimal part removed first: 2.9, 12.5 and 0.5', hidden: true, run: chk([['2.9', '28'], ['12.5', '31'], ['0.5', 'Bad Number']]) },
        { name: 'Not a number: abc, empty box, spaces', hidden: true, run: chk([['abc', 'Bad Number'], ['', 'Bad Number'], ['  ', 'Bad Number']]) },
        { name: 'Every month 1 to 12', hidden: true, run: chk([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31].map((d, i) => [String(i + 1), String(d)])) },
        { name: 'createDaysInMonth() returns a number of days', run: async t => { const p = await t.page(); const c = p.fn('createDaysInMonth')(); ok(typeof c === 'function', 'createDaysInMonth() should return a function, it returned ' + show(c)); eq(c('8'), 31, 'createDaysInMonth()("8") (a number, not text)'); eq(c('20'), 'Bad Number', 'createDaysInMonth()("20")'); } },
        { name: 'The day counts are kept inside createDaysInMonth', hidden: true, run: async t => { const p = await t.page(); ok(/28/.test(p.fn('createDaysInMonth').toString()), 'the 12 day counts must be written inside createDaysInMonth'); } },
      ];
    })(),
  });

  /* ======================= C12 ======================= */
  Q.push({
    id: 'c12', code: 'C12', kind: 'closure', title: 'Month Number to Season', extra: true,
    overview: `<p>The page has a text box <code>monthNumber</code>, a button <code>findBtn</code> and a <code>&lt;span id="season"&gt;</code>. Clicking <b>Find</b> shows the season for that month.</p>
<p>Write <code>createSeasonFinder()</code>. It keeps the season of each month inside it and returns a function that takes the typed text and returns the season or <code>Bad Number</code>.</p>`,
    rules: ['<b>Winter</b>: December, January, February (12, 1, 2).', '<b>Summer</b>: March, April, May (3, 4, 5).', '<b>Monsoon</b>: June, July, August, September (6 to 9).', '<b>Autumn</b>: October, November (10, 11).', 'Check the range on the number <b>as typed</b>: less than 1 or greater than 12 gives <code>Bad Number</code>, so <code>12.5</code> and <code>0.5</code> are Bad Number. Then cut off the decimal part: <code>5.5</code> is May (Summer).', 'Anything that is not a number, including an empty box, gives <code>Bad Number</code>.'],
    names: [['createSeasonFinder', 'the function that returns the finder'], ['Winter / Summer / Monsoon / Autumn', 'the four seasons'], ['season', 'a <span>: write it with textContent']],
    examples: [{ t: 'Monsoon', i: 'Type 7 and click Find', o: 'Monsoon', w: 'July is in June to September.' }, { t: 'December', i: 'Type 12 and click Find', o: 'Winter', w: 'Winter crosses the new year: 12, 1 and 2.' }, { t: 'A decimal', i: 'Type 2.9 and click Find', o: 'Winter', w: '2.9 is in range, and becomes 2 (February).' }],
    keys: ['An array of 12 seasons, one per month, is the simplest lookup: <code>seasons[month - 1]</code>.', 'Like C1: range on the number as typed, <b>then</b> <code>Math.trunc</code>.', 'Winter is split across the year (12 and 1, 2), so a lookup list is easier than <code>if (m &gt;= … &amp;&amp; m &lt;= …)</code>.'],
    html: page('Month to Season', `  <input type="text" id="monthNumber">
  <button type="button" id="findBtn">Find</button>
  <p>Season: <span id="season"></span></p>`),
    starter: { 'script.js': `// Write createSeasonFinder() here.
// When #findBtn is clicked, read #monthNumber and show the season in <span id="season">.
` },
    solution: { 'script.js': `function createSeasonFinder() {
  // one season per month, January ... December
  const seasons = ["Winter", "Winter", "Summer", "Summer", "Summer",
                   "Monsoon", "Monsoon", "Monsoon", "Monsoon",
                   "Autumn", "Autumn", "Winter"];

  return function (text) {
    const num = Number(text);
    if (String(text).trim() === "" || isNaN(num)) return "Bad Number";
    if (num < 1 || num > 12) return "Bad Number";   // range on the number as typed
    return seasons[Math.trunc(num) - 1];            // 5.5 -> 5 -> Summer
  };
}

const findSeason = createSeasonFinder();

document.getElementById("findBtn").addEventListener("click", function () {
  const typed = document.getElementById("monthNumber").value;
  document.getElementById("season").textContent = findSeason(typed);
});
` },
    mutants: [
      { why: 'decimal removed before the range check', f: 'script.js', a: 'const num = Number(text);', b: 'const num = Math.trunc(Number(text));' },
      { why: 'December as Autumn', f: 'script.js', a: '"Autumn", "Autumn", "Winter"];', b: '"Autumn", "Autumn", "Autumn"];' },
      { why: 'monsoon starts in May', f: 'script.js', a: '["Winter", "Winter", "Summer", "Summer", "Summer",\n                   "Monsoon",', b: '["Winter", "Winter", "Summer", "Summer", "Monsoon",\n                   "Monsoon",' },
      { why: '.value on a <span>', f: 'script.js', a: 'document.getElementById("season").textContent =', b: 'document.getElementById("season").value =' },
      { why: 'season list outside the closure', f: 'script.js', a: 'function createSeasonFinder() {\n  // one season per month, January ... December\n  const seasons = ["Winter", "Winter", "Summer", "Summer", "Summer",\n                   "Monsoon", "Monsoon", "Monsoon", "Monsoon",\n                   "Autumn", "Autumn", "Winter"];', b: 'const seasons = ["Winter", "Winter", "Summer", "Summer", "Summer",\n                   "Monsoon", "Monsoon", "Monsoon", "Monsoon",\n                   "Autumn", "Autumn", "Winter"];\nfunction createSeasonFinder() {' },
    ],
    tests: (() => {
      const chk = pairs => async t => { const p = await t.page(); for (const [i, w] of pairs) await p.check('monthNumber', 'findBtn', 'season', i, w, 'Find'); };
      return [
        { name: 'Winter: 12, 1 and 2', run: chk([['12', 'Winter'], ['1', 'Winter'], ['2', 'Winter']]) },
        { name: 'Summer: 3, 4 and 5', run: chk([['3', 'Summer'], ['4', 'Summer'], ['5', 'Summer']]) },
        { name: 'Monsoon: 6 to 9', run: chk([['6', 'Monsoon'], ['7', 'Monsoon'], ['8', 'Monsoon'], ['9', 'Monsoon']]) },
        { name: 'Autumn: 10 and 11', run: chk([['10', 'Autumn'], ['11', 'Autumn']]) },
        { name: 'Out of range: 0, 13 and -4', run: chk([['0', 'Bad Number'], ['13', 'Bad Number'], ['-4', 'Bad Number']]) },
        { name: 'Decimals: 2.9, 5.5, 12.5 and 0.5', hidden: true, run: chk([['2.9', 'Winter'], ['5.5', 'Summer'], ['12.5', 'Bad Number'], ['0.5', 'Bad Number']]) },
        { name: 'Not a number: abc, empty box, spaces', hidden: true, run: chk([['abc', 'Bad Number'], ['', 'Bad Number'], ['  ', 'Bad Number']]) },
        { name: 'createSeasonFinder() returns a finder', run: async t => { const p = await t.page(); const c = p.fn('createSeasonFinder')(); ok(typeof c === 'function', 'createSeasonFinder() should return a function, it returned ' + show(c)); eq(c('8'), 'Monsoon', 'createSeasonFinder()("8")'); eq(c('15'), 'Bad Number', 'createSeasonFinder()("15")'); } },
        { name: 'The seasons are kept inside createSeasonFinder', hidden: true, run: async t => { const p = await t.page(); ok(/Monsoon/.test(p.fn('createSeasonFinder').toString()), 'the season names must be written inside createSeasonFinder'); } },
      ];
    })(),
  });

  /* ======================= C13 ======================= */
  Q.push({
    id: 'c13', code: 'C13', kind: 'closure', title: 'Month Number to Quarter', extra: true,
    overview: `<p>A company reports its results every quarter. The page has a text box <code>monthNumber</code>, a button <code>findBtn</code> and a read-only box <code>quarter</code>. Clicking <b>Find</b> shows which quarter the month is in.</p>
<p>Write <code>createQuarterFinder()</code>. It returns a function that takes the typed text and returns <code>Q1</code>, <code>Q2</code>, <code>Q3</code>, <code>Q4</code> or <code>Bad Number</code>.</p>`,
    rules: ['Months 1 to 3 are <code>Q1</code>, 4 to 6 <code>Q2</code>, 7 to 9 <code>Q3</code>, 10 to 12 <code>Q4</code>.', 'Only <b>whole</b> months: a decimal such as <code>4.5</code> gives <code>Bad Number</code>.', 'Less than 1 or greater than 12 gives <code>Bad Number</code>.', 'Anything that is not a number, including an empty box, gives <code>Bad Number</code>.'],
    names: [['createQuarterFinder', 'the function that returns the finder'], ['Q1 / Q2 / Q3 / Q4 / Bad Number', 'the answers'], ['quarter', 'an <input>: write it with .value']],
    examples: [{ t: 'Start of a quarter', i: 'Type 4 and click Find', o: 'Q2', w: 'April starts the second quarter.' }, { t: 'End of the year', i: 'Type 12 and click Find', o: 'Q4', w: '10 to 12 is the fourth quarter.' }, { t: 'A decimal', i: 'Type 4.5 and click Find', o: 'Bad Number', w: 'Only whole months.' }],
    keys: ['<code>Math.ceil(month / 3)</code> gives 1 for months 1 to 3, 2 for 4 to 6, and so on.', '<code>Number.isInteger()</code> rejects <code>NaN</code> and decimals in one go.', 'The output is an <code>&lt;input&gt;</code>: use <code>.value</code>.'],
    html: page('Month to Quarter', `  <div>
    <label for="monthNumber">Month:</label>
    <input type="text" id="monthNumber">
    <button type="button" id="findBtn">Find</button>
  </div>
  <div>
    <label for="quarter">Quarter:</label>
    <input type="text" id="quarter" readonly>
  </div>`),
    starter: { 'script.js': `// Write createQuarterFinder() here: it returns a function that turns the typed month
// into "Q1" ... "Q4" or "Bad Number".
// When #findBtn is clicked, read #monthNumber and write the result into #quarter.
` },
    solution: { 'script.js': `function createQuarterFinder() {
  const quarters = ["Q1", "Q2", "Q3", "Q4"];   // private

  return function (text) {
    if (String(text).trim() === "") return "Bad Number";
    const month = Number(text);
    if (!Number.isInteger(month)) return "Bad Number";   // "abc" and 4.5
    if (month < 1 || month > 12) return "Bad Number";
    return quarters[Math.ceil(month / 3) - 1];          // 1-3 -> Q1, 4-6 -> Q2 ...
  };
}

const findQuarter = createQuarterFinder();

document.getElementById("findBtn").addEventListener("click", function () {
  const typed = document.getElementById("monthNumber").value;
  document.getElementById("quarter").value = findQuarter(typed);
});
` },
    mutants: [
      { why: 'Math.round instead of Math.ceil', f: 'script.js', a: 'Math.ceil(month / 3)', b: 'Math.round(month / 3)' },
      { why: 'decimals allowed', f: 'script.js', a: 'if (!Number.isInteger(month)) return "Bad Number";', b: 'if (isNaN(month)) return "Bad Number";' },
      { why: 'upper limit 13', f: 'script.js', a: 'month > 12', b: 'month > 13' },
      { why: 'textContent on an <input>', f: 'script.js', a: 'document.getElementById("quarter").value =', b: 'document.getElementById("quarter").textContent =' },
    ],
    tests: (() => {
      const chk = pairs => async t => { const p = await t.page(); for (const [i, w] of pairs) await p.check('monthNumber', 'findBtn', 'quarter', i, w, 'Find'); };
      return [
        { name: 'Q1 and Q2: 1, 3, 4 and 6', run: chk([['1', 'Q1'], ['3', 'Q1'], ['4', 'Q2'], ['6', 'Q2']]) },
        { name: 'Q3 and Q4: 7, 9, 10 and 12', run: chk([['7', 'Q3'], ['9', 'Q3'], ['10', 'Q4'], ['12', 'Q4']]) },
        { name: 'Out of range: 0 and 13', run: chk([['0', 'Bad Number'], ['13', 'Bad Number']]) },
        { name: 'Every month 1 to 12', hidden: true, run: chk(Array.from({ length: 12 }, (_, i) => [String(i + 1), 'Q' + Math.ceil((i + 1) / 3)])) },
        { name: 'Decimals are Bad Number: 4.5 and 12.1', hidden: true, run: chk([['4.5', 'Bad Number'], ['12.1', 'Bad Number'], ['0.9', 'Bad Number']]) },
        { name: 'Not a number: abc, empty box, spaces', hidden: true, run: chk([['abc', 'Bad Number'], ['', 'Bad Number'], ['  ', 'Bad Number']]) },
        { name: 'createQuarterFinder() returns a finder', run: async t => { const p = await t.page(); const c = p.fn('createQuarterFinder')(); ok(typeof c === 'function', 'createQuarterFinder() should return a function, it returned ' + show(c)); eq(c('5'), 'Q2', 'createQuarterFinder()("5")'); eq(c('-2'), 'Bad Number', 'createQuarterFinder()("-2")'); } },
      ];
    })(),
  });

  /* ======================= C14 ======================= */
  Q.push({
    id: 'c14', code: 'C14', kind: 'closure', title: 'Attendance Percentage', extra: true,
    overview: `<p>A student may write the exam only with enough attendance. Write <code>createAttendance(minPercent)</code>. It keeps the number of classes held and attended <b>private</b> and returns an object with four methods: <code>markPresent()</code>, <code>markAbsent()</code>, <code>getPercentage()</code> and <code>getStatus()</code>.</p>
<p>The page makes one record with <code>createAttendance(75)</code>. It has buttons <code>presentBtn</code> and <code>absentBtn</code>, a paragraph <code>summary</code> and a paragraph <code>status</code>. After each click, <code>summary</code> shows <code>Attendance: 75.00%</code> (2 decimals) and <code>status</code> shows <code>getStatus()</code>.</p>`,
    rules: ['<code>markPresent()</code> adds one class held and one attended, and returns <code>Marked Present</code>. <code>markAbsent()</code> adds one class held only, and returns <code>Marked Absent</code>.', '<code>getPercentage()</code> returns attended ÷ held × 100 as a <b>number</b>, and <code>0</code> before any class.', '<code>getStatus()</code> returns <code>No Classes Yet</code> before any class, <code>Eligible</code> when the percentage is <b>at least</b> <code>minPercent</code>, and <code>Not Eligible</code> otherwise.', 'The minimum comes from <code>createAttendance(minPercent)</code>: do not write 75 inside the closure.', 'The counts are private: the returned object has only the four methods, and each record is separate.'],
    names: [['createAttendance', 'the function that makes a record'], ['markPresent, markAbsent, getPercentage, getStatus', 'the four methods'], ['Eligible / Not Eligible / No Classes Yet', 'the status texts'], ['Attendance: P%', 'the text in #summary, P with 2 decimals']],
    examples: [{ t: 'Exactly the minimum', i: 'Click Present 3 times, then Absent once', o: 'summary: Attendance: 75.00%\nstatus: Eligible', w: '3 of 4 is 75%, and 75 is at least 75.' }, { t: 'Below', i: 'Click Present once and Absent once', o: 'summary: Attendance: 50.00%\nstatus: Not Eligible', w: '1 of 2 is 50%.' }, { t: 'Two decimals', i: 'Present twice, Absent once', o: 'summary: Attendance: 66.67%', w: '2 of 3 is 66.666…, shown with 2 decimals.' }],
    keys: ['Two private counters (<code>held</code>, <code>attended</code>) shared by all four methods.', 'Guard the division: with 0 classes, <code>0 / 0</code> is <code>NaN</code>.', '“At least” means <code>&gt;=</code>.', 'Keep <code>getPercentage()</code> a number; use <code>toFixed(2)</code> only on the page.'],
    html: page('Attendance Percentage', `  <button type="button" id="presentBtn">Present</button>
  <button type="button" id="absentBtn">Absent</button>
  <p id="summary">Attendance: 0.00%</p>
  <p id="status">No Classes Yet</p>`),
    starter: { 'script.js': `// Write createAttendance(minPercent) here: it returns { markPresent, markAbsent, getPercentage, getStatus }.
// The page uses createAttendance(75). After each click, show "Attendance: " + the percentage
// with 2 decimals + "%" in #summary, and getStatus() in #status.
` },
    solution: { 'script.js': `function createAttendance(minPercent) {
  let held = 0;       // private: classes held
  let attended = 0;   // private: classes attended

  function percentage() {
    if (held === 0) return 0;            // 0 / 0 would be NaN
    return (attended / held) * 100;
  }

  return {
    markPresent() {
      held++;
      attended++;
      return "Marked Present";
    },
    markAbsent() {
      held++;
      return "Marked Absent";
    },
    getPercentage() {
      return percentage();
    },
    getStatus() {
      if (held === 0) return "No Classes Yet";
      return percentage() >= minPercent ? "Eligible" : "Not Eligible";
    }
  };
}

const record = createAttendance(75);

function show() {
  document.getElementById("summary").textContent = "Attendance: " + record.getPercentage().toFixed(2) + "%";
  document.getElementById("status").textContent = record.getStatus();
}

document.getElementById("presentBtn").addEventListener("click", function () {
  record.markPresent();
  show();
});
document.getElementById("absentBtn").addEventListener("click", function () {
  record.markAbsent();
  show();
});
` },
    mutants: [
      { why: '> instead of >=', f: 'script.js', a: 'percentage() >= minPercent', b: 'percentage() > minPercent' },
      { why: 'absent not counted as a class', f: 'script.js', a: '    markAbsent() {\n      held++;\n', b: '    markAbsent() {\n' },
      { why: '75 written inside the closure', f: 'script.js', a: 'percentage() >= minPercent', b: 'percentage() >= 75' },
      { why: 'no guard for 0 classes', f: 'script.js', a: '    if (held === 0) return 0;            // 0 / 0 would be NaN\n', b: '' },
      { why: 'counts shared by every record', f: 'script.js', a: 'function createAttendance(minPercent) {\n  let held = 0;       // private: classes held\n  let attended = 0;   // private: classes attended', b: 'let held = 0;\nlet attended = 0;\nfunction createAttendance(minPercent) {' },
      { why: 'percentage without 2 decimals', f: 'script.js', a: 'record.getPercentage().toFixed(2)', b: 'record.getPercentage()' },
    ],
    tests: (() => {
      const clicks = async (p, list) => { p.requireScript(); for (const b of list) await p.click(b === 'P' ? 'presentBtn' : 'absentBtn'); return [p.read('summary'), p.read('status')]; };
      return [
        { name: 'One present: 100.00% and Eligible', run: async t => { const p = await t.page(); eq(await clicks(p, ['P']), ['Attendance: 100.00%', 'Eligible'], '[#summary, #status] after one Present'); } },
        { name: 'Exactly 75% is Eligible', run: async t => { const p = await t.page(); eq(await clicks(p, ['P', 'P', 'P', 'A']), ['Attendance: 75.00%', 'Eligible'], '[#summary, #status] after 3 Present and 1 Absent'); } },
        { name: 'Below the minimum is Not Eligible', run: async t => { const p = await t.page(); eq(await clicks(p, ['P', 'A']), ['Attendance: 50.00%', 'Not Eligible'], '[#summary, #status] after 1 Present and 1 Absent'); eq(await clicks(p, ['A']), ['Attendance: 33.33%', 'Not Eligible'], '[#summary, #status] after one more Absent'); } },
        { name: 'Two decimals: 2 of 3 is 66.67%', hidden: true, run: async t => { const p = await t.page(); eq(await clicks(p, ['P', 'A', 'P']), ['Attendance: 66.67%', 'Not Eligible'], '[#summary, #status] after Present, Absent, Present'); } },
        { name: 'Only absences: 0.00%', hidden: true, run: async t => { const p = await t.page(); eq(await clicks(p, ['A', 'A']), ['Attendance: 0.00%', 'Not Eligible'], '[#summary, #status] after 2 Absent'); } },
        { name: 'createAttendance() methods work directly', run: async t => { const p = await t.page(); const r = p.fn('createAttendance')(75); ok(r && typeof r.markPresent === 'function', 'createAttendance(75) should return an object with markPresent, markAbsent, getPercentage and getStatus'); eq(r.getPercentage(), 0, 'getPercentage() before any class'); eq(r.getStatus(), 'No Classes Yet', 'getStatus() before any class'); eq(r.markPresent(), 'Marked Present', 'markPresent()'); eq(r.markAbsent(), 'Marked Absent', 'markAbsent()'); eq(r.getPercentage(), 50, 'getPercentage() after 1 of 2 (a number)'); } },
        { name: 'The minimum comes from createAttendance(min)', hidden: true, run: async t => { const p = await t.page(); const mk = p.fn('createAttendance'); const a = mk(50), b = mk(60); a.markPresent(); a.markAbsent(); b.markPresent(); b.markAbsent(); eq(a.getStatus(), 'Eligible', 'createAttendance(50) at 50%'); eq(b.getStatus(), 'Not Eligible', 'createAttendance(60) at 50%'); } },
        { name: 'Records are separate and private', hidden: true, run: async t => { const p = await t.page(); const mk = p.fn('createAttendance'); const a = mk(75), b = mk(75); a.markPresent(); a.markAbsent(); eq([a.getPercentage(), b.getPercentage()], [50, 0], '[a, b] percentages after marking only a'); ok(Object.values(a).every(v => typeof v === 'function'), 'the returned object should hold only the four methods; keep the counts inside createAttendance'); } },
      ];
    })(),
  });

  /* ======================= C15 ======================= */
  Q.push({
    id: 'c15', code: 'C15', kind: 'closure', title: 'Yes or No Poll', extra: true,
    overview: `<p>A class votes <b>Yes</b> or <b>No</b> on a question. Write <code>createPoll()</code>. It keeps the Yes and No counts <b>private</b> and returns an object with three methods: <code>vote(text)</code>, <code>getResult()</code> and <code>getWinner()</code>.</p>
<p>The page has a text box <code>answer</code>, a button <code>voteBtn</code> and three paragraphs: <code>message</code>, <code>result</code> and <code>winner</code>. After each click, they show what <code>vote()</code>, <code>getResult()</code> and <code>getWinner()</code> return.</p>`,
    rules: ['<code>vote(text)</code> accepts <code>yes</code> or <code>no</code> in any case, with spaces around allowed (<code>" YES "</code>, <code>"No"</code>). It counts the vote and returns <code>Vote counted</code>.', 'Anything else (an empty box, <code>maybe</code>, <code>y</code>, <code>yess</code>) returns <code>Invalid Vote</code> and is not counted.', '<code>getResult()</code> returns <code>Yes: 2, No: 1</code>.', '<code>getWinner()</code> returns <code>Yes</code> or <code>No</code> for the side with more votes, and <code>Tie</code> when they are equal (including 0 and 0).', 'The counts are private and each poll is separate.'],
    names: [['createPoll', 'the function that makes a poll'], ['vote, getResult, getWinner', 'the three methods'], ['Vote counted / Invalid Vote', 'what vote() returns'], ['Yes: N, No: M', 'what getResult() returns']],
    examples: [{ t: 'Three votes', i: 'Vote yes, no, no', o: 'result: Yes: 1, No: 2\nwinner: No', w: 'No has more votes.' }, { t: 'Any case', i: 'Vote " YES "', o: 'message: Vote counted', w: 'Trim the spaces and compare in lower case.' }, { t: 'Not yes or no', i: 'Vote maybe', o: 'message: Invalid Vote', w: 'It is not counted.' }],
    keys: ['Clean the text once: <code>String(text).trim().toLowerCase()</code>.', 'Two private counters shared by the three methods.', 'Check “more Yes”, then “more No”; whatever is left is a Tie.'],
    html: page('Yes or No Poll', `  <p>Should the college have a tech fest this year?</p>
  Your vote (yes / no): <input type="text" id="answer">
  <button type="button" id="voteBtn">Vote</button>
  <p id="message"></p>
  <p id="result">Yes: 0, No: 0</p>
  <p id="winner">Tie</p>`),
    starter: { 'script.js': `// Write createPoll() here: it returns { vote, getResult, getWinner }.
// The page makes one poll. Each click on #voteBtn votes with the text in #answer and shows
// vote(), getResult() and getWinner() in #message, #result and #winner.
` },
    solution: { 'script.js': `function createPoll() {
  let yes = 0;   // private
  let no = 0;    // private

  return {
    vote(text) {
      const answer = String(text).trim().toLowerCase();   // " YES " -> "yes"
      if (answer === "yes") yes++;
      else if (answer === "no") no++;
      else return "Invalid Vote";                         // not counted
      return "Vote counted";
    },
    getResult() {
      return "Yes: " + yes + ", No: " + no;
    },
    getWinner() {
      if (yes > no) return "Yes";
      if (no > yes) return "No";
      return "Tie";
    }
  };
}

const poll = createPoll();

document.getElementById("voteBtn").addEventListener("click", function () {
  const typed = document.getElementById("answer").value;
  document.getElementById("message").textContent = poll.vote(typed);
  document.getElementById("result").textContent = poll.getResult();
  document.getElementById("winner").textContent = poll.getWinner();
});
` },
    mutants: [
      { why: 'case matters', f: 'script.js', a: 'String(text).trim().toLowerCase()', b: 'String(text).trim()' },
      { why: 'spaces not trimmed', f: 'script.js', a: 'String(text).trim().toLowerCase()', b: 'String(text).toLowerCase()' },
      { why: 'anything else counts as No', f: 'script.js', a: '      else if (answer === "no") no++;\n      else return "Invalid Vote";                         // not counted', b: '      else no++;' },
      { why: 'a tie goes to Yes', f: 'script.js', a: 'if (yes > no) return "Yes";', b: 'if (yes >= no) return "Yes";' },
      { why: 'counts shared by every poll', f: 'script.js', a: 'function createPoll() {\n  let yes = 0;   // private\n  let no = 0;    // private', b: 'let yes = 0;\nlet no = 0;\nfunction createPoll() {' },
    ],
    tests: (() => {
      const votes = async (p, list) => { p.requireScript(); for (const v of list) { p.type('answer', v); await p.click('voteBtn'); } return [p.read('message'), p.read('result'), p.read('winner')]; };
      return [
        { name: 'One Yes vote', run: async t => { const p = await t.page(); eq(await votes(p, ['yes']), ['Vote counted', 'Yes: 1, No: 0', 'Yes'], '[#message, #result, #winner] after voting yes'); } },
        { name: 'Yes and No are counted apart', run: async t => { const p = await t.page(); eq(await votes(p, ['yes', 'no', 'no']), ['Vote counted', 'Yes: 1, No: 2', 'No'], '[#message, #result, #winner] after yes, no, no'); } },
        { name: 'Equal votes are a Tie', run: async t => { const p = await t.page(); eq(await votes(p, ['no', 'yes']), ['Vote counted', 'Yes: 1, No: 1', 'Tie'], '[#message, #result, #winner] after no, yes'); } },
        { name: 'Any case and spaces: " YES ", "No", "nO"', hidden: true, run: async t => { const p = await t.page(); eq(await votes(p, [' YES ', 'No', 'nO']), ['Vote counted', 'Yes: 1, No: 2', 'No'], '[#message, #result, #winner] after " YES ", "No", "nO"'); } },
        { name: 'Invalid votes are not counted', hidden: true, run: async t => { const p = await t.page(); for (const v of ['', '  ', 'maybe', 'y', 'yess', 'n o']) eq(await votes(p, [v]), ['Invalid Vote', 'Yes: 0, No: 0', 'Tie'], `[#message, #result, #winner] for ${show(v)}`); } },
        { name: 'createPoll() methods work directly', run: async t => { const p = await t.page(); const poll = p.fn('createPoll')(); ok(poll && typeof poll.vote === 'function', 'createPoll() should return an object with vote, getResult and getWinner'); eq(poll.getWinner(), 'Tie', 'getWinner() before any vote'); eq(poll.vote('yes'), 'Vote counted', 'vote("yes")'); eq(poll.vote('hmm'), 'Invalid Vote', 'vote("hmm")'); eq(poll.getResult(), 'Yes: 1, No: 0', 'getResult()'); } },
        { name: 'Polls are separate and private', hidden: true, run: async t => { const p = await t.page(); const mk = p.fn('createPoll'); const a = mk(), b = mk(); a.vote('yes'); a.vote('yes'); eq([a.getResult(), b.getResult()], ['Yes: 2, No: 0', 'Yes: 0, No: 0'], '[a, b] results after voting only in a'); ok(Object.values(a).every(v => typeof v === 'function'), 'the returned object should hold only the three methods; keep the counts inside createPoll'); } },
      ];
    })(),
  });

  /* ======================= CRUD shared ======================= */
  const crudIntro = `<p>Build it with Node.js, Express and the official MongoDB driver (<code>mongodb</code>). Connect with <code>new MongoClient(process.env.MONGODB_URI)</code> and use <code>client.db()</code> with no name, so your work uses the database the lab made for you. Listen on the port in <code>HOSTABLE_PORT_1</code>.</p>`;

  /* ======================= R1 ======================= */
  Q.push({
    id: 'r1', code: 'R1', kind: 'crud', title: 'Inventory Low Stock Tracker', sample: true,
    overview: `<p>A shop keeps its stock in MongoDB. Write the app that adds items from a web form, shows every item, shows the items running low, and removes an item the shop no longer sells.</p>${crudIntro}`,
    rules: ['Each item has <code>itemId</code>, <code>name</code>, <code>price</code> (a number) and <code>quantity</code> (a number). The form fields carry the same names.', '<code>GET /</code>: a page with a form (<code>method="post"</code>, <code>action="/items"</code>) with one field for each of the fields above.', '<code>POST /items</code>: stores the item; price and quantity are stored as numbers. What it answers is up to you.', '<code>GET /items</code>: every stored item as a JSON array.', '<code>GET /items/low-stock</code>: a JSON array of only the items whose quantity is less than 10; <code>[]</code> when there are none. An item with exactly 10 is not running low.', '<code>DELETE /items/:itemId</code>: removes that item. Other items stay as they are.'],
    names: [['/items', 'the form target (POST) and the list of every item (GET)'], ['/items/low-stock', 'the list of items with quantity below 10'], ['DELETE /items/:itemId', 'the item named by its itemId'], ['itemId, name, price, quantity', 'form fields and record fields']],
    examples: [{ t: 'The form sends a new item', i: 'POST /items\nitemId=IT01&name=Pencil&price=5&quantity=4', o: '201 Created\n{"itemId":"IT01","name":"Pencil","price":5,"quantity":4}', w: 'Stored with its numbers as numbers.' }, { t: 'Listing with the rule', i: 'GET /items/low-stock', o: '[{"itemId":"IT01","name":"Pencil","price":5,"quantity":4}]', w: 'Only IT01 has fewer than 10 left.' }, { t: 'Removing one', i: 'DELETE /items/IT01', o: '200 OK\n{"deleted":"IT01"}', w: 'IT01 is no longer stored or listed.' }],
    keys: ['Form fields arrive as text: convert numbers before storing them.', 'Answer a list with a JSON array, empty when nothing matches.'],
    pkg: pkg('inventory-low-stock-tracker'),
    starter: { 'server.js': serverStarter(['POST /items stores the item sent by the form', 'GET /items returns every item', 'GET /items/low-stock', 'DELETE /items/:itemId removes one item']), 'public/index.html': htmlStarter('Inventory Low Stock Tracker', 'a form that sends the item details to POST /items') },
    solution: {
      'server.js': serverHead('items', 'items') + `
// POST /items : store the item from the form (numbers as numbers)
app.post('/items', async (req, res) => {
  const item = {
    itemId: req.body.itemId,
    name: req.body.name,
    price: Number(req.body.price),
    quantity: Number(req.body.quantity)
  };
  await items.insertOne(item);
  delete item._id;                       // insertOne adds _id; hide it
  res.status(201).json(item);
});

// GET /items : every item as a JSON array
app.get('/items', async (req, res) => {
  const all = await items.find({}, hideId).toArray();
  res.json(all);
});

// GET /items/low-stock : quantity less than 10 ([] if none)
app.get('/items/low-stock', async (req, res) => {
  const low = await items.find({ quantity: { $lt: 10 } }, hideId).toArray();
  res.json(low);
});

// DELETE /items/:itemId : remove that one item
app.delete('/items/:itemId', async (req, res) => {
  await items.deleteOne({ itemId: req.params.itemId });
  res.json({ deleted: req.params.itemId });
});
` + serverTail,
      'public/index.html': formPage('Inventory Low Stock Tracker', '/items', [['itemId', 'Item ID'], ['name', 'Name'], ['price', 'Price', 'number'], ['quantity', 'Quantity', 'number']]),
    },
    mutants: [
      { why: '$lte instead of $lt', f: 'server.js', a: '$lt: 10', b: '$lte: 10' },
      { why: 'numbers stored as text', f: 'server.js', a: 'price: Number(req.body.price),\n    quantity: Number(req.body.quantity)', b: 'price: req.body.price,\n    quantity: req.body.quantity' },
      { why: 'hard-coded port', f: 'server.js', a: 'const port = Number(process.env.HOSTABLE_PORT_1) || 3000;', b: 'const port = 3000;' },
      { why: 'redirect after delete', f: 'server.js', a: "res.json({ deleted: req.params.itemId });", b: "res.redirect('/');" },
      { why: 'missing .toArray()', f: 'server.js', a: 'const all = await items.find({}, hideId).toArray();', b: 'const all = await items.find({}, hideId);' },
      { why: 'hard-coded database address', f: 'server.js', a: 'new MongoClient(process.env.MONGODB_URI)', b: "new MongoClient('mongodb://127.0.0.1:27017/shop')" },
      { why: 'form action wrong', f: 'public/index.html', a: 'action="/items"', b: 'action="/add"' },
    ],
    tests: [
      { name: 'The page at / has the form', run: async t => { const s = await t.boot(); await s.formCheck('/items', ['itemId', 'name', 'price', 'quantity']); } },
      { name: 'POST /items stores items, numbers as numbers', run: async t => { const s = await t.boot(); await s.form('/items', { itemId: 'IT01', name: 'Pencil', price: 5, quantity: 4 }); await s.form('/items', { itemId: 'IT02', name: 'Calculator', price: 650, quantity: 25 }); const all = await s.getJson('/items'); ok(has(all, { itemId: 'IT01', name: 'Pencil', price: 5, quantity: 4 }), 'GET /items should contain IT01 with price 5 and quantity 4 as numbers; it answered ' + show(all).slice(0, 160)); ok(has(all, { itemId: 'IT02', price: 650, quantity: 25 }), 'IT02 is missing from GET /items'); } },
      { name: 'GET /items lists every item', run: async t => { const s = await t.boot(); const it = [{ itemId: 'A1', name: 'Pencil', price: 5, quantity: 4 }, { itemId: 'A2', name: 'Calculator', price: 650, quantity: 25 }, { itemId: 'A3', name: 'Notebook', price: 12, quantity: 10 }]; for (const i of it) await s.form('/items', i); const all = await s.getJson('/items'); eq(all.length, 3, 'number of items in GET /items'); for (const i of it) ok(has(all, i), i.itemId + ' is missing from GET /items'); } },
      { name: 'Low stock lists only quantity below 10', run: async t => { const s = await t.boot(); for (const i of [{ itemId: 'L1', name: 'Eraser', price: 10, quantity: 3 }, { itemId: 'L2', name: 'Ink', price: 150, quantity: 0 }, { itemId: 'H1', name: 'Pens', price: 45, quantity: 120 }, { itemId: 'H2', name: 'Paper', price: 30, quantity: 55 }]) await s.form('/items', i); const low = await s.getJson('/items/low-stock'); ok(has(low, { itemId: 'L1' }) && has(low, { itemId: 'L2' }), 'items with 3 and 0 left should be listed'); ok(!has(low, { itemId: 'H1' }) && !has(low, { itemId: 'H2' }), 'items with 120 and 55 left should not be listed'); } },
      { name: 'Boundary: 9 is low, 10 and 11 are not', hidden: true, run: async t => { const s = await t.boot(); for (const i of [{ itemId: 'B9', name: 'Ruler', price: 15, quantity: 9 }, { itemId: 'B10', name: 'Glue', price: 25, quantity: 10 }, { itemId: 'B11', name: 'Marker', price: 5, quantity: 11 }]) await s.form('/items', i); const low = await s.getJson('/items/low-stock'); ok(has(low, { itemId: 'B9' }), 'an item with 9 left should be listed'); ok(!has(low, { itemId: 'B10' }), 'an item with exactly 10 left should NOT be listed ("less than 10")'); ok(!has(low, { itemId: 'B11' }), 'an item with 11 left should not be listed'); } },
      { name: 'Low stock answers [] when nothing is low', hidden: true, run: async t => { const s = await t.boot(); eq(await s.getJson('/items/low-stock'), [], 'GET /items/low-stock on an empty database'); await s.form('/items', { itemId: 'E1', name: 'Folder', price: 60, quantity: 10 }); await s.form('/items', { itemId: 'E2', name: 'Tape', price: 20, quantity: 40 }); eq((await s.getJson('/items/low-stock')).length, 0, 'items listed when only 10 and 40 are left'); } },
      { name: 'DELETE /items/:itemId removes only that item', run: async t => { const s = await t.boot(); await s.form('/items', { itemId: 'D1', name: 'Pencil', price: 5, quantity: 4 }); await s.form('/items', { itemId: 'D2', name: 'Calculator', price: 650, quantity: 25 }); const r = await s.req('DELETE', '/items/D1'); ok(r.status >= 200 && r.status < 300, `DELETE /items/D1 should answer 2xx, it answered ${r.status}${r.status === 302 ? ' (a redirect)' : ''}`); const all = await s.getJson('/items'); ok(!has(all, { itemId: 'D1' }), 'D1 is still listed after DELETE'); ok(has(all, { itemId: 'D2' }), 'D2 was removed too'); } },
    ],
  });

  /* ======================= R2 ======================= */
  Q.push({
    id: 'r2', code: 'R2', kind: 'crud', title: 'Complaint Desk',
    overview: `<p>A help desk records complaints. A new complaint always starts as <b>Pending</b>; staff later move it to <b>In Progress</b> or <b>Resolved</b>.</p>${crudIntro}`,
    rules: ['A complaint has <code>complaintId</code>, <code>userName</code>, <code>issue</code> and <code>status</code>. The form has the first three; the server sets <code>status</code> to <code>"Pending"</code>.', '<code>GET /</code>: a form (post, action <code>/complaints</code>) with fields <code>complaintId</code>, <code>userName</code>, <code>issue</code>.', '<code>POST /complaints</code>: stores the complaint with status Pending.', '<code>GET /complaints</code>: every complaint as a JSON array.', '<code>GET /complaints/pending</code>: only complaints whose status is <code>"Pending"</code>.', '<code>PUT /complaints/:complaintId</code> with JSON <code>{"status": "..."}</code>: the status must be <code>"In Progress"</code> or <code>"Resolved"</code>. Answer the updated complaint (200).', 'Any other status answers <b>400</b> with <code>{"error": "Invalid status"}</code> and changes nothing. An unknown complaintId answers <b>404</b> with <code>{"error": "Complaint not found"}</code>.'],
    names: [['/complaints', 'POST target and full list'], ['/complaints/pending', 'pending list'], ['PUT /complaints/:complaintId', 'status change'], ['complaintId, userName, issue, status', 'record fields']],
    examples: [{ t: 'Resolve a complaint', i: 'PUT /complaints/C1\n{"status":"Resolved"}', o: '200 OK\n{"complaintId":"C1","userName":"Asha","issue":"Wi-Fi down","status":"Resolved"}', w: 'C1 no longer appears in /complaints/pending.' }, { t: 'A wrong status', i: 'PUT /complaints/C1\n{"status":"Done"}', o: '400 Bad Request\n{"error":"Invalid status"}', w: 'Only In Progress and Resolved are allowed.' }],
    keys: ['<code>updateOne()</code> returns <code>matchedCount</code>: 0 means the id does not exist.', 'Use <code>return res.status(400).json(...)</code> so the route stops there.'],
    pkg: pkg('complaint-desk'),
    starter: { 'server.js': serverStarter(['POST /complaints stores a complaint with status "Pending"', 'GET /complaints returns every complaint', 'GET /complaints/pending', 'PUT /complaints/:complaintId changes the status (400 / 404 rules)']), 'public/index.html': htmlStarter('Complaint Desk', 'a form that sends complaintId, userName and issue to POST /complaints') },
    solution: {
      'server.js': serverHead('complaints', 'complaints') + `
app.post('/complaints', async (req, res) => {
  const c = {
    complaintId: req.body.complaintId,
    userName: req.body.userName,
    issue: req.body.issue,
    status: 'Pending'                   // always starts as Pending
  };
  await complaints.insertOne(c);
  delete c._id;
  res.status(201).json(c);
});

app.get('/complaints', async (req, res) => {
  res.json(await complaints.find({}, hideId).toArray());
});

app.get('/complaints/pending', async (req, res) => {
  res.json(await complaints.find({ status: 'Pending' }, hideId).toArray());
});

app.put('/complaints/:complaintId', async (req, res) => {
  const status = req.body.status;
  if (status !== 'In Progress' && status !== 'Resolved') {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const result = await complaints.updateOne(
    { complaintId: req.params.complaintId },
    { $set: { status: status } }
  );
  if (result.matchedCount === 0) {
    return res.status(404).json({ error: 'Complaint not found' });
  }
  res.json(await complaints.findOne({ complaintId: req.params.complaintId }, hideId));
});
` + serverTail,
      'public/index.html': formPage('Complaint Desk', '/complaints', [['complaintId', 'Complaint ID'], ['userName', 'User Name'], ['issue', 'Issue']]),
    },
    mutants: [
      { why: 'status not set to Pending', f: 'server.js', a: "    issue: req.body.issue,\n    status: 'Pending'                   // always starts as Pending", b: '    issue: req.body.issue' },
      { why: 'no 404 for unknown id', f: 'server.js', a: "  if (result.matchedCount === 0) {\n    return res.status(404).json({ error: 'Complaint not found' });\n  }\n", b: '' },
      { why: 'any status accepted', f: 'server.js', a: "if (status !== 'In Progress' && status !== 'Resolved') {", b: 'if (!status) {' },
      { why: 'update without $set', f: 'server.js', a: '{ $set: { status: status } }', b: '{ status: status }' },
    ],
    tests: (() => {
      const seed = async s => { for (const c of [{ complaintId: 'C1', userName: 'Asha', issue: 'Wi-Fi down' }, { complaintId: 'C2', userName: 'Ravi', issue: 'Projector broken' }, { complaintId: 'C3', userName: 'Meena', issue: 'AC leaking' }]) await s.form('/complaints', c); };
      return [
        { name: 'The page at / has the form', run: async t => { const s = await t.boot(); await s.formCheck('/complaints', ['complaintId', 'userName', 'issue']); } },
        { name: 'New complaints are stored as Pending', run: async t => { const s = await t.boot(); await seed(s); const all = await s.getJson('/complaints'); eq(all.length, 3, 'number of complaints'); ok(has(all, { complaintId: 'C2', userName: 'Ravi', issue: 'Projector broken', status: 'Pending' }), 'C2 should be stored with status "Pending"; got ' + show(byKey(all, 'complaintId', 'C2'))); } },
        { name: 'GET /complaints/pending lists pending ones', run: async t => { const s = await t.boot(); await seed(s); eq((await s.getJson('/complaints/pending')).length, 3, 'number of pending complaints'); } },
        { name: 'PUT resolves a complaint', run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('PUT', '/complaints/C1', { status: 'Resolved' }); eq(r.status, 200, 'PUT /complaints/C1 status code'); ok(r.data && r.data.status === 'Resolved', 'PUT should answer the updated complaint, it answered ' + LAB.clip(r.text, 100)); const p = await s.getJson('/complaints/pending'); ok(!has(p, { complaintId: 'C1' }), 'C1 is still in /complaints/pending'); ok(has(p, { complaintId: 'C2' }), 'C2 disappeared from /complaints/pending'); } },
        { name: 'In Progress also leaves the pending list', hidden: true, run: async t => { const s = await t.boot(); await seed(s); await s.sendJson('PUT', '/complaints/C3', { status: 'In Progress' }); const all = await s.getJson('/complaints'); eq(byKey(all, 'complaintId', 'C3').status, 'In Progress', 'C3 status'); eq((await s.getJson('/complaints/pending')).length, 2, 'pending complaints'); } },
        { name: 'A wrong status answers 400 and changes nothing', hidden: true, run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('PUT', '/complaints/C1', { status: 'Done' }); eq(r.status, 400, 'status code for {"status":"Done"}'); eq(r.data, { error: 'Invalid status' }, 'answer'); eq(byKey(await s.getJson('/complaints'), 'complaintId', 'C1').status, 'Pending', 'C1 status after the wrong PUT'); } },
        { name: 'An unknown complaint answers 404', hidden: true, run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('PUT', '/complaints/C99', { status: 'Resolved' }); eq(r.status, 404, 'status code for C99'); eq(r.data, { error: 'Complaint not found' }, 'answer'); } },
      ];
    })(),
  });

  /* ======================= R3 ======================= */
  Q.push({
    id: 'r3', code: 'R3', kind: 'crud', title: 'Exam Fee Register',
    overview: `<p>The exam section records each student's fee. A fee of 0 means the student has <b>not paid</b>. If the fee box is left empty, the fee is stored as 0.</p>${crudIntro}`,
    rules: ['A student has <code>studentName</code>, <code>usn</code>, <code>semester</code> (a number) and <code>examFee</code> (a number).', '<code>GET /</code>: a form (post, action <code>/students</code>) with those four fields.', '<code>POST /students</code>: stores the student. An empty fee box is stored as 0.', '<code>GET /students</code>: every student. <code>GET /students/unpaid</code>: only students whose examFee is 0.', '<code>DELETE /students/unpaid</code>: removes every unpaid student and answers <code>{"deleted": N}</code> (N can be 0).', '<code>DELETE /students/:usn</code>: removes one student and answers <code>{"deleted": N}</code>.'],
    names: [['/students', 'POST target and full list'], ['/students/unpaid', 'GET list and DELETE of unpaid students'], ['DELETE /students/:usn', 'one student'], ['studentName, usn, semester, examFee', 'fields']],
    examples: [{ t: 'Delete unpaid', i: 'DELETE /students/unpaid', o: '200 OK\n{"deleted":2}', w: 'Two students had a fee of 0.' }],
    keys: ['Express checks routes <b>in order</b>. If <code>/students/:usn</code> comes first, it also matches <code>/students/unpaid</code>.', '<code>deleteMany()</code> returns <code>deletedCount</code>.'],
    pkg: pkg('exam-fee-register'),
    starter: { 'server.js': serverStarter(['POST /students stores a student (semester and examFee as numbers)', 'GET /students returns every student', 'GET /students/unpaid', 'DELETE /students/:usn removes one student', 'DELETE /students/unpaid removes every unpaid student']), 'public/index.html': htmlStarter('Exam Fee Register', 'a form that sends studentName, usn, semester and examFee to POST /students') },
    solution: {
      'server.js': serverHead('students', 'students') + `
app.post('/students', async (req, res) => {
  const s = {
    studentName: req.body.studentName,
    usn: req.body.usn,
    semester: Number(req.body.semester),
    examFee: Number(req.body.examFee)       // Number("") is 0, so empty = unpaid
  };
  await students.insertOne(s);
  delete s._id;
  res.status(201).json(s);
});

app.get('/students', async (req, res) => {
  res.json(await students.find({}, hideId).toArray());
});

app.get('/students/unpaid', async (req, res) => {
  res.json(await students.find({ examFee: 0 }, hideId).toArray());
});

// the fixed path /students/unpaid must come BEFORE /students/:usn
app.delete('/students/unpaid', async (req, res) => {
  const result = await students.deleteMany({ examFee: 0 });
  res.json({ deleted: result.deletedCount });
});

app.delete('/students/:usn', async (req, res) => {
  const result = await students.deleteOne({ usn: req.params.usn });
  res.json({ deleted: result.deletedCount });
});
` + serverTail,
      'public/index.html': formPage('Exam Fee Register', '/students', [['studentName', 'Student Name'], ['usn', 'USN'], ['semester', 'Semester', 'number'], ['examFee', 'Exam Fee', 'number']]),
    },
    mutants: [
      { why: 'route order (/:usn first)', f: 'server.js', swap: ["// the fixed path /students/unpaid must come BEFORE /students/:usn\napp.delete('/students/unpaid'", "app.delete('/students/:usn'"] },
      { why: 'fee stored as text', f: 'server.js', a: 'examFee: Number(req.body.examFee)', b: 'examFee: req.body.examFee' },
      { why: 'deleteOne for all unpaid', f: 'server.js', a: 'students.deleteMany({ examFee: 0 })', b: 'students.deleteOne({ examFee: 0 })' },
    ],
    tests: (() => {
      const seed = async s => { for (const x of [{ studentName: 'Asha', usn: '1MS01', semester: 5, examFee: 1500 }, { studentName: 'Ravi', usn: '1MS02', semester: 5, examFee: 0 }, { studentName: 'Meena', usn: '1MS03', semester: 3, examFee: 1500 }, { studentName: 'Kiran', usn: '1MS04', semester: 3, examFee: 0 }]) await s.form('/students', x); };
      return [
        { name: 'The page at / has the form', run: async t => { const s = await t.boot(); await s.formCheck('/students', ['studentName', 'usn', 'semester', 'examFee']); } },
        { name: 'Students are stored with numbers', run: async t => { const s = await t.boot(); await seed(s); const all = await s.getJson('/students'); eq(all.length, 4, 'number of students'); ok(has(all, { usn: '1MS01', studentName: 'Asha', semester: 5, examFee: 1500 }), '1MS01 should have semester 5 and examFee 1500 as numbers; got ' + show(byKey(all, 'usn', '1MS01'))); } },
        { name: 'GET /students/unpaid lists fee 0 only', run: async t => { const s = await t.boot(); await seed(s); const u = await s.getJson('/students/unpaid'); eq(u.map(x => x.usn).sort(), ['1MS02', '1MS04'], 'USNs in /students/unpaid'); } },
        { name: 'An empty fee box counts as unpaid', hidden: true, run: async t => { const s = await t.boot(); await s.form('/students', { studentName: 'Divya', usn: '1MS09', semester: 1, examFee: '' }); const u = await s.getJson('/students/unpaid'); ok(has(u, { usn: '1MS09', examFee: 0 }), 'a student sent with an empty fee should be stored with examFee 0 and be unpaid'); } },
        { name: 'DELETE /students/unpaid removes only unpaid', run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('DELETE', '/students/unpaid'); eq(r.status, 200, 'status code'); eq(r.data, { deleted: 2 }, 'answer of DELETE /students/unpaid'); eq((await s.getJson('/students')).map(x => x.usn).sort(), ['1MS01', '1MS03'], 'students left'); } },
        { name: 'DELETE /students/:usn removes one', hidden: true, run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('DELETE', '/students/1MS03'); eq(r.data, { deleted: 1 }, 'answer of DELETE /students/1MS03'); eq((await s.getJson('/students')).length, 3, 'students left'); } },
        { name: 'Nothing unpaid answers {"deleted":0}', hidden: true, run: async t => { const s = await t.boot(); await s.form('/students', { studentName: 'Asha', usn: '1MS01', semester: 5, examFee: 1500 }); const r = await s.sendJson('DELETE', '/students/unpaid'); eq(r.status, 200, 'status code'); eq(r.data, { deleted: 0 }, 'answer'); } },
      ];
    })(),
  });

  /* ======================= R4 ======================= */
  Q.push({
    id: 'r4', code: 'R4', kind: 'crud', title: 'Internship Tracker',
    overview: `<p>The placement cell tracks internships. Every new internship starts as <b>Ongoing</b>. The list can be filtered by company and by status using the query string.</p>${crudIntro}`,
    rules: ['An internship has <code>studentId</code>, <code>name</code>, <code>company</code>, <code>duration</code> (weeks, a number) and <code>status</code>. The form has the first four; the server sets status to <code>"Ongoing"</code>.', '<code>GET /</code>: a form (post, action <code>/internships</code>) with the four fields.', '<code>GET /internships</code>: every internship. With <code>?company=Infosys</code>, only that company. With <code>?status=Completed</code>, only that status. Both can be used together. No match answers <code>[]</code>.', '<code>PUT /internships/:studentId/complete</code>: sets status to <code>"Completed"</code> and answers the updated record; an unknown studentId answers <b>404</b> with <code>{"error": "Not found"}</code>.'],
    names: [['/internships', 'POST target and list (with optional ?company= and ?status=)'], ['PUT /internships/:studentId/complete', 'marks one as Completed'], ['studentId, name, company, duration, status', 'fields']],
    examples: [{ t: 'Filter by company', i: 'GET /internships?company=Infosys', o: '[{"studentId":"S1","name":"Asha","company":"Infosys","duration":8,"status":"Ongoing"}]', w: 'Only Infosys internships.' }],
    keys: ['Read the query string with <code>req.query.company</code>; it is <code>undefined</code> when not given.', 'Build the filter object step by step: <code>const filter = {}; if (req.query.company) filter.company = req.query.company;</code>'],
    pkg: pkg('internship-tracker'),
    starter: { 'server.js': serverStarter(['POST /internships stores an internship with status "Ongoing"', 'GET /internships with optional ?company= and ?status=', 'PUT /internships/:studentId/complete']), 'public/index.html': htmlStarter('Internship Tracker', 'a form that sends studentId, name, company and duration to POST /internships') },
    solution: {
      'server.js': serverHead('internships', 'internships') + `
app.post('/internships', async (req, res) => {
  const i = {
    studentId: req.body.studentId,
    name: req.body.name,
    company: req.body.company,
    duration: Number(req.body.duration),
    status: 'Ongoing'
  };
  await internships.insertOne(i);
  delete i._id;
  res.status(201).json(i);
});

// GET /internships?company=Infosys&status=Completed (both optional)
app.get('/internships', async (req, res) => {
  const filter = {};
  if (req.query.company) filter.company = req.query.company;
  if (req.query.status) filter.status = req.query.status;
  res.json(await internships.find(filter, hideId).toArray());
});

app.put('/internships/:studentId/complete', async (req, res) => {
  const result = await internships.updateOne(
    { studentId: req.params.studentId },
    { $set: { status: 'Completed' } }
  );
  if (result.matchedCount === 0) return res.status(404).json({ error: 'Not found' });
  res.json(await internships.findOne({ studentId: req.params.studentId }, hideId));
});
` + serverTail,
      'public/index.html': formPage('Internship Tracker', '/internships', [['studentId', 'Student ID'], ['name', 'Name'], ['company', 'Company'], ['duration', 'Duration (weeks)', 'number']]),
    },
    mutants: [
      { why: '?status ignored', f: 'server.js', a: '  if (req.query.status) filter.status = req.query.status;\n', b: '' },
      { why: 'no 404', f: 'server.js', a: "if (result.matchedCount === 0) return res.status(404).json({ error: 'Not found' });", b: '' },
      { why: 'whole query used as filter', f: 'server.js', a: '  const filter = {};\n  if (req.query.company) filter.company = req.query.company;\n  if (req.query.status) filter.status = req.query.status;\n  res.json(await internships.find(filter', b: '  res.json(await internships.find({ company: req.query.company }' },
    ],
    tests: (() => {
      const seed = async s => { for (const x of [{ studentId: 'S1', name: 'Asha', company: 'Infosys', duration: 8 }, { studentId: 'S2', name: 'Ravi', company: 'TCS', duration: 12 }, { studentId: 'S3', name: 'Meena', company: 'Infosys', duration: 6 }]) await s.form('/internships', x); };
      return [
        { name: 'The page at / has the form', run: async t => { const s = await t.boot(); await s.formCheck('/internships', ['studentId', 'name', 'company', 'duration']); } },
        { name: 'New internships are Ongoing, duration a number', run: async t => { const s = await t.boot(); await seed(s); const all = await s.getJson('/internships'); eq(all.length, 3, 'number of internships'); ok(has(all, { studentId: 'S2', company: 'TCS', duration: 12, status: 'Ongoing' }), 'S2 should have duration 12 (a number) and status "Ongoing"; got ' + show(byKey(all, 'studentId', 'S2'))); } },
        { name: '?company=Infosys lists only Infosys', run: async t => { const s = await t.boot(); await seed(s); eq((await s.getJson('/internships?company=Infosys')).map(x => x.studentId).sort(), ['S1', 'S3'], 'studentIds for ?company=Infosys'); } },
        { name: 'A company with no interns answers []', hidden: true, run: async t => { const s = await t.boot(); await seed(s); eq(await s.getJson('/internships?company=Wipro'), [], 'GET /internships?company=Wipro'); } },
        { name: 'PUT .../complete marks it Completed', run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('PUT', '/internships/S1/complete'); eq(r.status, 200, 'status code'); ok(r.data && r.data.status === 'Completed', 'PUT should answer the updated internship, it answered ' + LAB.clip(r.text, 100)); eq(byKey(await s.getJson('/internships'), 'studentId', 'S1').status, 'Completed', 'S1 status in GET /internships'); } },
        { name: 'Company and status together', hidden: true, run: async t => { const s = await t.boot(); await seed(s); await s.sendJson('PUT', '/internships/S1/complete'); await s.sendJson('PUT', '/internships/S2/complete'); eq((await s.getJson('/internships?company=Infosys&status=Completed')).map(x => x.studentId), ['S1'], '?company=Infosys&status=Completed'); eq((await s.getJson('/internships?status=Ongoing')).map(x => x.studentId), ['S3'], '?status=Ongoing'); } },
        { name: 'Unknown studentId answers 404', hidden: true, run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('PUT', '/internships/S99/complete'); eq(r.status, 404, 'status code'); eq(r.data, { error: 'Not found' }, 'answer'); } },
      ];
    })(),
  });

  /* ======================= R5 ======================= */
  Q.push({
    id: 'r5', code: 'R5', kind: 'crud', title: 'Hospital Bed Manager',
    overview: `<p>The city health office tracks hospital beds. Free beds = <code>totalBeds − occupiedBeds</code>.</p>${crudIntro}`,
    rules: ['A hospital has <code>hospitalId</code>, <code>name</code>, <code>location</code>, <code>totalBeds</code> and <code>occupiedBeds</code> (both numbers).', '<code>GET /</code>: a form (post, action <code>/hospitals</code>) with those five fields.', '<code>GET /hospitals</code>: every hospital. <code>GET /hospitals/low-beds</code>: hospitals with <b>fewer than 10</b> free beds (exactly 10 free is not low).', '<code>POST /hospitals/:hospitalId/admit</code>: admits one patient (occupiedBeds + 1) and answers the updated hospital.', 'If the hospital has no free bed, admit answers <b>400</b> with <code>{"error": "No free beds"}</code>. An unknown hospital answers <b>404</b> with <code>{"error": "Hospital not found"}</code>.'],
    names: [['/hospitals', 'POST target and list'], ['/hospitals/low-beds', 'fewer than 10 free'], ['POST /hospitals/:hospitalId/admit', 'admit one patient'], ['hospitalId, name, location, totalBeds, occupiedBeds', 'fields']],
    examples: [{ t: 'Admit', i: 'POST /hospitals/H1/admit\n(H1 has 50 total, 45 occupied)', o: '200 OK\n{"hospitalId":"H1", ..., "occupiedBeds":46}', w: 'One more bed is used.' }],
    keys: ['The free-bed rule uses two fields: filter in JavaScript after <code>toArray()</code>, or use <code>$expr</code>.', 'Use <code>$inc: { occupiedBeds: 1 }</code> to add one.'],
    pkg: pkg('hospital-bed-manager'),
    starter: { 'server.js': serverStarter(['POST /hospitals stores a hospital (beds as numbers)', 'GET /hospitals', 'GET /hospitals/low-beds', 'POST /hospitals/:hospitalId/admit']), 'public/index.html': htmlStarter('Hospital Bed Manager', 'a form that sends the hospital details to POST /hospitals') },
    solution: {
      'server.js': serverHead('hospitals', 'hospitals') + `
app.post('/hospitals', async (req, res) => {
  const h = {
    hospitalId: req.body.hospitalId,
    name: req.body.name,
    location: req.body.location,
    totalBeds: Number(req.body.totalBeds),
    occupiedBeds: Number(req.body.occupiedBeds)
  };
  await hospitals.insertOne(h);
  delete h._id;
  res.status(201).json(h);
});

app.get('/hospitals', async (req, res) => {
  res.json(await hospitals.find({}, hideId).toArray());
});

// free beds = totalBeds - occupiedBeds, fewer than 10
app.get('/hospitals/low-beds', async (req, res) => {
  const all = await hospitals.find({}, hideId).toArray();
  res.json(all.filter(h => h.totalBeds - h.occupiedBeds < 10));
});

app.post('/hospitals/:hospitalId/admit', async (req, res) => {
  const id = req.params.hospitalId;
  const h = await hospitals.findOne({ hospitalId: id });
  if (!h) return res.status(404).json({ error: 'Hospital not found' });
  if (h.occupiedBeds >= h.totalBeds) return res.status(400).json({ error: 'No free beds' });

  await hospitals.updateOne({ hospitalId: id }, { $inc: { occupiedBeds: 1 } });
  res.json(await hospitals.findOne({ hospitalId: id }, hideId));
});
` + serverTail,
      'public/index.html': formPage('Hospital Bed Manager', '/hospitals', [['hospitalId', 'Hospital ID'], ['name', 'Name'], ['location', 'Location'], ['totalBeds', 'Total Beds', 'number'], ['occupiedBeds', 'Occupied Beds', 'number']]),
    },
    mutants: [
      { why: '<= 10 instead of < 10', f: 'server.js', a: 'h.totalBeds - h.occupiedBeds < 10', b: 'h.totalBeds - h.occupiedBeds <= 10' },
      { why: 'no full-hospital check', f: 'server.js', a: "  if (h.occupiedBeds >= h.totalBeds) return res.status(400).json({ error: 'No free beds' });\n", b: '' },
      { why: 'beds stored as text', f: 'server.js', a: 'occupiedBeds: Number(req.body.occupiedBeds)', b: 'occupiedBeds: req.body.occupiedBeds' },
    ],
    tests: (() => {
      const add = (s, id, total, occ) => s.form('/hospitals', { hospitalId: id, name: 'Hospital ' + id, location: 'Bengaluru', totalBeds: total, occupiedBeds: occ });
      return [
        { name: 'The page at / has the form', run: async t => { const s = await t.boot(); await s.formCheck('/hospitals', ['hospitalId', 'name', 'location', 'totalBeds', 'occupiedBeds']); } },
        { name: 'Hospitals are stored with numbers', run: async t => { const s = await t.boot(); await add(s, 'H1', 50, 45); ok(has(await s.getJson('/hospitals'), { hospitalId: 'H1', totalBeds: 50, occupiedBeds: 45 }), 'H1 should have totalBeds 50 and occupiedBeds 45 as numbers'); } },
        { name: 'Low beds lists fewer than 10 free', run: async t => { const s = await t.boot(); await add(s, 'H1', 50, 45); await add(s, 'H2', 100, 20); const low = await s.getJson('/hospitals/low-beds'); ok(has(low, { hospitalId: 'H1' }), 'H1 (5 free) should be listed'); ok(!has(low, { hospitalId: 'H2' }), 'H2 (80 free) should not be listed'); } },
        { name: 'Boundary: 9 free is low, 10 free is not', hidden: true, run: async t => { const s = await t.boot(); await add(s, 'B9', 60, 51); await add(s, 'B10', 60, 50); const low = await s.getJson('/hospitals/low-beds'); ok(has(low, { hospitalId: 'B9' }), 'a hospital with 9 free beds should be listed'); ok(!has(low, { hospitalId: 'B10' }), 'a hospital with exactly 10 free beds should NOT be listed'); } },
        { name: 'Admit adds one occupied bed', run: async t => { const s = await t.boot(); await add(s, 'H1', 50, 45); const r = await s.sendJson('POST', '/hospitals/H1/admit'); eq(r.status, 200, 'status code'); ok(r.data && r.data.occupiedBeds === 46, 'admit should answer the updated hospital with occupiedBeds 46, it answered ' + LAB.clip(r.text, 100)); } },
        { name: 'Admitting can make a hospital low', hidden: true, run: async t => { const s = await t.boot(); await add(s, 'H5', 30, 20); ok(!has(await s.getJson('/hospitals/low-beds'), { hospitalId: 'H5' }), 'H5 with 10 free should not be low yet'); await s.sendJson('POST', '/hospitals/H5/admit'); ok(has(await s.getJson('/hospitals/low-beds'), { hospitalId: 'H5' }), 'H5 with 9 free after an admit should be low'); } },
        { name: 'A full hospital answers 400', hidden: true, run: async t => { const s = await t.boot(); await add(s, 'F1', 20, 20); const r = await s.sendJson('POST', '/hospitals/F1/admit'); eq(r.status, 400, 'status code'); eq(r.data, { error: 'No free beds' }, 'answer'); eq(byKey(await s.getJson('/hospitals'), 'hospitalId', 'F1').occupiedBeds, 20, 'occupiedBeds after the refused admit'); } },
        { name: 'An unknown hospital answers 404', hidden: true, run: async t => { const s = await t.boot(); const r = await s.sendJson('POST', '/hospitals/X9/admit'); eq(r.status, 404, 'status code'); eq(r.data, { error: 'Hospital not found' }, 'answer'); } },
      ];
    })(),
  });

  /* ======================= R6 ======================= */
  const EMP = [
    { empId: 'E01', name: 'Asha', dept: 'CSE', salary: 85000 }, { empId: 'E02', name: 'Ravi', dept: 'ECE', salary: 62000 },
    { empId: 'E03', name: 'Meena', dept: 'CSE', salary: 91000 }, { empId: 'E04', name: 'Kiran', dept: 'MECH', salary: 48000 },
    { empId: 'E05', name: 'Arjun', dept: 'ECE', salary: 77000 }, { empId: 'E06', name: 'Divya', dept: 'CSE', salary: 55000 },
  ];
  Q.push({
    id: 'r6', code: 'R6', kind: 'crud', title: 'Employee Payroll', seed: { employees: EMP },
    overview: `<p>The lab database <b>already holds</b> an <code>employees</code> collection with 6 employees. Use that collection. Your routes must work with the stored employees as well as with new ones.</p>${crudIntro}`,
    rules: ['An employee has <code>empId</code>, <code>name</code>, <code>dept</code> and <code>salary</code> (a number). The collection is named <code>employees</code>.', '<code>GET /</code>: a form (post, action <code>/employees</code>) with those four fields. <code>POST /employees</code> stores one.', '<code>GET /employees/top</code>: the employees with the highest salaries, highest first. <code>?n=2</code> gives 2; without <code>n</code>, 3.', '<code>GET /employees/count/:dept</code>: answers <code>{"dept": "CSE", "count": 3}</code> (count 0 for a department with no one).', '<code>PUT /employees/raise/:dept</code> with JSON <code>{"amount": 5000}</code>: adds the amount to everyone in that department and answers <code>{"updated": N}</code>.', 'The amount must be a number greater than 0, otherwise answer <b>400</b> with <code>{"error": "Invalid amount"}</code> and change nothing.'],
    names: [['employees', 'the collection already in the lab database'], ['/employees/top', 'top earners (?n=)'], ['/employees/count/:dept', 'count per department'], ['PUT /employees/raise/:dept', 'raise for a department']],
    examples: [{ t: 'Top 2', i: 'GET /employees/top?n=2', o: '[{"empId":"E03","name":"Meena","dept":"CSE","salary":91000},\n {"empId":"E01","name":"Asha","dept":"CSE","salary":85000}]', w: 'Highest salaries first.' }, { t: 'Raise ECE', i: 'PUT /employees/raise/ECE\n{"amount":5000}', o: '{"updated":2}', w: 'Ravi and Arjun each get 5000 more.' }],
    keys: ['<code>req.query.n</code> is text; <code>limit()</code> needs a number.', 'Using <code>client.db("payroll")</code> would open an empty database, so the stored employees would be missing.', '<code>updateMany()</code> returns <code>modifiedCount</code>.'],
    pkg: pkg('employee-payroll'),
    starter: { 'server.js': serverStarter(['use the collection "employees" (the lab has already filled it)', 'POST /employees', 'GET /employees/top?n=3', 'GET /employees/count/:dept', 'PUT /employees/raise/:dept']), 'public/index.html': htmlStarter('Employee Payroll', 'a form that sends empId, name, dept and salary to POST /employees') },
    solution: {
      'server.js': serverHead('employees', 'employees') + `
app.post('/employees', async (req, res) => {
  const e = {
    empId: req.body.empId,
    name: req.body.name,
    dept: req.body.dept,
    salary: Number(req.body.salary)
  };
  await employees.insertOne(e);
  delete e._id;
  res.status(201).json(e);
});

// GET /employees/top?n=2   (n is text in the URL, default 3)
app.get('/employees/top', async (req, res) => {
  const n = req.query.n ? Number(req.query.n) : 3;
  const top = await employees.find({}, hideId).sort({ salary: -1 }).limit(n).toArray();
  res.json(top);
});

app.get('/employees/count/:dept', async (req, res) => {
  const count = await employees.countDocuments({ dept: req.params.dept });
  res.json({ dept: req.params.dept, count: count });
});

app.put('/employees/raise/:dept', async (req, res) => {
  const amount = Number(req.body.amount);
  if (isNaN(amount) || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });
  const result = await employees.updateMany(
    { dept: req.params.dept },
    { $inc: { salary: amount } }
  );
  res.json({ updated: result.modifiedCount });
});
` + serverTail,
      'public/index.html': formPage('Employee Payroll', '/employees', [['empId', 'Employee ID'], ['name', 'Name'], ['dept', 'Department'], ['salary', 'Salary', 'number']]),
    },
    mutants: [
      { why: 'named database (empty)', f: 'server.js', a: "client.db().collection('employees')", b: "client.db('payroll').collection('employees')" },
      { why: 'n not converted', f: 'server.js', a: 'const n = req.query.n ? Number(req.query.n) : 3;', b: 'const n = req.query.n || 3;' },
      { why: 'sorted lowest first', f: 'server.js', a: 'sort({ salary: -1 })', b: 'sort({ salary: 1 })' },
      { why: 'no amount check', f: 'server.js', a: "  if (isNaN(amount) || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });\n", b: '' },
    ],
    tests: [
      { name: 'The page at / has the form', run: async t => { const s = await t.boot(); await s.formCheck('/employees', ['empId', 'name', 'dept', 'salary']); } },
      { name: 'Top 3 by default, highest first', run: async t => { const s = await t.boot(); eq((await s.getJson('/employees/top')).map(e => e.empId), ['E03', 'E01', 'E05'], 'empIds from GET /employees/top (uses the 6 stored employees)'); } },
      { name: '?n=2 gives the top 2', run: async t => { const s = await t.boot(); eq((await s.getJson('/employees/top?n=2')).map(e => e.salary), [91000, 85000], 'salaries from ?n=2'); } },
      { name: '?n larger than the list gives everyone, sorted', hidden: true, run: async t => { const s = await t.boot(); eq((await s.getJson('/employees/top?n=10')).map(e => e.empId), ['E03', 'E01', 'E05', 'E02', 'E06', 'E04'], 'empIds from ?n=10'); } },
      { name: 'Count per department', run: async t => { const s = await t.boot(); const r = await s.sendJson('GET', '/employees/count/CSE'); eq(r.data, { dept: 'CSE', count: 3 }, 'GET /employees/count/CSE'); } },
      { name: 'A department with no one counts 0', hidden: true, run: async t => { const s = await t.boot(); const r = await s.sendJson('GET', '/employees/count/CIVIL'); eq(r.status, 200, 'status code'); eq(r.data, { dept: 'CIVIL', count: 0 }, 'answer'); } },
      { name: 'Raise adds the amount to one department', run: async t => { const s = await t.boot(); const r = await s.sendJson('PUT', '/employees/raise/ECE', { amount: 5000 }); eq(r.data, { updated: 2 }, 'answer of PUT /employees/raise/ECE'); const top = await s.getJson('/employees/top?n=6'); eq(byKey(top, 'empId', 'E02').salary, 67000, 'E02 salary after the raise'); eq(byKey(top, 'empId', 'E01').salary, 85000, 'E01 (CSE) salary should not change'); } },
      { name: 'Invalid raise amounts answer 400', hidden: true, run: async t => { const s = await t.boot(); for (const a of [-100, 0, 'abc']) { const r = await s.sendJson('PUT', '/employees/raise/CSE', { amount: a }); eq(r.status, 400, `status code for amount ${show(a)}`); eq(r.data, { error: 'Invalid amount' }, 'answer'); } eq(byKey(await s.getJson('/employees/top?n=6'), 'empId', 'E03').salary, 91000, 'E03 salary after refused raises'); } },
      { name: 'A new employee joins the stored ones', hidden: true, run: async t => { const s = await t.boot(); await s.form('/employees', { empId: 'E07', name: 'Neha', dept: 'CSE', salary: 99000 }); eq((await s.getJson('/employees/top?n=1')).map(e => e.empId), ['E07'], 'top earner after adding E07 with 99000'); eq((await s.sendJson('GET', '/employees/count/CSE')).data, { dept: 'CSE', count: 4 }, 'CSE count after adding E07'); } },
    ],
  });

  /* ======================= R7 ======================= */
  Q.push({
    id: 'r7', code: 'R7', kind: 'crud', title: 'Event Registration', extra: true,
    overview: `<p>A college fest takes registrations from a web form. Each person can book 1 to 4 tickets, and a registration ID can be used only once. Staff can look a registration up, filter by event, see the totals and cancel one.</p>${crudIntro}`,
    rules: ['A registration has <code>regId</code>, <code>name</code>, <code>event</code> and <code>tickets</code> (a number). The collection is named <code>registrations</code>.', '<code>GET /</code>: a form (post, action <code>/registrations</code>) with those four fields.', '<code>POST /registrations</code>: <code>tickets</code> must be a whole number from 1 to 4, otherwise answer <b>400</b> <code>{"error": "Invalid tickets"}</code>. A <code>regId</code> that is already stored answers <b>409</b> <code>{"error": "Duplicate regId"}</code>. Either way nothing is stored. Otherwise store it and answer <b>201</b> with the registration.', '<code>GET /registrations</code>: every registration as a JSON array; <code>?event=Hackathon</code> gives only that event\'s.', '<code>GET /registrations/count</code>: <code>{"registrations": 3, "tickets": 7}</code>, the number of registrations and the sum of their tickets (both 0 when empty).', '<code>GET /registrations/:regId</code>: that registration, or <b>404</b> <code>{"error": "Registration not found"}</code>.', '<code>DELETE /registrations/:regId</code>: removes it and answers <code>{"deleted": "R1"}</code>, or <b>404</b> <code>{"error": "Registration not found"}</code>.'],
    names: [['registrations', 'the collection'], ['/registrations', 'POST target and list (?event=)'], ['/registrations/count', 'totals'], ['/registrations/:regId', 'GET one, DELETE one']],
    examples: [{ t: 'Register', i: 'POST /registrations\nregId=R1&name=Asha&event=Hackathon&tickets=2', o: '201 Created\n{"regId":"R1","name":"Asha","event":"Hackathon","tickets":2}', w: 'tickets is stored as a number.' }, { t: 'Too many tickets', i: 'POST /registrations\nregId=R2&name=Ravi&event=Quiz&tickets=6', o: '400 Bad Request\n{"error":"Invalid tickets"}', w: 'At most 4 tickets per person.' }, { t: 'Totals', i: 'GET /registrations/count', o: '{"registrations":1,"tickets":2}', w: 'Only R1 was stored.' }],
    keys: ['Express checks routes in the order you write them: <code>/registrations/count</code> must come <b>before</b> <code>/registrations/:regId</code>, or <code>count</code> is taken as a regId.', 'Build the filter from <code>req.query</code>: <code>{}</code> when there is no <code>?event</code>.', '<code>deleteOne()</code> returns <code>deletedCount</code>: 0 means nothing matched.'],
    pkg: pkg('event-registration'),
    starter: { 'server.js': serverStarter(['POST /registrations (tickets 1 to 4, regId only once)', 'GET /registrations and GET /registrations?event=...', 'GET /registrations/count', 'GET /registrations/:regId', 'DELETE /registrations/:regId']), 'public/index.html': htmlStarter('Event Registration', 'a form that sends regId, name, event and tickets to POST /registrations') },
    solution: {
      'server.js': serverHead('registrations', 'registrations') + `
app.post('/registrations', async (req, res) => {
  const tickets = Number(req.body.tickets);
  if (!Number.isInteger(tickets) || tickets < 1 || tickets > 4) {
    return res.status(400).json({ error: 'Invalid tickets' });
  }
  const taken = await registrations.findOne({ regId: req.body.regId });
  if (taken) return res.status(409).json({ error: 'Duplicate regId' });

  const r = { regId: req.body.regId, name: req.body.name, event: req.body.event, tickets: tickets };
  await registrations.insertOne(r);
  delete r._id;
  res.status(201).json(r);
});

// GET /registrations  or  GET /registrations?event=Hackathon
app.get('/registrations', async (req, res) => {
  const filter = req.query.event ? { event: req.query.event } : {};
  res.json(await registrations.find(filter, hideId).toArray());
});

// a fixed path like /count must be written BEFORE /:regId
app.get('/registrations/count', async (req, res) => {
  const all = await registrations.find({}).toArray();
  let tickets = 0;
  for (const r of all) tickets += r.tickets;
  res.json({ registrations: all.length, tickets: tickets });
});

app.get('/registrations/:regId', async (req, res) => {
  const r = await registrations.findOne({ regId: req.params.regId }, hideId);
  if (!r) return res.status(404).json({ error: 'Registration not found' });
  res.json(r);
});

app.delete('/registrations/:regId', async (req, res) => {
  const result = await registrations.deleteOne({ regId: req.params.regId });
  if (result.deletedCount === 0) return res.status(404).json({ error: 'Registration not found' });
  res.json({ deleted: req.params.regId });
});
` + serverTail,
      'public/index.html': formPage('Event Registration', '/registrations', [['regId', 'Registration ID'], ['name', 'Name'], ['event', 'Event'], ['tickets', 'Tickets', 'number']]),
    },
    mutants: [
      { why: '/:regId written before /count', f: 'server.js', swap: ["// a fixed path like /count", "app.get('/registrations/:regId'"] },
      { why: 'tickets stored as text', f: 'server.js', a: 'event: req.body.event, tickets: tickets };', b: 'event: req.body.event, tickets: req.body.tickets };' },
      { why: 'no upper limit on tickets', f: 'server.js', a: ' || tickets < 1 || tickets > 4) {', b: ' || tickets < 1) {' },
      { why: 'duplicate regId allowed', f: 'server.js', a: "  if (taken) return res.status(409).json({ error: 'Duplicate regId' });\n", b: '' },
      { why: '?event ignored', f: 'server.js', a: 'const filter = req.query.event ? { event: req.query.event } : {};', b: 'const filter = {};' },
      { why: 'no 404 on delete', f: 'server.js', a: "  if (result.deletedCount === 0) return res.status(404).json({ error: 'Registration not found' });\n", b: '' },
    ],
    tests: (() => {
      const R = [{ regId: 'R1', name: 'Asha', event: 'Hackathon', tickets: 2 }, { regId: 'R2', name: 'Ravi', event: 'Quiz', tickets: 1 }, { regId: 'R3', name: 'Meena', event: 'Hackathon', tickets: 4 }];
      const seed = async s => { for (const r of R) await s.form('/registrations', r); };
      return [
        { name: 'The page at / has the form', run: async t => { const s = await t.boot(); await s.formCheck('/registrations', ['regId', 'name', 'event', 'tickets']); } },
        { name: 'POST stores a registration, tickets as a number', run: async t => { const s = await t.boot(); const r = await s.form('/registrations', R[0]); eq(r.status, 201, 'POST /registrations status code'); const all = await s.getJson('/registrations'); ok(has(all, R[0]), 'GET /registrations should contain R1 with tickets 2 as a number; it answered ' + show(all).slice(0, 160)); } },
        { name: 'Too many tickets answers 400', run: async t => { const s = await t.boot(); const r = await s.form('/registrations', { regId: 'R9', name: 'Kiran', event: 'Quiz', tickets: 5 }); eq(r.status, 400, 'status code for 5 tickets'); eq(r.json(), { error: 'Invalid tickets' }, 'answer'); eq((await s.getJson('/registrations')).length, 0, 'registrations stored after the refused POST'); } },
        { name: 'Ticket edges: 0, 2.5, abc refused; 1 and 4 allowed', hidden: true, run: async t => { const s = await t.boot(); for (const x of [0, 2.5, 'abc', -1, '']) { const r = await s.form('/registrations', { regId: 'X' + x, name: 'N', event: 'Quiz', tickets: x }); eq(r.status, 400, `status code for tickets ${show(x)}`); } for (const x of [1, 4]) { const r = await s.form('/registrations', { regId: 'OK' + x, name: 'N', event: 'Quiz', tickets: x }); eq(r.status, 201, `status code for tickets ${x}`); } eq((await s.getJson('/registrations')).length, 2, 'registrations stored'); } },
        { name: 'A regId can be used only once', hidden: true, run: async t => { const s = await t.boot(); await seed(s); const r = await s.form('/registrations', { regId: 'R1', name: 'Someone', event: 'Quiz', tickets: 1 }); eq(r.status, 409, 'status code for a second R1'); eq(r.json(), { error: 'Duplicate regId' }, 'answer'); eq(byKey(await s.getJson('/registrations'), 'regId', 'R1').name, 'Asha', 'R1 name after the refused POST'); } },
        { name: '?event= filters the list', run: async t => { const s = await t.boot(); await seed(s); const h = await s.getJson('/registrations?event=Hackathon'); eq(h.map(r => r.regId).sort(), ['R1', 'R3'], 'regIds from ?event=Hackathon'); eq((await s.getJson('/registrations')).length, 3, 'registrations without ?event'); } },
        { name: 'GET /registrations/count', run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('GET', '/registrations/count'); eq(r.status, 200, 'status code (is /registrations/count written before /registrations/:regId?)'); eq(r.data, { registrations: 3, tickets: 7 }, 'GET /registrations/count'); } },
        { name: 'Count on an empty database', hidden: true, run: async t => { const s = await t.boot(); eq((await s.sendJson('GET', '/registrations/count')).data, { registrations: 0, tickets: 0 }, 'GET /registrations/count with nothing stored'); } },
        { name: 'GET one registration, 404 for unknown', run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('GET', '/registrations/R2'); eq(r.data, R[1], 'GET /registrations/R2'); const n = await s.sendJson('GET', '/registrations/R99'); eq(n.status, 404, 'status code for R99'); eq(n.data, { error: 'Registration not found' }, 'answer for R99'); } },
        { name: 'DELETE removes one, 404 for unknown', hidden: true, run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('DELETE', '/registrations/R1'); eq(r.data, { deleted: 'R1' }, 'DELETE /registrations/R1'); eq((await s.getJson('/registrations')).map(x => x.regId).sort(), ['R2', 'R3'], 'regIds left'); const n = await s.sendJson('DELETE', '/registrations/R1'); eq(n.status, 404, 'status code for deleting R1 again'); } },
      ];
    })(),
  });

  /* ======================= R8 ======================= */
  Q.push({
    id: 'r8', code: 'R8', kind: 'crud', title: 'Canteen Orders', extra: true,
    overview: `<p>The college canteen takes orders from a form. The server works out each order's amount, every new order starts as <b>Placed</b>, and the counter marks orders <b>Served</b>. The manager wants the day's revenue from served orders.</p>${crudIntro}`,
    rules: ['An order has <code>orderId</code>, <code>item</code>, <code>qty</code> (a number), <code>price</code> (a number, per plate), <code>amount</code> and <code>status</code>. The collection is named <code>orders</code>.', '<code>GET /</code>: a form (post, action <code>/orders</code>) with <code>orderId</code>, <code>item</code>, <code>qty</code>, <code>price</code>.', '<code>POST /orders</code>: stores the order with <code>amount</code> = qty × price and <code>status</code> <code>"Placed"</code>.', '<code>GET /orders</code>: every order. <code>GET /orders/status/:status</code>: only orders with that status.', '<code>PUT /orders/:orderId/serve</code>: sets the status to <code>"Served"</code> and answers the updated order. An unknown order answers <b>404</b> <code>{"error": "Order not found"}</code>; an order that is already Served answers <b>409</b> <code>{"error": "Already served"}</code>.', '<code>GET /orders/revenue</code>: <code>{"revenue": N}</code>, the sum of <code>amount</code> over <b>Served</b> orders only (0 when there are none).'],
    names: [['orders', 'the collection'], ['/orders', 'POST target and list'], ['/orders/status/:status', 'orders with one status'], ['PUT /orders/:orderId/serve', 'mark as served'], ['/orders/revenue', 'revenue from served orders']],
    examples: [{ t: 'Place an order', i: 'POST /orders\norderId=O1&item=Dosa&qty=2&price=40', o: '{"orderId":"O1","item":"Dosa","qty":2,"price":40,"amount":80,"status":"Placed"}', w: 'The server adds amount and status.' }, { t: 'Serve it', i: 'PUT /orders/O1/serve', o: '{"orderId":"O1",...,"status":"Served"}', w: 'Serving it again answers 409.' }, { t: 'Revenue', i: 'GET /orders/revenue', o: '{"revenue":80}', w: 'Only O1 is served.' }],
    keys: ['Fields the user does not type (<code>amount</code>, <code>status</code>) are set by the server before <code>insertOne</code>.', 'Use <code>findOne</code> first when the answer depends on the current state (404 or 409).', 'Add up with a loop over <code>toArray()</code>, or with <code>aggregate([{ $match }, { $group: { _id: null, revenue: { $sum: "$amount" } } }])</code>.'],
    pkg: pkg('canteen-orders'),
    starter: { 'server.js': serverStarter(['POST /orders (amount = qty x price, status "Placed")', 'GET /orders', 'GET /orders/status/:status', 'PUT /orders/:orderId/serve (404 / 409 rules)', 'GET /orders/revenue (Served orders only)']), 'public/index.html': htmlStarter('Canteen Orders', 'a form that sends orderId, item, qty and price to POST /orders') },
    solution: {
      'server.js': serverHead('orders', 'orders') + `
app.post('/orders', async (req, res) => {
  const qty = Number(req.body.qty);
  const price = Number(req.body.price);
  const order = {
    orderId: req.body.orderId,
    item: req.body.item,
    qty: qty,
    price: price,
    amount: qty * price,          // worked out by the server
    status: 'Placed'              // every new order starts as Placed
  };
  await orders.insertOne(order);
  delete order._id;
  res.status(201).json(order);
});

app.get('/orders', async (req, res) => {
  res.json(await orders.find({}, hideId).toArray());
});

app.get('/orders/status/:status', async (req, res) => {
  res.json(await orders.find({ status: req.params.status }, hideId).toArray());
});

app.get('/orders/revenue', async (req, res) => {
  const served = await orders.find({ status: 'Served' }).toArray();
  let revenue = 0;
  for (const o of served) revenue += o.amount;
  res.json({ revenue: revenue });
});

app.put('/orders/:orderId/serve', async (req, res) => {
  const order = await orders.findOne({ orderId: req.params.orderId });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.status === 'Served') return res.status(409).json({ error: 'Already served' });
  await orders.updateOne({ orderId: req.params.orderId }, { $set: { status: 'Served' } });
  res.json(await orders.findOne({ orderId: req.params.orderId }, hideId));
});
` + serverTail,
      'public/index.html': formPage('Canteen Orders', '/orders', [['orderId', 'Order ID'], ['item', 'Item'], ['qty', 'Quantity', 'number'], ['price', 'Price per plate', 'number']]),
    },
    mutants: [
      { why: 'revenue counts every order', f: 'server.js', a: "orders.find({ status: 'Served' }).toArray()", b: 'orders.find({}).toArray()' },
      { why: 'amount not worked out', f: 'server.js', a: '    amount: qty * price,          // worked out by the server\n', b: '' },
      { why: 'status not set to Placed', f: 'server.js', a: "    status: 'Placed'              // every new order starts as Placed", b: '' },
      { why: 'no 409 for a served order', f: 'server.js', a: "  if (order.status === 'Served') return res.status(409).json({ error: 'Already served' });\n", b: '' },
      { why: 'numbers stored as text', f: 'server.js', a: '    qty: qty,\n    price: price,', b: '    qty: req.body.qty,\n    price: req.body.price,' },
    ],
    tests: (() => {
      const O = [{ orderId: 'O1', item: 'Dosa', qty: 2, price: 40 }, { orderId: 'O2', item: 'Tea', qty: 3, price: 15 }, { orderId: 'O3', item: 'Meals', qty: 1, price: 90 }];
      const seed = async s => { for (const o of O) await s.form('/orders', o); };
      return [
        { name: 'The page at / has the form', run: async t => { const s = await t.boot(); await s.formCheck('/orders', ['orderId', 'item', 'qty', 'price']); } },
        { name: 'POST stores amount and status Placed', run: async t => { const s = await t.boot(); await seed(s); const all = await s.getJson('/orders'); eq(all.length, 3, 'number of orders'); ok(has(all, { orderId: 'O1', item: 'Dosa', qty: 2, price: 40, amount: 80, status: 'Placed' }), 'O1 should be stored with qty 2, price 40, amount 80 and status "Placed"; got ' + show(byKey(all, 'orderId', 'O1'))); } },
        { name: 'GET /orders/status/:status filters', run: async t => { const s = await t.boot(); await seed(s); eq((await s.getJson('/orders/status/Placed')).length, 3, 'Placed orders'); eq(await s.getJson('/orders/status/Served'), [], 'Served orders before serving any'); } },
        { name: 'PUT serve marks an order Served', run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('PUT', '/orders/O2/serve'); eq(r.status, 200, 'PUT /orders/O2/serve status code'); ok(r.data && r.data.status === 'Served' && r.data.orderId === 'O2', 'PUT should answer the updated order, it answered ' + LAB.clip(r.text, 100)); eq((await s.getJson('/orders/status/Served')).map(o => o.orderId), ['O2'], 'orderIds in /orders/status/Served'); } },
        { name: 'Serving twice answers 409, unknown answers 404', hidden: true, run: async t => { const s = await t.boot(); await seed(s); await s.sendJson('PUT', '/orders/O1/serve'); const r = await s.sendJson('PUT', '/orders/O1/serve'); eq(r.status, 409, 'status code for serving O1 again'); eq(r.data, { error: 'Already served' }, 'answer'); const n = await s.sendJson('PUT', '/orders/O99/serve'); eq(n.status, 404, 'status code for O99'); eq(n.data, { error: 'Order not found' }, 'answer for O99'); } },
        { name: 'Revenue counts only Served orders', run: async t => { const s = await t.boot(); await seed(s); await s.sendJson('PUT', '/orders/O1/serve'); await s.sendJson('PUT', '/orders/O2/serve'); eq((await s.sendJson('GET', '/orders/revenue')).data, { revenue: 125 }, 'GET /orders/revenue after serving O1 (80) and O2 (45)'); } },
        { name: 'Revenue is 0 with nothing served', hidden: true, run: async t => { const s = await t.boot(); eq((await s.sendJson('GET', '/orders/revenue')).data, { revenue: 0 }, 'revenue on an empty database'); await seed(s); eq((await s.sendJson('GET', '/orders/revenue')).data, { revenue: 0 }, 'revenue with 3 Placed orders'); } },
      ];
    })(),
  });

  /* ======================= R9 ======================= */
  const MOV = [
    { movieId: 'M1', title: 'The Dark Knight', genre: 'Action', year: 2008, ratings: [5, 4] },
    { movieId: 'M5', title: 'The Social Network', genre: 'Drama', year: 2010, ratings: [3] },
    { movieId: 'M6', title: 'Knives Out', genre: 'Mystery', year: 2019, ratings: [] },
    { movieId: 'M4', title: 'Interstellar', genre: 'Sci-Fi', year: 2014, ratings: [4, 4, 5] },
    { movieId: 'M2', title: 'Inception', genre: 'Sci-Fi', year: 2010, ratings: [5] },
    { movieId: 'M3', title: 'Dark Waters', genre: 'Drama', year: 2019, ratings: [] },
  ];
  Q.push({
    id: 'r9', code: 'R9', kind: 'crud', title: 'Movie Ratings', extra: true, seed: { movies: MOV },
    overview: `<p>The lab database <b>already holds</b> a <code>movies</code> collection with 6 movies. Each movie keeps the star ratings it got in an array. Write the app that lists, filters and searches movies, and takes new ratings.</p>${crudIntro}`,
    rules: ['A movie has <code>movieId</code>, <code>title</code>, <code>genre</code>, <code>year</code> (a number) and <code>ratings</code> (an array of numbers). The collection is named <code>movies</code>.', '<code>GET /</code>: a form (post, action <code>/movies</code>) with <code>movieId</code>, <code>title</code>, <code>genre</code>, <code>year</code>. <code>POST /movies</code> stores it with <code>ratings: []</code>.', '<code>GET /movies</code>: every movie, newest year first; movies from the same year in title order (A to Z). <code>?genre=Drama</code> gives only that genre, in the same order.', '<code>GET /movies/search?q=dark</code>: movies whose title contains the text, ignoring capitals. No <code>q</code> (or an empty one) answers <b>400</b> <code>{"error": "q is required"}</code>.', '<code>POST /movies/:movieId/rate</code> with JSON <code>{"stars": 4}</code>: stars must be a whole number from 1 to 5, otherwise <b>400</b> <code>{"error": "Stars must be 1 to 5"}</code>. An unknown movie answers <b>404</b> <code>{"error": "Movie not found"}</code>.', 'A rating is added to the movie\'s <code>ratings</code>, and the route answers <code>{"movieId": "M2", "average": 4.5, "votes": 2}</code>, the average rounded to 1 decimal.'],
    names: [['movies', 'the collection already in the lab database'], ['/movies', 'POST target and list (?genre=)'], ['/movies/search?q=', 'title search'], ['POST /movies/:movieId/rate', 'add a rating']],
    examples: [{ t: 'Search', i: 'GET /movies/search?q=DARK', o: '[{"movieId":"M1","title":"The Dark Knight",...},\n {"movieId":"M3","title":"Dark Waters",...}]', w: 'Capitals do not matter.' }, { t: 'Rate', i: 'POST /movies/M2/rate\n{"stars":4}', o: '{"movieId":"M2","average":4.5,"votes":2}', w: 'Inception had [5]; now [5, 4].' }],
    keys: ['Sort on two keys: <code>sort({ year: -1, title: 1 })</code>.', '<code>{ title: { $regex: q, $options: "i" } }</code> finds text anywhere in the title, ignoring capitals.', '<code>$push</code> adds to an array: <code>{ $push: { ratings: stars } }</code>.', '<code>Math.round(x * 10) / 10</code> rounds to 1 decimal and stays a number.'],
    pkg: pkg('movie-ratings'),
    starter: { 'server.js': serverStarter(['use the collection "movies" (the lab has already filled it)', 'POST /movies (ratings starts as [])', 'GET /movies and GET /movies?genre=... (newest first, then title)', 'GET /movies/search?q=...', 'POST /movies/:movieId/rate']), 'public/index.html': htmlStarter('Movie Ratings', 'a form that sends movieId, title, genre and year to POST /movies') },
    solution: {
      'server.js': serverHead('movies', 'movies') + `
app.post('/movies', async (req, res) => {
  const m = {
    movieId: req.body.movieId,
    title: req.body.title,
    genre: req.body.genre,
    year: Number(req.body.year),
    ratings: []
  };
  await movies.insertOne(m);
  delete m._id;
  res.status(201).json(m);
});

// GET /movies  or  GET /movies?genre=Drama   (newest first, then title A-Z)
app.get('/movies', async (req, res) => {
  const filter = req.query.genre ? { genre: req.query.genre } : {};
  const list = await movies.find(filter, hideId).sort({ year: -1, title: 1 }).toArray();
  res.json(list);
});

// GET /movies/search?q=dark   (anywhere in the title, any capitals)
app.get('/movies/search', async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q === '') return res.status(400).json({ error: 'q is required' });
  const found = await movies.find({ title: { $regex: q, $options: 'i' } }, hideId).toArray();
  res.json(found);
});

app.post('/movies/:movieId/rate', async (req, res) => {
  const stars = Number(req.body.stars);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return res.status(400).json({ error: 'Stars must be 1 to 5' });
  }
  const result = await movies.updateOne({ movieId: req.params.movieId }, { $push: { ratings: stars } });
  if (result.matchedCount === 0) return res.status(404).json({ error: 'Movie not found' });

  const m = await movies.findOne({ movieId: req.params.movieId });
  let sum = 0;
  for (const s of m.ratings) sum += s;
  const average = Math.round((sum / m.ratings.length) * 10) / 10;
  res.json({ movieId: m.movieId, average: average, votes: m.ratings.length });
});
` + serverTail,
      'public/index.html': formPage('Movie Ratings', '/movies', [['movieId', 'Movie ID'], ['title', 'Title'], ['genre', 'Genre'], ['year', 'Year', 'number']]),
    },
    mutants: [
      { why: 'search is case-sensitive', f: 'server.js', a: "{ title: { $regex: q, $options: 'i' } }", b: '{ title: { $regex: q } }' },
      { why: 'only sorted by year', f: 'server.js', a: 'sort({ year: -1, title: 1 })', b: 'sort({ year: -1 })' },
      { why: 'oldest first', f: 'server.js', a: 'sort({ year: -1, title: 1 })', b: 'sort({ year: 1, title: 1 })' },
      { why: 'average not rounded', f: 'server.js', a: 'Math.round((sum / m.ratings.length) * 10) / 10', b: 'sum / m.ratings.length' },
      { why: 'stars not checked', f: 'server.js', a: " || stars < 1 || stars > 5) {", b: ') {' },
      { why: 'named database (empty)', f: 'server.js', a: "client.db().collection('movies')", b: "client.db('cinema').collection('movies')" },
      { why: 'year stored as text', f: 'server.js', a: 'year: Number(req.body.year),', b: 'year: req.body.year,' },
    ],
    tests: [
      { name: 'The page at / has the form', run: async t => { const s = await t.boot(); await s.formCheck('/movies', ['movieId', 'title', 'genre', 'year']); } },
      { name: 'GET /movies: newest first, then title', run: async t => { const s = await t.boot(); eq((await s.getJson('/movies')).map(m => m.movieId), ['M3', 'M6', 'M4', 'M2', 'M5', 'M1'], 'movieIds from GET /movies (uses the 6 stored movies)'); } },
      { name: '?genre= filters, keeping the order', run: async t => { const s = await t.boot(); eq((await s.getJson('/movies?genre=Drama')).map(m => m.movieId), ['M3', 'M5'], 'movieIds from ?genre=Drama'); } },
      { name: 'A genre with no movies gives []', hidden: true, run: async t => { const s = await t.boot(); eq(await s.getJson('/movies?genre=Horror'), [], 'GET /movies?genre=Horror'); } },
      { name: 'Search finds text in the title', run: async t => { const s = await t.boot(); eq((await s.getJson('/movies/search?q=dark')).map(m => m.movieId).sort(), ['M1', 'M3'], 'movieIds from ?q=dark'); } },
      { name: 'Search ignores capitals and finds mid-word text', hidden: true, run: async t => { const s = await t.boot(); eq((await s.getJson('/movies/search?q=DARK')).map(m => m.movieId).sort(), ['M1', 'M3'], 'movieIds from ?q=DARK'); eq((await s.getJson('/movies/search?q=stell')).map(m => m.movieId), ['M4'], 'movieIds from ?q=stell'); eq(await s.getJson('/movies/search?q=zzz'), [], '?q=zzz'); } },
      { name: 'Search without q answers 400', hidden: true, run: async t => { const s = await t.boot(); for (const p of ['/movies/search', '/movies/search?q=']) { const r = await s.sendJson('GET', p); eq(r.status, 400, `status code for GET ${p}`); eq(r.data, { error: 'q is required' }, 'answer'); } } },
      { name: 'Rating a movie gives the new average', run: async t => { const s = await t.boot(); const r = await s.sendJson('POST', '/movies/M2/rate', { stars: 4 }); eq(r.status, 200, 'status code'); eq(r.data, { movieId: 'M2', average: 4.5, votes: 2 }, 'POST /movies/M2/rate {"stars":4}'); } },
      { name: 'First rating, and rounding to 1 decimal', hidden: true, run: async t => { const s = await t.boot(); eq((await s.sendJson('POST', '/movies/M3/rate', { stars: 3 })).data, { movieId: 'M3', average: 3, votes: 1 }, 'first rating of M3'); eq((await s.sendJson('POST', '/movies/M1/rate', { stars: 4 })).data, { movieId: 'M1', average: 4.3, votes: 3 }, 'M1 [5, 4] + 4 (13 / 3)'); } },
      { name: 'Invalid stars answer 400, unknown movie 404', hidden: true, run: async t => { const s = await t.boot(); for (const x of [0, 6, 2.5, 'abc']) { const r = await s.sendJson('POST', '/movies/M2/rate', { stars: x }); eq(r.status, 400, `status code for stars ${show(x)}`); eq(r.data, { error: 'Stars must be 1 to 5' }, 'answer'); } eq((await s.sendJson('POST', '/movies/M2/rate', { stars: 5 })).data.votes, 2, 'votes for M2 after the refused ratings and one good one'); const n = await s.sendJson('POST', '/movies/M99/rate', { stars: 3 }); eq(n.status, 404, 'status code for M99'); eq(n.data, { error: 'Movie not found' }, 'answer for M99'); } },
      { name: 'A new movie joins the stored ones', hidden: true, run: async t => { const s = await t.boot(); await s.form('/movies', { movieId: 'M7', title: 'Dune', genre: 'Sci-Fi', year: 2021 }); const all = await s.getJson('/movies'); eq(all[0], { movieId: 'M7', title: 'Dune', genre: 'Sci-Fi', year: 2021, ratings: [] }, 'the first movie in GET /movies after adding Dune (2021)'); } },
    ],
  });

  /* ======================= R10 ======================= */
  Q.push({
    id: 'r10', code: 'R10', kind: 'crud', title: 'Exam Eligibility Record', extra: true,
    overview: `<p>The exam section decides who may write the SEE. A student is <b>eligible</b> only with attendance of at least 75% <b>and</b> CIE marks of at least 20 (out of 50). The server works out <code>eligible</code> itself, and works it out again whenever the attendance or marks change.</p>${crudIntro}`,
    rules: ['A student has <code>usn</code>, <code>name</code>, <code>attendance</code> (a number, percent), <code>cieMarks</code> (a number) and <code>eligible</code> (<code>true</code> or <code>false</code>). The collection is named <code>students</code>.', '<code>GET /</code>: a form (post, action <code>/students</code>) with <code>usn</code>, <code>name</code>, <code>attendance</code>, <code>cieMarks</code>.', '<code>POST /students</code>: stores the student with the numbers as numbers and <code>eligible</code> = attendance ≥ 75 <b>and</b> cieMarks ≥ 20.', '<code>GET /students</code>: every student. <code>GET /students/eligible</code>: only eligible students. <code>GET /students/not-eligible</code>: only the others.', '<code>PUT /students/:usn</code> with JSON such as <code>{"attendance": 80}</code> or <code>{"cieMarks": 25}</code> (one or both): updates the fields sent, works out <code>eligible</code> again, and answers the updated student. Fields not sent keep their value.', 'An unknown USN answers <b>404</b> <code>{"error": "Student not found"}</code>.'],
    names: [['students', 'the collection'], ['/students', 'POST target and full list'], ['/students/eligible, /students/not-eligible', 'the two lists'], ['PUT /students/:usn', 'update attendance or marks'], ['usn, name, attendance, cieMarks, eligible', 'record fields']],
    examples: [{ t: 'Add a student', i: 'POST /students\nusn=1RV22CS001&name=Asha&attendance=80&cieMarks=30', o: '201 Created\n{"usn":"1RV22CS001","name":"Asha","attendance":80,"cieMarks":30,"eligible":true}', w: '80 ≥ 75 and 30 ≥ 20.' }, { t: 'Short of attendance', i: 'attendance=74, cieMarks=45', o: '"eligible": false', w: 'Both rules must hold.' }, { t: 'Attendance updated', i: 'PUT /students/1RV22CS002\n{"attendance": 76}', o: '200 OK\n{…,"attendance":76,…,"eligible":true}', w: 'eligible is worked out again.' }],
    keys: ['Write one helper <code>isEligible(attendance, cieMarks)</code> and use it in both POST and PUT.', 'For PUT, <code>findOne</code> first: you need the old values of the fields that were not sent, and 404 when there is none.', '“At least” means <code>&gt;=</code>; “and” means <code>&amp;&amp;</code>.'],
    pkg: pkg('exam-eligibility-record'),
    starter: { 'server.js': serverStarter(['POST /students (numbers as numbers, eligible worked out by the server)', 'GET /students', 'GET /students/eligible and GET /students/not-eligible', 'PUT /students/:usn updates attendance / cieMarks and eligible (404 rule)']), 'public/index.html': htmlStarter('Exam Eligibility Record', 'a form that sends usn, name, attendance and cieMarks to POST /students') },
    solution: {
      'server.js': serverHead('students', 'students') + `
// eligible: attendance at least 75 AND cieMarks at least 20
function isEligible(attendance, cieMarks) {
  return attendance >= 75 && cieMarks >= 20;
}

app.post('/students', async (req, res) => {
  const attendance = Number(req.body.attendance);
  const cieMarks = Number(req.body.cieMarks);
  const student = {
    usn: req.body.usn,
    name: req.body.name,
    attendance: attendance,
    cieMarks: cieMarks,
    eligible: isEligible(attendance, cieMarks)   // worked out by the server
  };
  await students.insertOne(student);
  delete student._id;
  res.status(201).json(student);
});

app.get('/students', async (req, res) => {
  res.json(await students.find({}, hideId).toArray());
});

app.get('/students/eligible', async (req, res) => {
  res.json(await students.find({ eligible: true }, hideId).toArray());
});

app.get('/students/not-eligible', async (req, res) => {
  res.json(await students.find({ eligible: false }, hideId).toArray());
});

app.put('/students/:usn', async (req, res) => {
  const old = await students.findOne({ usn: req.params.usn });
  if (!old) return res.status(404).json({ error: 'Student not found' });

  // a field that was not sent keeps its old value
  const attendance = req.body.attendance !== undefined ? Number(req.body.attendance) : old.attendance;
  const cieMarks = req.body.cieMarks !== undefined ? Number(req.body.cieMarks) : old.cieMarks;

  await students.updateOne(
    { usn: req.params.usn },
    { $set: { attendance: attendance, cieMarks: cieMarks, eligible: isEligible(attendance, cieMarks) } }
  );
  res.json(await students.findOne({ usn: req.params.usn }, hideId));
});
` + serverTail,
      'public/index.html': formPage('Exam Eligibility Record', '/students', [['usn', 'USN'], ['name', 'Name'], ['attendance', 'Attendance %', 'number'], ['cieMarks', 'CIE Marks', 'number']]),
    },
    mutants: [
      { why: '> 75 instead of >= 75', f: 'server.js', a: 'attendance >= 75', b: 'attendance > 75' },
      { why: 'or instead of and', f: 'server.js', a: 'attendance >= 75 && cieMarks >= 20', b: 'attendance >= 75 || cieMarks >= 20' },
      { why: 'eligible not worked out again on PUT', f: 'server.js', a: '{ $set: { attendance: attendance, cieMarks: cieMarks, eligible: isEligible(attendance, cieMarks) } }', b: '{ $set: { attendance: attendance, cieMarks: cieMarks } }' },
      { why: 'numbers stored as text', f: 'server.js', a: '    attendance: attendance,\n    cieMarks: cieMarks,', b: '    attendance: req.body.attendance,\n    cieMarks: req.body.cieMarks,' },
      { why: 'a field not sent is lost', f: 'server.js', a: 'req.body.cieMarks !== undefined ? Number(req.body.cieMarks) : old.cieMarks', b: 'Number(req.body.cieMarks)' },
      { why: 'no 404 for an unknown USN', f: 'server.js', a: "  if (!old) return res.status(404).json({ error: 'Student not found' });\n", b: "  if (!old) return res.json(null);\n" },
    ],
    tests: (() => {
      const S = [{ usn: 'S1', name: 'Asha', attendance: 80, cieMarks: 30 }, { usn: 'S2', name: 'Ravi', attendance: 60, cieMarks: 40 }, { usn: 'S3', name: 'Meena', attendance: 90, cieMarks: 15 }];
      const seed = async s => { for (const x of S) await s.form('/students', x); };
      const usns = list => list.map(x => x.usn).sort();
      return [
        { name: 'The page at / has the form', run: async t => { const s = await t.boot(); await s.formCheck('/students', ['usn', 'name', 'attendance', 'cieMarks']); } },
        { name: 'POST stores numbers and works out eligible', run: async t => { const s = await t.boot(); await seed(s); const all = await s.getJson('/students'); eq(all.length, 3, 'number of students'); ok(has(all, { usn: 'S1', name: 'Asha', attendance: 80, cieMarks: 30, eligible: true }), 'S1 (80%, 30 marks) should be stored with numbers and eligible true; got ' + show(byKey(all, 'usn', 'S1'))); ok(has(all, { usn: 'S2', eligible: false }), 'S2 (60%, 40 marks) should have eligible false; got ' + show(byKey(all, 'usn', 'S2'))); ok(has(all, { usn: 'S3', eligible: false }), 'S3 (90%, 15 marks) should have eligible false; got ' + show(byKey(all, 'usn', 'S3'))); } },
        { name: 'GET /students/eligible lists only eligible', run: async t => { const s = await t.boot(); await seed(s); eq(usns(await s.getJson('/students/eligible')), ['S1'], 'usns in /students/eligible'); } },
        { name: 'GET /students/not-eligible lists the others', run: async t => { const s = await t.boot(); await seed(s); eq(usns(await s.getJson('/students/not-eligible')), ['S2', 'S3'], 'usns in /students/not-eligible'); } },
        { name: 'Boundary: 75% and 20 marks are eligible', hidden: true, run: async t => { const s = await t.boot(); for (const x of [{ usn: 'B1', name: 'Edge', attendance: 75, cieMarks: 20 }, { usn: 'B2', name: 'Low A', attendance: 74, cieMarks: 50 }, { usn: 'B3', name: 'Low M', attendance: 100, cieMarks: 19 }]) await s.form('/students', x); eq(usns(await s.getJson('/students/eligible')), ['B1'], 'eligible usns for (75, 20), (74, 50) and (100, 19)'); } },
        { name: 'PUT updates attendance and eligible', run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('PUT', '/students/S2', { attendance: 78 }); eq(r.status, 200, 'PUT /students/S2 status code'); ok(r.data && r.data.attendance === 78 && r.data.eligible === true, 'PUT should answer the updated student with attendance 78 and eligible true; it answered ' + LAB.clip(r.text, 120)); eq(usns(await s.getJson('/students/eligible')), ['S1', 'S2'], 'usns in /students/eligible after the update'); } },
        { name: 'PUT with only cieMarks keeps the attendance', hidden: true, run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('PUT', '/students/S3', { cieMarks: 25 }); eq(r.data, { usn: 'S3', name: 'Meena', attendance: 90, cieMarks: 25, eligible: true }, 'PUT /students/S3 {"cieMarks": 25}'); const r2 = await s.sendJson('PUT', '/students/S1', { attendance: '70' }); eq(r2.data && [r2.data.attendance, r2.data.cieMarks, r2.data.eligible], [70, 30, false], '[attendance, cieMarks, eligible] after PUT /students/S1 {"attendance": "70"}'); } },
        { name: 'Unknown USN answers 404', hidden: true, run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('PUT', '/students/S99', { attendance: 90 }); eq(r.status, 404, 'status code for S99'); eq(r.data, { error: 'Student not found' }, 'answer'); } },
      ];
    })(),
  });

  /* ======================= R11 ======================= */
  Q.push({
    id: 'r11', code: 'R11', kind: 'crud', title: 'CSE 6th Sem Students (Update and Delete)', extra: true,
    overview: `<p>The CSE department keeps the list of its 6th semester students. Staff add students from a form, change a student's details, and remove a student who has left. Every student in this list is in branch <b>CSE</b>, semester <b>6</b>, so the server adds those two fields itself.</p>${crudIntro}`,
    rules: ['A student has <code>usn</code>, <code>name</code>, <code>section</code>, <code>cgpa</code> (a number), <code>branch</code> (<code>"CSE"</code>) and <code>semester</code> (<code>6</code>). The collection is named <code>students</code>.', '<code>GET /</code>: a form (post, action <code>/students</code>) with <code>usn</code>, <code>name</code>, <code>section</code>, <code>cgpa</code>.', '<code>POST /students</code>: stores the student with cgpa as a number, <code>branch: "CSE"</code> and <code>semester: 6</code>.', '<code>GET /students</code>: every student. <code>GET /students/section/:section</code>: only that section.', '<code>PUT /students/:usn</code> with JSON holding any of <code>name</code>, <code>section</code>, <code>cgpa</code>: changes <b>only</b> the fields sent (cgpa as a number) and answers the updated student. The USN, branch and semester never change, even if the JSON has them.', 'A cgpa that is not a number from 0 to 10 answers <b>400</b> <code>{"error": "Invalid CGPA"}</code> and changes nothing.', '<code>DELETE /students/:usn</code>: removes that student and answers <code>{"deleted": "&lt;usn&gt;"}</code>.', 'PUT or DELETE of an unknown USN answers <b>404</b> <code>{"error": "Student not found"}</code>.'],
    names: [['students', 'the collection'], ['/students', 'POST target and full list'], ['/students/section/:section', 'one section'], ['PUT /students/:usn', 'change name, section or cgpa'], ['DELETE /students/:usn', 'remove a student']],
    examples: [{ t: 'Add', i: 'POST /students\nusn=1RV21CS010&name=Kiran&section=A&cgpa=8.4', o: '{"usn":"1RV21CS010","name":"Kiran","section":"A","cgpa":8.4,"branch":"CSE","semester":6}', w: 'branch and semester come from the server.' }, { t: 'Change the section only', i: 'PUT /students/1RV21CS010\n{"section":"B"}', o: '200 OK\n{…,"name":"Kiran","section":"B",…}', w: 'The name and cgpa stay as they were.' }, { t: 'Remove', i: 'DELETE /students/1RV21CS010', o: '{"deleted":"1RV21CS010"}', w: 'A second DELETE answers 404.' }],
    keys: ['Build the <code>$set</code> object from only the allowed fields that were sent. Never <code>$set: req.body</code>: that would let the JSON change the USN.', '<code>updateOne</code> gives <code>matchedCount</code> and <code>deleteOne</code> gives <code>deletedCount</code>: 0 means no such student.', 'Validate before you write: a bad cgpa must leave the record untouched.'],
    pkg: pkg('cse-6th-sem-students'),
    starter: { 'server.js': serverStarter(['POST /students (cgpa as a number, branch "CSE", semester 6)', 'GET /students and GET /students/section/:section', 'PUT /students/:usn changes only name / section / cgpa (400 and 404 rules)', 'DELETE /students/:usn (404 rule)']), 'public/index.html': htmlStarter('CSE 6th Sem Students', 'a form that sends usn, name, section and cgpa to POST /students') },
    solution: {
      'server.js': serverHead('students', 'students') + `
app.post('/students', async (req, res) => {
  const student = {
    usn: req.body.usn,
    name: req.body.name,
    section: req.body.section,
    cgpa: Number(req.body.cgpa),
    branch: 'CSE',            // every student here is CSE
    semester: 6               // and in the 6th semester
  };
  await students.insertOne(student);
  delete student._id;
  res.status(201).json(student);
});

app.get('/students', async (req, res) => {
  res.json(await students.find({}, hideId).toArray());
});

app.get('/students/section/:section', async (req, res) => {
  res.json(await students.find({ section: req.params.section }, hideId).toArray());
});

app.put('/students/:usn', async (req, res) => {
  // only these fields may change, and only when they were sent
  const changes = {};
  if (req.body.name !== undefined) changes.name = req.body.name;
  if (req.body.section !== undefined) changes.section = req.body.section;
  if (req.body.cgpa !== undefined) {
    const cgpa = Number(req.body.cgpa);
    if (isNaN(cgpa) || cgpa < 0 || cgpa > 10) {
      return res.status(400).json({ error: 'Invalid CGPA' });
    }
    changes.cgpa = cgpa;
  }

  const result = await students.updateOne({ usn: req.params.usn }, { $set: changes });
  if (result.matchedCount === 0) {
    return res.status(404).json({ error: 'Student not found' });
  }
  res.json(await students.findOne({ usn: req.params.usn }, hideId));
});

app.delete('/students/:usn', async (req, res) => {
  const result = await students.deleteOne({ usn: req.params.usn });
  if (result.deletedCount === 0) {
    return res.status(404).json({ error: 'Student not found' });
  }
  res.json({ deleted: req.params.usn });
});
` + serverTail,
      'public/index.html': formPage('CSE 6th Sem Students', '/students', [['usn', 'USN'], ['name', 'Name'], ['section', 'Section'], ['cgpa', 'CGPA', 'number']]),
    },
    mutants: [
      { why: '$set: req.body', f: 'server.js', a: '{ $set: changes }', b: '{ $set: req.body }' },
      { why: 'branch and semester not added', f: 'server.js', a: "    cgpa: Number(req.body.cgpa),\n    branch: 'CSE',            // every student here is CSE\n    semester: 6               // and in the 6th semester", b: '    cgpa: Number(req.body.cgpa)' },
      { why: 'cgpa not checked', f: 'server.js', a: "    if (isNaN(cgpa) || cgpa < 0 || cgpa > 10) {\n      return res.status(400).json({ error: 'Invalid CGPA' });\n    }\n", b: '' },
      { why: 'no 404 on DELETE', f: 'server.js', a: "  if (result.deletedCount === 0) {\n    return res.status(404).json({ error: 'Student not found' });\n  }\n  res.json({ deleted", b: "  res.json({ deleted" },
      { why: 'no 404 on PUT', f: 'server.js', a: "  if (result.matchedCount === 0) {\n    return res.status(404).json({ error: 'Student not found' });\n  }\n  res.json(await", b: '  res.json(await' },
      { why: 'cgpa stored as text', f: 'server.js', a: '    cgpa: Number(req.body.cgpa),', b: '    cgpa: req.body.cgpa,' },
    ],
    tests: (() => {
      const S = [{ usn: 'U1', name: 'Kiran', section: 'A', cgpa: 8.4 }, { usn: 'U2', name: 'Divya', section: 'B', cgpa: 9.1 }, { usn: 'U3', name: 'Arjun', section: 'A', cgpa: 7.25 }];
      const seed = async s => { for (const x of S) await s.form('/students', x); };
      const get = async (s, usn) => byKey(await s.getJson('/students'), 'usn', usn);
      return [
        { name: 'The page at / has the form', run: async t => { const s = await t.boot(); await s.formCheck('/students', ['usn', 'name', 'section', 'cgpa']); } },
        { name: 'POST adds branch CSE and semester 6', run: async t => { const s = await t.boot(); await seed(s); const all = await s.getJson('/students'); eq(all.length, 3, 'number of students'); ok(has(all, { usn: 'U1', name: 'Kiran', section: 'A', cgpa: 8.4, branch: 'CSE', semester: 6 }), 'U1 should be stored with cgpa 8.4 (a number), branch "CSE" and semester 6; got ' + show(byKey(all, 'usn', 'U1'))); } },
        { name: 'GET /students/section/:section filters', run: async t => { const s = await t.boot(); await seed(s); eq((await s.getJson('/students/section/A')).map(x => x.usn).sort(), ['U1', 'U3'], 'usns in /students/section/A'); eq(await s.getJson('/students/section/C'), [], '/students/section/C'); } },
        { name: 'PUT changes only the fields sent', run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('PUT', '/students/U1', { section: 'B' }); eq(r.status, 200, 'PUT /students/U1 status code'); eq(r.data, { usn: 'U1', name: 'Kiran', section: 'B', cgpa: 8.4, branch: 'CSE', semester: 6 }, 'PUT /students/U1 {"section": "B"} answer'); eq(await get(s, 'U2'), { usn: 'U2', name: 'Divya', section: 'B', cgpa: 9.1, branch: 'CSE', semester: 6 }, 'U2 after changing U1'); } },
        { name: 'PUT stores a new cgpa as a number', hidden: true, run: async t => { const s = await t.boot(); await seed(s); await s.sendJson('PUT', '/students/U3', { cgpa: '8.75', name: 'Arjun K' }); const u = await get(s, 'U3'); eq([u.name, u.cgpa, u.section], ['Arjun K', 8.75, 'A'], '[name, cgpa, section] of U3 after PUT {"cgpa": "8.75", "name": "Arjun K"}'); } },
        { name: 'PUT with a bad CGPA answers 400', hidden: true, run: async t => { const s = await t.boot(); await seed(s); for (const c of [11, -1, 'abc']) { const r = await s.sendJson('PUT', '/students/U1', { cgpa: c, name: 'Changed' }); eq(r.status, 400, `status code for cgpa ${show(c)}`); eq(r.data, { error: 'Invalid CGPA' }, `answer for cgpa ${show(c)}`); } const u = await get(s, 'U1'); eq([u.name, u.cgpa], ['Kiran', 8.4], '[name, cgpa] of U1 after the bad PUTs'); } },
        { name: 'PUT cannot change the USN, branch or semester', hidden: true, run: async t => { const s = await t.boot(); await seed(s); await s.sendJson('PUT', '/students/U2', { usn: 'HACK', branch: 'ECE', semester: 2, name: 'Divya R' }); const u = await get(s, 'U2'); ok(u, 'U2 is gone after a PUT that sent {"usn": "HACK"}: only name, section and cgpa may change'); eq([u.usn, u.name, u.branch, u.semester], ['U2', 'Divya R', 'CSE', 6], '[usn, name, branch, semester] of U2'); } },
        { name: 'DELETE removes one student', run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('DELETE', '/students/U2'); eq(r.status, 200, 'DELETE /students/U2 status code'); eq(r.data, { deleted: 'U2' }, 'DELETE /students/U2 answer'); eq((await s.getJson('/students')).map(x => x.usn).sort(), ['U1', 'U3'], 'usns left'); } },
        { name: 'Unknown USN: 404 for PUT and DELETE', hidden: true, run: async t => { const s = await t.boot(); await seed(s); const p = await s.sendJson('PUT', '/students/U9', { name: 'Nobody' }); eq([p.status, p.data], [404, { error: 'Student not found' }], 'PUT /students/U9'); await s.sendJson('DELETE', '/students/U1'); const d = await s.sendJson('DELETE', '/students/U1'); eq([d.status, d.data], [404, { error: 'Student not found' }], 'DELETE /students/U1 a second time'); } },
      ];
    })(),
  });

  /* ======================= R12 ======================= */
  Q.push({
    id: 'r12', code: 'R12', kind: 'crud', title: 'Canteen Order Tracker', extra: true,
    overview: `<p>The canteen gives every order a <b>token number</b> (1, 2, 3 …) and shows on a screen where each order is: <b>Ordered</b> → <b>Preparing</b> → <b>Ready</b> → <b>Collected</b>. A student can cancel an order only while it is still Ordered.</p>${crudIntro}`,
    rules: ['An order has <code>token</code> (a number), <code>studentName</code>, <code>item</code>, <code>qty</code> (a number) and <code>status</code>. The collection is named <code>orders</code>.', '<code>GET /</code>: a form (post, action <code>/orders</code>) with <code>studentName</code>, <code>item</code>, <code>qty</code>.', '<code>POST /orders</code>: gives the order the next token (one more than the highest token stored, 1 for the first) and status <code>"Ordered"</code>, and answers the stored order.', '<code>GET /orders</code>: every order, by token from low to high. <code>GET /orders/active</code>: every order that is not Collected, by token.', '<code>PUT /orders/:token/next</code>: moves the order one step on (Ordered → Preparing → Ready → Collected) and answers the updated order. A Collected order answers <b>409</b> <code>{"error": "Already collected"}</code>.', '<code>DELETE /orders/:token</code>: cancels an order that is still Ordered and answers <code>{"cancelled": N}</code> (N a number). Any other status answers <b>409</b> <code>{"error": "Cannot cancel"}</code>.', 'An unknown token answers <b>404</b> <code>{"error": "Order not found"}</code> for PUT and DELETE.'],
    names: [['orders', 'the collection'], ['/orders', 'POST target and the list by token'], ['/orders/active', 'orders not yet collected'], ['PUT /orders/:token/next', 'move one step on'], ['DELETE /orders/:token', 'cancel while Ordered']],
    examples: [{ t: 'First order', i: 'POST /orders\nstudentName=Asha&item=Dosa&qty=2', o: '{"token":1,"studentName":"Asha","item":"Dosa","qty":2,"status":"Ordered"}', w: 'The token comes from the server.' }, { t: 'Next step', i: 'PUT /orders/1/next', o: '{"token":1,…,"status":"Preparing"}', w: 'Three more calls reach Collected, then 409.' }, { t: 'Too late to cancel', i: 'DELETE /orders/1 (Preparing)', o: '409 Conflict\n{"error":"Cannot cancel"}', w: 'The kitchen has started.' }],
    keys: ['The token in the path is text: <code>Number(req.params.token)</code> before you search, or nothing matches.', 'Next token: <code>find().sort({ token: -1 }).limit(1)</code> gives the highest. <code>countDocuments() + 1</code> repeats a token after a cancel.', 'Keep the steps in an array: <code>FLOW[FLOW.indexOf(status) + 1]</code> is the next one.', '<code>{ status: { $ne: "Collected" } }</code> finds everything not collected.'],
    pkg: pkg('canteen-order-tracker'),
    starter: { 'server.js': serverStarter(['POST /orders (next token, status "Ordered")', 'GET /orders and GET /orders/active, by token', 'PUT /orders/:token/next (409 / 404 rules)', 'DELETE /orders/:token cancels only Ordered orders (409 / 404 rules)']), 'public/index.html': htmlStarter('Canteen Order Tracker', 'a form that sends studentName, item and qty to POST /orders') },
    solution: {
      'server.js': serverHead('orders', 'orders') + `
const FLOW = ['Ordered', 'Preparing', 'Ready', 'Collected'];
const byToken = { token: 1 };

app.post('/orders', async (req, res) => {
  // next token: one more than the highest token stored (1 for the first order)
  const last = await orders.find({}).sort({ token: -1 }).limit(1).toArray();
  const token = last.length ? last[0].token + 1 : 1;
  const order = {
    token: token,
    studentName: req.body.studentName,
    item: req.body.item,
    qty: Number(req.body.qty),
    status: 'Ordered'
  };
  await orders.insertOne(order);
  delete order._id;
  res.status(201).json(order);
});

app.get('/orders', async (req, res) => {
  res.json(await orders.find({}, hideId).sort(byToken).toArray());
});

app.get('/orders/active', async (req, res) => {
  res.json(await orders.find({ status: { $ne: 'Collected' } }, hideId).sort(byToken).toArray());
});

app.put('/orders/:token/next', async (req, res) => {
  const token = Number(req.params.token);          // the path gives text
  const order = await orders.findOne({ token: token });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.status === 'Collected') return res.status(409).json({ error: 'Already collected' });

  const next = FLOW[FLOW.indexOf(order.status) + 1];
  await orders.updateOne({ token: token }, { $set: { status: next } });
  res.json(await orders.findOne({ token: token }, hideId));
});

app.delete('/orders/:token', async (req, res) => {
  const token = Number(req.params.token);
  const order = await orders.findOne({ token: token });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.status !== 'Ordered') return res.status(409).json({ error: 'Cannot cancel' });

  await orders.deleteOne({ token: token });
  res.json({ cancelled: token });
});
` + serverTail,
      'public/index.html': formPage('Canteen Order Tracker', '/orders', [['studentName', 'Student Name'], ['item', 'Item'], ['qty', 'Quantity', 'number']]),
    },
    mutants: [
      { why: 'token from countDocuments()', f: 'server.js', a: "  const last = await orders.find({}).sort({ token: -1 }).limit(1).toArray();\n  const token = last.length ? last[0].token + 1 : 1;", b: '  const token = (await orders.countDocuments({})) + 1;' },
      { why: 'token from the path left as text', f: 'server.js', a: "  const token = Number(req.params.token);          // the path gives text", b: '  const token = req.params.token;' },
      { why: 'no 409 for a collected order', f: 'server.js', a: "  if (order.status === 'Collected') return res.status(409).json({ error: 'Already collected' });\n", b: '' },
      { why: 'active list keeps collected orders', f: 'server.js', a: "{ status: { $ne: 'Collected' } }", b: '{}' },
      { why: 'any order can be cancelled', f: 'server.js', a: "  if (order.status !== 'Ordered') return res.status(409).json({ error: 'Cannot cancel' });\n", b: '' },
      { why: 'list not sorted by token', f: 'server.js', a: "res.json(await orders.find({}, hideId).sort(byToken).toArray());", b: "res.json(await orders.find({}, hideId).sort({ item: 1 }).toArray());" },
    ],
    tests: (() => {
      const O = [{ studentName: 'Asha', item: 'Dosa', qty: 2 }, { studentName: 'Ravi', item: 'Tea', qty: 1 }, { studentName: 'Meena', item: 'Meals', qty: 1 }];
      const seed = async s => { for (const o of O) await s.form('/orders', o); };
      const next = (s, n) => s.sendJson('PUT', `/orders/${n}/next`);
      return [
        { name: 'The page at / has the form', run: async t => { const s = await t.boot(); await s.formCheck('/orders', ['studentName', 'item', 'qty']); } },
        { name: 'POST gives tokens 1, 2, 3 and status Ordered', run: async t => { const s = await t.boot(); await seed(s); const all = await s.getJson('/orders'); eq(all, O.map((o, i) => ({ token: i + 1, ...o, status: 'Ordered' })), 'GET /orders after three orders (tokens as numbers, by token)'); } },
        { name: 'PUT next moves Ordered → Preparing → Ready → Collected', run: async t => { const s = await t.boot(); await seed(s); const seen = []; for (let i = 0; i < 3; i++) { const r = await next(s, 2); eq(r.status, 200, `PUT /orders/2/next call ${i + 1} status code`); seen.push(r.data && r.data.status); } eq(seen, ['Preparing', 'Ready', 'Collected'], 'statuses answered by three PUT /orders/2/next'); } },
        { name: 'Collected answers 409, unknown token 404', hidden: true, run: async t => { const s = await t.boot(); await seed(s); for (let i = 0; i < 3; i++) await next(s, 1); const r = await next(s, 1); eq([r.status, r.data], [409, { error: 'Already collected' }], 'PUT /orders/1/next on a Collected order'); const n = await next(s, 99); eq([n.status, n.data], [404, { error: 'Order not found' }], 'PUT /orders/99/next'); } },
        { name: 'GET /orders/active leaves out collected orders', run: async t => { const s = await t.boot(); await seed(s); for (let i = 0; i < 3; i++) await next(s, 1); await next(s, 3); eq((await s.getJson('/orders/active')).map(o => [o.token, o.status]), [[2, 'Ordered'], [3, 'Preparing']], '[token, status] in /orders/active'); } },
        { name: 'DELETE cancels an Ordered order', run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('DELETE', '/orders/2'); eq([r.status, r.data], [200, { cancelled: 2 }], 'DELETE /orders/2'); eq((await s.getJson('/orders')).map(o => o.token), [1, 3], 'tokens left'); } },
        { name: 'Cannot cancel once preparing; unknown is 404', hidden: true, run: async t => { const s = await t.boot(); await seed(s); await next(s, 1); const r = await s.sendJson('DELETE', '/orders/1'); eq([r.status, r.data], [409, { error: 'Cannot cancel' }], 'DELETE /orders/1 while Preparing'); const n = await s.sendJson('DELETE', '/orders/42'); eq([n.status, n.data], [404, { error: 'Order not found' }], 'DELETE /orders/42'); eq((await s.getJson('/orders')).length, 3, 'orders left'); } },
        { name: 'Tokens never repeat after a cancel', hidden: true, run: async t => { const s = await t.boot(); await seed(s); await s.sendJson('DELETE', '/orders/1'); await s.form('/orders', { studentName: 'Kiran', item: 'Vada', qty: 3 }); eq((await s.getJson('/orders')).map(o => o.token), [2, 3, 4], 'tokens after cancelling 1 and adding a new order'); } },
      ];
    })(),
  });

  /* ======================= R13 ======================= */
  Q.push({
    id: 'r13', code: 'R13', kind: 'crud', title: 'Lost and Found Register', extra: true,
    overview: `<p>The college office keeps a register of things found on campus. Each item starts as <b>Unclaimed</b>. When the owner comes, the office records who claimed it. Students can search the register by name, and the office clears claimed items at the end of the month.</p>${crudIntro}`,
    rules: ['An item has <code>itemId</code>, <code>itemName</code>, <code>foundAt</code>, <code>foundBy</code> and <code>status</code>, and once claimed also <code>claimedBy</code>. The collection is named <code>items</code>.', '<code>GET /</code>: a form (post, action <code>/items</code>) with <code>itemId</code>, <code>itemName</code>, <code>foundAt</code>, <code>foundBy</code>.', '<code>POST /items</code>: stores the item with <code>status: "Unclaimed"</code>.', '<code>GET /items</code>: every item. <code>GET /items/unclaimed</code>: only Unclaimed items.', '<code>GET /items/search?name=wallet</code>: items whose itemName <b>contains</b> the text, in any case (<code>Black Wallet</code> matches <code>wallet</code>). No name, or an empty one, answers <b>400</b> <code>{"error": "name is required"}</code>.', '<code>PUT /items/:itemId/claim</code> with JSON <code>{"claimedBy": "Ravi"}</code>: sets <code>status: "Claimed"</code> and <code>claimedBy</code>, and answers the item. A missing or empty claimedBy answers <b>400</b> <code>{"error": "claimedBy is required"}</code>; an unknown item <b>404</b> <code>{"error": "Item not found"}</code>; an item already claimed <b>409</b> <code>{"error": "Already claimed"}</code>.', '<code>DELETE /items/claimed</code>: removes every Claimed item and answers <code>{"deleted": N}</code>.'],
    names: [['items', 'the collection'], ['/items', 'POST target and full list'], ['/items/unclaimed', 'not yet claimed'], ['/items/search?name=…', 'search by part of the name'], ['PUT /items/:itemId/claim', 'record the owner'], ['DELETE /items/claimed', 'clear claimed items']],
    examples: [{ t: 'Search', i: 'GET /items/search?name=wallet', o: '[{"itemId":"L1","itemName":"Black Wallet",…}]', w: 'Any case, any part of the name.' }, { t: 'Claim', i: 'PUT /items/L1/claim\n{"claimedBy":"Ravi"}', o: '{"itemId":"L1",…,"status":"Claimed","claimedBy":"Ravi"}', w: 'Claiming it again answers 409.' }, { t: 'Clear the register', i: 'DELETE /items/claimed', o: '{"deleted":1}', w: 'Unclaimed items stay.' }],
    keys: ['Read the search text from <code>req.query.name</code>.', '<code>{ itemName: { $regex: text, $options: "i" } }</code> matches any part of the name, ignoring case.', 'Read before you write when the answer depends on the current state (404, 409).'],
    pkg: pkg('lost-and-found-register'),
    starter: { 'server.js': serverStarter(['POST /items (status "Unclaimed")', 'GET /items and GET /items/unclaimed', 'GET /items/search?name=... (contains, any case; 400 rule)', 'PUT /items/:itemId/claim (400 / 404 / 409 rules)', 'DELETE /items/claimed answers {"deleted": N}']), 'public/index.html': htmlStarter('Lost and Found Register', 'a form that sends itemId, itemName, foundAt and foundBy to POST /items') },
    solution: {
      'server.js': serverHead('items', 'items') + `
app.post('/items', async (req, res) => {
  const item = {
    itemId: req.body.itemId,
    itemName: req.body.itemName,
    foundAt: req.body.foundAt,
    foundBy: req.body.foundBy,
    status: 'Unclaimed'                 // every new item starts unclaimed
  };
  await items.insertOne(item);
  delete item._id;
  res.status(201).json(item);
});

app.get('/items', async (req, res) => {
  res.json(await items.find({}, hideId).toArray());
});

app.get('/items/unclaimed', async (req, res) => {
  res.json(await items.find({ status: 'Unclaimed' }, hideId).toArray());
});

// GET /items/search?name=wallet : name contains the text, any case
app.get('/items/search', async (req, res) => {
  const name = String(req.query.name || '').trim();
  if (name === '') return res.status(400).json({ error: 'name is required' });
  res.json(await items.find({ itemName: { $regex: name, $options: 'i' } }, hideId).toArray());
});

app.put('/items/:itemId/claim', async (req, res) => {
  const claimedBy = String(req.body.claimedBy || '').trim();
  if (claimedBy === '') return res.status(400).json({ error: 'claimedBy is required' });

  const item = await items.findOne({ itemId: req.params.itemId });
  if (!item) return res.status(404).json({ error: 'Item not found' });
  if (item.status === 'Claimed') return res.status(409).json({ error: 'Already claimed' });

  await items.updateOne(
    { itemId: req.params.itemId },
    { $set: { status: 'Claimed', claimedBy: claimedBy } }
  );
  res.json(await items.findOne({ itemId: req.params.itemId }, hideId));
});

app.delete('/items/claimed', async (req, res) => {
  const result = await items.deleteMany({ status: 'Claimed' });
  res.json({ deleted: result.deletedCount });
});
` + serverTail,
      'public/index.html': formPage('Lost and Found Register', '/items', [['itemId', 'Item ID'], ['itemName', 'Item Name'], ['foundAt', 'Found At'], ['foundBy', 'Found By']]),
    },
    mutants: [
      { why: 'search is case-sensitive', f: 'server.js', a: "{ $regex: name, $options: 'i' }", b: '{ $regex: name }' },
      { why: 'search needs the exact name', f: 'server.js', a: "{ itemName: { $regex: name, $options: 'i' } }", b: '{ itemName: name }' },
      { why: 'status not set to Unclaimed', f: 'server.js', a: "    foundBy: req.body.foundBy,\n    status: 'Unclaimed'                 // every new item starts unclaimed", b: '    foundBy: req.body.foundBy' },
      { why: 'no 409 for a claimed item', f: 'server.js', a: "  if (item.status === 'Claimed') return res.status(409).json({ error: 'Already claimed' });\n", b: '' },
      { why: 'claimedBy not checked', f: 'server.js', a: "  if (claimedBy === '') return res.status(400).json({ error: 'claimedBy is required' });\n", b: '' },
      { why: 'DELETE removes every item', f: 'server.js', a: "items.deleteMany({ status: 'Claimed' })", b: 'items.deleteMany({})' },
    ],
    tests: (() => {
      const I = [{ itemId: 'L1', itemName: 'Black Wallet', foundAt: 'Library', foundBy: 'Asha' }, { itemId: 'L2', itemName: 'Water Bottle', foundAt: 'Canteen', foundBy: 'Ravi' }, { itemId: 'L3', itemName: 'wallet (brown)', foundAt: 'Bus stop', foundBy: 'Meena' }, { itemId: 'L4', itemName: 'Calculator', foundAt: 'Room 204', foundBy: 'Kiran' }];
      const seed = async s => { for (const x of I) await s.form('/items', x); };
      const ids = list => list.map(x => x.itemId).sort();
      const claim = (s, id, who) => s.sendJson('PUT', `/items/${id}/claim`, who === undefined ? {} : { claimedBy: who });
      return [
        { name: 'The page at / has the form', run: async t => { const s = await t.boot(); await s.formCheck('/items', ['itemId', 'itemName', 'foundAt', 'foundBy']); } },
        { name: 'POST stores items as Unclaimed', run: async t => { const s = await t.boot(); await seed(s); const all = await s.getJson('/items'); eq(all.length, 4, 'number of items'); ok(has(all, { ...I[1], status: 'Unclaimed' }), 'L2 should be stored with status "Unclaimed"; got ' + show(byKey(all, 'itemId', 'L2'))); } },
        { name: 'Claiming sets status and claimedBy', run: async t => { const s = await t.boot(); await seed(s); const r = await claim(s, 'L1', 'Ravi'); eq(r.status, 200, 'PUT /items/L1/claim status code'); eq(r.data, { ...I[0], status: 'Claimed', claimedBy: 'Ravi' }, 'PUT /items/L1/claim answer'); } },
        { name: 'GET /items/unclaimed leaves out claimed items', run: async t => { const s = await t.boot(); await seed(s); await claim(s, 'L4', 'Divya'); eq(ids(await s.getJson('/items/unclaimed')), ['L1', 'L2', 'L3'], 'itemIds in /items/unclaimed after claiming L4'); } },
        { name: 'Claim rules: 400, 404 and 409', hidden: true, run: async t => { const s = await t.boot(); await seed(s); for (const who of [undefined, '', '   ']) { const r = await claim(s, 'L2', who); eq([r.status, r.data], [400, { error: 'claimedBy is required' }], `claim with claimedBy ${who === undefined ? 'missing' : show(who)}`); } const n = await claim(s, 'L99', 'Ravi'); eq([n.status, n.data], [404, { error: 'Item not found' }], 'claim of L99'); await claim(s, 'L2', 'Ravi'); const again = await claim(s, 'L2', 'Asha'); eq([again.status, again.data], [409, { error: 'Already claimed' }], 'claiming L2 a second time'); eq(byKey(await s.getJson('/items'), 'itemId', 'L2').claimedBy, 'Ravi', 'L2 claimedBy after the second claim'); } },
        { name: 'Search finds part of the name in any case', run: async t => { const s = await t.boot(); await seed(s); eq(ids(await s.getJson('/items/search?name=wallet')), ['L1', 'L3'], 'itemIds for ?name=wallet'); eq(ids(await s.getJson('/items/search?name=CALC')), ['L4'], 'itemIds for ?name=CALC'); } },
        { name: 'Search: [] for no match, 400 without a name', hidden: true, run: async t => { const s = await t.boot(); await seed(s); eq(await s.getJson('/items/search?name=umbrella'), [], '?name=umbrella'); const r = await s.sendJson('GET', '/items/search'); eq([r.status, r.data], [400, { error: 'name is required' }], 'GET /items/search with no name'); const e = await s.sendJson('GET', '/items/search?name='); eq(e.status, 400, 'status code for ?name= (empty)'); } },
        { name: 'DELETE /items/claimed removes only claimed items', run: async t => { const s = await t.boot(); await seed(s); await claim(s, 'L1', 'Ravi'); await claim(s, 'L3', 'Asha'); const r = await s.sendJson('DELETE', '/items/claimed'); eq(r.data, { deleted: 2 }, 'DELETE /items/claimed answer'); eq(ids(await s.getJson('/items')), ['L2', 'L4'], 'itemIds left'); } },
        { name: 'DELETE /items/claimed answers 0 when none are claimed', hidden: true, run: async t => { const s = await t.boot(); await seed(s); eq((await s.sendJson('DELETE', '/items/claimed')).data, { deleted: 0 }, 'DELETE /items/claimed with nothing claimed'); eq((await s.getJson('/items')).length, 4, 'items left'); } },
      ];
    })(),
  });

  /* ======================= R14 ======================= */
  Q.push({
    id: 'r14', code: 'R14', kind: 'crud', title: 'Student Startup Idea Portal', extra: true,
    overview: `<p>The college incubation cell collects startup ideas from students. Anyone can vote for an idea, the portal shows the most voted ideas first, and the cell picks the <b>top 3</b> for mentoring.</p>${crudIntro}`,
    rules: ['An idea has <code>ideaId</code>, <code>studentName</code>, <code>title</code>, <code>domain</code> and <code>votes</code> (a number). The collection is named <code>ideas</code>.', '<code>GET /</code>: a form (post, action <code>/ideas</code>) with <code>ideaId</code>, <code>studentName</code>, <code>title</code>, <code>domain</code>.', '<code>POST /ideas</code>: stores the idea with <code>votes: 0</code>.', '<code>GET /ideas</code>: every idea, most votes first.', '<code>GET /ideas/domain/:domain</code>: only ideas in that domain.', '<code>POST /ideas/:ideaId/vote</code>: adds 1 to the votes and answers the updated idea. An unknown idea answers <b>404</b> <code>{"error": "Idea not found"}</code>.', '<code>GET /ideas/top</code>: the 3 ideas with the most votes, most first (fewer if there are fewer ideas).', '<code>DELETE /ideas/:ideaId</code>: removes the idea and answers <code>{"deleted": "&lt;ideaId&gt;"}</code>; an unknown idea answers <b>404</b> <code>{"error": "Idea not found"}</code>.'],
    names: [['ideas', 'the collection'], ['/ideas', 'POST target and the list, most votes first'], ['/ideas/domain/:domain', 'one domain'], ['POST /ideas/:ideaId/vote', 'one more vote'], ['/ideas/top', 'the top 3'], ['DELETE /ideas/:ideaId', 'remove an idea']],
    examples: [{ t: 'Submit', i: 'POST /ideas\nideaId=I1&studentName=Asha&title=Campus Bike Share&domain=Mobility', o: '{"ideaId":"I1",…,"votes":0}', w: 'Every idea starts with 0 votes.' }, { t: 'Vote', i: 'POST /ideas/I1/vote', o: '{"ideaId":"I1",…,"votes":1}', w: 'One more each time.' }, { t: 'Top 3', i: 'GET /ideas/top', o: '[{…"votes":5}, {…"votes":3}, {…"votes":2}]', w: 'Most votes first, only three.' }],
    keys: ['<code>{ $inc: { votes: 1 } }</code> adds one without reading the idea first.', '<code>.sort({ votes: -1 })</code> is most first; <code>.limit(3)</code> keeps three.', 'Write <code>GET /ideas/top</code> as its own route; it does not clash with <code>/ideas/domain/:domain</code> or the POST and DELETE routes.'],
    pkg: pkg('startup-idea-portal'),
    starter: { 'server.js': serverStarter(['POST /ideas (votes 0)', 'GET /ideas (most votes first) and GET /ideas/domain/:domain', 'POST /ideas/:ideaId/vote (404 rule)', 'GET /ideas/top (top 3)', 'DELETE /ideas/:ideaId (404 rule)']), 'public/index.html': htmlStarter('Student Startup Idea Portal', 'a form that sends ideaId, studentName, title and domain to POST /ideas') },
    solution: {
      'server.js': serverHead('ideas', 'ideas') + `
const mostVotes = { votes: -1 };

app.post('/ideas', async (req, res) => {
  const idea = {
    ideaId: req.body.ideaId,
    studentName: req.body.studentName,
    title: req.body.title,
    domain: req.body.domain,
    votes: 0                       // every idea starts with no votes
  };
  await ideas.insertOne(idea);
  delete idea._id;
  res.status(201).json(idea);
});

app.get('/ideas', async (req, res) => {
  res.json(await ideas.find({}, hideId).sort(mostVotes).toArray());
});

app.get('/ideas/top', async (req, res) => {
  res.json(await ideas.find({}, hideId).sort(mostVotes).limit(3).toArray());
});

app.get('/ideas/domain/:domain', async (req, res) => {
  res.json(await ideas.find({ domain: req.params.domain }, hideId).toArray());
});

app.post('/ideas/:ideaId/vote', async (req, res) => {
  const result = await ideas.updateOne({ ideaId: req.params.ideaId }, { $inc: { votes: 1 } });
  if (result.matchedCount === 0) {
    return res.status(404).json({ error: 'Idea not found' });
  }
  res.json(await ideas.findOne({ ideaId: req.params.ideaId }, hideId));
});

app.delete('/ideas/:ideaId', async (req, res) => {
  const result = await ideas.deleteOne({ ideaId: req.params.ideaId });
  if (result.deletedCount === 0) {
    return res.status(404).json({ error: 'Idea not found' });
  }
  res.json({ deleted: req.params.ideaId });
});
` + serverTail,
      'public/index.html': formPage('Student Startup Idea Portal', '/ideas', [['ideaId', 'Idea ID'], ['studentName', 'Student Name'], ['title', 'Idea Title'], ['domain', 'Domain']]),
    },
    mutants: [
      { why: 'votes not set to 0', f: 'server.js', a: "    domain: req.body.domain,\n    votes: 0                       // every idea starts with no votes", b: '    domain: req.body.domain' },
      { why: 'least votes first', f: 'server.js', a: 'const mostVotes = { votes: -1 };', b: 'const mostVotes = { votes: 1 };' },
      { why: 'top without limit', f: 'server.js', a: '.sort(mostVotes).limit(3).toArray()', b: '.sort(mostVotes).toArray()' },
      { why: 'vote sets 1 instead of adding 1', f: 'server.js', a: '{ $inc: { votes: 1 } }', b: '{ $set: { votes: 1 } }' },
      { why: 'no 404 for voting an unknown idea', f: 'server.js', a: "  if (result.matchedCount === 0) {\n    return res.status(404).json({ error: 'Idea not found' });\n  }\n", b: '' },
      { why: 'no 404 for deleting an unknown idea', f: 'server.js', a: "  if (result.deletedCount === 0) {\n    return res.status(404).json({ error: 'Idea not found' });\n  }\n", b: '' },
    ],
    tests: (() => {
      const I = [{ ideaId: 'I1', studentName: 'Asha', title: 'Campus Bike Share', domain: 'Mobility' }, { ideaId: 'I2', studentName: 'Ravi', title: 'Canteen Pre-order App', domain: 'FoodTech' }, { ideaId: 'I3', studentName: 'Meena', title: 'Notes Exchange', domain: 'EdTech' }, { ideaId: 'I4', studentName: 'Kiran', title: 'Lab Slot Booking', domain: 'EdTech' }];
      const seed = async s => { for (const x of I) await s.form('/ideas', x); };
      const vote = (s, id, n = 1) => (async () => { let r; for (let i = 0; i < n; i++) r = await s.sendJson('POST', `/ideas/${id}/vote`); return r; })();
      const order = list => list.map(x => x.ideaId + ':' + x.votes);
      return [
        { name: 'The page at / has the form', run: async t => { const s = await t.boot(); await s.formCheck('/ideas', ['ideaId', 'studentName', 'title', 'domain']); } },
        { name: 'POST stores ideas with 0 votes', run: async t => { const s = await t.boot(); await seed(s); const all = await s.getJson('/ideas'); eq(all.length, 4, 'number of ideas'); ok(has(all, { ...I[2], votes: 0 }), 'I3 should be stored with votes 0; got ' + show(byKey(all, 'ideaId', 'I3'))); } },
        { name: 'Voting adds 1 each time', run: async t => { const s = await t.boot(); await seed(s); const a = await vote(s, 'I2'); eq(a.status, 200, 'POST /ideas/I2/vote status code'); eq(a.data, { ...I[1], votes: 1 }, 'answer to the first vote for I2'); const b = await vote(s, 'I2', 2); eq(b.data && b.data.votes, 3, 'votes of I2 after three votes'); } },
        { name: 'Voting for an unknown idea answers 404', hidden: true, run: async t => { const s = await t.boot(); await seed(s); const r = await vote(s, 'I99'); eq([r.status, r.data], [404, { error: 'Idea not found' }], 'POST /ideas/I99/vote'); } },
        { name: 'GET /ideas lists the most voted first', run: async t => { const s = await t.boot(); await seed(s); await vote(s, 'I3', 3); await vote(s, 'I1', 1); await vote(s, 'I4', 2); eq(order(await s.getJson('/ideas')), ['I3:3', 'I4:2', 'I1:1', 'I2:0'], 'ideaId:votes in GET /ideas'); } },
        { name: 'GET /ideas/top gives the top 3', run: async t => { const s = await t.boot(); await seed(s); await vote(s, 'I2', 5); await vote(s, 'I4', 1); await vote(s, 'I1', 3); eq(order(await s.getJson('/ideas/top')), ['I2:5', 'I1:3', 'I4:1'], 'ideaId:votes in GET /ideas/top'); } },
        { name: 'Top with fewer than 3 ideas', hidden: true, run: async t => { const s = await t.boot(); eq(await s.getJson('/ideas/top'), [], '/ideas/top with no ideas'); await s.form('/ideas', I[0]); await s.form('/ideas', I[1]); await vote(s, 'I2'); eq(order(await s.getJson('/ideas/top')), ['I2:1', 'I1:0'], '/ideas/top with two ideas'); } },
        { name: 'GET /ideas/domain/:domain filters', run: async t => { const s = await t.boot(); await seed(s); eq((await s.getJson('/ideas/domain/EdTech')).map(x => x.ideaId).sort(), ['I3', 'I4'], 'ideaIds in /ideas/domain/EdTech'); eq(await s.getJson('/ideas/domain/FinTech'), [], '/ideas/domain/FinTech'); } },
        { name: 'DELETE removes one idea; 404 for unknown', hidden: true, run: async t => { const s = await t.boot(); await seed(s); const r = await s.sendJson('DELETE', '/ideas/I1'); eq([r.status, r.data], [200, { deleted: 'I1' }], 'DELETE /ideas/I1'); eq((await s.getJson('/ideas')).length, 3, 'ideas left'); const n = await s.sendJson('DELETE', '/ideas/I1'); eq([n.status, n.data], [404, { error: 'Idea not found' }], 'DELETE /ideas/I1 again'); } },
      ];
    })(),
  });

  // lessons in the Learn view that each exercise builds on
  const LEARN = {
    c1: ['inputs', 'dom', 'closures'], c2: ['inputs', 'dom', 'closures'], c3: ['closures', 'closure-patterns'], c4: ['closure-patterns', 'inputs'],
    c5: ['closure-patterns', 'inputs'], c6: ['closures', 'inputs'], c7: ['closure-patterns', 'dom'], c8: ['closure-patterns', 'inputs'], c9: ['closures', 'closure-patterns'],
    r1: ['express', 'forms', 'mongo'], r2: ['mongo', 'status'], r3: ['express', 'mongo'], r4: ['mongo', 'status'], r5: ['mongo', 'status'],
    r6: ['mongo', 'lab'], r7: ['express', 'status', 'mongo'], r8: ['mongo', 'status'], r9: ['mongo', 'express'],
    c10: ['inputs', 'dom', 'closures'], c11: ['inputs', 'dom', 'closures'], c12: ['inputs', 'dom', 'closures'], c13: ['inputs', 'dom', 'closures'],
    c14: ['closure-patterns', 'dom'], c15: ['closure-patterns', 'inputs'],
    r10: ['mongo', 'status'], r11: ['mongo', 'status'], r12: ['express', 'mongo', 'status'], r13: ['express', 'mongo', 'status'], r14: ['mongo', 'express'],
  };

  for (const q of Q) {
    q.learn = LEARN[q.id] || (q.kind === 'closure' ? ['closures'] : ['express', 'mongo']);
    q.files =q.kind === 'closure' ? ['script.js', 'index.html'] : ['server.js', 'public/index.html', 'package.json'];
    q.editable = q.kind === 'closure' ? ['script.js'] : ['server.js', 'public/index.html'];
    q.given = q.kind === 'closure' ? { 'index.html': q.html } : { 'package.json': q.pkg };
  }
  return Q;
})();
