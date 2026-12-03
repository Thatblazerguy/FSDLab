# Reading what the user typed

Whatever is typed in a text box reaches your code as **text** (a string), even when it looks like a number, and even for `<input type="number">`. Before you compare or add, turn it into a number. Most closure tests check what happens with bad text, so you need to know exactly how JavaScript converts it.

## Number() is the one to use

```js run
console.log(Number("42"));     // 42
console.log(Number("6.9"));    // 6.9
console.log(Number("abc"));    // NaN  (Not a Number)
console.log(Number("12px"));   // NaN  the whole text must be a number
console.log(Number(""));       // 0    !! an empty box is 0, not NaN
console.log(Number("   "));    // 0    !! spaces only is 0 too
console.log(Number(" 7 "));    // 7    spaces around are ignored
```

The two lines marked `!!` are the trap. If the rule says "an empty box gives Bad Number", you must check for empty text yourself, because `Number("")` is 0 and 0 may look like a real value.

## parseInt and parseFloat read as far as they can

```js run
console.log(parseInt("12px"));   // 12   stops at the first bad character
console.log(parseInt("6.9"));    // 6    drops the decimal part
console.log(parseFloat("6.9"));  // 6.9
console.log(parseInt(""));       // NaN
```

`parseInt("12px")` gives 12, but the lab usually wants `12px` to be **rejected**. That is why the reference solutions use `Number()`.

## The safe check

```js run
function readNumber(text) {
  if (String(text).trim() === "") return null;   // empty or only spaces
  const n = Number(text);
  if (isNaN(n)) return null;                     // abc, 12px
  return n;
}
console.log(readNumber("5"), readNumber(""), readNumber("abc"), readNumber("0"));
```

Write a small helper like this inside your closure, so every method checks the input the same way.

## Cutting off decimals

| What | `6.9` | `-2.5` |
|---|---|---|
| `Math.trunc(x)` | 6 | -2 |
| `Math.floor(x)` | 6 | -3 |
| `Math.round(x)` | 7 | -2 |

"Cut off the decimal part" means `Math.trunc`. Read the rule for **when** to cut: in C1 the range is checked on the number as typed (`7.5` is above 7, so it is bad), but in C2 the decimal is removed first (`12.9` becomes 12, which is fine). The same code in a different order gives a different answer.

## Showing money and decimals

```js run
const price = 49.99 * 0.8;
console.log(price);              // 39.992000000000004
console.log(price.toFixed(2));   // "39.99"  (text, with exactly 2 decimals)
console.log((800).toFixed(2));   // "800.00"
```

`toFixed(2)` returns **text**. Keep your numbers as numbers while you calculate, and call `toFixed` only when you build the message.

## Adding text by mistake

```js run
const cie = "40", see = "45";
console.log(cie + see);                  // "4045"  joined, not added
console.log(Number(cie) + Number(see));  // 85
```

## Whole numbers only

```js run
console.log(Number.isInteger(4));      // true
console.log(Number.isInteger(2.5));    // false
console.log(Number.isInteger(Number("3")));  // true
console.log(Number.isInteger(NaN));    // false, so it also rejects abc
```

:::quiz
? What does `Number("")` give?
- `NaN`
+ `0`
- `undefined`
- `""`
> An empty box becomes 0. If empty must be rejected, check `text.trim() === ""` yourself.

? Which call gives `NaN`?
- `parseInt("12px")`
+ `Number("12px")`
- `Number(" 12 ")`
- `parseFloat("12.5")`
> `Number()` needs the whole text to be a number. `parseInt` reads `12` and stops.

? A rule says: "cut off the decimal part". What is `Math.trunc(-2.5)`?
+ `-2`
- `-3`
- `-2.5`
- `2`
> `trunc` removes the decimal part. `floor` goes down, to -3.

? `(800).toFixed(2)` gives…
- the number `800`
- the number `800.00`
+ the text `"800.00"`
- an error
> `toFixed` always returns text. That is what you want for a message, but not for a value the tests expect as a number.

? What is `"40" + "45"`?
- `85`
+ `"4045"`
- `NaN`
- `"85"`
> With two pieces of text, `+` joins them. Convert with `Number()` first.
:::
