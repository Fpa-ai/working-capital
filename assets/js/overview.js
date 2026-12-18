/* Working Capital — overview section */
(function () {
  'use strict';
  var A = window.WCApp, C = window.WCC, D = window.WCD, X = window.FPCharts;

  function render() {
    var e = A.state.entityId, m = C.metrics(e), t = X.theme(), pol = D.policy;
    var path = C.targetPath(e);
    var opp = C.termsOpportunity(e);

    A.kpiGrid('wcKpiGrid', C.kpis(e).map(function (k) {
      var tone = A.tone(k.tone);
      return A.kpiCard({
        label: k.label, value: k.value, icon: k.icon,
        meta: '<span class="num">' + A.safe(k.sub) + '</span>',
        accent: tone.accent, dim: tone.dim
      });
    }));

    var hist = C.history(e);
    X.line('cccTrend', {
      labels: hist.map(function (h) { return h.month; }),
      datasets: [
        { label: 'CCC', data: hist.map(function (h) { return +h.ccc.toFixed(1); }), color: t.amber, width: 2.4, pointRadius: 2 },
        { label: 'Target', data: hist.map(function () { return pol.cccTarget; }), color: t.faint, dash: [5, 5], width: 1.5, points: false }
      ],
      yTick: function (v) { return v + 'd'; }
    });

    var mix = [
      { label: 'Receivables', value: m.ar, color: t.cyan },
      { label: 'Inventory & WIP', value: m.inv, color: t.violet },
      { label: 'Payables', value: m.ap, color: t.green }
    ];
    X.doughnut('wcMix', {
      labels: mix.map(function (x) { return x.label; }),
      data: mix.map(function (x) { return Math.round(x.value); }),
      colors: mix.map(function (x) { return x.color; }),
      legendPosition: 'bottom',
      tooltipCallbacks: { label: function (ctx) { return ' ' + ctx.label + ': ' + C.money(ctx.raw, 1); } }
    });

    var ag = C.aging(e);
    X.bar('wcAging', {
      labels: ['Current', '1–30', '31–60', '61–90', '90+'],
      datasets: [{
        label: 'Outstanding', data: [ag.current, ag.b1, ag.b2, ag.b3, ag.b4],
        colors: [t.green, t.cyan, t.amber, t.red, '#B91C1C']
      }],
      legend: false,
      yTick: function (v) { return C.money(v, 0); },
      tooltipCallbacks: { label: function (ctx) { return ' ' + C.money(ctx.raw, 2); } }
    });

    A.insightList('wcInsights', C.insights(e));
    A.listAlerts('wcAlertList');

    var ents = D.entities;
    A.html(A.q('#entityTable tbody'), ents.map(function (en) {
      var em = C.metrics(en.id);
      var verdict = em.ccc <= pol.cccTarget ? ['green', 'On target'] : em.ccc <= pol.cccTarget + 6 ? ['amber', 'Watch'] : ['red', 'Action'];
      return '<tr>' +
        '<td><div class="cell-main">' + A.safe(en.short) + '</div><div class="cell-sub">' + A.safe(en.code) + '</div></td>' +
        '<td class="r">' + C.money(em.ar, 1) + '</td>' +
        '<td class="r">' + C.money(em.ap, 1) + '</td>' +
        '<td class="r">' + C.money(em.inv, 1) + '</td>' +
        '<td class="r">' + C.num(em.dso, 1) + '</td>' +
        '<td class="r">' + C.num(em.dpo, 1) + '</td>' +
        '<td class="r">' + C.num(em.dio, 1) + '</td>' +
        '<td class="r"><b>' + C.num(em.ccc, 1) + '</b></td>' +
        '<td><span class="badge ' + verdict[0] + '">' + verdict[1] + '</span></td></tr>';
    }).join(''));
    A.refreshIcons();

    A.html('cccFoot', '<span>' + A.icon('activity') + ' Current CCC <b class="num">' + C.num(m.ccc, 1) + ' days</b> · ' +
      'DSO ' + C.num(m.dso, 1) + ' + DIO ' + C.num(m.dio, 1) + ' − DPO ' + C.num(m.dpo, 1) + '</span>' +
      '<span style="margin-left:auto">Target ≤ ' + pol.cccTarget + ' days · plan releases ' + C.money(path.cash, 1) + '</span>');
    A.html('mixFoot', '<span>Net working capital <b class="num">' + C.money(m.netWorkingCapital, 1) + '</b></span>' +
      '<span style="margin-left:auto">Overdue ' + C.pct(m.overduePct, 1) + '</span>');
    A.html('wcDisc', D.disclaimer);
    A.refreshIcons();

    A.on(A.byId('ovCsv'), 'click', function () {
      var rows = ents.map(function (en) {
        var em = C.metrics(en.id);
        return [en.name, em.ar, em.ap, em.inv, em.dso.toFixed(1), em.dpo.toFixed(1), em.dio.toFixed(1), em.ccc.toFixed(1)];
      });
      A.csv('working-capital-overview.csv', ['Entity', 'AR', 'AP', 'Inventory', 'DSO', 'DPO', 'DIO', 'CCC'], rows);
    });
    A.on(A.byId('ovPrint'), 'click', A.print);
    A.on(A.byId('ovAlerts'), 'click', A.openAlerts);
    A.on(A.byId('ovAlerts2'), 'click', A.openAlerts);
    A.on(A.byId('entityCsv'), 'click', function () {
      var rows = ents.map(function (en) {
        var em = C.metrics(en.id);
        return [en.name, em.ar, em.ap, em.inv, em.dso.toFixed(1), em.dpo.toFixed(1), em.dio.toFixed(1), em.ccc.toFixed(1)];
      });
      A.csv('entity-working-capital.csv', ['Entity', 'AR', 'AP', 'Inventory', 'DSO', 'DPO', 'DIO', 'CCC'], rows);
    });
  }

  A.section('overview', render);
})();
