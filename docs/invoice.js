/* invoice.js - the numbers behind the invoice page.
   No DOM, no dependencies, so the same file runs in the browser and in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Invoice = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CURRENCIES = {
    USD: { code: 'USD', symbol: '$', decimals: 2 },
    EUR: { code: 'EUR', symbol: '\u20ac', decimals: 2 },
    AED: { code: 'AED', symbol: 'AED ', decimals: 2 },
    SAR: { code: 'SAR', symbol: 'SAR ', decimals: 2 },
    LBP: { code: 'LBP', symbol: 'L.L. ', decimals: 0 }
  };

  function num(value) {
    var n = typeof value === 'number' ? value : parseFloat(String(value == null ? '' : value).replace(/,/g, '').trim());
    return isFinite(n) ? n : 0;
  }

  function clamp(value, low, high) {
    var n = num(value);
    if (n < low) return low;
    if (n > high) return high;
    return n;
  }

  /* Round half up, with a small tolerance so 1.005 does not fall to 1.00
     because the float landed a hair under. */
  function round(value, decimals) {
    var places = decimals == null ? 2 : decimals;
    var factor = Math.pow(10, places);
    var scaled = num(value) * factor;
    var nudged = scaled >= 0 ? scaled + 1e-9 : scaled - 1e-9;
    return Math.round(nudged) / factor;
  }

  function currency(code) {
    return CURRENCIES[code] || CURRENCIES.USD;
  }

  function formatMoney(amount, code) {
    var cur = currency(code);
    var value = round(amount, cur.decimals);
    var negative = value < 0;
    var parts = Math.abs(value).toFixed(cur.decimals).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (negative ? '-' : '') + cur.symbol + parts.join('.');
  }

  function calcTotals(invoice) {
    var source = (invoice && invoice.items) || [];
    var lines = source.map(function (item) {
      var qty = num(item.qty);
      var rate = num(item.rate);
      if (qty < 0) qty = 0;
      if (rate < 0) rate = 0;
      return {
        description: item.description || '',
        qty: qty,
        rate: rate,
        amount: round(qty * rate, 2)
      };
    });

    var subtotal = 0;
    for (var i = 0; i < lines.length; i++) subtotal += lines[i].amount;
    subtotal = round(subtotal, 2);

    var discountRate = clamp(invoice && invoice.discountRate, 0, 100);
    var taxRate = clamp(invoice && invoice.taxRate, 0, 100);
    var discount = round(subtotal * discountRate / 100, 2);
    var taxable = round(subtotal - discount, 2);
    var tax = round(taxable * taxRate / 100, 2);
    var total = round(taxable + tax, 2);

    return {
      lines: lines,
      subtotal: subtotal,
      discountRate: discountRate,
      discount: discount,
      taxRate: taxRate,
      tax: tax,
      total: total
    };
  }

  function parseDate(iso) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
    if (!match) return null;
    var date = new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]));
    if (date.getUTCMonth() !== +match[2] - 1) return null;
    return date;
  }

  function isoDate(date) {
    return date.toISOString().slice(0, 10);
  }

  function addDays(iso, days) {
    var date = parseDate(iso);
    if (!date) return '';
    date.setUTCDate(date.getUTCDate() + Math.round(num(days)));
    return isoDate(date);
  }

  function nextNumber(current) {
    var text = String(current == null ? '' : current).trim();
    var match = /^(.*?)(\d+)$/.exec(text);
    if (!match) return (text ? text + '-0001' : 'INV-0001');
    var digits = match[2];
    var next = String(parseInt(digits, 10) + 1);
    while (next.length < digits.length) next = '0' + next;
    return match[1] + next;
  }

  function validate(invoice) {
    var problems = [];
    var inv = invoice || {};
    if (!String(inv.clientName || '').trim()) problems.push('Add the client name.');
    var items = inv.items || [];
    var usable = items.filter(function (item) {
      return String(item.description || '').trim() || num(item.rate) > 0;
    });
    if (!usable.length) problems.push('Add at least one line item.');
    if (!parseDate(inv.issueDate)) problems.push('Set the invoice date.');
    var due = parseDate(inv.dueDate);
    var issue = parseDate(inv.issueDate);
    if (inv.dueDate && !due) problems.push('The due date is not a real date.');
    if (due && issue && due < issue) problems.push('The due date is before the invoice date.');
    if (num(inv.taxRate) < 0 || num(inv.taxRate) > 100) problems.push('Tax has to be between 0 and 100.');
    if (num(inv.discountRate) < 0 || num(inv.discountRate) > 100) problems.push('Discount has to be between 0 and 100.');
    return problems;
  }

  function summary(invoice) {
    var totals = calcTotals(invoice);
    var code = (invoice && invoice.currency) || 'USD';
    var lines = totals.lines.map(function (line) {
      return line.description + ' x' + line.qty + ' = ' + formatMoney(line.amount, code);
    });
    return lines.concat([
      'Subtotal: ' + formatMoney(totals.subtotal, code),
      'Total: ' + formatMoney(totals.total, code)
    ]).join('\n');
  }

  return {
    CURRENCIES: CURRENCIES,
    num: num,
    round: round,
    clamp: clamp,
    formatMoney: formatMoney,
    calcTotals: calcTotals,
    parseDate: parseDate,
    addDays: addDays,
    nextNumber: nextNumber,
    validate: validate,
    summary: summary
  };
});
