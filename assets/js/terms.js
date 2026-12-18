/* Working Capital — payment terms section */
(function () {
  'use strict';
  var A = window.WCApp, C = window.WCC, D = window.WCD, X = window.FPCharts;

  function recBadge(s) {
    var cls = s.action === 'Take discount' ? 'green' : s.action === 'Maintain terms' ? 'neutral' : 'cyan';
    return '<span class="badge ' + cls + '">' + A.safe(s.action) + '</span>';
  }

  function openSupplier(id) {
    var s = C.supplierRows(A.state.entityId).find(function (x) { return x.id === id; });
    if (!s) return;
    var body = '' +
      '<div class="stat-row">' +
        '<div class="stat-pill"><small>Balance</small><b>' + C.money(s.balance, 2) + '</b></div>' +
        '<div class="stat-pill"><small>Annual spend</small><b>' + C.money(s.spend, 2) + '</b></div>' +
        '<div class="stat-pill"><small>Implied return</small><b>' + (s.discountPct ? C.pct(s.returnPct, 1) : '—') + '</b></div>' +
        '<div class="stat-pill"><small>Annual saving</small><b>' + C.money(s.saving, 2) + '</b></div>' +
      '</div>' +
      '<div class="section-label">Terms</div><div class="kv">' +
        '<span class="k">Standard terms</span><span class="v">Net ' + s.terms + ' days</span>' +
        '<span class="k">Discount offered</span><span class="v">' + (s.discountPct ? C.pct(s.discountPct, 1) + ' in ' + s.discountDays + ' days' : 'None') + '</span>' +
        '<span class="k">Implied annual return</span><span class="v">' + (s.discountPct ? C.pct(s.returnPct, 2) : '—') + '</span>' +
        '<span class="k">Policy hurdle</span><span class="v">' + C.pct(D.policy.discountHurdle, 0) + '</span>' +
        '<span class="k">On-time payment</span><span class="v">' + C.pct(s.onTime, 0) + '</span>' +
        '<span class="k">Criticality</span><span class="v">' + A.safe(s.criticality) + '</span>' +
      '</div>' +
      '<div class="section-label">Recommendation</div>' +
      '<div class="insight ' + (s.eligible ? 'green' : 'cyan') + '"><div class="insight-ico">' + A.icon(s.eligible ? 'percent' : 'handshake') + '</div><div>' +
      '<div class="insight-title">' + A.safe(s.action) + '</div><div class="insight-text">' +
      (s.eligible
        ? 'The ' + C.pct(s.discountPct, 1) + '/' + s.discountDays + '-day offer returns ' + C.pct(s.returnPct, 1) + ' annualised, above the ' + C.pct(D.policy.discountHurdle, 0) + ' hurdle. Capture it on every invoice and book ' + C.money(s.saving, 2) + ' of annual savings.'
        : (s.criticality === 'High'
          ? 'This is a critical vendor; keep standard terms and protect delivery. No discount is offered and stretching would add supply risk.'
          : 'No discount is offered. Negotiate a ten-day extension in the next renewal cycle to release ' + C.money(s.release, 2) + ' of cash.')) +
      '</div></div></div>';
    A.drawer({
      title: s.name, sub: A.safe(s.category) + ' · ' + C.entity(s.entity).short,
      body: body,
      footer: '<button class="btn" id="supNote">' + A.icon('clipboard-list') + ' Add to negotiation plan</button>' +
        '<button class="btn primary" id="supAction">' + A.icon('check') + ' Apply recommendation</button>'
    });
    A.on(A.byId('supNote'), 'click', function () {
      A.toast('Added to negotiation plan', s.name + ' queued for the next procurement review.', 'success');
      A.closeOverlay();
    });
    A.on(A.byId('supAction'), 'click', function () {
      A.toast('Recommendation applied', s.name + ' · ' + s.action + '.', 'success');
      A.closeOverlay();
    });
  }

  function render() {
    var e = A.state.entityId, m = C.metrics(e), t = X.theme();
    var rows = C.supplierRows(e);
    var opp = C.termsOpportunity(e);
    var withDiscount = rows.filter(function (s) { return s.discountPct > 0; });

    A.kpiGrid('termsKpiGrid', [
      A.kpiCard({ label: 'Accounts payable', value: C.money(m.ap, 1), meta: C.moneyFull(m.ap), icon: 'credit-card', accent: 'var(--violet)', dim: 'var(--violet-dim)' }),
      A.kpiCard({ label: 'Days payable outstanding', value: C.num(m.dpo, 1), unit: 'days', meta: 'Target ' + D.policy.dpoTarget + ' days', icon: 'calendar-clock', accent: 'var(--cyan)', dim: 'var(--cyan-dim)' }),
      A.kpiCard({ label: 'Discount savings available', value: C.money(opp.discountSaving, 1), meta: 'Annualised · hurdle ' + C.pct(D.policy.discountHurdle, 0), icon: 'percent', accent: 'var(--green)', dim: 'var(--green-dim)' }),
      A.kpiCard({ label: 'Payables cash release', value: C.money(opp.release, 1), meta: 'Ten-day stretch, low-criticality only', icon: 'banknote', accent: 'var(--amber)', dim: 'var(--amber-dim)' }),
      A.kpiCard({ label: 'Discount offers in play', value: String(opp.eligibleCount), meta: 'of ' + withDiscount.length + ' offers reviewed', icon: 'badge-percent', accent: 'var(--blue)', dim: 'var(--cyan-dim)' })
    ]);

    X.bar('termsChart', {
      labels: withDiscount.map(function (s) { return s.name; }),
      datasets: [
        { label: 'Implied return', data: withDiscount.map(function (s) { return +(s.returnPct * 100).toFixed(1); }), colors: withDiscount.map(function (s) { return s.eligible ? t.green : t.amber; }) },
        { label: 'Hurdle', type: 'line', data: withDiscount.map(function () { return +(D.policy.discountHurdle * 100).toFixed(1); }), color: t.faint, order: 1 }
      ],
      legend: true,
      yTick: function (v) { return v + '%'; },
      x: { ticks: { maxRotation: 34, minRotation: 34, autoSkip: false, font: { size: 9.2, family: 'Inter' } } },
      tooltipCallbacks: { label: function (ctx) { return ' ' + ctx.dataset.label + ': ' + ctx.raw + '%'; } }
    });

    A.html(A.q('#termsTable tbody'), rows.map(function (s) {
      return '<tr class="clickable" data-sup="' + s.id + '">' +
        '<td><div class="cell-main">' + A.safe(s.name) + '</div><div class="cell-sub">' + A.safe(s.id) + ' · ' + C.entity(s.entity).short + '</div></td>' +
        '<td>' + A.safe(s.category) + '</td>' +
        '<td class="r">' + C.money(s.balance, 2) + '</td>' +
        '<td class="r">' + C.money(s.spend, 2) + '</td>' +
        '<td>Net ' + s.terms + (s.discountPct ? ' <span class="cell-sub">' + (s.discountPct * 100).toFixed(1) + '/' + s.discountDays + '</span>' : '') + '</td>' +
        '<td class="r">' + (s.discountPct ? C.pct(s.discountPct, 1) : '—') + '</td>' +
        '<td class="r">' + (s.discountPct ? C.pct(s.returnPct, 1) : '—') + '</td>' +
        '<td class="r">' + (s.saving ? '<b>' + C.money(s.saving, 2) + '</b>' : '—') + '</td>' +
        '<td>' + recBadge(s) + '</td></tr>';
    }).join(''));
    A.qa('[data-sup]').forEach(function (tr) {
      A.on(tr, 'click', function () { openSupplier(tr.getAttribute('data-sup')); });
    });

    A.insightList('termsInsights', [
      { tone: 'good', icon: 'percent', title: C.money(opp.discountSaving, 1) + ' a year from early-payment discounts', text: opp.eligibleCount + ' suppliers clear the ' + C.pct(D.policy.discountHurdle, 0) + ' hurdle. Capture discounts only where the implied return exceeds the cost of cash.' },
      { tone: 'warn', icon: 'handshake', title: C.money(opp.release, 1) + ' available from stretching payables', text: 'Extend ten days with low- and medium-criticality vendors. Protect high-criticality cloud, security and subcontractor suppliers from any stretch.' },
      { tone: 'info', icon: 'calendar-clock', title: 'DPO at ' + C.num(m.dpo, 1) + ' days vs ' + D.policy.dpoTarget + '-day target', text: m.dpo < D.policy.dpoTarget ? 'There is ' + C.num(D.policy.dpoTarget - m.dpo, 1) + ' days of headroom before payables reach target.' : 'At or above target; no further stretch is required to hit the CCC plan.' },
      { tone: 'info', icon: 'shield-check', title: 'Concentration guardrail', text: 'No single supplier exceeds ' + C.pct(0.16, 0) + ' of payables. Keep cloud and security vendors inside their contractual terms to avoid service credits.' }
    ]);

    A.html('termsPolicyBody',
      '<div class="kv">' +
        '<span class="k">Discount hurdle</span><span class="v">' + C.pct(D.policy.discountHurdle, 0) + ' annualised</span>' +
        '<span class="k">DSO target</span><span class="v">' + D.policy.dsoTarget + ' days</span>' +
        '<span class="k">DPO target</span><span class="v">' + D.policy.dpoTarget + ' days</span>' +
        '<span class="k">DIO target</span><span class="v">' + D.policy.dioTarget + ' days</span>' +
        '<span class="k">CCC target</span><span class="v">≤ ' + D.policy.cccTarget + ' days</span>' +
        '<span class="k">Payment run</span><span class="v">' + A.safe(D.policy.paymentRunDays) + '</span>' +
        '<span class="k">Overdue ceiling</span><span class="v">' + C.pct(D.policy.overdueLimit, 0) + ' of receivables</span>' +
        '<span class="k">Top-customer guardrail</span><span class="v">' + C.pct(D.policy.topCustomerLimit, 0) + ' of AR</span>' +
      '</div>' +
      '<div class="disclaimer mt-14">' + A.icon('info') + '<span>Discounts are taken only when the implied annualised return clears the hurdle. All stretches are subject to procurement and legal review.</span></div>');

    A.insightList('termsCalendar', [
      { tone: 'info', icon: 'calendar-days', title: 'Week 1 · CloudCore and SecureWorks', text: 'Confirm automatic early-payment capture for offers above the hurdle; verify remittance matching.' },
      { tone: 'info', icon: 'handshake', title: 'Week 2 · TalentBridge and Helios', text: 'Move to 2/10 net 60 and 1.5/10 net 60 capture. Model the cash impact before signing the addendum.' },
      { tone: 'warn', icon: 'clipboard-list', title: 'Week 3 · Brightline, Nexus, Apex', text: 'Open renewal conversations for a ten-day extension. Protect service levels and avoid any supply risk.' },
      { tone: 'good', icon: 'check-circle-2', title: 'Week 4 · Report to treasury', text: 'Book captured savings, update DPO and re-run the CCC path. Carry any missed offers into the next quarter.' }
    ]);

    A.on(A.byId('termsCsv'), 'click', function () {
      A.csv('payment-terms.csv', ['Supplier', 'Category', 'Balance', 'Annual spend', 'Terms', 'Discount %', 'Implied return', 'Annual saving', 'Recommendation'],
        rows.map(function (s) { return [s.name, s.category, s.balance, s.spend, s.terms, s.discountPct, s.returnPct.toFixed(4), s.saving.toFixed(0), s.action]; }));
    });
    A.on(A.byId('termsPrint'), 'click', A.print);
    A.on(A.byId('termsPolicy'), 'click', function () {
      A.modal({
        title: 'Payment terms policy', sub: C.entity(e).name + ' · treasury guardrails',
        body: '<div class="report-doc">' + A.safe(
          'Discount hurdle: ' + C.pct(D.policy.discountHurdle, 0) + ' annualised\n' +
          'DSO target: ' + D.policy.dsoTarget + ' days\nDPO target: ' + D.policy.dpoTarget + ' days\nDIO target: ' + D.policy.dioTarget + ' days\n' +
          'CCC target: ' + D.policy.cccTarget + ' days\nOverdue ceiling: ' + C.pct(D.policy.overdueLimit, 0) + ' of receivables\n' +
          'Top-customer guardrail: ' + C.pct(D.policy.topCustomerLimit, 0) + ' of AR\nPayment run: ' + D.policy.paymentRunDays + '\n\n' +
          'Rules:\n1. Capture an early-payment discount only when the implied annualised return exceeds the hurdle.\n' +
          '2. Never stretch high-criticality cloud, security or subcontractor vendors.\n' +
          '3. Any term extension requires procurement sign-off and a signed addendum.\n' +
          '4. Re-run the CCC path after each negotiation cycle.') + '</div>',
        footer: '<button class="btn" id="polPrint">' + A.icon('printer') + ' Print</button><button class="btn primary" id="polClose">Close</button>'
      });
      A.on(A.byId('polPrint'), 'click', A.print);
      A.on(A.byId('polClose'), 'click', A.closeOverlay);
    });
  }

  A.section('terms', render);
})();
