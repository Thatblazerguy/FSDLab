# Syntax reference

Every piece of syntax the lab needs, in one place, from plain JavaScript to Express and MongoDB. The JavaScript blocks run: edit them and click **Run** (or ⌘↵).

## 1. Variables and types

```js run
const name = "Asha";        // cannot be given a new value later
let count = 0;              // can change: count = count + 1
// var is old style: avoid it

console.log(typeof "hi", typeof 42, typeof 4.5, typeof true);   // string number number boolean
console.log(typeof undefined, typeof null, typeof [], typeof {}); // undefined object object object
console.log(typeof function () {});                              // function
```

Use `const` by default, and `let` when the value must change (a counter, a total).

## 2. Operators

```js run
console.log(7 + 2, 7 - 2, 7 * 2, 7 / 2, 7 % 2, 2 ** 3);   // 9 5 14 3.5 1 8
let n = 5;
n += 3; n -= 1; n *= 2; n++; n--;
console.log(n);                                          // 14

console.log(5 === 5, 5 === "5", 5 !== 6);   // true false true   ALWAYS use === and !==
console.log(5 == "5");                      // true  (== converts types: avoid it)
console.log(3 < 5, 3 <= 3, 4 > 9, 4 >= 4);

console.log(true && false, true || false, !true);  // false true false
```

## 3. Strings

```js run
const s = "  Full Stack  ";
console.log(s.trim());                 // "Full Stack"
console.log(s.trim().length);          // 10
console.log("cse".toUpperCase(), "CSE".toLowerCase());
console.log("Dark Waters".includes("Dark"), "abc".startsWith("a"));
console.log("a,b,c".split(","));       // ["a","b","c"]
console.log("Hello".slice(1, 3));      // "el"
console.log(String(7).padStart(3, "0"));  // "007"

const usn = "1MS23CS001", total = 85;
console.log("USN: " + usn + ", Total: " + total);   // joining with +
console.log(`USN: ${usn}, Total: ${total}`);        // template literal: same result
```

## 4. Numbers and conversion

```js run
console.log(Number("42"), Number(""), Number("abc"));   // 42 0 NaN
console.log(parseInt("12px"), parseFloat("6.9"));       // 12 6.9
console.log(isNaN(Number("abc")));                      // true
console.log(Number.isInteger(4), Number.isInteger(2.5)); // true false
console.log(Math.trunc(6.9), Math.floor(-2.5), Math.ceil(2.1), Math.round(2.5)); // 6 -3 3 3
console.log(Math.max(3, 9, 1), Math.min(3, 9, 1), Math.abs(-4));
console.log((39.992).toFixed(2));                       // "39.99" (text)
console.log(Math.round(4.333 * 10) / 10);               // 4.3 (a number)
console.log(String(85), (85).toString());               // number to text
```

## 5. if, else, switch, ternary

```js run
const marks = 72;
if (marks >= 90) {
  console.log("A");
} else if (marks >= 60) {
  console.log("B");
} else {
  console.log("C");
}

// one-line answer with the ternary operator: condition ? ifTrue : ifFalse
const result = marks >= 40 ? "Pass" : "Fail";
console.log(result);

const day = 3;
switch (day) {
  case 1: console.log("Monday"); break;
  case 3: console.log("Wednesday"); break;
  default: console.log("Other");
}
```

A function can **return early** instead of nesting `else`:

```js run
function check(text) {
  if (text.trim() === "") return "Empty";
  if (isNaN(Number(text))) return "Not a number";
  return "OK";
}
console.log(check(""), check("abc"), check("5"));
```

## 6. Loops

```js run
for (let i = 1; i <= 3; i++) console.log("i =", i);

const items = ["Pen", "Book", "Ink"];
for (const item of items) console.log(item);          // values of an array

const prices = { Pen: 10, Book: 120 };
for (const key in prices) console.log(key, prices[key]); // keys of an object

let n = 3;
while (n > 0) { console.log("n =", n); n--; }
```

`break` leaves a loop; `continue` skips to the next turn.

## 7. Functions: every form

```js run
function add(a, b) { return a + b; }            // declaration
const sub = function (a, b) { return a - b; };  // function expression
const mul = (a, b) => a * b;                    // arrow, one expression: returns it
const square = x => x * x;                      // one parameter: no brackets needed
const greet = (name = "Student") => {           // default value, body in { }
  return "Hello, " + name;                      // a { } body needs return
};
console.log(add(2, 3), sub(5, 1), mul(3, 4), square(5), greet(), greet("Asha"));

function noReturn() { const x = 1; }
console.log(noReturn());                        // undefined: no return
```

## 8. Closures (the shape the lab asks for)

