/* ============================================================
   Guided mode: every exercise broken into small steps. Each step
   says what to do and why, offers a hint and a code shape (never
   the full answer), and is checked by its own tests only.
   Loaded after questions.js; attaches q.guide to each question.
   ============================================================ */
const GUIDES = (() => {
  const { ok, show, errLine, Fail } = LAB;

  // ---------- special checks used by several guides ----------
  const shellCheck = (name, returns) => ({
    name: `${name}() is written at the top level and returns ${returns === 'object' ? 'an object' : 'a function'}`,
    run: async t => {
      const p = await t.page();
      const f = p.fn(name);
      let r;
      try { r = f(); } catch (e) { throw new Fail(`calling ${name}() stopped with an error: ${errLine(e)}`); }
      if (returns === 'object') ok(r && typeof r === 'object' && Object.values(r).some(v => typeof v === 'function'), `${name}() should return an object of functions ({ … }), it returned ${show(r)}`);
      else ok(typeof r === 'function', `${name}() should return a function, it returned ${show(r)}. Write return function (…) { … } inside it.`);
    },
  });
  const bootCheck = {
    name: 'setup.sh installs the packages and the server starts',
    run: async t => {
      const s = await t.boot();
      const r = await s.req('GET', '/');
      ok(r.status === 200, `the server started, but GET / answered ${r.status}. Keep app.use(express.static(path.join(__dirname, 'public'))) and save public/index.html.`);
    },
  };

  // ---------- shared step texts ----------
  const crudStart = (coll) => ({
    t: 'Install the packages and start the server', learn: 'lab', setup: true, check: ['@boot'],
    do: `<p>Open <code>setup.sh</code> and add the line <code>npm install</code>. The lab runs it once before your work, and without it <code>express</code> and <code>mongodb</code> are not found.</p><p>Then look at <code>server.js</code>: the starter already creates the app, reads the form and JSON bodies, serves <code>public/</code> and listens on <code>HOSTABLE_PORT_1</code>. Replace the database TODO with the connection to the <code>${coll}</code> collection.</p>`,
    why: `<p>The lab starts your work with <code>sh setup.sh</code>, then <code>sh start.sh</code>. Everything else depends on the server starting, so this comes first.</p>`,
    hint: `<p>Use the address the lab gives you, and <code>db()</code> with no name. A database address written in the code fails in the lab.</p>`,
    shape: `# setup.sh
npm install

// server.js, under the app.use lines
const client = new MongoClient(process.env.MONGODB_URI);
const ${coll} = client.db().collection('${coll}');
const hideId = { projection: { _id: 0 } };`,
  });
  const crudForm = (action, fields) => ({
    t: 'Write the form page', learn: 'forms', check: ['The page at / has the form'],
    do: `<p>In <code>public/index.html</code>, write a <code>&lt;form&gt;</code> with <code>method="post"</code> and <code>action="${action}"</code>, and one input for each field: ${fields.map(f => `<code>${f}</code>`).join(', ')}.</p>`,
    why: `<p>The browser sends a field only when it has a <code>name</code>, and that name becomes the key in <code>req.body</code>. An <code>id</code> alone is never sent.</p>`,
    hint: `<p>Exactly one field per name. Use <code>type="number"</code> for numbers if you like; the value still arrives as text.</p>`,
    shape: `<form method="post" action="${action}">
${fields.map(f => `  ${f}: <input name="${f}"><br><br>`).join('\n')}
  <button type="submit">Save</button>
</form>`,
  });

  const G = {};

  /* ======================= closures ======================= */
  G.c1 = [
    { t: 'Write the closure shell', learn: 'closures', check: ['@shell:createDayConverter'],
      do: `<p>In <code>script.js</code>, write <code>function createDayConverter() { … }</code> at the top level. Inside it, keep the 7 day names in an array, and <b>return a function</b> that takes the typed text.</p>`,
      why: `<p>The outer function runs once and makes the list; the returned inner function keeps using that list every time it is called. That memory is the closure, and it keeps the list private.</p>`,
      hint: `<p>For now the inner function can just <code>return "Bad Number";</code>. The check only wants the shape to be right.</p>`,
      shape: `function createDayConverter() {
  const days = ["Monday", /* … 7 names … */];
  return function (text) {
    // work out the answer here
  };
}` },
    { t: 'Turn whole numbers into day names', learn: 'inputs', check: ['Whole numbers 2, 4 and 6', 'First and last day: 1 and 7', 'createDayConverter() returns a working converter'],
      do: `<p>Inside the returned function, turn the text into a number with <code>Number(text)</code> and return the matching day name.</p>`,
      why: `<p>Arrays count from 0, days from 1: day 1 is <code>days[0]</code>.</p>`,
      hint: `<p><code>days[n - 1]</code>.</p>` },
    { t: 'Connect the button to the page', learn: 'dom', check: ['Whole numbers 2, 4 and 6'],
      do: `<p>Below the function, make <b>one</b> converter: <code>const convert = createDayConverter();</code>. Then, when <code>convertBtn</code> is clicked, read <code>dayNumber</code> and write the answer into <code>dayName</code>.</p>`,
      why: `<p>Both boxes are <code>&lt;input&gt;</code> elements, so read and write them with <code>.value</code>. The tests type into the page and click the button, like a person.</p>`,
      hint: `<p>Read the box <b>inside</b> the click function, so you get what was typed by then.</p>`,
      shape: `const convert = createDayConverter();

document.getElementById("convertBtn").addEventListener("click", function () {
  const typed = document.getElementById("dayNumber").value;
  document.getElementById("dayName").value = /* … */;
});` },
    { t: 'Reject numbers outside 1 to 7', check: ['Below the range: 0 and -3', 'Above the range: 8 and 100'],
      do: `<p>Before you look up the name, return <code>Bad Number</code> when the number is less than 1 or greater than 7.</p>`,
      why: `<p>Check the bad cases first and <code>return</code> early; the happy path then stays simple.</p>`,
      hint: `<p><code>if (n &lt; 1 || n &gt; 7) return "Bad Number";</code></p>` },
    { t: 'Reject text that is not a number', learn: 'inputs', check: ['Not a number: abc and an empty box'],
      do: `<p>Return <code>Bad Number</code> for <code>abc</code>, an empty box, and a box with only spaces.</p>`,
      why: `<p><code>Number("abc")</code> is <code>NaN</code>, but <code>Number("")</code> is <b>0</b>, so an empty box needs its own check.</p>`,
      hint: `<p><code>String(text).trim() === "" || isNaN(n)</code></p>` },
    { t: 'Handle decimals in the right order', learn: 'inputs', check: ['Decimals in range: 6.9 and 1.5', 'Decimals at the edges: 7.0, 7.5 and 0.5'],
      do: `<p>Check the range on the number <b>as typed</b>, then cut off the decimal part with <code>Math.trunc</code> to find the day.</p>`,
      why: `<p>The order matters: <code>7.5</code> is above 7, so it is Bad Number, but <code>6.9</code> is in range and becomes 6 (Saturday). Truncating first would turn 7.5 into 7.</p>`,
      hint: `<p><code>days[Math.trunc(n) - 1]</code>, after the range check.</p>` },
    { t: 'Keep the list private', learn: 'closures', check: ['The day list is kept inside createDayConverter'],
      do: `<p>Make sure the array of day names is written <b>inside</b> <code>createDayConverter</code>, not above it.</p>`,
      why: `<p>A list outside the function is a global anyone can change. Inside, only the returned function can reach it.</p>`,
      hint: `<p>If your array is above the function, move it down into the function body.</p>` },
  ];

  G.c2 = [
    { t: 'Write the closure shell', learn: 'closures', check: ['@shell:createMonthConverter'],
      do: `<p>Write <code>function createMonthConverter() { … }</code> at the top level. Keep the 12 month names in an array inside it, and return a function that takes the typed text.</p>`,
      why: `<p>Same shape as the day converter: the outer function makes the list once, the inner one uses it on every call.</p>`,
      hint: `<p>Start with an inner function that returns <code>"Bad Number"</code>.</p>`,
      shape: `function createMonthConverter() {
  const months = ["January", /* … */ "December"];
  return function (text) { /* … */ };
}` },
    { t: 'Whole months, and the page', learn: 'dom', check: ['Whole months 1, 6 and 12', 'createMonthConverter() returns a converter'],
      do: `<p>Return <code>months[n - 1]</code> for 1 to 12. Make one converter and, when <code>showBtn</code> is clicked, show the answer in the <code>&lt;span id="monthName"&gt;</code>.</p>`,
      why: `<p>A <code>&lt;span&gt;</code> shows its <b>text content</b>: write it with <code>.textContent</code>, not <code>.value</code>.</p>`,
      hint: `<p><code>document.getElementById("monthName").textContent = toMonth(typed);</code></p>` },
    { t: 'Out of range', check: ['Out of range: 0 and 13'],
      do: `<p>Return <code>Bad Number</code> below 1 and above 12.</p>`,
      why: `<p>Guard first, then look up.</p>`, hint: `<p><code>if (n &lt; 1 || n &gt; 12) return "Bad Number";</code></p>` },
    { t: 'Remove the decimal part FIRST', learn: 'inputs', check: ['A decimal inside the range: 3.7', 'Decimals near the edges: 12.9, 0.7 and -0.5'],
      do: `<p>Here the rule is the opposite of C1: cut off the decimal part <b>before</b> checking the range.</p>`,
      why: `<p><code>12.9</code> becomes 12 (December) and <code>0.7</code> becomes 0 (Bad Number). Read each brief's order carefully: the same code in a different order gives a different answer.</p>`,
      hint: `<p><code>const n = Math.trunc(Number(text));</code> then the range check.</p>` },
    { t: 'Reject text that is not a number', learn: 'inputs', check: ['Not a number: abc, empty box, spaces'],
      do: `<p>Return <code>Bad Number</code> for <code>abc</code>, an empty box and spaces only, before anything else.</p>`,
      why: `<p><code>Number("")</code> and <code>Number("   ")</code> are 0, not NaN.</p>`,
      hint: `<p><code>if (String(text).trim() === "" || isNaN(Number(text))) return "Bad Number";</code></p>` },
    { t: 'Keep the list private', learn: 'closures', check: ['The month list is kept inside createMonthConverter'],
      do: `<p>The month array must be written inside <code>createMonthConverter</code>.</p>`,
      why: `<p>That is what makes it a closure and not a global.</p>`, hint: `<p>Move the array into the function body if it is above it.</p>` },
  ];

  G.c3 = [
    { t: 'Write the counter shell', learn: 'closures', check: ['@shell:ticketCounter'],
      do: `<p>Write <code>function ticketCounter() { … }</code>. Inside it, <code>let tickets = 0;</code> and return an inner function <code>bookTicket()</code>.</p>`,
      why: `<p>Every call of <code>ticketCounter()</code> creates a fresh <code>tickets</code> that only its own <code>bookTicket</code> can change.</p>`,
      hint: `<p>Use <code>let</code>, because the count changes.</p>`,
      shape: `function ticketCounter() {
  let tickets = 0;
  return function bookTicket() {
    /* … */
  };
}` },
    { t: 'Book a ticket and RETURN the message', check: ['ticketCounter() returns a booking function'],
      do: `<p>Each call adds one to <code>tickets</code> and <b>returns</b> <code>"Ticket booked. Total tickets: " + tickets</code>.</p>`,
      why: `<p>The tests call your function directly and read what it returns. <code>console.log</code> only prints; it returns <code>undefined</code>.</p>`,
      hint: `<p><code>tickets++;</code> then <code>return "Ticket booked. Total tickets: " + tickets;</code></p>` },
    { t: 'Connect the button: one counter for the page', learn: 'dom', check: ['One click books ticket 1', 'Three clicks show a total of 3'],
      do: `<p>Make the counter <b>once</b>: <code>const book = ticketCounter();</code>. On each click of <code>bookBtn</code>, show <code>book()</code> in the paragraph <code>status</code>.</p>`,
      why: `<p>If you call <code>ticketCounter()</code> inside the click, every click gets a brand-new counter and the total is always 1.</p>`,
      hint: `<p>A <code>&lt;p&gt;</code> uses <code>.textContent</code>.</p>` },
    { t: 'Stop at 5 tickets', check: ['Fifth ticket books, sixth is Sold Out'],
      do: `<p>When 5 tickets are already booked, return <code>Sold Out</code> and do not add more.</p>`,
      why: `<p>Check the limit <b>before</b> <code>tickets++</code>: the 5th booking must work, the 6th must not.</p>`,
      hint: `<p><code>if (tickets === 5) return "Sold Out";</code> as the first line of <code>bookTicket</code>.</p>` },
    { t: 'Separate and private counters', learn: 'closures', check: ['Each counter is separate', 'The count is private'],
      do: `<p>Make sure <code>tickets</code> is declared <b>inside</b> <code>ticketCounter</code>, never at the top of the file.</p>`,
      why: `<p>A global <code>tickets</code> would be shared by every counter, and anyone could change it.</p>`,
      hint: `<p>Search your file for <code>let tickets</code>: it must be inside the function.</p>` },
  ];

  G.c4 = [
    { t: 'Write the account shell: an object of methods', learn: 'closure-patterns', check: ['@shell:createAccount:object'],
      do: `<p>Write <code>function createAccount(openingBalance) { … }</code>. Keep <code>let balance = openingBalance;</code> inside it and return an object with three methods: <code>deposit</code>, <code>withdraw</code>, <code>getBalance</code>.</p>`,
      why: `<p>When one closure needs several actions, return an object of functions. All three share the same private <code>balance</code>.</p>`,
      hint: `<p><code>getBalance() { return balance; }</code> is the easiest one; start there.</p>`,
      shape: `function createAccount(openingBalance) {
  let balance = openingBalance;
  return {
    deposit(text) { /* … */ },
    withdraw(text) { /* … */ },
    getBalance() { return balance; }
  };
}` },
    { t: 'Deposit and withdraw', check: ['createAccount() methods work directly'],
      do: `<p><code>deposit</code> adds the amount and returns <code>OK</code>; <code>withdraw</code> takes it away and returns <code>OK</code>. Convert the text with <code>Number()</code> first.</p>`,
      why: `<p><code>1000 + "500"</code> would give the text <code>"1000500"</code>.</p>`,
      hint: `<p><code>balance += Number(text); return "OK";</code></p>` },
    { t: 'Connect the page', learn: 'dom', check: ['Deposit 500 on the page', 'Withdraw 300 on the page'],
      do: `<p>Make one account with <code>createAccount(1000)</code>. After each click, show the returned text in <code>message</code> and <code>"Balance: " + account.getBalance()</code> in <code>balance</code>.</p>`,
      why: `<p>A small <code>show(result)</code> function used by both buttons keeps the two click handlers short.</p>`,
      hint: `<p>Read the amount with <code>document.getElementById("amount").value</code> inside each click.</p>` },
    { t: 'Not more than the balance', check: ['Withdraw more than the balance', 'Withdraw exactly the whole balance'],
      do: `<p>Withdrawing more than the balance returns <code>Insufficient Funds</code> and changes nothing. Taking out exactly the whole balance is allowed.</p>`,
      why: `<p>"More than" is <code>&gt;</code>, not <code>&gt;=</code>. The hidden test withdraws exactly 1000.</p>`,
      hint: `<p><code>if (a &gt; balance) return "Insufficient Funds";</code></p>` },
    { t: 'Reject bad amounts', learn: 'inputs', check: ['Invalid amounts: abc, empty, -50 and 0'],
      do: `<p>An amount must be a number greater than 0. Otherwise return <code>Invalid Amount</code> from both methods. Write one helper inside the closure that reads and checks the amount.</p>`,
      why: `<p>One helper means both methods follow the same rule. Remember <code>Number("")</code> is 0.</p>`,
      hint: `<p>A helper that returns <code>null</code> for a bad amount: <code>if (String(text).trim() === "" || isNaN(a) || a &lt;= 0) return null;</code></p>` },
    { t: 'Private and separate', learn: 'closures', check: ['The balance is private', 'Two accounts are separate'],
      do: `<p>Do not put <code>balance</code> on the returned object. Keep it only as a variable inside <code>createAccount</code>.</p>`,
      why: `<p>Anything on the returned object can be read and changed from outside: <code>account.balance = 99999</code>.</p>`,
      hint: `<p>The object should have exactly the three methods.</p>` },
  ];

  G.c5 = [
    { t: 'Write the student shell', learn: 'closure-patterns', check: ['@shell:createStudent:object'],
      do: `<p>Write <code>function createStudent(usn, subjectCode, subjectName, cie, see) { … }</code> returning an object with <code>getTotal()</code> and <code>getDetails()</code>.</p>`,
      why: `<p>The marks are parameters of the outer function, so they are already private: only the two methods can see them.</p>`,
      hint: `<p>Convert the marks once, at the top: <code>const cieMarks = Number(cie), seeMarks = Number(see);</code></p>`,
      shape: `function createStudent(usn, subjectCode, subjectName, cie, see) {
  const cieMarks = Number(cie), seeMarks = Number(see);
  return {
    getTotal() { /* … */ },
    getDetails() { /* … */ }
  };
}` },
    { t: 'The total, as a number', learn: 'inputs', check: ['getTotal() returns a number'],
      do: `<p><code>getTotal()</code> returns CIE + SEE as a <b>number</b>.</p>`,
      why: `<p><code>"40" + "45"</code> is <code>"4045"</code>. Add the converted numbers.</p>`, hint: `<p><code>return cieMarks + seeMarks;</code></p>` },
    { t: 'The details text and the page', learn: 'dom', check: ['Valid marks on the page', 'Edges: 50 + 50 and 0 + 0', 'Decimal marks: 40.5 + 45'],
      do: `<p><code>getDetails()</code> returns <code>USN: 1MS23CS001, Subject: 23CSL57 - Full Stack Development, Total: 85</code>. On a click of <code>totalBtn</code>, make a student from the five boxes and show <code>getDetails()</code> in <code>result</code>.</p>`,
      why: `<p>Copy the format from the brief: every comma, colon, space and the dash matter.</p>`,
      hint: `<p>Make the student inside the click, because it uses what was typed.</p>` },
    { t: 'Invalid marks', learn: 'inputs', check: ['Invalid marks: 51, -1, abc, empty', 'Invalid marks: text and empty boxes'],
      do: `<p>Each mark must be a number from 0 to 50. Otherwise <code>getTotal()</code> returns <code>null</code> and <code>getDetails()</code> returns <code>Invalid Marks</code>.</p>`,
      why: `<p>Work out once whether the marks are valid, and let both methods use that.</p>`,
      hint: `<p><code>const valid = (text, n) =&gt; String(text).trim() !== "" &amp;&amp; !isNaN(n) &amp;&amp; n &gt;= 0 &amp;&amp; n &lt;= 50;</code></p>` },
    { t: 'Keep the marks private', learn: 'closures', check: ['CIE and SEE are private'],
      do: `<p>Do not put the marks on the returned object.</p>`,
      why: `<p><code>student.cie</code> must be <code>undefined</code>.</p>`, hint: `<p>Only <code>getTotal</code> and <code>getDetails</code> on the object.</p>` },
  ];

  G.c6 = [
    { t: 'Write the factory shell', learn: 'closure-patterns', check: ['@shell:makeDiscounter'],
      do: `<p>Write <code>function makeDiscounter(percent) { … }</code> that returns a function taking the typed price.</p>`,
      why: `<p>The parameter <code>percent</code> is remembered by the returned function: that is the closure.</p>`,
      hint: `<p>Start with the returned function returning <code>"Invalid Price"</code>.</p>`,
      shape: `function makeDiscounter(percent) {
  return function (priceText) {
    /* … */
  };
}` },
    { t: 'Work out the final price', learn: 'inputs', check: ['makeDiscounter(25) works directly', 'Two decimals: 49.99'],
      do: `<p>Final price = price − price × percent ÷ 100, returned as <code>"Final Price: " + final.toFixed(2)</code>.</p>`,
      why: `<p>Use the <code>percent</code> parameter, never the number 20, so <code>makeDiscounter(25)</code> works too. <code>toFixed(2)</code> gives exactly two decimals.</p>`,
      hint: `<p><code>const final = price - (price * percent) / 100;</code></p>` },
    { t: 'Connect the page', learn: 'dom', check: ['20% off 1000 on the page'],
      do: `<p>Make <code>const festival = makeDiscounter(20);</code>. On a click of <code>applyBtn</code>, write the answer into the input <code>finalPrice</code>.</p>`,
      why: `<p><code>finalPrice</code> is an <code>&lt;input&gt;</code>, so use <code>.value</code>.</p>`, hint: `<p>Read <code>price</code> inside the click.</p>` },
    { t: 'Invalid prices, and 0', learn: 'inputs', check: ['Invalid prices: abc, empty, -5', 'A price of 0'],
      do: `<p>Empty, not a number, or negative gives <code>Invalid Price</code>. A price of 0 is allowed.</p>`,
      why: `<p><code>price &lt; 0</code> rejects negatives but keeps 0.</p>`, hint: `<p><code>if (String(priceText).trim() === "" || isNaN(price) || price &lt; 0) return "Invalid Price";</code></p>` },
    { t: 'Each discounter keeps its own percent', learn: 'closures', check: ['Each discounter keeps its own percent'],
      do: `<p>Check that nothing about the percent is stored outside the function.</p>`,
      why: `<p><code>makeDiscounter(10)</code> and <code>makeDiscounter(50)</code> each remember their own value.</p>`, hint: `<p>No global <code>percent</code> variable.</p>` },
  ];

  G.c7 = [
    { t: 'Write the lock shell', learn: 'closures', check: ['@shell:createLock'],
      do: `<p>Write <code>function createLock(pin) { … }</code> with two private variables, the wrong-try count and whether it is locked, returning a function that takes the typed text.</p>`,
      why: `<p>The returned function changes the private state on each try; nothing outside can reset it.</p>`,
      hint: `<p><code>let wrong = 0; let locked = false;</code></p>`,
      shape: `function createLock(pin) {
  let wrong = 0;
  let locked = false;
  return function (text) {
    /* … */
  };
}` },
    { t: 'Right PIN, wrong PIN, and the page', learn: 'dom', check: ['The correct PIN opens it', 'One wrong PIN leaves 2 attempts', 'createLock() returns a working checker'],
      do: `<p>Compare the trimmed text with the PIN: equal returns <code>Access Granted</code>; otherwise add one to the wrong count and return <code>Wrong PIN. Attempts left: N</code>. Make <code>createLock("4321")</code> once and connect <code>unlockBtn</code> to the paragraph <code>message</code>.</p>`,
      why: `<p>Compare text with text: a PIN like <code>"0007"</code> would lose its zeros as a number.</p>`,
      hint: `<p><code>return "Wrong PIN. Attempts left: " + (3 - wrong);</code></p>` },
    { t: 'Lock after 3 wrong PINs, for good', check: ['Three wrong PINs lock it', 'Once locked, even the correct PIN is Locked'],
      do: `<p>The third wrong PIN sets locked to true and returns <code>Locked</code>. From then on, every call returns <code>Locked</code>.</p>`,
      why: `<p>Put <code>if (locked) return "Locked";</code> as the very first line, so nothing gets past it.</p>`,
      hint: `<p><code>if (wrong === 3) { locked = true; return "Locked"; }</code></p>` },
    { t: 'Bad text does not count', learn: 'inputs', check: ['Bad text is Invalid PIN and does not count'],
      do: `<p>Text that is not exactly 4 digits returns <code>Invalid PIN</code> and does not use up a try.</p>`,
      why: `<p>Check the format before counting. A regular expression checks the whole text at once.</p>`,
      hint: `<p><code>if (!/^\\d{4}$/.test(typed)) return "Invalid PIN";</code></p>` },
    { t: 'The right PIN resets the count', check: ['The correct PIN resets the wrong count'],
      do: `<p>When the PIN is right, set the wrong count back to 0.</p>`,
      why: `<p>"3 wrong PINs <b>in a row</b>" means a right one starts the count again.</p>`, hint: `<p><code>wrong = 0;</code> before <code>return "Access Granted";</code></p>` },
    { t: 'Every lock is separate', learn: 'closures', check: ['Each lock is separate'],
      do: `<p>Both variables must be inside <code>createLock</code>.</p>`,
      why: `<p>Two lockers must not share one count.</p>`, hint: `<p>No <code>let wrong</code> at the top of the file.</p>` },
  ];

  G.c8 = [
    { t: 'Write the cart shell', learn: 'closure-patterns', check: ['@shell:createCart:object'],
      do: `<p>Write <code>function createCart()</code> with a private <code>Map</code> of lines, returning <code>{ addItem, removeItem, getTotal, getCount }</code>.</p>`,
      why: `<p>A <code>Map</code> holds name → line, and all four methods share it.</p>`,
      hint: `<p><code>const lines = new Map();</code></p>`,
      shape: `function createCart() {
  const lines = new Map();   // name -> { price, qty }
  return {
    addItem(name, priceText, qtyText) { /* … */ },
    removeItem(name) { /* … */ },
    getTotal() { /* … */ },
    getCount() { /* … */ }
  };
}` },
    { t: 'Add items, total and count', learn: 'inputs', check: ['createCart() methods work directly'],
      do: `<p><code>addItem</code> stores <code>{ price, qty }</code> as numbers and returns <code>Added</code>. <code>getTotal</code> adds price × qty over all lines; <code>getCount</code> adds the quantities.</p>`,
      why: `<p>Keep <code>getTotal()</code> a number; format it only on the page.</p>`,
      hint: `<p><code>for (const line of lines.values()) total += line.price * line.qty;</code></p>` },
    { t: 'Connect the page', learn: 'dom', check: ['Add one item on the page', 'Two different items'],
      do: `<p>Make one cart. After each click, show the returned text in <code>message</code> and <code>"Items: " + count + ", Total: " + total.toFixed(2)</code> in <code>summary</code>.</p>`,
      why: `<p>One <code>show(result)</code> helper keeps both buttons the same.</p>`, hint: `<p><code>cart.getTotal().toFixed(2)</code></p>` },
    { t: 'The same item twice, and removing', check: ['The same item twice adds to its quantity', 'Remove takes out the whole line', 'Removing something not in the cart'],
      do: `<p>Adding a name already in the cart adds to its quantity. <code>removeItem</code> deletes the line and returns <code>Removed</code>, or <code>Not in Cart</code>.</p>`,
      why: `<p><code>lines.has(n)</code> tells you which case you are in.</p>`,
      hint: `<p><code>if (lines.has(n)) lines.get(n).qty += qty; else lines.set(n, { price, qty });</code></p>` },
    { t: 'Reject invalid items', learn: 'inputs', check: ['Invalid items change nothing'],
      do: `<p>Empty name, price not greater than 0, or quantity not a whole number of at least 1 returns <code>Invalid Item</code>.</p>`,
      why: `<p><code>Number.isInteger(2.5)</code> is false, and <code>Number.isInteger(NaN)</code> is false too.</p>`,
      hint: `<p><code>if (!Number.isInteger(qty) || qty &lt; 1) return "Invalid Item";</code></p>` },
    { t: 'Separate and private carts', learn: 'closures', check: ['Carts are separate and private'],
      do: `<p>The <code>Map</code> must be created inside <code>createCart</code>.</p>`,
      why: `<p>Otherwise every cart shares one list.</p>`, hint: `<p>Move <code>new Map()</code> into the function.</p>` },
  ];

  G.c9 = [
    { t: 'Write the generator shell', learn: 'closures', check: ['@shell:makeIdGenerator'],
      do: `<p>Write <code>function makeIdGenerator(prefix)</code>: keep the prefix in capitals and a private count, and return a function that gives the next roll number.</p>`,
      why: `<p>Each generator remembers its own prefix and its own count.</p>`,
      hint: `<p><code>const code = String(prefix).trim().toUpperCase(); let count = 0;</code></p>`,
      shape: `function makeIdGenerator(prefix) {
  const code = String(prefix).trim().toUpperCase();
  let count = 0;
  return function next() { /* … */ };
}` },
    { t: 'Number with 3 digits', learn: 'inputs', check: ['makeIdGenerator() works directly', 'Always 3 digits: 010 and 100'],
      do: `<p>Each call adds one and returns <code>code + "-" + the number with 3 digits</code>.</p>`,
      why: `<p><code>padStart</code> fills text on the left to a given length.</p>`, hint: `<p><code>String(count).padStart(3, "0")</code></p>` },
    { t: 'Connect the page, one generator per branch', learn: 'dom', check: ['First and second roll numbers', 'Each branch counts on its own', 'Lower case and spaces: " ise "'],
      do: `<p>Keep an object of generators on the page. On a click, take the branch in capitals, make its generator the first time, and show the next number in the span <code>lastId</code>.</p>`,
      why: `<p>If you make a new generator on every click, it always says 001.</p>`,
      hint: `<p><code>if (!generators[branch]) generators[branch] = makeIdGenerator(branch);</code></p>` },
    { t: 'Invalid branches', learn: 'inputs', check: ['Invalid branches use up no number'],
      do: `<p>A branch must be 2 to 4 letters. Otherwise show <code>Invalid Branch</code> and do not touch any generator.</p>`,
      why: `<p>Check before you call the generator, so no number is used up.</p>`, hint: `<p><code>/^[A-Z]{2,4}$/.test(branch)</code></p>` },
    { t: 'The limit, and separate generators', learn: 'closures', check: ['After 999: Limit Reached', 'Each generator is separate'],
      do: `<p>After 999, every call returns <code>Limit Reached</code>. Make sure <code>count</code> is inside <code>makeIdGenerator</code>.</p>`,
      why: `<p>Check the limit before adding one, like the ticket counter.</p>`, hint: `<p><code>if (count === 999) return "Limit Reached";</code></p>` },
  ];

  /* ======================= Form + CRUD ======================= */
  G.r1 = [
    crudStart('items'),
    crudForm('/items', ['itemId', 'name', 'price', 'quantity']),
    { t: 'Store an item, numbers as numbers', learn: 'mongo', check: ['POST /items stores items, numbers as numbers', 'GET /items lists every item'],
      do: `<p>Write <code>POST /items</code>: build an item from <code>req.body</code>, convert price and quantity with <code>Number()</code>, <code>insertOne</code> it and answer it. Write <code>GET /items</code> to answer every item as an array.</p>`,
      why: `<p>Form fields always arrive as text. Stored as text, <code>quantity &lt; 10</code> would never match.</p>`,
      hint: `<p><code>insertOne</code> adds <code>_id</code> to your object: <code>delete item._id</code> before answering, and use <code>hideId</code> in <code>find</code>.</p>`,
      shape: `app.post('/items', async (req, res) => {
  const item = { itemId: req.body.itemId, /* … Number(…) … */ };
  await items.insertOne(item);
  delete item._id;
  res.status(201).json(item);
});

app.get('/items', async (req, res) => {
  res.json(await items.find({}, hideId).toArray());
});` },
    { t: 'The low-stock list', learn: 'mongo', check: ['Low stock lists only quantity below 10', 'Boundary: 9 is low, 10 and 11 are not', 'Low stock answers [] when nothing is low'],
      do: `<p>Write <code>GET /items/low-stock</code>: only items whose quantity is less than 10.</p>`,
      why: `<p>"Less than 10" is <code>$lt</code>; <code>$lte</code> would include exactly 10, which the hidden test rejects.</p>`,
      hint: `<p><code>items.find({ quantity: { $lt: 10 } }, hideId).toArray()</code></p>` },
    { t: 'Delete one item', learn: 'express', check: ['DELETE /items/:itemId removes only that item'],
      do: `<p>Write <code>DELETE /items/:itemId</code>: delete the item with that id and answer JSON such as <code>{"deleted": "IT01"}</code>.</p>`,
      why: `<p><code>:itemId</code> in the path arrives as <code>req.params.itemId</code>. Answer JSON, not a redirect.</p>`,
      hint: `<p><code>await items.deleteOne({ itemId: req.params.itemId });</code></p>` },
  ];

  G.r2 = [
    crudStart('complaints'),
    crudForm('/complaints', ['complaintId', 'userName', 'issue']),
    { t: 'Store complaints as Pending', learn: 'mongo', check: ['New complaints are stored as Pending'],
      do: `<p>Write <code>POST /complaints</code> storing the three fields plus <code>status: "Pending"</code>, and <code>GET /complaints</code> listing them all.</p>`,
      why: `<p>The user never types the status; the server sets it before <code>insertOne</code>.</p>`,
      hint: `<p><code>const c = { complaintId: req.body.complaintId, userName: …, issue: …, status: 'Pending' };</code></p>` },
    { t: 'The pending list', learn: 'mongo', check: ['GET /complaints/pending lists pending ones'],
      do: `<p>Write <code>GET /complaints/pending</code>: only complaints whose status is <code>"Pending"</code>.</p>`,
      why: `<p>An equality filter is just <code>{ field: value }</code>.</p>`, hint: `<p><code>complaints.find({ status: 'Pending' }, hideId).toArray()</code></p>` },
    { t: 'Change the status', learn: 'mongo', check: ['PUT resolves a complaint', 'In Progress also leaves the pending list'],
      do: `<p>Write <code>PUT /complaints/:complaintId</code>: set the status from the JSON body with <code>$set</code>, then answer the updated complaint.</p>`,
      why: `<p>An update needs an operator: <code>{ $set: { status: … } }</code>. Find the record again to answer it.</p>`,
      hint: `<p><code>await complaints.updateOne({ complaintId: req.params.complaintId }, { $set: { status: req.body.status } });</code></p>` },
    { t: 'Refuse bad statuses and unknown ids', learn: 'status', check: ['A wrong status answers 400 and changes nothing', 'An unknown complaint answers 404'],
      do: `<p>Only <code>In Progress</code> and <code>Resolved</code> are allowed: anything else answers 400 <code>{"error": "Invalid status"}</code> <b>before</b> updating. If no complaint matched, answer 404 <code>{"error": "Complaint not found"}</code>.</p>`,
      why: `<p>Check the input first so nothing changes. <code>matchedCount === 0</code> means the id does not exist.</p>`,
      hint: `<p><code>return res.status(400).json({ error: 'Invalid status' });</code> — the <code>return</code> stops the route.</p>` },
  ];

  G.r3 = [
    crudStart('students'),
    crudForm('/students', ['studentName', 'usn', 'semester', 'examFee']),
    { t: 'Store students with numbers', learn: 'forms', check: ['Students are stored with numbers', 'An empty fee box counts as unpaid'],
      do: `<p>Write <code>POST /students</code> with semester and examFee as numbers, and <code>GET /students</code>. An empty fee box is stored as 0.</p>`,
      why: `<p><code>Number("")</code> is already 0, which is exactly what this rule wants.</p>`, hint: `<p><code>examFee: Number(req.body.examFee)</code></p>` },
    { t: 'The unpaid list', learn: 'mongo', check: ['GET /students/unpaid lists fee 0 only'],
      do: `<p>Write <code>GET /students/unpaid</code>: only students whose examFee is 0.</p>`,
      why: `<p>A number filter only matches numbers; another reason to store the fee as a number.</p>`, hint: `<p><code>{ examFee: 0 }</code></p>` },
    { t: 'Delete every unpaid student', learn: 'express', check: ['DELETE /students/unpaid removes only unpaid', 'Nothing unpaid answers {"deleted":0}'],
      do: `<p>Write <code>DELETE /students/unpaid</code> with <code>deleteMany</code>, answering <code>{"deleted": N}</code>. Write it <b>above</b> any <code>/students/:usn</code> route.</p>`,
      why: `<p>Express takes the first matching route: <code>/:usn</code> would also match the word <code>unpaid</code>.</p>`,
      hint: `<p><code>const r = await students.deleteMany({ examFee: 0 }); res.json({ deleted: r.deletedCount });</code></p>` },
    { t: 'Delete one student', learn: 'mongo', check: ['DELETE /students/:usn removes one'],
      do: `<p>Write <code>DELETE /students/:usn</code> with <code>deleteOne</code>, answering <code>{"deleted": N}</code>.</p>`,
      why: `<p><code>deletedCount</code> is 1 or 0.</p>`, hint: `<p><code>students.deleteOne({ usn: req.params.usn })</code></p>` },
  ];

  G.r4 = [
    crudStart('internships'),
    crudForm('/internships', ['studentId', 'name', 'company', 'duration']),
    { t: 'Store internships as Ongoing', learn: 'mongo', check: ['New internships are Ongoing, duration a number'],
      do: `<p>Write <code>POST /internships</code> with duration as a number and <code>status: "Ongoing"</code>, and <code>GET /internships</code>.</p>`,
      why: `<p>The server sets fields the form does not send.</p>`, hint: `<p><code>duration: Number(req.body.duration), status: 'Ongoing'</code></p>` },
    { t: 'Filter with ?company= and ?status=', learn: 'express', check: ['?company=Infosys lists only Infosys', 'A company with no interns answers []', 'Company and status together'],
      do: `<p>In <code>GET /internships</code>, build a filter: add <code>company</code> when <code>req.query.company</code> is given, and <code>status</code> when <code>req.query.status</code> is given.</p>`,
      why: `<p>Query values are <code>undefined</code> when missing. Building the filter piece by piece handles none, one or both.</p>`,
      hint: `<p><code>const filter = {}; if (req.query.company) filter.company = req.query.company;</code></p>` },
    { t: 'Mark complete, 404 when unknown', learn: 'status', check: ['PUT .../complete marks it Completed', 'Unknown studentId answers 404'],
      do: `<p>Write <code>PUT /internships/:studentId/complete</code>: <code>$set</code> status to <code>Completed</code> and answer the updated record; if nothing matched, 404 <code>{"error": "Not found"}</code>.</p>`,
      why: `<p><code>matchedCount === 0</code> means the id does not exist.</p>`, hint: `<p>Use <code>findOne</code> after the update to answer the record.</p>` },
  ];

  G.r5 = [
    crudStart('hospitals'),
    crudForm('/hospitals', ['hospitalId', 'name', 'location', 'totalBeds', 'occupiedBeds']),
    { t: 'Store hospitals with numbers', learn: 'forms', check: ['Hospitals are stored with numbers'],
      do: `<p>Write <code>POST /hospitals</code> with totalBeds and occupiedBeds as numbers, and <code>GET /hospitals</code>.</p>`,
      why: `<p>You will subtract them in the next step; text would break that.</p>`, hint: `<p><code>Number(req.body.totalBeds)</code></p>` },
    { t: 'Hospitals low on beds', learn: 'mongo', check: ['Low beds lists fewer than 10 free', 'Boundary: 9 free is low, 10 free is not'],
      do: `<p>Write <code>GET /hospitals/low-beds</code>: hospitals with fewer than 10 free beds (free = total − occupied).</p>`,
      why: `<p>"Free" is not stored, so get every hospital and filter in JavaScript.</p>`,
      hint: `<p><code>all.filter(h =&gt; h.totalBeds - h.occupiedBeds &lt; 10)</code></p>` },
    { t: 'Admit a patient', learn: 'mongo', check: ['Admit adds one occupied bed', 'Admitting can make a hospital low'],
      do: `<p>Write <code>POST /hospitals/:hospitalId/admit</code>: add 1 to occupiedBeds and answer the updated hospital.</p>`,
      why: `<p><code>$inc</code> adds to a number in the database.</p>`, hint: `<p><code>{ $inc: { occupiedBeds: 1 } }</code></p>` },
    { t: 'Full or unknown hospitals', learn: 'status', check: ['A full hospital answers 400', 'An unknown hospital answers 404'],
      do: `<p>Find the hospital first: none → 404 <code>{"error": "Hospital not found"}</code>; no free bed → 400 <code>{"error": "No free beds"}</code>. Only then update.</p>`,
      why: `<p>The answer depends on what is stored, so <code>findOne</code> before you change anything.</p>`,
      hint: `<p><code>if (h.occupiedBeds &gt;= h.totalBeds) return res.status(400).json({ error: 'No free beds' });</code></p>` },
  ];

  G.r6 = [
    crudStart('employees'),
    crudForm('/employees', ['empId', 'name', 'dept', 'salary']),
    { t: 'Top earners, with ?n=', learn: 'mongo', check: ['Top 3 by default, highest first', '?n=2 gives the top 2', '?n larger than the list gives everyone, sorted'],
      do: `<p>Write <code>GET /employees/top</code>: sorted by salary, highest first, limited to <code>?n</code> (3 when missing).</p>`,
      why: `<p>The 6 employees are already stored; use <code>client.db()</code> with no name or you will see none. <code>req.query.n</code> is text, and <code>limit()</code> needs a number.</p>`,
      hint: `<p><code>const n = req.query.n ? Number(req.query.n) : 3;</code> then <code>.sort({ salary: -1 }).limit(n)</code></p>` },
    { t: 'Count per department', learn: 'mongo', check: ['Count per department', 'A department with no one counts 0'],
      do: `<p>Write <code>GET /employees/count/:dept</code> answering <code>{"dept": "CSE", "count": 3}</code>.</p>`,
      why: `<p><code>countDocuments</code> gives 0 when nobody matches, no special case needed.</p>`, hint: `<p><code>await employees.countDocuments({ dept: req.params.dept })</code></p>` },
    { t: 'Store new employees', learn: 'forms', check: ['A new employee joins the stored ones'],
      do: `<p>Write <code>POST /employees</code> with salary as a number.</p>`,
      why: `<p>A salary stored as text sorts wrongly against the stored numbers.</p>`, hint: `<p><code>salary: Number(req.body.salary)</code></p>` },
    { t: 'A raise for one department', learn: 'status', check: ['Raise adds the amount to one department', 'Invalid raise amounts answer 400'],
      do: `<p>Write <code>PUT /employees/raise/:dept</code>: the JSON amount must be a number greater than 0 (else 400 <code>{"error": "Invalid amount"}</code>); add it to everyone in that department and answer <code>{"updated": N}</code>.</p>`,
      why: `<p><code>updateMany</code> with <code>$inc</code> changes many records at once and tells you <code>modifiedCount</code>.</p>`,
      hint: `<p><code>await employees.updateMany({ dept: req.params.dept }, { $inc: { salary: amount } })</code></p>` },
  ];

  G.r7 = [
    crudStart('registrations'),
    crudForm('/registrations', ['regId', 'name', 'event', 'tickets']),
    { t: 'Store a registration', learn: 'forms', check: ['POST stores a registration, tickets as a number'],
      do: `<p>Write <code>POST /registrations</code> storing tickets as a number and answering 201 with the record, and <code>GET /registrations</code>.</p>`,
      why: `<p>201 means "created".</p>`, hint: `<p><code>res.status(201).json(r)</code></p>` },
    { t: 'Check the tickets and duplicates', learn: 'status', check: ['Too many tickets answers 400', 'Ticket edges: 0, 2.5, abc refused; 1 and 4 allowed', 'A regId can be used only once'],
      do: `<p>Tickets must be a whole number from 1 to 4 (else 400 <code>{"error": "Invalid tickets"}</code>). A regId already stored answers 409 <code>{"error": "Duplicate regId"}</code>. Both checks come before <code>insertOne</code>.</p>`,
      why: `<p>400 is bad input; 409 is a clash with stored data.</p>`,
      hint: `<p><code>if (!Number.isInteger(t) || t &lt; 1 || t &gt; 4) …</code> and <code>await registrations.findOne({ regId })</code></p>` },
    { t: 'Filter with ?event=', learn: 'express', check: ['?event= filters the list'],
      do: `<p>In <code>GET /registrations</code>, filter by <code>req.query.event</code> when it is given.</p>`,
      why: `<p>No <code>?event</code> means <code>{}</code>: everything.</p>`, hint: `<p><code>const filter = req.query.event ? { event: req.query.event } : {};</code></p>` },
    { t: 'Totals: a fixed path before :regId', learn: 'express', check: ['GET /registrations/count', 'Count on an empty database'],
      do: `<p>Write <code>GET /registrations/count</code> answering the number of registrations and the sum of tickets. Put it <b>above</b> any <code>/registrations/:regId</code> route.</p>`,
      why: `<p>Express takes the first route that matches, and <code>:regId</code> matches the word <code>count</code> too.</p>`,
      hint: `<p>Loop over <code>toArray()</code> and add up <code>r.tickets</code>.</p>` },
    { t: 'Get and delete one, 404 when unknown', learn: 'status', check: ['GET one registration, 404 for unknown', 'DELETE removes one, 404 for unknown'],
      do: `<p>Write <code>GET</code> and <code>DELETE /registrations/:regId</code>, each answering 404 <code>{"error": "Registration not found"}</code> when there is no such registration.</p>`,
      why: `<p><code>findOne</code> gives <code>null</code>; <code>deleteOne</code> gives <code>deletedCount: 0</code>.</p>`, hint: `<p><code>if (!r) return res.status(404).json({ error: 'Registration not found' });</code></p>` },
  ];

  G.r8 = [
    crudStart('orders'),
    crudForm('/orders', ['orderId', 'item', 'qty', 'price']),
    { t: 'Store orders: amount and status from the server', learn: 'mongo', check: ['POST stores amount and status Placed'],
      do: `<p>Write <code>POST /orders</code>: qty and price as numbers, <code>amount = qty × price</code>, <code>status: "Placed"</code>. Write <code>GET /orders</code>.</p>`,
      why: `<p>Fields the user does not type are worked out by the server before <code>insertOne</code>.</p>`, hint: `<p><code>amount: qty * price</code></p>` },
    { t: 'Orders by status', learn: 'express', check: ['GET /orders/status/:status filters'],
      do: `<p>Write <code>GET /orders/status/:status</code>.</p>`,
      why: `<p>The status comes from the path: <code>req.params.status</code>.</p>`, hint: `<p><code>orders.find({ status: req.params.status }, hideId)</code></p>` },
    { t: 'Serve an order', learn: 'status', check: ['PUT serve marks an order Served', 'Serving twice answers 409, unknown answers 404'],
      do: `<p>Write <code>PUT /orders/:orderId/serve</code>: <code>findOne</code> first; none → 404; already Served → 409 <code>{"error": "Already served"}</code>; otherwise <code>$set</code> Served and answer the order.</p>`,
      why: `<p>The answer depends on the current state, so read before you write.</p>`, hint: `<p><code>if (order.status === 'Served') return res.status(409).json({ error: 'Already served' });</code></p>` },
    { t: 'Revenue from served orders', learn: 'mongo', check: ['Revenue counts only Served orders', 'Revenue is 0 with nothing served'],
      do: `<p>Write <code>GET /orders/revenue</code> answering <code>{"revenue": N}</code>, the sum of amount over Served orders only.</p>`,
      why: `<p>Filter first, then add up. Starting the sum at 0 gives 0 when nothing is served.</p>`,
      hint: `<p><code>let revenue = 0; for (const o of served) revenue += o.amount;</code></p>` },
  ];

  G.r9 = [
    crudStart('movies'),
    crudForm('/movies', ['movieId', 'title', 'genre', 'year']),
    { t: 'List movies: two sort keys, and ?genre=', learn: 'mongo', check: ['GET /movies: newest first, then title', '?genre= filters, keeping the order', 'A genre with no movies gives []'],
      do: `<p>Write <code>GET /movies</code>: newest year first, same year by title A to Z, filtered by <code>?genre</code> when given.</p>`,
      why: `<p>The 6 movies are already stored. <code>sort</code> takes several keys in order.</p>`, hint: `<p><code>.sort({ year: -1, title: 1 })</code></p>` },
    { t: 'Store new movies', learn: 'forms', check: ['A new movie joins the stored ones'],
      do: `<p>Write <code>POST /movies</code> with year as a number and <code>ratings: []</code>.</p>`,
      why: `<p>A year stored as text would not sort with the others.</p>`, hint: `<p><code>year: Number(req.body.year), ratings: []</code></p>` },
    { t: 'Search titles', learn: 'mongo', check: ['Search finds text in the title', 'Search ignores capitals and finds mid-word text', 'Search without q answers 400'],
      do: `<p>Write <code>GET /movies/search?q=</code>: titles containing the text, ignoring capitals; no <code>q</code> or an empty one answers 400 <code>{"error": "q is required"}</code>.</p>`,
      why: `<p><code>$regex</code> with <code>$options: 'i'</code> finds text anywhere, in any case.</p>`,
      hint: `<p><code>{ title: { $regex: q, $options: 'i' } }</code></p>` },
    { t: 'Rate a movie', learn: 'mongo', check: ['Rating a movie gives the new average', 'First rating, and rounding to 1 decimal'],
      do: `<p>Write <code>POST /movies/:movieId/rate</code>: <code>$push</code> the stars into ratings, then answer <code>{ movieId, average, votes }</code> with the average rounded to 1 decimal.</p>`,
      why: `<p><code>$push</code> adds to an array. <code>Math.round(x * 10) / 10</code> rounds and stays a number.</p>`,
      hint: `<p>Read the movie again after the update to work out the average.</p>` },
    { t: 'Refuse bad stars and unknown movies', learn: 'status', check: ['Invalid stars answer 400, unknown movie 404'],
      do: `<p>Stars must be a whole number 1 to 5 (else 400 <code>{"error": "Stars must be 1 to 5"}</code>), checked before updating. No such movie → 404 <code>{"error": "Movie not found"}</code>.</p>`,
      why: `<p><code>matchedCount === 0</code> after <code>updateOne</code> means no movie had that id.</p>`, hint: `<p><code>if (!Number.isInteger(stars) || stars &lt; 1 || stars &gt; 5) …</code></p>` },
  ];

  /* ======================= new closures (C10 to C15) ======================= */
  G.c10 = [
    { t: 'Write the closure shell', learn: 'closures', check: ['@shell:createNumberToWord'],
      do: `<p>Write <code>function createNumberToWord() { … }</code> at the top level. Inside it keep the ten words, <code>Zero</code> to <code>Nine</code>, in an array, and <b>return a function</b> that takes the typed text.</p>`,
      why: `<p>The outer function makes the list once; the returned function keeps using it. That is the closure.</p>`,
      hint: `<p>For now the inner function can just <code>return "Bad Number";</code>.</p>`,
      shape: `function createNumberToWord() {
  const words = ["Zero", "One", /* … */ "Nine"];
  return function (text) {
    // work out the answer here
  };
}` },
    { t: 'Digits to words, and the page', learn: 'dom', check: ['Digits 1, 5 and 9', 'Zero is a digit too', 'createNumberToWord() returns a converter'],
      do: `<p>Return <code>words[num]</code> for a digit. Make one converter and, when <code>convertBtn</code> is clicked, write the answer into the <code>word</code> box.</p>`,
      why: `<p>This list starts at Zero, so the digit is already the index: no <code>- 1</code> here, unlike the day and month lists. <code>word</code> is an <code>&lt;input&gt;</code>, so use <code>.value</code>.</p>`,
      hint: `<p><code>document.getElementById("word").value = toWord(typed);</code></p>`,
      shape: `const toWord = createNumberToWord();

document.getElementById("convertBtn").addEventListener("click", function () {
  const typed = document.getElementById("number").value;
  document.getElementById("word").value = /* … */;
});` },
    { t: 'Out of range', check: ['Out of range: 10, -1 and 25'],
      do: `<p>Return <code>Bad Number</code> below 0 and above 9.</p>`,
      why: `<p>Without the check, <code>words[10]</code> is <code>undefined</code> and the box would show “undefined”.</p>`,
      hint: `<p><code>if (num &lt; 0 || num &gt; 9) return "Bad Number";</code></p>` },
    { t: 'Only whole numbers, and not empty', learn: 'inputs', check: ['Decimals are Bad Number: 2.5 and 9.9', 'Not a number: abc, empty box, spaces'],
      do: `<p>Return <code>Bad Number</code> for decimals, for text that is not a number, and for an empty box.</p>`,
      why: `<p><code>Number("")</code> is <b>0</b>, and here 0 is a real answer (Zero), so the empty check must come first. <code>Number.isInteger()</code> is false for both <code>NaN</code> and <code>2.5</code>.</p>`,
      hint: `<p><code>if (String(text).trim() === "") return "Bad Number";</code> then <code>if (!Number.isInteger(num)) return "Bad Number";</code></p>` },
    { t: 'Keep the list private', learn: 'closures', check: ['The word list is kept inside createNumberToWord'],
      do: `<p>Make sure the ten words are written <b>inside</b> <code>createNumberToWord</code>.</p>`,
      why: `<p>A list above the function is a global anyone can change.</p>`,
      hint: `<p>Move the array into the function body.</p>` },
  ];

  G.c11 = [
    { t: 'Write the closure shell', learn: 'closures', check: ['@shell:createDaysInMonth'],
      do: `<p>Write <code>function createDaysInMonth() { … }</code>. Inside it keep the 12 day counts in month order, and return a function that takes the typed text.</p>`,
      why: `<p>Same shape as the month name converter, but the list holds numbers instead of names.</p>`,
      hint: `<p>January 31, February 28, March 31, April 30 … “Thirty days hath September, April, June and November.”</p>`,
      shape: `function createDaysInMonth() {
  const days = [31, 28, 31, 30, /* … 12 numbers … */];
  return function (text) { /* … */ };
}` },
    { t: 'Whole months, and the page', learn: 'dom', check: ['Months with 31 days: 1, 7 and 12', 'Months with 30 days: 4, 6, 9 and 11', 'February has 28', 'createDaysInMonth() returns a number of days'],
      do: `<p>Return <code>days[month - 1]</code> (a number). Make one converter and, when <code>showBtn</code> is clicked, show the answer in the <code>&lt;span id="days"&gt;</code>.</p>`,
      why: `<p>A <code>&lt;span&gt;</code> is written with <code>.textContent</code>. The function returns the number 31, and the span shows it as “31”.</p>`,
      hint: `<p><code>document.getElementById("days").textContent = daysIn(typed);</code></p>` },
    { t: 'Out of range', check: ['Out of range: 0 and 13'],
      do: `<p>Return <code>Bad Number</code> below 1 and above 12.</p>`,
      why: `<p>Guard first, then look up.</p>`, hint: `<p><code>if (month &lt; 1 || month &gt; 12) return "Bad Number";</code></p>` },
    { t: 'Remove the decimal part FIRST', learn: 'inputs', check: ['Decimal part removed first: 2.9, 12.5 and 0.5', 'Not a number: abc, empty box, spaces', 'Every month 1 to 12'],
      do: `<p>Turn away empty and non-number text, then cut the decimal with <code>Math.trunc</code>, <b>then</b> check the range.</p>`,
      why: `<p>That order makes <code>12.5</code> December (31) and <code>0.5</code> Bad Number. Check every count once more: one wrong number in the list fails “Every month”.</p>`,
      hint: `<p><code>const month = Math.trunc(Number(text));</code> before the range check.</p>` },
    { t: 'Keep the counts private', learn: 'closures', check: ['The day counts are kept inside createDaysInMonth'],
      do: `<p>The array of 12 counts belongs inside <code>createDaysInMonth</code>.</p>`,
      why: `<p>Only the returned function should be able to reach it.</p>`, hint: `<p>Move the array into the function body.</p>` },
  ];

  G.c12 = [
    { t: 'Write the closure shell', learn: 'closures', check: ['@shell:createSeasonFinder'],
      do: `<p>Write <code>function createSeasonFinder() { … }</code>. Inside it keep one season per month (12 entries, January first), and return a function that takes the typed text.</p>`,
      why: `<p>Winter wraps around the year (12, 1, 2), so a list of 12 is simpler than a chain of <code>if</code>s.</p>`,
      hint: `<p>January and February are Winter, December is the last entry and also Winter.</p>`,
      shape: `function createSeasonFinder() {
  const seasons = ["Winter", "Winter", "Summer", /* … */ "Winter"];
  return function (text) { /* … */ };
}` },
    { t: 'Seasons, and the page', learn: 'dom', check: ['Winter: 12, 1 and 2', 'Summer: 3, 4 and 5', 'createSeasonFinder() returns a finder'],
      do: `<p>Return <code>seasons[month - 1]</code>. Make one finder and, when <code>findBtn</code> is clicked, show the answer in the <code>&lt;span id="season"&gt;</code>.</p>`,
      why: `<p>A <code>&lt;span&gt;</code> uses <code>.textContent</code>.</p>`,
      hint: `<p><code>document.getElementById("season").textContent = findSeason(typed);</code></p>` },
    { t: 'Monsoon and Autumn', check: ['Monsoon: 6 to 9', 'Autumn: 10 and 11'],
      do: `<p>Check the rest of your list: June to September are Monsoon, October and November are Autumn.</p>`,
      why: `<p>Counting the entries is the usual slip: Monsoon has <b>four</b> months.</p>`,
      hint: `<p>3 Winter-or-Summer pairs, then 4 Monsoon, 2 Autumn, 1 Winter.</p>` },
    { t: 'Range first, then cut the decimal', learn: 'inputs', check: ['Out of range: 0, 13 and -4', 'Decimals: 2.9, 5.5, 12.5 and 0.5', 'Not a number: abc, empty box, spaces'],
      do: `<p>Turn away empty and non-number text. Check 1 to 12 on the number <b>as typed</b>, then use <code>Math.trunc</code> to pick the month.</p>`,
      why: `<p>This is the C1 order: <code>12.5</code> is above 12, so Bad Number, while <code>5.5</code> becomes May (Summer).</p>`,
      hint: `<p><code>if (num &lt; 1 || num &gt; 12) return "Bad Number"; return seasons[Math.trunc(num) - 1];</code></p>` },
    { t: 'Keep the list private', learn: 'closures', check: ['The seasons are kept inside createSeasonFinder'],
      do: `<p>The season list belongs inside <code>createSeasonFinder</code>.</p>`,
      why: `<p>The closure keeps it private.</p>`, hint: `<p>Move the array into the function body.</p>` },
  ];

  G.c13 = [
    { t: 'Write the closure shell', learn: 'closures', check: ['@shell:createQuarterFinder'],
      do: `<p>Write <code>function createQuarterFinder() { … }</code> that returns a function taking the typed text.</p>`,
      why: `<p>The outer function can hold the list <code>["Q1", "Q2", "Q3", "Q4"]</code>; the inner one does the work.</p>`,
      hint: `<p>Start with an inner function that returns <code>"Bad Number"</code>.</p>`,
      shape: `function createQuarterFinder() {
  const quarters = ["Q1", "Q2", "Q3", "Q4"];
  return function (text) { /* … */ };
}` },
    { t: 'Months to quarters, and the page', learn: 'dom', check: ['Q1 and Q2: 1, 3, 4 and 6', 'Q3 and Q4: 7, 9, 10 and 12', 'createQuarterFinder() returns a finder'],
      do: `<p>Work out the quarter with <code>Math.ceil(month / 3)</code>. When <code>findBtn</code> is clicked, write the answer into the <code>quarter</code> box.</p>`,
      why: `<p><code>Math.ceil</code> rounds <b>up</b>: 1/3, 2/3 and 3/3 all become 1; 4/3 to 6/3 become 2. <code>quarter</code> is an <code>&lt;input&gt;</code>, so use <code>.value</code>.</p>`,
      hint: `<p><code>quarters[Math.ceil(month / 3) - 1]</code></p>` },
    { t: 'Out of range', check: ['Out of range: 0 and 13', 'Every month 1 to 12'],
      do: `<p>Return <code>Bad Number</code> below 1 and above 12.</p>`,
      why: `<p>Without it, 13 would give <code>quarters[4]</code>, which is undefined.</p>`, hint: `<p><code>if (month &lt; 1 || month &gt; 12) return "Bad Number";</code></p>` },
    { t: 'Only whole months, and not empty', learn: 'inputs', check: ['Decimals are Bad Number: 4.5 and 12.1', 'Not a number: abc, empty box, spaces'],
      do: `<p>Return <code>Bad Number</code> for an empty box, text that is not a number, and decimals.</p>`,
      why: `<p><code>Number.isInteger()</code> rejects both <code>NaN</code> and <code>4.5</code> in one check.</p>`,
      hint: `<p><code>if (!Number.isInteger(month)) return "Bad Number";</code></p>` },
  ];

  G.c14 = [
    { t: 'Write the record shell', learn: 'closure-patterns', check: ['@shell:createAttendance:object'],
      do: `<p>Write <code>function createAttendance(minPercent)</code> with two private counters, <code>held</code> and <code>attended</code>, returning an object with <code>markPresent</code>, <code>markAbsent</code>, <code>getPercentage</code> and <code>getStatus</code>.</p>`,
      why: `<p>All four methods share the same two counters. That shared, private memory is what the closure gives you.</p>`,
      hint: `<p>Return an object literal <code>{ markPresent() { … }, … }</code>.</p>`,
      shape: `function createAttendance(minPercent) {
  let held = 0;
  let attended = 0;
  return {
    markPresent() { /* … */ },
    markAbsent() { /* … */ },
    getPercentage() { /* … */ },
    getStatus() { /* … */ }
  };
}` },
    { t: 'Count classes and work out the percentage', learn: 'inputs', check: ['createAttendance() methods work directly', 'Only absences: 0.00%'],
      do: `<p><code>markPresent</code> adds one to both counters, <code>markAbsent</code> to <code>held</code> only; they return <code>Marked Present</code> / <code>Marked Absent</code>. <code>getPercentage</code> returns attended ÷ held × 100, and 0 before any class. <code>getStatus</code> returns <code>No Classes Yet</code> before any class.</p>`,
      why: `<p><code>0 / 0</code> is <code>NaN</code>, so the “no classes” case needs its own <code>if</code>.</p>`,
      hint: `<p><code>if (held === 0) return 0; return (attended / held) * 100;</code></p>` },
    { t: 'Eligible or not', check: ['Exactly 75% is Eligible', 'Below the minimum is Not Eligible', 'The minimum comes from createAttendance(min)'],
      do: `<p><code>getStatus</code> returns <code>Eligible</code> when the percentage is at least <code>minPercent</code>, otherwise <code>Not Eligible</code>.</p>`,
      why: `<p>“At least” is <code>&gt;=</code>: exactly 75 is eligible. Use the <code>minPercent</code> parameter, not 75, so <code>createAttendance(60)</code> works too.</p>`,
      hint: `<p><code>return percentage() &gt;= minPercent ? "Eligible" : "Not Eligible";</code></p>` },
    { t: 'Connect the page', learn: 'dom', check: ['One present: 100.00% and Eligible', 'Two decimals: 2 of 3 is 66.67%'],
      do: `<p>Make one record with <code>createAttendance(75)</code>. After each click, show <code>"Attendance: " + percentage.toFixed(2) + "%"</code> in <code>summary</code> and <code>getStatus()</code> in <code>status</code>.</p>`,
      why: `<p>One <code>show()</code> helper called from both buttons keeps the page in step.</p>`,
      hint: `<p><code>record.getPercentage().toFixed(2)</code></p>` },
    { t: 'Separate and private records', learn: 'closures', check: ['Records are separate and private'],
      do: `<p>The counters must be declared inside <code>createAttendance</code>, and the returned object should hold only the four methods.</p>`,
      why: `<p>Counters outside are shared by every record, so two students would share one attendance.</p>`,
      hint: `<p>Move <code>let held</code> and <code>let attended</code> into the function.</p>` },
  ];

  G.c15 = [
    { t: 'Write the poll shell', learn: 'closure-patterns', check: ['@shell:createPoll:object'],
      do: `<p>Write <code>function createPoll()</code> with two private counters, <code>yes</code> and <code>no</code>, returning <code>{ vote, getResult, getWinner }</code>.</p>`,
      why: `<p>The three methods share the counters; nothing outside can change them.</p>`,
      hint: `<p>Return an object literal with three methods.</p>`,
      shape: `function createPoll() {
  let yes = 0;
  let no = 0;
  return {
    vote(text) { /* … */ },
    getResult() { /* … */ },
    getWinner() { /* … */ }
  };
}` },
    { t: 'Count votes, result and winner', check: ['createPoll() methods work directly', 'Equal votes are a Tie'],
      do: `<p><code>vote("yes")</code> or <code>vote("no")</code> adds one and returns <code>Vote counted</code>; anything else returns <code>Invalid Vote</code>. <code>getResult()</code> returns <code>"Yes: " + yes + ", No: " + no</code>. <code>getWinner()</code> returns <code>Yes</code>, <code>No</code> or <code>Tie</code>.</p>`,
      why: `<p>Check “more yes”, then “more no”; whatever is left is a tie (including 0 and 0).</p>`,
      hint: `<p><code>if (yes &gt; no) return "Yes"; if (no &gt; yes) return "No"; return "Tie";</code></p>` },
    { t: 'Connect the page', learn: 'dom', check: ['One Yes vote', 'Yes and No are counted apart'],
      do: `<p>Make one poll. On each click, vote with the text in <code>answer</code> and show <code>vote()</code>, <code>getResult()</code> and <code>getWinner()</code> in <code>message</code>, <code>result</code> and <code>winner</code>.</p>`,
      why: `<p>The tests type into the box and click, then read all three paragraphs.</p>`,
      hint: `<p><code>document.getElementById("message").textContent = poll.vote(typed);</code></p>` },
    { t: 'Any case, spaces, and invalid votes', learn: 'inputs', check: ['Any case and spaces: " YES ", "No", "nO"', 'Invalid votes are not counted'],
      do: `<p>Clean the text before comparing: trim the spaces and turn it into lower case. Anything that is not then exactly <code>yes</code> or <code>no</code> is <code>Invalid Vote</code> and is not counted.</p>`,
      why: `<p>People type <code>YES</code>, <code>No</code>, <code>" yes "</code>; they all mean the same vote. <code>y</code> or <code>maybe</code> are not yes or no.</p>`,
      hint: `<p><code>const answer = String(text).trim().toLowerCase();</code></p>` },
    { t: 'Separate and private polls', learn: 'closures', check: ['Polls are separate and private'],
      do: `<p>The counters must be declared inside <code>createPoll</code>.</p>`,
      why: `<p>Each poll keeps its own votes.</p>`, hint: `<p>Move <code>let yes</code> and <code>let no</code> into the function.</p>` },
  ];

  /* ======================= new CRUD (R10 to R14) ======================= */
  G.r10 = [
    crudStart('students'),
    crudForm('/students', ['usn', 'name', 'attendance', 'cieMarks']),
    { t: 'Store students with eligible worked out', learn: 'mongo', check: ['POST stores numbers and works out eligible'],
      do: `<p>Write a helper <code>isEligible(attendance, cieMarks)</code>. In <code>POST /students</code> store the numbers as numbers and <code>eligible: isEligible(…)</code>. Write <code>GET /students</code>.</p>`,
      why: `<p>The user never types <code>eligible</code>: the server works it out before <code>insertOne</code>. Both rules must hold, so use <code>&amp;&amp;</code>.</p>`,
      hint: `<p><code>return attendance &gt;= 75 &amp;&amp; cieMarks &gt;= 20;</code></p>` },
    { t: 'The two lists', learn: 'mongo', check: ['GET /students/eligible lists only eligible', 'GET /students/not-eligible lists the others', 'Boundary: 75% and 20 marks are eligible'],
      do: `<p>Write <code>GET /students/eligible</code> and <code>GET /students/not-eligible</code>.</p>`,
      why: `<p>Because <code>eligible</code> is stored, each list is a plain <code>find</code> on it. “At least 75” includes 75.</p>`,
      hint: `<p><code>students.find({ eligible: true }, hideId)</code></p>` },
    { t: 'Update attendance or marks', learn: 'status', check: ['PUT updates attendance and eligible', 'PUT with only cieMarks keeps the attendance', 'Unknown USN answers 404'],
      do: `<p>Write <code>PUT /students/:usn</code>. <code>findOne</code> first (none → 404 <code>{"error": "Student not found"}</code>). Take each field from the JSON if it was sent, else keep the old value; <code>$set</code> both numbers and <code>eligible</code> again, then answer the updated student.</p>`,
      why: `<p>Eligibility depends on <b>both</b> fields, so you need the old value of the one that was not sent.</p>`,
      hint: `<p><code>const attendance = req.body.attendance !== undefined ? Number(req.body.attendance) : old.attendance;</code></p>` },
  ];

  G.r11 = [
    crudStart('students'),
    crudForm('/students', ['usn', 'name', 'section', 'cgpa']),
    { t: 'Store students as CSE, semester 6', learn: 'mongo', check: ['POST adds branch CSE and semester 6', 'GET /students/section/:section filters'],
      do: `<p>Write <code>POST /students</code>: cgpa as a number, plus <code>branch: "CSE"</code> and <code>semester: 6</code> from the server. Write <code>GET /students</code> and <code>GET /students/section/:section</code>.</p>`,
      why: `<p>Fields that are the same for everyone are added by the server, not typed.</p>`,
      hint: `<p><code>students.find({ section: req.params.section }, hideId)</code></p>` },
    { t: 'Update only the fields sent', learn: 'mongo', check: ['PUT changes only the fields sent', 'PUT stores a new cgpa as a number', 'PUT cannot change the USN, branch or semester'],
      do: `<p>Write <code>PUT /students/:usn</code>. Build a <code>changes</code> object with only <code>name</code>, <code>section</code> and <code>cgpa</code> (as a number), and only when they were sent. <code>$set: changes</code>, then answer the updated student.</p>`,
      why: `<p><code>$set</code> changes only the fields you give it. Never <code>$set: req.body</code>: the JSON could then change the USN or branch.</p>`,
      hint: `<p><code>if (req.body.name !== undefined) changes.name = req.body.name;</code></p>` },
    { t: 'Refuse a bad CGPA', learn: 'status', check: ['PUT with a bad CGPA answers 400'],
      do: `<p>If cgpa was sent and is not a number from 0 to 10, answer 400 <code>{"error": "Invalid CGPA"}</code> <b>before</b> updating.</p>`,
      why: `<p>Validate first, write second: a bad request must leave the record untouched, even the other fields in it.</p>`,
      hint: `<p><code>if (isNaN(cgpa) || cgpa &lt; 0 || cgpa &gt; 10) return res.status(400).json({ error: 'Invalid CGPA' });</code></p>` },
    { t: 'Delete, and 404 for unknown students', learn: 'status', check: ['DELETE removes one student', 'Unknown USN: 404 for PUT and DELETE'],
      do: `<p>Write <code>DELETE /students/:usn</code> answering <code>{"deleted": usn}</code>. For both PUT and DELETE, an unknown USN answers 404 <code>{"error": "Student not found"}</code>.</p>`,
      why: `<p><code>matchedCount</code> (update) and <code>deletedCount</code> (delete) are 0 when no document had that USN.</p>`,
      hint: `<p><code>if (result.deletedCount === 0) return res.status(404).json({ error: 'Student not found' });</code></p>` },
  ];

  G.r12 = [
    crudStart('orders'),
    crudForm('/orders', ['studentName', 'item', 'qty']),
    { t: 'Give each order a token', learn: 'mongo', check: ['POST gives tokens 1, 2, 3 and status Ordered'],
      do: `<p>In <code>POST /orders</code>, find the order with the highest token and use one more (1 for the first). Store qty as a number and <code>status: "Ordered"</code>. Write <code>GET /orders</code> sorted by token.</p>`,
      why: `<p><code>sort({ token: -1 }).limit(1)</code> gives the highest. Counting documents would repeat a token after a cancel.</p>`,
      hint: `<p><code>const last = await orders.find({}).sort({ token: -1 }).limit(1).toArray();</code></p>` },
    { t: 'Move an order on', learn: 'express', check: ['PUT next moves Ordered → Preparing → Ready → Collected', 'Collected answers 409, unknown token 404'],
      do: `<p>Write <code>PUT /orders/:token/next</code>. Turn the token into a number, <code>findOne</code> it (none → 404), refuse a Collected one with 409, otherwise <code>$set</code> the next status and answer the order.</p>`,
      why: `<p><code>req.params.token</code> is the text <code>"1"</code>, and the stored token is the number 1: they do not match until you use <code>Number()</code>.</p>`,
      hint: `<p><code>const FLOW = ['Ordered', 'Preparing', 'Ready', 'Collected']; const next = FLOW[FLOW.indexOf(order.status) + 1];</code></p>` },
    { t: 'The active list', learn: 'mongo', check: ['GET /orders/active leaves out collected orders'],
      do: `<p>Write <code>GET /orders/active</code>: every order whose status is not Collected, by token.</p>`,
      why: `<p><code>$ne</code> means “not equal”.</p>`, hint: `<p><code>orders.find({ status: { $ne: 'Collected' } }, hideId).sort({ token: 1 })</code></p>` },
    { t: 'Cancel while Ordered', learn: 'status', check: ['DELETE cancels an Ordered order', 'Cannot cancel once preparing; unknown is 404', 'Tokens never repeat after a cancel'],
      do: `<p>Write <code>DELETE /orders/:token</code>: unknown → 404; status not Ordered → 409 <code>{"error": "Cannot cancel"}</code>; otherwise delete it and answer <code>{"cancelled": token}</code> with the token as a number.</p>`,
      why: `<p>The answer depends on the current state, so read with <code>findOne</code> before you delete.</p>`,
      hint: `<p><code>if (order.status !== 'Ordered') return res.status(409).json({ error: 'Cannot cancel' });</code></p>` },
  ];

  G.r13 = [
    crudStart('items'),
    crudForm('/items', ['itemId', 'itemName', 'foundAt', 'foundBy']),
    { t: 'Store items as Unclaimed', learn: 'mongo', check: ['POST stores items as Unclaimed'],
      do: `<p>Write <code>POST /items</code> with <code>status: "Unclaimed"</code> set by the server, and <code>GET /items</code>.</p>`,
      why: `<p>Every found item starts unclaimed; the user never types the status.</p>`, hint: `<p><code>status: 'Unclaimed'</code></p>` },
    { t: 'Claim an item', learn: 'status', check: ['Claiming sets status and claimedBy', 'GET /items/unclaimed leaves out claimed items', 'Claim rules: 400, 404 and 409'],
      do: `<p>Write <code>PUT /items/:itemId/claim</code>: missing or empty <code>claimedBy</code> → 400; unknown item → 404; already Claimed → 409; otherwise <code>$set</code> status and claimedBy and answer the item. Write <code>GET /items/unclaimed</code>.</p>`,
      why: `<p>Check the request first (400), then whether the item exists (404), then its state (409). Each early <code>return</code> stops the route.</p>`,
      hint: `<p><code>const claimedBy = String(req.body.claimedBy || '').trim();</code></p>` },
    { t: 'Search by part of the name', learn: 'express', check: ['Search finds part of the name in any case', 'Search: [] for no match, 400 without a name'],
      do: `<p>Write <code>GET /items/search</code>. Read <code>req.query.name</code>; empty or missing → 400 <code>{"error": "name is required"}</code>; otherwise find items whose itemName contains it, ignoring case.</p>`,
      why: `<p>A query string (<code>?name=wallet</code>) arrives in <code>req.query</code>. <code>$regex</code> matches part of a text, and <code>$options: 'i'</code> ignores case.</p>`,
      hint: `<p><code>items.find({ itemName: { $regex: name, $options: 'i' } }, hideId)</code></p>` },
    { t: 'Clear the claimed items', learn: 'mongo', check: ['DELETE /items/claimed removes only claimed items', 'DELETE /items/claimed answers 0 when none are claimed'],
      do: `<p>Write <code>DELETE /items/claimed</code>: <code>deleteMany</code> the Claimed items and answer <code>{"deleted": N}</code>.</p>`,
      why: `<p><code>deleteMany</code> answers how many it removed in <code>deletedCount</code>, 0 when none matched.</p>`,
      hint: `<p><code>const result = await items.deleteMany({ status: 'Claimed' });</code></p>` },
  ];

  G.r14 = [
    crudStart('ideas'),
    crudForm('/ideas', ['ideaId', 'studentName', 'title', 'domain']),
    { t: 'Store ideas with 0 votes', learn: 'mongo', check: ['POST stores ideas with 0 votes', 'GET /ideas/domain/:domain filters'],
      do: `<p>Write <code>POST /ideas</code> with <code>votes: 0</code> from the server, and <code>GET /ideas/domain/:domain</code>.</p>`,
      why: `<p>A number field that starts at 0 can be increased later with <code>$inc</code>.</p>`, hint: `<p><code>votes: 0</code></p>` },
    { t: 'Vote for an idea', learn: 'status', check: ['Voting adds 1 each time', 'Voting for an unknown idea answers 404'],
      do: `<p>Write <code>POST /ideas/:ideaId/vote</code>: add 1 with <code>$inc</code>, then answer the updated idea. <code>matchedCount === 0</code> → 404 <code>{"error": "Idea not found"}</code>.</p>`,
      why: `<p><code>$inc</code> adds to the stored number in one step, so two votes at the same moment both count.</p>`,
      hint: `<p><code>ideas.updateOne({ ideaId: req.params.ideaId }, { $inc: { votes: 1 } })</code></p>` },
    { t: 'Most voted first, and the top 3', learn: 'mongo', check: ['GET /ideas lists the most voted first', 'GET /ideas/top gives the top 3', 'Top with fewer than 3 ideas'],
      do: `<p>Write <code>GET /ideas</code> sorted by votes, most first, and <code>GET /ideas/top</code> with only the first 3.</p>`,
      why: `<p><code>-1</code> sorts high to low. <code>limit(3)</code> keeps at most three, fewer if there are fewer.</p>`,
      hint: `<p><code>ideas.find({}, hideId).sort({ votes: -1 }).limit(3).toArray()</code></p>` },
    { t: 'Remove an idea', learn: 'status', check: ['DELETE removes one idea; 404 for unknown'],
      do: `<p>Write <code>DELETE /ideas/:ideaId</code> answering <code>{"deleted": ideaId}</code>, or 404 when <code>deletedCount</code> is 0.</p>`,
      why: `<p>Same pattern as every other delete: check the count it returns.</p>`,
      hint: `<p><code>if (result.deletedCount === 0) return res.status(404).json({ error: 'Idea not found' });</code></p>` },
  ];

  // ---------- attach to the questions, resolving check names to test objects ----------
  for (const q of QUESTIONS) {
    const steps = G[q.id];
    if (!steps) continue;
    q.guide = steps.map((s, i) => {
      const checks = s.check.map(name => {
        if (name === '@boot') return bootCheck;
        if (name.startsWith('@shell:')) { const [, fn, kind] = name.split(':'); return shellCheck(fn, kind); }
        const t = q.tests.find(x => x.name === name);
        if (!t) throw new Error(`guide ${q.id} step ${i + 1}: no test named "${name}"`);
        return t;
      });
      return { ...s, checks };
    });
  }
  return G;
})();
