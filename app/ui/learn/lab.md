# How the lab runs your work

Knowing exactly what the lab does with your folder saves you from losing marks on work that was right.

## The steps, every time

1. **`sh setup.sh`** runs once, from your folder. Anything that must be ready before the server starts goes here.
2. **`sh start.sh`** starts your work, before each check. `HOSTABLE_PORT_1` holds the port, and `MONGODB_URI` the database.
3. The checks send requests (or, for closures, load the page and click), and compare what comes back.
4. The lab stops `start.sh` after the checks.

## For Form + CRUD: setup.sh must install the packages

`package.json` is given and lists `express` and `mongodb`, but `setup.sh` starts **empty**. If you do not add the install, `server.js` stops with *Cannot find module 'express'*.

```
# setup.sh
npm install
```

```
# start.sh (given)
exec node server.js
```

Keep the server running in the foreground in `start.sh`. Do not add `&`, and do not build anything there.

## For closures

`start.sh` serves the folder with `python3 -m http.server` on `HOSTABLE_PORT_1`. `setup.sh` can stay without commands. You only write `script.js`.

## The database is fresh every time

Each test starts your server with a **new, empty** database (R6 and R9 start with their stored records). So:

- Your routes must work on an empty collection: answer `[]`, a count of 0, a revenue of 0.
- Data you typed in while practising never helps or hurts a test.
- Use `client.db()` with no name, so you use the database each test makes.

## Errors you will meet, and what they mean

| You see | Meaning | Fix |
|---|---|---|
| `Cannot find module 'express'` | packages not installed | `npm install` in setup.sh, then run setup.sh |
| `EADDRINUSE` | something already uses the port | kill the other terminal running your server |
| `MongoServerSelectionError` / `ECONNREFUSED 127.0.0.1:27017` | a database address written in the code | use `process.env.MONGODB_URI` |
| the route *never answered* | no `res.json(...)` on some path through the route | answer on every path |
| `Cannot set headers after they are sent` | answered twice | `return` before early answers |
| *script.js stopped with an error* | a JavaScript error while the page loaded | read the line it names; often a wrong id |

## A plan for the test itself

1. Read the whole brief once. Underline every name, path, message and number.
2. Write the skeleton first: the closure with its name, or the server with all the `app.use` lines, the connection and `listen`.
3. Do the happy path for each rule, and run the visible tests.
4. Go rule by rule and add the edge cases: empty, zero, negative, not a number, the exact limit, an unknown ID, a duplicate.
5. Copy messages and error JSON from the brief, never retype them from memory.
6. For CRUD: check `setup.sh` has `npm install`, and run `sh setup.sh && sh start.sh` once yourself.
7. Submit. Read every failure, fix one thing at a time, submit again.

:::quiz
? The tests say *Cannot find module 'express'*, but your code is right. What is missing?
- `require('express')` at the top
+ `npm install` in setup.sh
- `express.json()`
- `exec node server.js` in start.sh
> The lab runs setup.sh before your work; it must install the packages.

? Your GET /items worked while you practised but the test says the list is empty. Likely cause?
- The test database is broken
+ The test runs against a fresh empty database and adds its own items; your list route or your POST has a bug
- You must insert sample data in setup.sh
- `toArray()` only works once
> Each test starts empty. Your own practice data is never there.

? Which line belongs in start.sh for CRUD?
+ `exec node server.js`
- `node server.js &`
- `npm install && node server.js`
- `npm start &`
> start.sh keeps the server running in the foreground. Installing belongs in setup.sh.
:::
