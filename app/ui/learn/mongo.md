# MongoDB with the official driver

MongoDB stores **documents** (JavaScript-like objects) in **collections** (like tables). The lab wants the official `mongodb` driver, not mongoose.

## Connect once, at the top

```js
const client = new MongoClient(process.env.MONGODB_URI);
const items = client.db().collection('items');
```

- `process.env.MONGODB_URI` is the database the lab made for you. Never write an address such as `mongodb://127.0.0.1:27017/shop` in your code.
- `client.db()` with **no name** uses the database named in that address. `client.db('shop')` opens a different, empty database. In R6 and R9, where the data is already stored, that means you see nothing.
- The driver connects by itself on the first query. You do not need `await client.connect()`, though it does no harm.

## Create: insertOne

```js
const item = { itemId: 'IT01', name: 'Pencil', price: 5, quantity: 4 };
await items.insertOne(item);
// insertOne adds item._id (an ObjectId) to YOUR object
delete item._id;                 // so you can answer it without _id
res.status(201).json(item);
```

## Read: find, findOne, countDocuments

```js
const hideId = { projection: { _id: 0 } };

const all  = await items.find({}, hideId).toArray();                     // every document
const some = await items.find({ quantity: { $lt: 10 } }, hideId).toArray(); // with a filter
const one  = await items.findOne({ itemId: 'IT01' }, hideId);            // a document, or null
const n    = await items.countDocuments({ dept: 'CSE' });                // a number
```

- `find()` gives a **cursor**. `.toArray()` turns it into an array (with `await`).
- `findOne()` gives the document itself, or `null` when nothing matches.
- The tests compare your JSON with the brief, so hide `_id` with the projection `{ _id: 0 }`.

## Filters

| You want | Filter |
|---|---|
| equal | `{ status: 'Pending' }` |
| less than 10 | `{ quantity: { $lt: 10 } }` |
| 10 or less | `{ quantity: { $lte: 10 } }` |
| more than / at least | `{ salary: { $gt: 50000 } }`, `{ salary: { $gte: 50000 } }` |
| not equal | `{ status: { $ne: 'Resolved' } }` |
| one of several | `{ status: { $in: ['Pending', 'In Progress'] } }` |
| between (both included) | `{ marks: { $gte: 40, $lte: 60 } }` |
| text anywhere, any capitals | `{ title: { $regex: 'dark', $options: 'i' } }` |
| two conditions | `{ dept: 'CSE', salary: { $gt: 80000 } }` |

Read the brief's words carefully: "less than 10" is `$lt`, "10 or fewer" is `$lte`. The hidden tests try exactly 10.

## Sort and limit

```js
await employees.find({}, hideId).sort({ salary: -1 }).limit(3).toArray();
//                                  -1 = highest first, 1 = lowest first
await movies.find({}, hideId).sort({ year: -1, title: 1 }).toArray();
//                                  newest first; same year -> title A to Z
```

`limit()` needs a **number**: `limit(Number(req.query.n))`, not `limit(req.query.n)`.

## Update: updateOne, updateMany

```js
const r = await complaints.updateOne(
  { complaintId: 'C1' },                 // which document
  { $set: { status: 'Resolved' } }       // what to change
);
r.matchedCount    // 0 means no document had that id  -> answer 404
r.modifiedCount   // how many were actually changed

await employees.updateMany({ dept: 'ECE' }, { $inc: { salary: 5000 } });  // add to a number
await movies.updateOne({ movieId: 'M2' }, { $push: { ratings: 4 } });     // add to an array
```

The second argument needs an operator (`$set`, `$inc`, `$push`). Writing `{ status: 'Resolved' }` alone throws *Update document requires atomic operators*.

## Delete: deleteOne

```js
const r = await items.deleteOne({ itemId: req.params.itemId });
r.deletedCount    // 0 means nothing was deleted -> answer 404 if the brief asks
```

## Adding things up

Either loop over the array:

```js
const served = await orders.find({ status: 'Served' }).toArray();
let revenue = 0;
for (const o of served) revenue += o.amount;
```

or ask MongoDB to do it:

```js
const [row] = await orders.aggregate([
  { $match: { status: 'Served' } },
  { $group: { _id: null, revenue: { $sum: '$amount' } } }
]).toArray();
const revenue = row ? row.revenue : 0;    // no documents -> no row
```

:::quiz
? Which line finds items whose quantity is **less than** 10?
+ `items.find({ quantity: { $lt: 10 } })`
- `items.find({ quantity: { $lte: 10 } })`
- `items.find({ quantity: < 10 })`
- `items.find({ $lt: { quantity: 10 } })`
> `$lte` would also include exactly 10, which the hidden test rejects.

? R6 shows no employees although the lab stored 6. Which line is the cause?
- `client.db().collection('employees')`
+ `client.db('payroll').collection('employees')`
- `new MongoClient(process.env.MONGODB_URI)`
- `find({}, { projection: { _id: 0 } })`
> A named database is a different, empty database. Use `client.db()`.

? `updateOne(...)` returns `matchedCount: 0`. What does that mean?
- The update worked
+ No document matched the filter, so the id does not exist
- The new value was the same as the old one
- MongoDB is not running
> `matchedCount` 0 is how you know to answer 404.

? `items.findOne({ itemId: 'X9' })` when there is no X9 gives…
- `[]`
- `undefined`
+ `null`
- an error
> `findOne` gives `null`. `find(...).toArray()` would give `[]`.

? Add 5000 to every salary in ECE. Which update?
- `{ salary: salary + 5000 }`
- `{ $set: { salary: 5000 } }`
+ `{ $inc: { salary: 5000 } }`
- `{ $push: { salary: 5000 } }`
> `$inc` adds to the current number. `$set` would replace it with 5000.
:::
