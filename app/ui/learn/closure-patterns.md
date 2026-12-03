# The closure patterns of the lab

Every closure question in this app is one of four shapes. Learn the shapes and a new question becomes "which shape is this, and what are the rules?"

## Pattern 1: the converter (keeps a fixed list)

*Used by C1 Day Number, C2 Month Number.*

```js run
function createDayConverter() {
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  return function (text) {
    const n = Number(text);
    if (String(text).trim() === "" || isNaN(n)) return "Bad Number";
    if (n < 1 || n > 7) return "Bad Number";
    return days[Math.trunc(n) - 1];      // arrays start at 0
  };
}
const convert = createDayConverter();
console.log(convert("4"), convert("6.9"), convert("8"), convert(""));
```

The list lives **inside** the outer function. Check the bad cases first and return early, then do the real work.

## Pattern 2: the counter (state that changes)

*Used by C3 Ticket Booking, C7 PIN Lock, C9 Roll Number Generator.*

```js run
function ticketCounter() {
  let tickets = 0;
  return function bookTicket() {
    if (tickets === 5) return "Sold Out";   // check the limit BEFORE changing
    tickets++;
    return "Ticket booked. Total tickets: " + tickets;
  };
}
const book = ticketCounter();
for (let i = 0; i < 6; i++) console.log(book());
```

Ask: what is the limit, and is the limit itself allowed? "5 tickets" means the 5th booking works and the 6th does not.

## Pattern 3: the object of methods (several actions, one private state)

*Used by C4 Bank Account, C5 Student Marks, C8 Shopping Cart.*

```js run
function createAccount(opening) {
  let balance = opening;

  function readAmount(text) {              // one helper, used by every method
    const a = Number(text);
    if (String(text).trim() === "" || isNaN(a) || a <= 0) return null;
    return a;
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
    getBalance() { return balance; }
  };
}
const acc = createAccount(1000);
console.log(acc.deposit("500"), acc.withdraw("abc"), acc.withdraw("1500"), acc.getBalance());
```

Do not put the private value on the object (`return { balance: balance, … }`). The hidden tests check that `acc.balance` is `undefined`.

## Pattern 4: the factory with a setting (remembers a parameter)

*Used by C6 Discount Calculator, C7 PIN Lock, C9 Roll Number Generator.*

```js run
function makeDiscounter(percent) {        // "percent" is remembered
  return function (priceText) {
    const price = Number(priceText);
    if (String(priceText).trim() === "" || isNaN(price) || price < 0) return "Invalid Price";
    return "Final Price: " + (price - price * percent / 100).toFixed(2);
  };
}
const festival = makeDiscounter(20);
const clearance = makeDiscounter(50);
console.log(festival("1000"), clearance("1000"));
```

The parameter of the outer function is part of the closure too. Never write the number in (`price * 20`); use the parameter.

## Checklist before you click Submit

- The outer function has **exactly** the name in the brief, at the top level of `script.js`.
- The inner function **returns** the message. It does not only `console.log` it.
- The private variables are declared **inside** the outer function.
- The page makes **one** instance outside the click function.
- `.value` for inputs, `.textContent` for everything else.
- Every message matches the brief character for character: capitals, spaces, the full stop, the colon.
- You tried: an empty box, spaces only, `abc`, `0`, a negative number, a decimal, the exact limit, and one past the limit.

:::quiz
? Rule: "After 5 tickets, a booking returns Sold Out." Which check goes first in `bookTicket()`?
+ `if (tickets === 5) return "Sold Out";` then `tickets++`
- `tickets++` then `if (tickets === 5) return "Sold Out";`
- `if (tickets > 5) return "Sold Out";` then `tickets++`
- `if (tickets >= 6) return "Sold Out";` then `tickets++`
> Checking after `tickets++` makes the 5th booking Sold Out. Checking `> 5` lets a 6th booking through.

? `makeDiscounter(10)("100")` should give `Final Price: 90.00`. Your code gives `Final Price: 80.00`. Likely cause?
- `toFixed(2)` is missing
+ The percent is written in as 20 instead of using the `percent` parameter
- The price is read with `Number()`
- The function returns a function
> The page uses 20, so writing 20 in passes the page test and fails the direct one.

? A bank account test says `account.balance` should be `undefined` but got `1000`. Fix?
- Rename `balance` to `_balance`
+ Remove `balance` from the returned object and keep it only as a variable inside `createAccount`
- Use `const` instead of `let`
- Make `getBalance` return text
> Anything on the returned object can be read from outside.

? In C4, what does `withdraw("0")` return?
- `OK`
+ `Invalid Amount`
- `Insufficient Funds`
- `Balance: 1000`
> The amount must be greater than 0.
:::