```js run
function makeCounter(start) {
  let count = start;                    // private
  return function () {                  // the closure
    count++;
    return count;
  };
}
const next = makeCounter(10);
console.log(next(), next());            // 11 12

function createAccount(opening) {       // object of methods
  let balance = opening;
  return {
    deposit(amount) { balance += amount; return "OK"; },
    getBalance() { return balance; }
  };
}
const acc = createAccount(100);
acc.deposit(50);
console.log(acc.getBalance(), acc.balance);   // 150 undefined
```

## 9. Arrays

```js run
const a = [5, 2, 9];
console.log(a[0], a.length, a[a.length - 1]);   // 5 3 9
a.push(4);                 // add at the end
a.pop();                   // remove from the end
a.unshift(1);              // add at the start
console.log(a, a.includes(9), a.indexOf(9));    // [1,5,2,9] true 3

console.log(a.map(x => x * 2));                 // [2,10,4,18]  change each
console.log(a.filter(x => x > 2));              // [5,9]        keep some
console.log(a.find(x => x > 4));                // 5            first match (or undefined)
console.log(a.some(x => x > 8), a.every(x => x > 0));  // true true
console.log(a.reduce((sum, x) => sum + x, 0));  // 17           add up
console.log([3, 1, 2].sort((x, y) => x - y));   // [1,2,3] numbers need (x, y) => x - y
console.log(["b", "a"].sort(), [1, 2, 3].join(" - "), [1, 2, 3, 4].slice(1, 3));
```

## 10. Objects

```js run
const item = { itemId: "IT01", name: "Pen", price: 5 };
console.log(item.name, item["price"]);   // two ways to read
item.quantity = 4;                       // add or change a property
delete item.price;                       // remove one
console.log(item, "name" in item);
console.log(Object.keys(item), Object.values(item));

const { itemId, name } = item;           // destructuring: take properties out
console.log(itemId, name);

const copy = { ...item, quantity: 10 };  // spread: copy and change
console.log(copy);

const id = "IT02", qty = 3;
console.log({ id, qty });                // shorthand: same as { id: id, qty: qty }
```

## 11. Map (a private list of named things)

```js run
const cart = new Map();
cart.set("Pen", { price: 10, qty: 2 });
cart.set("Ink", { price: 25, qty: 1 });
console.log(cart.has("Pen"), cart.get("Pen").qty, cart.size);   // true 2 2
cart.get("Pen").qty += 3;
cart.delete("Ink");
for (const [name, line] of cart) console.log(name, line.price * line.qty);   // Pen 50
```

## 12. JSON

```js run
const obj = { status: "Resolved", count: 2 };
const text = JSON.stringify(obj);        // object -> text
console.log(text, typeof text);
console.log(JSON.parse(text).count);     // text -> object
```

JSON keys and text values always use double quotes: `{"amount": 5000}`.

## 13. Errors

```js run
try {
  JSON.parse("not json");
} catch (err) {
  console.log("Caught:", err.name);
}
```

## 14. Promises, async and await

```js run
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function main() {
  console.log("before");
  await wait(100);               // pause here until the Promise finishes
  console.log("after 100 ms");
  return "done";
}
main().then(v => console.log(v));
```

Every MongoDB call returns a Promise, so in a route: `async (req, res) => { const x = await ...; }`.

## 15. The page (DOM)

```js
const box = document.getElementById("amount");      // find by id
const first = document.querySelector(".price");     // find by CSS selector

const typed = box.value;                             // read an <input>
box.value = "";                                      // write an <input>
document.getElementById("result").textContent = "OK";   // write a <p>, <span>, <div>

document.getElementById("addBtn").addEventListener("click", function () {
  // runs on every click
});

const li = document.createElement("li");             // make a new element
li.textContent = "CSE-001";
document.getElementById("ids").appendChild(li);       // add it to the page
```

## 16. HTML you will write

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Complaint Desk</title>
</head>
<body>
  <h1>Complaint Desk</h1>
  <form method="post" action="/complaints">
    Complaint ID: <input name="complaintId"><br><br>
    Issue: <textarea name="issue"></textarea><br><br>
    Priority:
    <select name="priority">
      <option value="Low">Low</option>
      <option value="High">High</option>
    </select><br><br>
    Count: <input name="count" type="number"><br><br>
    <button type="submit">Save</button>
  </form>
</body>
</html>
```

## 17. Node.js basics

```js
const express = require('express');          // load a package (CommonJS)
const { MongoClient } = require('mongodb');  // take one thing out of a package
const path = require('path');                // built into Node

process.env.HOSTABLE_PORT_1                  // an environment variable (text, or undefined)
path.join(__dirname, 'public')               // the public folder next to server.js
console.log('Server listening on port ' + port);   // shows in the terminal
```

## 18. Express

```js
const app = express();
app.use(express.urlencoded({ extended: false }));          // forms -> req.body
app.use(express.json());                                   // JSON  -> req.body
app.use(express.static(path.join(__dirname, 'public')));   // serves public/index.html at /

