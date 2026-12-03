# Express in one sitting

A Form + CRUD answer is one file, `server.js`, that starts a web server with **Express**. The server answers **requests**: a browser opening `/`, a form being sent, or the tests calling `GET /items`.

## The skeleton, line by line

```js
const express = require('express');          // the web framework
const { MongoClient } = require('mongodb');  // the official MongoDB driver
const path = require('path');

const app = express();
const port = Number(process.env.HOSTABLE_PORT_1) || 3000;   // the lab gives the port

app.use(express.urlencoded({ extended: false }));  // form data   -> req.body
app.use(express.json());                           // JSON data   -> req.body
app.use(express.static(path.join(__dirname, 'public')));  // GET / -> public/index.html

const client = new MongoClient(process.env.MONGODB_URI);   // the lab gives the database
const items = client.db().collection('items');             // db() with NO name

// ... your routes go here ...

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
```

- Without `express.urlencoded(...)`, a form arrives but `req.body` is `undefined`.
- Without `express.json()`, a JSON body (the tests' PUT and POST) is not read.
- `express.static` serves `public/index.html` when someone opens `/`, so you do not need a route for the form page.

## A route = method + path + function

```js
app.get('/items', async (req, res) => {
  const all = await items.find({}, { projection: { _id: 0 } }).toArray();
  res.json(all);
});
```

| Method | Used for | Example |
|---|---|---|
| `app.get` | read | `GET /items`, `GET /items/low-stock` |
| `app.post` | create (the form) | `POST /items` |
| `app.put` | change | `PUT /complaints/C1` |
| `app.delete` | remove | `DELETE /items/IT01` |

## Where the data comes in

| Request | Read it with | Always |
|---|---|---|
| `POST /items` with a form body `name=Pen&price=5` | `req.body.name`, `req.body.price` | text for a form |
| `PUT /items/IT01` (the `:itemId` part of the path) | `req.params.itemId` | text |
| `GET /employees/top?n=2` | `req.query.n` | text, or `undefined` if missing |
| `PUT ...` with JSON `{"amount": 5000}` | `req.body.amount` | keeps its JSON type |

```js
app.delete('/items/:itemId', async (req, res) => {
  await items.deleteOne({ itemId: req.params.itemId });
  res.json({ deleted: req.params.itemId });
});
```

## Answering

```js
res.json(list);                                  // 200 with JSON
res.status(201).json(item);                      // 201 Created with JSON
return res.status(404).json({ error: 'Item not found' });   // stop here
```

- **Every** route must answer exactly once. If no answer is sent, the request hangs and the test says the route *never answered*.
- `return` before an early answer, or the code below it runs too and tries to answer a second time.
- Do not `res.redirect('/')` where the brief asks for JSON: the tests get a 302 redirect, not your data.

## Routes are checked from top to bottom

Express uses the **first** route that matches. `:regId` matches any text, including the word `count`:

```js
// right order
app.get('/registrations/count', ...);     // fixed path first
app.get('/registrations/:regId', ...);    // pattern after

// wrong order: GET /registrations/count goes to /:regId with regId = "count"
```

## async and await

Every database call returns a **Promise**, so the route function is `async` and every database call has `await` in front:

```js
const all = await items.find({}).toArray();   // an array of records
const one = await items.findOne({ itemId: 'IT01' });  // a record or null
```

Forget `await` and you get a Promise instead of data: `res.json(promise)` answers `{}`.

> In Express 4, an error thrown inside an `async` route is not caught for you: Node stops the whole server. The tests then say *your server crashed*. Read the red line in the terminal; it names the file and line.

:::quiz
? The form sends `price=5`. What is `req.body.price`?
- the number `5`
+ the text `"5"`
- `undefined`
- `NaN`
> Form fields always arrive as text. Convert with `Number()` before storing.

? `GET /employees/top` is called with no `?n=`. What is `req.query.n`?
- `0`
- `""`
+ `undefined`
- `null`
> A missing query value is `undefined`. That is why the solution writes `req.query.n ? Number(req.query.n) : 3`.

? `req.body` is `undefined` when the form is sent. What is missing?
- `express.json()`
+ `app.use(express.urlencoded({ extended: false }))`
- `express.static`
- `await`
> HTML forms send urlencoded data. `express.json()` only reads JSON bodies.

? You wrote `app.get('/items/:id')` above `app.get('/items/low-stock')`. What does `GET /items/low-stock` do?
+ It runs the `/:id` route with `id = "low-stock"`
- It runs the `/low-stock` route
- Express reports an error when starting
- It runs both routes
> The first match wins. Write fixed paths before patterns.

? A route ends with `res.json(items.find({}).toArray());`. The test gets `{}`. Why?
- `res.json` cannot send arrays
+ `await` is missing, so a Promise is sent
- `find` needs a filter
- The collection is empty
> `toArray()` returns a Promise. `await` it first.
:::
