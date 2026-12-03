# HTML forms to your server

You write `public/index.html` with a form. The tests open `/`, find the `<form>`, and check three things: the **method**, the **action**, and one field for each **name** in the brief.

## The form

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Inventory Low Stock Tracker</title>
</head>
<body>
  <h1>Inventory Low Stock Tracker</h1>
  <form method="post" action="/items">
    Item ID: <input name="itemId"><br><br>
    Name: <input name="name"><br><br>
    Price: <input name="price" type="number"><br><br>
    Quantity: <input name="quantity" type="number"><br><br>
    <button type="submit">Save</button>
  </form>
</body>
</html>
```

| Part | What it does | Common mistake |
|---|---|---|
| `method="post"` | sends the fields in the request body | leaving it out sends a GET |
| `action="/items"` | the route that receives it | a different path than the brief |
| `name="itemId"` | becomes `req.body.itemId` | using only `id="itemId"`: an `id` is never sent |

The **name** attribute is what matters. `id` is for the page's own JavaScript; the browser sends a field only when it has a `name`.

## What arrives

When you click Save with Pencil, 5 and 4 typed, the browser sends:

```
POST /items
Content-Type: application/x-www-form-urlencoded

itemId=IT01&name=Pencil&price=5&quantity=4
```

`express.urlencoded()` turns that into:

```js
req.body = { itemId: 'IT01', name: 'Pencil', price: '5', quantity: '4' }
```

All values are **text**, even from `type="number"`. Convert them before storing:

```js
const item = {
  itemId: req.body.itemId,
  name: req.body.name,
  price: Number(req.body.price),
  quantity: Number(req.body.quantity)
};
```

If the numbers are stored as text, `{ quantity: { $lt: 10 } }` finds nothing (text is never less than a number in MongoDB) and sorting by salary goes wrong.

## Try your server from the terminal

The **Terminal** tab runs a real shell. Start your work with `sh setup.sh && sh start.sh` (the ▷ button), open a **second** terminal (+), then:

```
curl -X POST -d "itemId=IT01&name=Pencil&price=5&quantity=4" http://localhost:8001/items
curl http://localhost:8001/items
curl http://localhost:8001/items/low-stock
curl -X DELETE http://localhost:8001/items/IT01
curl -X PUT -H "Content-Type: application/json" -d '{"status":"Resolved"}' http://localhost:8001/complaints/C1
```

`-d "a=1&b=2"` sends form data like the browser does; `-H "Content-Type: application/json" -d '{...}'` sends JSON like the tests' PUT.

:::quiz
? Which field is sent to the server when the form is submitted?
- `<input id="price">`
+ `<input name="price">`
- `<input class="price">`
- `<label for="price">Price</label>`
> Only fields with a `name` are sent, and the name becomes the key in `req.body`.

? The form has `<input name="quantity" type="number">` and the user types 4. What is `req.body.quantity`?
- `4`
+ `"4"`
- `4.0`
- `undefined`
> The browser sends text. `type="number"` only changes the input box on the page.

? The tests say *the form's method should be "post"*. What did you probably write?
+ `<form action="/items">` with no method
- `<form method="POST" action="/items">`
- `<form method="post" action="items">`
- `<button type="submit">`
> Without a method, a form sends GET. The method is not case-sensitive, and `items` without the slash is accepted.

? Quantities were stored as `"4"`, `"25"`. What does `find({ quantity: { $lt: 10 } })` return?
- Only the 4
- Both
+ Neither
- An error
> MongoDB compares numbers with numbers. Text values do not match a number comparison.
:::
