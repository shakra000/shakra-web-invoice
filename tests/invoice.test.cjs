/* node tests/invoice.test.cjs */
const assert = require('node:assert/strict');
const I = require('../docs/invoice.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('ok  ' + name);
}

test('a line amount is quantity times rate', () => {
  const t = I.calcTotals({ items: [{ qty: 3, rate: 40 }] });
  assert.equal(t.lines[0].amount, 120);
  assert.equal(t.subtotal, 120);
});

test('the subtotal adds every line', () => {
  const t = I.calcTotals({ items: [{ qty: 2, rate: 250 }, { qty: 1, rate: 99.5 }] });
  assert.equal(t.subtotal, 599.5);
});

test('tax is charged after the discount', () => {
  const t = I.calcTotals({ items: [{ qty: 1, rate: 1000 }], discountRate: 10, taxRate: 11 });
  assert.equal(t.discount, 100);
  assert.equal(t.tax, 99);
  assert.equal(t.total, 999);
});

test('a discount on its own', () => {
  const t = I.calcTotals({ items: [{ qty: 1, rate: 200 }], discountRate: 25 });
  assert.equal(t.total, 150);
});

test('tax on its own', () => {
  const t = I.calcTotals({ items: [{ qty: 1, rate: 100 }], taxRate: 5 });
  assert.equal(t.tax, 5);
  assert.equal(t.total, 105);
});

test('money is rounded half up, not down', () => {
  assert.equal(I.round(1.005, 2), 1.01);
  assert.equal(I.round(2.675, 2), 2.68);
  const t = I.calcTotals({ items: [{ qty: 3, rate: 0.335 }] });
  assert.equal(t.lines[0].amount, 1.01);
});

test('an empty invoice totals zero', () => {
  const t = I.calcTotals({ items: [] });
  assert.equal(t.subtotal, 0);
  assert.equal(t.total, 0);
});

test('negative or missing numbers are treated as zero', () => {
  const t = I.calcTotals({ items: [{ qty: -2, rate: 50 }, { qty: 'abc', rate: 10 }] });
  assert.equal(t.lines[0].amount, 0);
  assert.equal(t.lines[1].amount, 0);
  assert.equal(t.total, 0);
});

test('rates outside 0 to 100 are clamped', () => {
  const t = I.calcTotals({ items: [{ qty: 1, rate: 100 }], taxRate: 400, discountRate: -5 });
  assert.equal(t.taxRate, 100);
  assert.equal(t.discountRate, 0);
});

test('amounts are written in dollars with two decimals and thousands separators', () => {
  assert.equal(I.formatMoney(1234.5, 'USD'), '$1,234.50');
  assert.equal(I.formatMoney(0, 'USD'), '$0.00');
});

test('lebanese pounds are written without decimals', () => {
  assert.equal(I.formatMoney(1500000, 'LBP'), 'L.L. 1,500,000');
  assert.equal(I.formatMoney(99.6, 'LBP'), 'L.L. 100');
});

test('a due date counts from the invoice date', () => {
  assert.equal(I.addDays('2026-12-18', 14), '2027-01-01');
  assert.equal(I.addDays('2026-02-27', 2), '2026-03-01');
  assert.equal(I.addDays('not a date', 3), '');
});

test('an impossible date is refused', () => {
  assert.equal(I.parseDate('2026-02-30'), null);
  assert.ok(I.parseDate('2026-02-28'));
});

test('the invoice number goes up and keeps its width', () => {
  assert.equal(I.nextNumber('INV-2026-0009'), 'INV-2026-0010');
  assert.equal(I.nextNumber('INV-2026-0099'), 'INV-2026-0100');
  assert.equal(I.nextNumber('7'), '8');
  assert.equal(I.nextNumber(''), 'INV-0001');
});

test('a real invoice passes the checks', () => {
  const problems = I.validate({
    clientName: 'Alefredo EdTech',
    issueDate: '2026-12-18',
    dueDate: '2027-01-01',
    taxRate: 0,
    items: [{ description: 'Algebra 1 review', qty: 3, rate: 20 }]
  });
  assert.deepEqual(problems, []);
});

test('the checks name what is missing', () => {
  const problems = I.validate({ clientName: '  ', issueDate: '2026-12-18', dueDate: '2026-12-01', items: [] });
  assert.equal(problems.length, 3);
  assert.ok(problems.some(p => /client name/.test(p)));
  assert.ok(problems.some(p => /line item/.test(p)));
  assert.ok(problems.some(p => /before the invoice date/.test(p)));
});

test('an empty date and an impossible date are both flagged', () => {
  assert.ok(I.validate({ clientName: 'A', issueDate: '', items: [{ qty: 1, rate: 1 }] }).some(p => /invoice date/.test(p)));
  assert.ok(I.validate({ clientName: 'A', issueDate: '2026-12-18', dueDate: '2026-13-01', items: [{ qty: 1, rate: 1 }] }).some(p => /not a real date/.test(p)));
});

test('the summary reads as plain text', () => {
  const text = I.summary({ currency: 'USD', items: [{ description: 'Design', qty: 2, rate: 50 }], taxRate: 10 });
  assert.ok(text.includes('Design x2 = $100.00'));
  assert.ok(text.includes('Total: $110.00'));
});

console.log('\n' + passed + ' tests passed');
