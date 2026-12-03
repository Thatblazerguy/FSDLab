# Cheat sheet

Everything you need on one page. Each block has its full lesson in the Learn list.

## Closure script.js

```js
function createThing(setting) {          // name from the brief, top level
  let state = 0;                         // private
  const list = ["…"];                    // private

  function read(text) {                  // one input check, shared
    const n = Number(text);
    if (String(text).trim() === "" || isNaN(n)) return null;
    return n;
  }

  return function (text) {               // or: return { method1() {…}, method2() {…} }
    const n = read(text);
    if (n === null) return "Bad Number";
    return "…";                          // RETURN the message
  };
}

const thing = createThing(20);           // ONE instance for the page

document.getElementById("btn").addEventListener("click", function () {
  const typed = document.getElementById("inputId").value;   // inputs: .value
  document.getElementById("outId").textContent = thing(typed); // p/span/div: .textContent
});
```

## Numbers from text

| Expression | Result |
|---|---|
| `Number("")`, `Number("  ")` | `0` (check for empty yourself) |
| `Number("abc")`, `Number("12px")` | `NaN` |
| `isNaN(Number("abc"))` | `true` |
| `Math.trunc(6.9)` / `Math.trunc(-2.5)` | `6` / `-2` |
| `(39.992).toFixed(2)` | `"39.99"` (text) |
| `Number.isInteger(2.5)` | `false` |
| `String(7).padStart(3, "0")` | `"007"` |
| `Math.round(4.333 * 10) / 10` | `4.3` |

## Express server.js

```js
const express = require('express');
const { MongoClient } = require('mongodb');
const path = require('path');

const app = express();
const port = Number(process.env.HOSTABLE_PORT_1) || 3000;

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const client = new MongoClient(process.env.MONGODB_URI);
const things = client.db().collection('things');
const hideId = { projection: { _id: 0 } };

app.post('/things', async (req, res) => {
  const t = { thingId: req.body.thingId, qty: Number(req.body.qty) };
  await things.insertOne(t);
  delete t._id;
  res.status(201).json(t);
});

app.get('/things', async (req, res) => {
  const filter = req.query.type ? { type: req.query.type } : {};
  res.json(await things.find(filter, hideId).toArray());
});

app.get('/things/low', async (req, res) => {           // fixed paths BEFORE /:thingId
  res.json(await things.find({ qty: { $lt: 10 } }, hideId).toArray());
});

app.put('/things/:thingId', async (req, res) => {
  const qty = Number(req.body.qty);
  if (isNaN(qty) || qty < 0) return res.status(400).json({ error: 'Invalid qty' });
  const r = await things.updateOne({ thingId: req.params.thingId }, { $set: { qty: qty } });
  if (r.matchedCount === 0) return res.status(404).json({ error: 'Thing not found' });
  res.json(await things.findOne({ thingId: req.params.thingId }, hideId));
});

app.delete('/things/:thingId', async (req, res) => {
  const r = await things.deleteOne({ thingId: req.params.thingId });
  if (r.deletedCount === 0) return res.status(404).json({ error: 'Thing not found' });
  res.json({ deleted: req.params.thingId });
});

app.listen(port, () => console.log('Server listening on port ' + port));
```

## public/index.html

```html
<form method="post" action="/things">
  Thing ID: <input name="thingId"><br><br>
  Quantity: <input name="qty" type="number"><br><br>
  <button type="submit">Save</button>
</form>
```

## MongoDB in one table

| Task | Code |
|---|---|
| all | `await c.find({}, hideId).toArray()` |
| filter | `{ qty: { $lt: 10 } }`, `$lte`, `$gt`, `$gte`, `$ne`, `$in: [...]` |
| text search | `{ title: { $regex: q, $options: 'i' } }` |
| one | `await c.findOne({ id: x }, hideId)` (null if none) |
| count | `await c.countDocuments({ dept: 'CSE' })` |
| sort, top n | `.sort({ salary: -1 }).limit(n)` |
| change | `updateOne(filter, { $set: {...} })`, `$inc`, `$push` |
| change many | `updateMany(filter, { $inc: { salary: 5000 } })` → `modifiedCount` |
| exists? | `matchedCount === 0` / `deletedCount === 0` → 404 |

## setup.sh and start.sh (CRUD)

```
# setup.sh
npm install

# start.sh
exec node server.js
```

## Status codes

`200` normal · `201` created · `400` bad input · `404` unknown ID · `409` duplicate or wrong state. Always `return res.status(…).json({ error: '…' })`, with the error text copied from the brief.