app.get('/items', async (req, res) => { ... });            // read
app.post('/items', async (req, res) => { ... });           // create
app.put('/items/:itemId', async (req, res) => { ... });    // change
app.delete('/items/:itemId', async (req, res) => { ... }); // remove

req.body.name          // form or JSON field
req.params.itemId      // :itemId in the path
req.query.n            // ?n=3 in the URL

res.json(data);                                   // 200 + JSON
res.status(201).json(item);                       // another code + JSON
return res.status(404).json({ error: 'Item not found' });   // answer and stop
res.send('text');                                 // plain text or HTML

app.listen(port, () => console.log('Listening on ' + port));
```

## 19. MongoDB driver

```js
const client = new MongoClient(process.env.MONGODB_URI);
const items = client.db().collection('items');
const hideId = { projection: { _id: 0 } };

await items.insertOne(doc);                                   // create one
await items.insertMany([doc1, doc2]);                         // create several
await items.find({}, hideId).toArray();                       // all, as an array
await items.find({ qty: { $lt: 10 } }, hideId).toArray();     // with a filter
await items.findOne({ itemId: 'IT01' }, hideId);              // one, or null
await items.countDocuments({ dept: 'CSE' });                  // a number
await items.find({}, hideId).sort({ salary: -1 }).limit(3).toArray();
await items.distinct('dept');                                 // ["CSE","ECE",…]

await items.updateOne({ itemId: 'IT01' }, { $set: { qty: 5 } });      // .matchedCount
await items.updateMany({ dept: 'ECE' }, { $inc: { salary: 5000 } });  // .modifiedCount
await items.updateOne({ movieId: 'M1' }, { $push: { ratings: 4 } });
await items.deleteOne({ itemId: 'IT01' });                            // .deletedCount
await items.deleteMany({ status: 'Resolved' });

await items.aggregate([
  { $match: { status: 'Served' } },
  { $group: { _id: null, total: { $sum: '$amount' } } }
]).toArray();
```

| Filter operator | Means |
|---|---|
| `{ a: 5 }` | equal to 5 |
| `$lt` / `$lte` | less than / less than or equal |
| `$gt` / `$gte` | more than / more than or equal |
| `$ne` | not equal |
| `$in: [..]` / `$nin: [..]` | one of / none of |
| `$regex: 'x', $options: 'i'` | contains x, any capitals |
| `$and: [..]` / `$or: [..]` | all of / any of several conditions |

| Update operator | Means |
|---|---|
| `$set: { a: 1 }` | set a field |
| `$inc: { a: 5 }` | add to a number (negative to subtract) |
| `$push: { list: x }` | add to an array |
| `$unset: { a: "" }` | remove a field |

## 20. Terminal commands

```
ls                          # list the files here
cd "R1 - Inventory Low Stock Tracker"   # go into a folder (quotes for spaces)
cd ..                       # go up one folder
cat server.js               # print a file
sh setup.sh                 # run setup (npm install for CRUD)
sh start.sh                 # start your work; Ctrl+C stops it
./test                      # run the practice tests for this exercise
npm install                 # install what package.json lists
node server.js              # run a Node file
echo $HOSTABLE_PORT_1       # print an environment variable

curl http://localhost:8001/items
curl -X POST -d "itemId=IT01&name=Pen&price=5&quantity=4" http://localhost:8001/items
curl -X PUT -H "Content-Type: application/json" -d '{"status":"Resolved"}' http://localhost:8001/complaints/C1
curl -X DELETE http://localhost:8001/items/IT01
```

:::quiz
? Which line declares a value that can change later?
- `const total = 0;`
+ `let total = 0;`
- `total := 0;`
- `define total = 0;`
> `const` cannot be given a new value. `let` can.

? What does `[5, 2, 9].filter(x => x > 2)` give?
- `[2]`
+ `[5, 9]`
- `5`
- `true`
> `filter` keeps the elements for which the function returns true.

? `const f = x => { x * 2 };` What is `f(3)`?
- `6`
+ `undefined`
- `"6"`
- an error
> An arrow with `{ }` needs `return`. Without braces, `x => x * 2` returns 6.

? Which comparison should you use in the lab?
+ `a === b`
- `a == b`
- `a = b`
- `a => b`
> `===` compares without converting types. `=` assigns, and `=>` makes a function.

? A template literal (text between backticks) holds `Total: ${40 + 45}`. What does it give?
- `"Total: 40 + 45"`
+ `"Total: 85"`
- `"Total: ${40 + 45}"`
- `"Total: 4045"`
> In a template literal, `${ }` runs the expression inside.
:::
