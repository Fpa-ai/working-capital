/* Working Capital — cash conversion cycle section */
(function () {
  'use strict';
  var A = window.WCApp, C = window.WCC, D = window.WCD, X = window.FPCharts;

  function render() {
    var e = A.state.entityId, m = C.metrics(e), t = X.theme(), pol = D.policy;
    var path = C.targetPath(e);
    var lv = C.levers(e);
    var hist = C.history(e);

    A.kpiGrid('cccKpiGrid', [
      A.kpiCard({ label: 'Cash conversion cycle', value: C.num(m.ccc, 1), unit: 'days', meta: 'Target ≤ ' + pol.cccTarget + ' days', icon: 'refresh-ccw', accent: m.ccc > pol.cccTarget ? 'var(--amber)' : 'var(--green)', dim: m.ccc > pol.cccTarget ? 'var(--amber-dim)' : 'var(--green-dim)' }),
      A.kpiCard({ label: 'Days sales outstanding', value: C.num(m.dso, 1), unit: 'days', meta: 'Target ≤ ' + pol.dsoTarget + ' · ' + C.money(m.ar, 1) + ' AR', icon: 'receipt-text', accent: 'var(--cyan)', dim: 'var(--cyan-dim)' }),
      A.kpiCard({ label: 'Days inventory outstanding', value: C.num(m.dio, 1), unit: 'days', meta: 'Target ≤ ' + pol.dioTarget + ' · ' + C.money(m.inv, 1) + ' inventory', icon: 'boxes', accent: 'var(--violet)', dim: 'var(--violet-dim)' }),
      A.kpiCard({ label: 'Days payable outstanding', value: C.num(m.dpo, 1), unit: 'days', meta: 'Target ' + pol.dpoTarget + ' · ' + C.money(m.ap, 1) + ' AP', icon: 'credit-card', accent: 'var(--green)', dim: 'var(--green-dim)' }),
      A.kpiCard({ label: 'Cash release plan', value: C.money(path.cash, 1), meta: C.num(path.gain, 1) + ' days of improvement', icon: 'banknote', accent: 'var(--amber)', dim: 'var(--amber-dim)' })
    ]);

    X.line('cccComponents', {
      labels: hist.map(function (h) { return h.month; }),
      datasets: [
        { label: 'DSO', data: hist.map(function (h) { return +h.dso.toFixed(1); }), color: t.cyan },
        { label: 'DIO', data: hist.map(function (h) { return +h.dio.toFixed(1); }), color: t.violet },
        { label: 'DPO', data: hist.map(function (h) { return +h.dpo.toFixed(1); }), color: t.green },
        { label: 'CCC', data: hist.map(function (h) { return +h.ccc.toFixed(1); }), color: t.amber, width: 2.6 },
        { label: 'CCC target', data: hist.map(function () { return pol.cccTarget; }), color: t.faint, dash: [5, 5], width: 1.4, points: false }
      ],
      yTick: function (v) { return v + 'd'; }
    });

    A.html('cccPath', '<div class="path-steps">' +
      '<div class="path-step"><div class="ps-ico">' + A.icon('gauge') + '</div><div class="ps-body">' +
        '<div class="ps-title">Current cycle</div><div class="ps-sub">DSO ' + C.num(m.dso, 1) + ' + DIO ' + C.num(m.dio, 1) + ' − DPO ' + C.num(m.dpo, 1) + '</div></div>' +
        '<div class="ps-val">' + C.num(m.ccc, 1) + 'd</div></div>' +
      lv.map(function (l) {
        return '<div class="path-step"><div class="ps-ico">' + A.icon('minus-circle') + '</div><div class="ps-body">' +
          '<div class="ps-title">' + A.safe(l.name) + '</div><div class="ps-sub">' + A.safe(l.note) + ' · ' + C.money(l.cash, 1) + ' released</div></div>' +
          '<div class="ps-val" style="color:var(--green)">−' + C.num(l.days, 1) + 'd</div></div>';
      }).join('') +
      '<div class="path-step"><div class="ps-ico" style="color:var(--green)">' + A.icon('flag') + '</div><div class="ps-body">' +
        '<div class="ps-title">Plan target</div><div class="ps-sub">Within policy ceiling of ' + pol.cccTarget + ' days</div></div>' +
        '<div class="ps-val" style="color:var(--green)">' + C.num(path.target, 1) + 'd</div></div>' +
      '</div>');
    A.html('cccPathFoot', '<span>' + A.icon('banknote') + ' One-off cash release <b class="num">' + C.money(path.cash, 1) + '</b> across ' + lv.length + ' levers</span>' +
      '<span style="margin-left:auto">Policy ceiling ' + pol.cccTarget + ' days</span>');

    X.bar('cccLevers', {
      labels: lv.map(function (l) { return l.name; }),
      datasets: [{ label: 'Cash release', data: lv.map(function (l) { return Math.round(l.cash); }), colors: [t.cyan, t.violet, t.amber, t.green] }],
      legend: false,
      yTick: function (v) { return C.money(v, 0); },
      x: { ticks: { maxRotation: 20, minRotation: 20, autoSkip: false, font: { size: 9.4, family: 'Inter' } } },
      tooltipCallbacks: { label: function (ctx) { return ' ' + C.money(ctx.raw, 2) + ' · ' + C.num(lv[ctx.dataIndex].days, 1) + ' days'; } }
    });

    A.html(A.q('#cccEntityTable tbody'), D.entities.map(function (en) {
      var em = C.metrics(en.id);
      var gap = em.ccc - pol.cccTarget;
      var badge = gap <= 0 ? ['green', 'On target'] : gap <= 6 ? ['amber', '+' + C.num(gap, 1) + 'd'] : ['red', '+' + C.num(gap, 1) + 'd'];
      return '<tr>' +
        '<td><div class="cell-main">' + A.safe(en.short) + '</div><div class="cell-sub">' + A.safe(en.code) + '</div></td>' +
        '<td class="r">' + C.money(em.revenue, 1) + '</td>' +
        '<td class="r">' + C.num(em.dso, 1) + '</td>' +
        '<td class="r">' + C.num(em.dio, 1) + '</td>' +
        '<td class="r">' + C.num(em.dpo, 1) + '</td>' +
        '<td class="r"><b>' + C.num(em.ccc, 1) + '</b></td>' +
        '<td><span class="badge ' + badge[0] + '">' + badge[1] + '</span></td></tr>';
    }).join(''));

    A.insightList('cccMethod', [
      { tone: 'info', icon: 'calculator', title: 'DSO = receivables ÷ revenue × 365', text: 'Revenue is annualised from the FY26 anchor and scaled to the selected entity. Overdue balances feed the collections priority score.' },
      { tone: 'info', icon: 'boxes', title: 'DIO = inventory & WIP ÷ cost of services × 365', text: 'Inventory includes client work in progress, platform licences, demo kit and training materials.' },
      { tone: 'info', icon: 'credit-card', title: 'DPO = payables ÷ total spend × 365', text: 'Total spend includes cost of services and operating expenses. Discounts are evaluated separately against the treasury hurdle.' },
      { tone: 'warn', icon: 'shield-check', title: 'CCC = DSO + DIO − DPO', text: 'Policy ceiling is ' + pol.cccTarget + ' days. Levers are capped so no single action exceeds three days of improvement without an owner.' }
    ]);

    A.html('cccComponentsFoot', '<span>Current CCC <b class="num">' + C.num(m.ccc, 1) + ' days</b> · plan ' + C.num(path.target, 1) + ' days</span>' +
      '<span style="margin-left:auto">Group scope includes all legal entities</span>');
    A.refreshIcons();

    A.on(A.byId('cccCsv'), 'click', function () {
      A.csv('cash-conversion-cycle.csv', ['Month', 'DSO', 'DIO', 'DPO', 'CCC', 'AR', 'AP', 'Inventory'],
        hist.map(function (h) { return [h.month, h.dso.toFixed(1), h.dio.toFixed(1), h.dpo.toFixed(1), h.ccc.toFixed(1), Math.round(h.ar), Math.round(h.ap), Math.round(h.inv)]; }));
    });
    A.on(A.byId('cccPrint'), 'click', A.print);
    A.on(A.byId('cccCopilot'), 'click', function () { A.go('copilot'); });
    A.on(A.byId('cccEntityCsv'), 'click', function () {
      A.csv('entity-ccc.csv', ['Entity', 'Revenue', 'DSO', 'DIO', 'DPO', 'CCC'],
        D.entities.map(function (en) {
          var em = C.metrics(en.id);
          return [en.name, Math.round(em.revenue), em.dso.toFixed(1), em.dio.toFixed(1), em.dpo.toFixed(1), em.ccc.toFixed(1)];
        }));
    });
  }

  A.section('ccc', render);
})();
