# Status codes and checks

Most hidden tests in the CRUD questions send something **wrong** on purpose (an unknown ID, a bad amount, a duplicate) and check two things: the **status code** and the exact **error JSON**.

## The codes the lab uses

| Code | Name | When |
|---|---|---|
| 200 | OK | the normal answer (`res.json(...)` sends it for you) |
| 201 | Created | a new record was stored (`res.status(201).json(...)`) |
| 400 | Bad Request | the input breaks a rule: a bad status, a negative amount, 6 tickets |
| 404 | Not Found | the ID in the path does not exist |
| 409 | Conflict | the request clashes with what is stored: a duplicate ID, already served |
| 500 | Server Error | your code threw. You never send this on purpose |

## The shape of a route with checks

```js
app.put('/complaints/:complaintId', async (req, res) => {
  // 1. check the input first: no database work if it is bad
  const status = req.body.status;
  if (status !== 'In Progress' && status !== 'Resolved') {
    return res.status(400).json({ error: 'Invalid status' });
  }

  // 2. do the work, and find out whether the record exists
  const result = await complaints.updateOne(
    { complaintId: req.params.complaintId },
    { $set: { status: status } }
  );
  if (result.matchedCount === 0) {
    return res.status(404).json({ error: 'Complaint not found' });
  }

  // 3. the normal answer
  res.json(await complaints.findOne({ complaintId: req.params.complaintId }, { projection: { _id: 0 } }));
});
```

Three habits make this right every time:

- **`return res.status(...)`** stops the route. Without `return`, the code goes on and answers again, and Node prints *Cannot set headers after they are sent*.
- **Check before you change.** "Change nothing" in a brief means the 400 check must come before `updateOne`.
- **Copy the error text from the brief.** `{"error": "Invalid amount"}` and `{"error": "Invalid Amount"}` are different answers.

## Which check comes first?

When an input is bad **and** the ID is unknown, the brief usually does not say. A good default: check the input first (400), then whether the record exists (404), then the state (409). Use `findOne` first when the answer depends on what is stored:

```js
const order = await orders.findOne({ orderId: req.params.orderId });
if (!order) return res.status(404).json({ error: 'Order not found' });
if (order.status === 'Served') return res.status(409).json({ error: 'Already served' });
```

## Checking a number from JSON or a form

```js
const amount = Number(req.body.amount);
if (isNaN(amount) || amount <= 0) {
  return res.status(400).json({ error: 'Invalid amount' });
}

const tickets = Number(req.body.tickets);
if (!Number.isInteger(tickets) || tickets < 1 || tickets > 4) {
  return res.status(400).json({ error: 'Invalid tickets' });
}
```

The tests try `0`, a negative number, a decimal, `"abc"` and a missing value. `Number(undefined)` is `NaN`, so a missing value is caught too.

:::quiz
? `PUT /complaints/C99` where C99 does not exist. Which answer?
- `200` with `null`
- `400` `{"error":"Invalid status"}`
+ `404` `{"error":"Complaint not found"}`
- `500`
> A path ID that does not exist is a 404.

? A registration with a regId that is already stored. Which code does R7 ask for?
- 400
- 404
+ 409
- 201
> A clash with stored data is a 409 Conflict.

? Your 400 check runs, but the record is still changed. Why?
+ The check comes after `updateOne`
- `res.status(400)` was used instead of `res.sendStatus(400)`
- The error text is wrong
- The route is not async
> Check the input before touching the database.

? Node prints *Cannot set headers after they are sent to the client*. What is the usual cause?
- A missing `await`
+ A missing `return` before an early `res.status(...).json(...)`
- `res.json` used twice in different routes
- A wrong status code
> Without `return`, the route keeps going and answers a second time.
:::
