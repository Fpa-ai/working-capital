/* Working Capital — collections section */
(function () {
  'use strict';
  var A = window.WCApp, C = window.WCC, D = window.WCD, X = window.FPCharts;

  function priorityBadge(p) {
    var cls = p === 'High' ? 'red' : p === 'Medium' ? 'amber' : 'green';
    return '<span class="badge ' + cls + '"><span class="priority-dot ' + p.toLowerCase() + '"></span>' + p + '</span>';
  }

  function actionPlan(c, m) {
    var out = [];
    out.push({ icon: 'phone-call', title: 'Confirm invoice receipt', text: 'Call ' + c.owner + ' to confirm ' + c.name + ' has received and approved the outstanding invoices.' });
    if (c.priority === 'High') {
      out.push({ icon: 'calendar-check', title: 'Agree a dated promise to pay', text: C.money(c.balance, 2) + ' outstanding with ' + C.pct(c.overduePct, 0) + ' overdue. Secure a written payment date within the next 10 working days.' });
      out.push({ icon: 'pause-circle', title: 'Control new delivery', text: 'Limit use is ' + C.pct(c.utilisation, 0) + ' of the ' + C.money(c.limit, 1) + ' credit limit. Pause new statements of work if the limit is exceeded.' });
    } else if (c.priority === 'Medium') {
      out.push({ icon: 'mail', title: 'Escalate to the account sponsor', text: 'Copy the executive sponsor and request a payment plan for the ' + C.money(c.overdue, 1) + ' overdue balance.' });
    } else {
      out.push({ icon: 'check-circle-2', title: 'Keep the standard cadence', text: 'No escalation needed; keep the account on the weekly reminder cycle.' });
    }
    out.push({ icon: 'shield-check', title: 'Protect the relationship', text: 'Terms are net ' + c.terms + ' days. Offer a short extension only with a signed commitment and no further overdue ageing.' });
    return out.map(function (i) {
      return '<div class="insight cyan"><div class="insight-ico">' + A.icon(i.icon) + '</div><div><div class="insight-title">' + A.safe(i.title) + '</div><div class="insight-text">' + A.safe(i.text) + '</div></div></div>';
    }).join('');
  }

  function openCustomer(id) {
    var rows = C.customerRows(A.state.entityId);
    var c = rows.find(function (x) { return x.id === id; });
    if (!c) return;
    var body = '' +
      '<div class="stat-row">' +
        '<div class="stat-pill"><small>Balance</small><b>' + C.money(c.balance, 2) + '</b></div>' +
        '<div class="stat-pill"><small>Overdue</small><b>' + C.money(c.overdue, 2) + '</b></div>' +
        '<div class="stat-pill"><small>Avg days overdue</small><b>' + C.num(c.avgDaysOverdue, 0) + '</b></div>' +
        '<div class="stat-pill"><small>Risk score</small><b>' + c.risk + ' / 100</b></div>' +
      '</div>' +
      '<div class="section-label">Ageing</div><div class="kv">' +
        '<span class="k">Current</span><span class="v">' + C.money(c.current, 2) + '</span>' +
        '<span class="k">1–30 days</span><span class="v">' + C.money(c.b1, 2) + '</span>' +
        '<span class="k">31–60 days</span><span class="v">' + C.money(c.b2, 2) + '</span>' +
        '<span class="k">61–90 days</span><span class="v">' + C.money(c.b3, 2) + '</span>' +
        '<span class="k">90+ days</span><span class="v">' + C.money(c.b4, 2) + '</span>' +
      '</div>' +
      '<div class="section-label">Account</div><div class="kv">' +
        '<span class="k">Customer ID</span><span class="v">' + A.safe(c.id) + '</span>' +
        '<span class="k">Segment</span><span class="v">' + A.safe(c.segment) + '</span>' +
        '<span class="k">Owner</span><span class="v">' + A.safe(c.owner) + '</span>' +
        '<span class="k">Payment terms</span><span class="v">Net ' + c.terms + ' days</span>' +
        '<span class="k">Credit rating</span><span class="v">' + A.safe(c.rating) + '</span>' +
        '<span class="k">Credit limit</span><span class="v">' + C.money(c.limit, 2) + ' (' + C.pct(c.utilisation, 0) + ' used)</span>' +
      '</div>' +
      '<div class="section-label">Recommended action plan</div>' + actionPlan(c);
    A.drawer({
      title: c.name, sub: priorityBadge(c.priority) + ' · ' + C.entity(c.entity).short + ' · ' + A.safe(c.segment),
      body: body,
      footer: '<button class="btn" id="logPromise">' + A.icon('calendar-check') + ' Log promise</button>' +
        '<button class="btn primary" id="escalateOne">' + A.icon('send') + ' Send escalation</button>'
    });
    A.on(A.byId('logPromise'), 'click', function () {
      A.toast('Promise to pay logged', c.name + ' · ' + C.money(c.overdue, 1) + ' tracked for follow-up.', 'success');
      A.closeOverlay();
    });
    A.on(A.byId('escalateOne'), 'click', function () {
      A.toast('Escalation sent', 'Executive sponsor copied on ' + c.name + '.', 'success');
      A.closeOverlay();
    });
  }

  function render() {
    var e = A.state.entityId, m = C.metrics(e), t = X.theme();
    var rows = C.customerRows(e);
    var high = rows.filter(function (c) { return c.priority === 'High'; });
    var watch = rows.filter(function (c) { return c.priority === 'Medium'; });
    var ag = C.aging(e);

    A.kpiGrid('colKpiGrid', [
      A.kpiCard({ label: 'Total overdue', value: C.money(m.overdue, 1), meta: A.pct(m.overduePct, 1) + ' of receivables', icon: 'alarm-clock', accent: 'var(--amber)', dim: 'var(--amber-dim)' }),
      A.kpiCard({ label: 'High-priority accounts', value: String(high.length), meta: C.money(C.sum(high, function (c) { return c.overdue; }), 1) + ' overdue', icon: 'flag', accent: 'var(--red)', dim: 'var(--red-dim)' }),
      A.kpiCard({ label: 'Accounts on watch', value: String(watch.length), meta: C.money(C.sum(watch, function (c) { return c.overdue; }), 1) + ' overdue', icon: 'eye', accent: 'var(--cyan)', dim: 'var(--cyan-dim)' }),
      A.kpiCard({ label: 'Days sales outstanding', value: C.num(m.dso, 1), unit: 'days', meta: 'Target ≤ ' + D.policy.dsoTarget + ' days', icon: 'timer', accent: 'var(--violet)', dim: 'var(--violet-dim)' }),
      A.kpiCard({ label: 'Average days overdue', value: C.num(C.sum(rows, function (c) { return c.avgDaysOverdue * c.overdue; }) / (m.overdue || 1), 0), unit: 'days', meta: 'Exposure-weighted', icon: 'calendar-x', accent: 'var(--green)', dim: 'var(--green-dim)' })
    ]);

    X.bar('colAging', {
      labels: ['Current', '1–30', '31–60', '61–90', '90+'],
      datasets: [{ label: 'Outstanding', data: [ag.current, ag.b1, ag.b2, ag.b3, ag.b4], colors: [t.green, t.cyan, t.amber, t.red, '#B91C1C'] }],
      legend: false,
      yTick: function (v) { return C.money(v, 0); },
      tooltipCallbacks: { label: function (ctx) { return ' ' + C.money(ctx.raw, 2); } }
    });

    var top = rows.slice(0, 8);
    X.bar('colBar', {
      labels: top.map(function (c) { return c.name; }),
      datasets: [{ label: 'Overdue', data: top.map(function (c) { return Math.round(c.overdue); }), color: t.red }],
      legend: false,
      yTick: function (v) { return C.money(v, 0); },
      x: { ticks: { maxRotation: 34, minRotation: 34, autoSkip: false, font: { size: 9.2, family: 'Inter' } } },
      tooltipCallbacks: { label: function (ctx) { return ' ' + C.money(ctx.raw, 2); } }
    });

    A.html(A.q('#colTable tbody'), rows.map(function (c) {
      return '<tr class="clickable" data-cust="' + c.id + '">' +
        '<td><div class="cell-main">' + A.safe(c.name) + '</div><div class="cell-sub">' + A.safe(c.id) + ' · ' + A.safe(c.segment) + ' · Net ' + c.terms + '</div></td>' +
        '<td>' + A.safe(c.owner) + '</td>' +
        '<td class="r">' + C.money(c.balance, 2) + '</td>' +
        '<td class="r">' + C.money(c.overdue, 2) + '</td>' +
        '<td class="r">' + C.pct(c.overduePct, 1) + '</td>' +
        '<td class="r">' + C.num(c.avgDaysOverdue, 0) + '</td>' +
        '<td class="r">' + c.risk + '</td>' +
        '<td>' + priorityBadge(c.priority) + '</td>' +
        '<td class="r"><div class="meter-row"><span class="meter ' + (c.utilisation > 0.95 ? 'red' : c.utilisation > 0.8 ? 'amber' : 'green') + '"><span style="width:' + Math.min(100, c.utilisation * 100).toFixed(0) + '%"></span></span>' +
          '<span class="meter-val">' + C.pct(c.utilisation, 0) + '</span></div></td></tr>';
    }).join(''));
    A.qa('[data-cust]').forEach(function (tr) {
      A.on(tr, 'click', function () { openCustomer(tr.getAttribute('data-cust')); });
    });

    A.insightList('colPlaybook', [
      { tone: 'warn', icon: 'flag', title: high.length + ' accounts need an executive call', text: 'High-priority accounts hold ' + C.money(C.sum(high, function (c) { return c.overdue; }), 1) + ' of overdue cash. Work them top-down by priority score and secure dated promises to pay.' },
      { tone: 'info', icon: 'timer', title: 'DSO is ' + C.num(m.dso, 1) + ' days', text: m.dso > D.policy.dsoTarget ? 'Above the ' + D.policy.dsoTarget + '-day target by ' + C.num(m.dso - D.policy.dsoTarget, 1) + ' days. Three days saved releases roughly ' + C.money(m.revenue / 365 * 3, 1) + '.' : 'Inside the ' + D.policy.dsoTarget + '-day target. Protect the current cadence.' },
      { tone: 'good', icon: 'percent', title: 'Discount capture funds the sprint', text: 'Supplier discounts worth ' + C.money(C.termsOpportunity(e).discountSaving, 1) + ' a year are available, more than enough to fund the collections effort.' },
      { tone: 'info', icon: 'clipboard-check', title: 'Automate cash application', text: 'Auto-matching remittances would remove manual lag and is worth another two days of DSO in the CCC plan.' }
    ]);
    A.listAlerts('colAlerts');

    A.on(A.byId('colCsv'), 'click', function () {
      A.csv('collections-priority.csv', ['Customer', 'ID', 'Owner', 'Balance', 'Overdue', 'Overdue %', 'Avg days', 'Risk', 'Priority', 'Limit use'],
        rows.map(function (c) { return [c.name, c.id, c.owner, c.balance, c.overdue, c.overduePct.toFixed(3), c.avgDaysOverdue.toFixed(0), c.risk, c.priority, c.utilisation.toFixed(3)]; }));
    });
    A.on(A.byId('colPrint'), 'click', A.print);
    A.on(A.byId('colEscalate'), 'click', function () {
      var top = rows.slice(0, 4);
      var text = top.map(function (c, i) {
        return (i + 1) + '. ' + c.name + ' — ' + C.money(c.overdue, 2) + ' overdue (' + C.pct(c.overduePct, 0) + '), ' +
          C.num(c.avgDaysOverdue, 0) + ' days average, risk ' + c.risk + '/100. Owner ' + c.owner + '.';
      }).join('\n');
      A.modal({
        title: 'Collections escalation pack', sub: C.entity(e).name + ' · ' + D.todayLong,
        body: '<div class="report-doc">' + A.safe('Priority accounts for executive escalation\n\n' + text +
          '\n\nAsk each owner to confirm invoice receipt, agree a dated payment plan and pause new delivery where credit limits are breached.') + '</div>',
        footer: '<button class="btn" id="packPrint">' + A.icon('printer') + ' Print</button>' +
          '<button class="btn primary" id="packClose">Close</button>'
      });
      A.on(A.byId('packPrint'), 'click', A.print);
      A.on(A.byId('packClose'), 'click', A.closeOverlay);
    });
  }

  A.section('collections', render);
})();
