# Closures from zero

A **closure** is a function that remembers the variables around it, even after the function that made it has finished.

The lab uses closures for one reason: to keep data **private**. Nobody outside can read or change it, except through the functions you hand out.

## Step 1: a function can return a function

```js run
function makeGreeter() {
  return function (name) {
    return "Hello, " + name;
  };
}

const greet = makeGreeter();   // greet is now the inner function
console.log(greet("Asha"));    // Hello, Asha
console.log(makeGreeter()("Ravi"));  // call the returned function straight away
```

## Step 2: the inner function remembers the outer variables

```js run
function makeGreeter(greeting) {
  return function (name) {
    return greeting + ", " + name;   // uses "greeting" from the outer function
  };
}

const hello = makeGreeter("Hello");
const namaste = makeGreeter("Namaste");
console.log(hello("Asha"));     // Hello, Asha
console.log(namaste("Asha"));   // Namaste, Asha
```

`makeGreeter("Hello")` has already finished, yet `hello` still knows `greeting`. That memory is the closure.

## Step 3: the remembered variable can change

```js run
function makeCounter() {
  let count = 0;              // private: only the inner function can reach it
  return function () {
    count++;
    return count;
  };
}

const a = makeCounter();
console.log(a(), a(), a());   // 1 2 3

const b = makeCounter();      // a NEW call makes a NEW count
console.log(b());             // 1
console.log(a());             // 4  (a's count is separate)
```

Every call of `makeCounter()` creates a **fresh** `count`. The hidden tests often check this: "each counter is separate".

## Step 4: private means unreachable

```js run
function makeCounter() {
  let count = 0;
  return function () { count++; return count; };
}
const c = makeCounter();
c(); c();
console.log(c.count);         // undefined: there is no way in from outside
console.log(typeof count);    // "undefined": count is not a global variable
```

## The mistake the tests look for: a global variable

```js run
let tickets = 0;              // WRONG: outside the function, so shared by everyone
function ticketCounter() {
  return function () { tickets++; return tickets; };
}
const x = ticketCounter(), y = ticketCounter();
x(); x();
console.log(y());             // 3, not 1: the two counters share one variable
```

Move `let tickets = 0;` **inside** `ticketCounter` and `y()` gives 1. That one line is the difference between a closure and a global variable.

## Returning several functions at once

When one closure needs several actions (deposit, withdraw, balance), return an **object of functions**. They all share the same private variables:

```js run
function createAccount(opening) {
  let balance = opening;              // private, shared by all three
  return {
    deposit(n)  { balance += n; return "OK"; },
    withdraw(n) { if (n > balance) return "Insufficient Funds"; balance -= n; return "OK"; },
    getBalance() { return balance; }
  };
}

const acc = createAccount(1000);
acc.deposit(500);
console.log(acc.withdraw(2000), acc.getBalance());   // Insufficient Funds 1500
console.log(acc.balance);                            // undefined
```

## Try it yourself

Change the counter below so that it stops at 3 and then returns "Full". Click Run to check.

```js run
function makeCounter() {
  let count = 0;
  return function () {
    count++;
    return count;
  };
}
const c = makeCounter();
console.log(c(), c(), c(), c(), c());   // aim: 1 2 3 Full Full
```

:::quiz
? What does this print? `const a = makeCounter(); a(); a(); const b = makeCounter(); console.log(b());`
+ `1`
- `3`
- `0`
- an error
> Each call of `makeCounter()` makes a new, separate `count`.

? Where must `let count = 0;` go to keep the count private?
- At the top of script.js
+ Inside the outer function, before `return`
- Inside the inner function
- Inside the click function
> Inside the inner function it would reset to 0 on every call. At the top it is a shared global.

? `const acc = createAccount(100);` What is `acc.balance`?
- `100`
+ `undefined`
- `0`
- an error
> The balance is a variable inside `createAccount`, not a property of the returned object.

? Why does the lab ask for a closure instead of a global variable?
- It runs faster
+ To keep the data private, and give each instance its own copy
- Globals are not allowed in JavaScript
- So the page can read the value
> Privacy and separate instances are exactly what the hidden tests check.
:::
