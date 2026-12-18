# Invoice, in one page

> **بالعربية:** صفحة تصنع لك فاتورة نظيفة: تكتب تفاصيلك وأسطر الشغل، وتحسب المجموع والخصم والضريبة، وتطبعها أو تحفظها PDF — بلا حساب وبلا إنترنت.

**Try it:** https://shakra000.github.io/shakra-web-invoice/

Fill the form on the left, read the invoice on the right, print it or save it as a PDF. Free, no account, and nothing leaves the browser tab.

## Why

Freelancers and tutors send invoices every week, and most of them do it in Word with a template they fight every time, or in a paid tool that wants an account. This is one page: type, look, print. It works offline once loaded, and the draft stays in your own browser.

## What it does

- Your details, the client, an invoice number, the invoice date and a due date.
- As many lines as you need: description, quantity, rate, and the amount worked out for you.
- A discount percentage and a tax percentage, both optional, both worked out on the right base: discount first, then tax on what is left.
- Five currencies: USD, EUR, AED, SAR and LBP. Lebanese pounds are written without decimals, dollars with two.
- The total updates as you type, and the printed page is a clean A4 invoice: dark paper on screen, plain white when it prints.
- The draft is saved in this browser, so a refresh does not lose it.
- "Load a sample" fills in a full invoice so you can see it working in one click.

## How the numbers are worked out

1. Each line is quantity times rate, rounded to two decimals.
2. The subtotal is the sum of the lines.
3. The discount is the subtotal times the discount percentage, taken off first.
4. Tax is charged on what is left after the discount, not on the subtotal.
5. The total is the discounted subtotal plus the tax.

Rounding is half up, so 1.005 becomes 1.01 and not 1.00. Rates outside 0 to 100 are pulled back to the nearest end, and an empty or nonsense number counts as zero instead of breaking the page.

The arithmetic lives in `docs/invoice.js`, which has no DOM and no dependencies, so the same file runs in the browser and under Node for the tests.

## Files

```
docs/index.html    the page
docs/logo.png      the Shakra logo used in the header
docs/styles.css    the dark circuit look, plus the print rules
docs/invoice.js    the arithmetic and the checks, no dependencies
docs/app.js        wiring the form to the invoice paper
tests/             node tests for the arithmetic
```

## Tests

```bash
node tests/invoice.test.cjs
```

Eighteen checks: line amounts, the subtotal, tax after discount, discount alone, tax alone, half up rounding, an empty invoice, negative and nonsense numbers, clamped rates, dollar and pound formatting, due dates across a month and a year boundary, impossible dates, invoice numbers keeping their width, a valid invoice passing the checks, the checks naming what is missing, and the plain text summary.

## One honest limit

It does not send the invoice. You print it, or save it as a PDF and send that yourself, which also means the client never has to sign in to anything. Nothing is stored anywhere except your own browser, so a different device starts empty.

## Ideas or something missing?

Email majidayehyashakra@gmail.com, or open an issue here.

## License

MIT. See [LICENSE](LICENSE).
