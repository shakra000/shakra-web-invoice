/* app.js - wiring the form to the invoice paper. */
(function () {
  'use strict';

  var KEY = 'shakra-invoice-v1';
  var $ = function (id) { return document.getElementById(id); };

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function localToday() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function blank() {
    var today = localToday();
    return {
      fromName: '', fromLine: '', fromEmail: '',
      clientName: '', clientEmail: '',
      number: 'INV-' + today.slice(0, 4) + '-001',
      currency: 'USD',
      issueDate: today,
      dueDate: Invoice.addDays(today, 14),
      items: [{ description: '', qty: 1, rate: 0 }],
      taxRate: 0, discountRate: 0,
      payTo: '', notes: ''
    };
  }

  var sample = {
    fromName: 'Majida Shakra',
    fromLine: 'Web developer and technical writer',
    fromEmail: 'majidayehyashakra@gmail.com',
    clientName: 'Alefredo EdTech',
    clientEmail: 'a.aljammal@alefredoedtech.com',
    number: 'INV-2026-014',
    currency: 'USD',
    issueDate: '2026-12-18',
    dueDate: '2027-01-01',
    items: [
      { description: 'Algebra 1 review, chapters 1-3', qty: 3, rate: 20 },
      { description: 'Curriculum notes for the reviewer report', qty: 1, rate: 15 }
    ],
    taxRate: 0,
    discountRate: 0,
    payTo: 'Western Union or USDT (TRC20). Details on request.',
    notes: 'Thank you. Send the payment slip when it is done.'
  };

  var state = blank();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        state = Object.assign(blank(), saved);
        if (!Array.isArray(state.items) || !state.items.length) state.items = [{ description: '', qty: 1, rate: 0 }];
      }
    } catch (e) { /* a broken draft falls back to a blank invoice */ }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: the draft just is not kept */ }
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function money(amount) { return Invoice.formatMoney(amount, state.currency); }

  function niceDate(iso) {
    var date = Invoice.parseDate(iso);
    if (!date) return '—';
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return date.getUTCDate() + ' ' + months[date.getUTCMonth()] + ' ' + date.getUTCFullYear();
  }

  /* ---------- the form ---------- */

  function fillFields() {
    ['fromName', 'fromLine', 'fromEmail', 'clientName', 'clientEmail', 'number', 'currency', 'issueDate', 'dueDate', 'taxRate', 'discountRate', 'payTo', 'notes'].forEach(function (field) {
      var el = document.querySelector('[data-field="' + field + '"]');
      if (el) el.value = state[field] == null ? '' : state[field];
    });
  }

  function renderItems() {
    var box = $('items');
    var head = '<div class="items-head"><span>Description</span><span>Qty</span><span>Rate</span><span></span></div>';
    var rows = state.items.map(function (item, index) {
      return '' +
        '<div class="item-row" data-index="' + index + '">' +
          '<input data-item="description" aria-label="Line ' + (index + 1) + ' description" value="' + esc(item.description) + '" placeholder="What you did">' +
          '<input data-item="qty" type="number" min="0" step="0.5" aria-label="Line ' + (index + 1) + ' quantity" value="' + esc(item.qty) + '">' +
          '<input data-item="rate" type="number" min="0" step="0.01" aria-label="Line ' + (index + 1) + ' rate" value="' + esc(item.rate) + '">' +
          '<button type="button" class="drop" data-drop="' + index + '" aria-label="Remove line ' + (index + 1) + '">×</button>' +
        '</div>';
    }).join('');
    box.innerHTML = head + rows;
  }

  /* ---------- the paper ---------- */

  function renderPaper() {
    var totals = Invoice.calcTotals(state);
    var problems = Invoice.validate(state);

    var lines = totals.lines.length ? totals.lines.map(function (line) {
      return '<tr>' +
        '<td class="desc">' + (esc(line.description) || '<span style="color:#9aa7b6">No description</span>') + '</td>' +
        '<td class="num">' + esc(line.qty) + '</td>' +
        '<td class="num">' + money(line.rate) + '</td>' +
        '<td class="num">' + money(line.amount) + '</td>' +
      '</tr>';
    }).join('') : '<tr><td class="desc" style="color:#9aa7b6">No lines yet</td><td class="num"></td><td class="num"></td><td class="num"></td></tr>';

    var totalsRows = '<div><span class="label">Subtotal</span><span>' + money(totals.subtotal) + '</span></div>';
    if (totals.discountRate > 0) {
      totalsRows += '<div><span class="label">Discount ' + esc(totals.discountRate) + '%</span><span>-' + money(totals.discount) + '</span></div>';
    }
    if (totals.taxRate > 0) {
      totalsRows += '<div><span class="label">Tax ' + esc(totals.taxRate) + '%</span><span>' + money(totals.tax) + '</span></div>';
    }
    totalsRows += '<div class="grand"><span>Total</span><span>' + money(totals.total) + '</span></div>';

    var fromName = esc(state.fromName) || '<span style="color:#9aa7b6">Your name</span>';
    var fromLine = state.fromLine ? '<div class="brand-line">' + esc(state.fromLine) + '</div>' : '';
    var fromEmail = state.fromEmail ? '<div class="brand-line">' + esc(state.fromEmail) + '</div>' : '';
    var clientName = esc(state.clientName) || '<span style="color:#9aa7b6">Client name</span>';
    var clientEmail = state.clientEmail ? '<small>' + esc(state.clientEmail).replace(/\n/g, '<br>') + '</small>' : '';

    var foot = '';
    if (state.payTo) foot += '<p><strong>How to pay</strong><br>' + esc(state.payTo).replace(/\n/g, '<br>') + '</p>';
    if (state.notes) foot += '<p>' + esc(state.notes).replace(/\n/g, '<br>') + '</p>';

    $('paper').innerHTML = '' +
      '<div class="paper-top">' +
        '<div>' +
          '<div class="brand">' + fromName + '</div>' + fromLine + fromEmail +
        '</div>' +
        '<div class="doc">' +
          '<h3>INVOICE</h3>' +
          '<p>' + esc(state.number) + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="parties">' +
        '<div>' +
          '<div class="block-label">Billed to</div>' +
          '<div class="party">' + clientName + clientEmail + '</div>' +
        '</div>' +
        '<div class="dates">' +
          '<div><span class="block-label">Issued</span> ' + niceDate(state.issueDate) + '</div>' +
          '<div><span class="block-label">Due</span> ' + niceDate(state.dueDate) + '</div>' +
        '</div>' +
      '</div>' +
      '<table>' +
        '<thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead>' +
        '<tbody>' + lines + '</tbody>' +
      '</table>' +
      '<div class="totals">' + totalsRows + '</div>' +
      (foot ? '<div class="foot">' + foot + '</div>' : '');

    var status = $('status');
    if (problems.length) {
      status.textContent = problems.join(' ');
      status.className = 'status bad';
    } else {
      status.textContent = 'Looks complete. The draft is saved in this browser.';
      status.className = 'status';
    }
  }

  function renderAll() {
    renderPaper();
  }

  /* ---------- events ---------- */

  function bindFields() {
    document.querySelectorAll('[data-field]').forEach(function (el) {
      el.addEventListener('input', function () {
        state[el.dataset.field] = el.value;
        save();
        renderPaper();
      });
      el.addEventListener('change', function () {
        state[el.dataset.field] = el.value;
        save();
        renderPaper();
      });
    });
  }

  function bindItems() {
    $('items').addEventListener('input', function (event) {
      var input = event.target.closest('[data-item]');
      if (!input) return;
      var row = input.closest('.item-row');
      var index = Number(row.dataset.index);
      var field = input.dataset.item;
      state.items[index][field] = field === 'description' ? input.value : Invoice.num(input.value);
      save();
      renderPaper();
    });

    $('items').addEventListener('click', function (event) {
      var button = event.target.closest('[data-drop]');
      if (!button) return;
      var index = Number(button.dataset.drop);
      if (state.items.length === 1) {
        state.items[0] = { description: '', qty: 1, rate: 0 };
      } else {
        state.items.splice(index, 1);
      }
      save();
      renderItems();
      renderPaper();
    });

    $('addItem').addEventListener('click', function () {
      state.items.push({ description: '', qty: 1, rate: 0 });
      save();
      renderItems();
      renderPaper();
      var inputs = document.querySelectorAll('#items .item-row [data-item="description"]');
      if (inputs.length) inputs[inputs.length - 1].focus();
    });
  }

  function bindToolbar() {
    $('print').addEventListener('click', function () { window.print(); });

    $('sample').addEventListener('click', function () {
      state = Object.assign(blank(), sample, { items: sample.items.map(function (i) { return Object.assign({}, i); }) });
      fillFields();
      renderItems();
      renderPaper();
      save();
    });

    $('clear').addEventListener('click', function () {
      state = blank();
      fillFields();
      renderItems();
      renderPaper();
      save();
    });
  }

  load();
  fillFields();
  renderItems();
  renderPaper();
  bindFields();
  bindItems();
  bindToolbar();
})();
