# The page: elements and clicks

In a closure question the page `index.html` is **given and read-only**. It loads your `script.js` at the end of `<body>`. Your script has three jobs: find the elements, react to a click, and write the answer.

## 1. Find an element by its id

```html
<input type="text" id="dayNumber">
<button type="button" id="convertBtn">Convert</button>
<input type="text" id="dayName" readonly>
```

```js
const box = document.getElementById("dayNumber");
```

The id must match **exactly**, including capitals. `getElementById("daynumber")` gives `null`, and the next line fails with *Cannot read properties of null*.

## 2. React to a click

```js
document.getElementById("convertBtn").addEventListener("click", function () {
  // runs every time the button is clicked
});
```

Read the input **inside** the click function. If you read it outside, you read it once, when the page loads, while the box is still empty.

## 3. Read and write: value or textContent?

This is the most common closure mistake.

| Element | Read or write it with |
|---|---|
| `<input>`, `<textarea>`, `<select>` | `.value` |
| `<p>`, `<span>`, `<div>`, `<h1>`, `<td>` | `.textContent` |

```js
const typed = document.getElementById("dayNumber").value;          // an <input>
document.getElementById("dayName").value = "Monday";               // an <input> (readonly is fine)
document.getElementById("status").textContent = "Sold Out";        // a <p>
```

Writing `.textContent` on an `<input>` shows nothing, and writing `.value` on a `<p>` shows nothing. Both fail silently, so **look at the tag in index.html** before you write the line.

## The whole shape of a closure script

```js
// 1. the closure, at the top level of script.js
function createDayConverter() {
  const days = ["Monday", "Tuesday", /* … */];
  return function (text) { /* … return the answer … */ };
}

// 2. make ONE converter for the page, outside the click function
const convert = createDayConverter();

// 3. on each click: read, work it out, write
document.getElementById("convertBtn").addEventListener("click", function () {
  const typed = document.getElementById("dayNumber").value;
  document.getElementById("dayName").value = convert(typed);
});
```

## Why the function must be at the top level

The tests call your function directly, for example `createDayConverter()("3")`. They can only find it if it is written at the top level of `script.js`, not inside the click function and not inside `DOMContentLoaded`. Because the page loads `script.js` at the end of `<body>`, the elements already exist, so you do not need `DOMContentLoaded` at all.

## Make one counter, not one per click

```js
// wrong: a new counter on every click, so it always says 1
button.addEventListener("click", function () {
  status.textContent = ticketCounter()();
});

// right: one counter, made once
const book = ticketCounter();
button.addEventListener("click", function () {
  status.textContent = book();
});
```

:::quiz
? The answer goes into `<span id="monthName">`. Which line is right?
- `document.getElementById("monthName").value = name;`
+ `document.getElementById("monthName").textContent = name;`
- `document.getElementById("monthName") = name;`
- `monthName.innerValue = name;`
> A `<span>` shows its text content. `.value` is for inputs.

? Where should you read `document.getElementById("amount").value`?
- Once, at the top of script.js
+ Inside the click function
- Inside `createAccount`
- In index.html
> Read it when the button is clicked, so you get what the user typed by then.

? The tests say *createDayConverter was not found*, but your code works on the page. The likely cause?
- A typo in index.html
+ The function is written inside the click function or inside `DOMContentLoaded`
- `textContent` instead of `value`
- The function returns a function
> The tests call it directly, so it must be at the top level of script.js.

? A ticket counter always shows "Total tickets: 1". What is wrong?
- `tickets` is declared with `let`
+ A new counter is made on every click
- The button has the wrong id
- The function uses `return`
> Make the counter once, outside the click function, and call that one each time.
:::
