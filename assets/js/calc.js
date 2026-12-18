/* ============================================================================
   FPA AI — Working Capital Studio · calculation engine
   Pure functions over the deterministic WCD sample dataset.
   ========================================================================== */
window.WCC = (function () {
  'use strict';
  var D = window.WCD;

  function money(v, dp) {
    dp = dp == null ? 1 : dp;
    var n = Math.abs(v || 0);
    if (n >= 1e9) return '$' + (v / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (v / 1e6).toFixed(dp) + 'M';
    if (n >= 1e3) return '$' + (v / 1e3).toFixed(0) + 'K';
    return '$' + (v || 0).toFixed(0);
  }
  function moneyFull(v) {
    return '$' + Math.round(v || 0).toLocaleString('en-US');
  }
  function num(v, dp) { return (v || 0).toFixed(dp == null ? 1 : dp); }
  function pct(v, dp) { return ((v || 0) * 100).toFixed(dp == null ? 1 : dp) + '%'; }
  function signedMoney(v) { return (v >= 0 ? '+' : '−') + money(Math.abs(v)); }
  function signedPct(v) { return (v >= 0 ? '+' : '−') + Math.abs(v * 100).toFixed(1) + '%'; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function sum(arr, fn) { return arr.reduce(function (a, x) { return a + (fn ? fn(x) : x); }, 0); }

  function entity(id) {
    return D.entities.find(function (e) { return e.id === id; }) || D.entities[0];
  }
  function weight(id) { return entity(id).weight; }
  function scopeLabel(id) {
    var e = entity(id);
    return e.id === 'all' ? 'Group consolidated' : e.name;
  }

  function customers(entityId) {
    return D.customers.filter(function (c) { return entityId === 'all' || c.entity === entityId; });
  }
  function suppliers(entityId) {
    return D.suppliers.filter(function (s) { return entityId === 'all' || s.entity === entityId; });
  }
  function inventory(entityId) {
    var w = weight(entityId);
    return D.inventory.map(function (i) {
      return Object.assign({}, i, { value: i.value * w, excessValue: i.value * w * i.excess });
    });
  }

  /* --------------------------------------------------------------- metrics -- */
  function metrics(entityId) {
    var w = weight(entityId);
    var revenue = D.annual.revenue * w;
    var cogs = D.annual.cogs * w;
    var spend = D.annual.spend * w;
    var ar = sum(customers(entityId), function (c) { return c.balance; });
    var ap = sum(suppliers(entityId), function (s) { return s.balance; });
    var inv = sum(inventory(entityId), function (i) { return i.value; });
    var overdue = sum(customers(entityId), function (c) { return c.b1 + c.b2 + c.b3 + c.b4; });
    var dso = ar / revenue * 365;
    var dpo = ap / spend * 365;
    var dio = inv / cogs * 365;
    return {
      ar: ar, ap: ap, inv: inv, revenue: revenue, cogs: cogs, spend: spend,
      overdue: overdue, overduePct: ar ? overdue / ar : 0,
      dso: dso, dpo: dpo, dio: dio, ccc: dso + dio - dpo,
      netWorkingCapital: ar + inv - ap
    };
  }

  function kpis(entityId) {
    var m = metrics(entityId);
    var pol = D.policy;
    var opp = termsOpportunity(entityId);
    return [
      { label: 'Accounts receivable', value: money(m.ar, 1), sub: moneyFull(m.ar), icon: 'receipt-text', tone: 'blue', href: '#collections' },
      { label: 'Accounts payable', value: money(m.ap, 1), sub: moneyFull(m.ap), icon: 'credit-card', tone: 'violet', href: '#terms' },
      { label: 'Inventory & WIP', value: money(m.inv, 1), sub: moneyFull(m.inv), icon: 'boxes', tone: 'cyan', href: '#ccc' },
      { label: 'Net working capital', value: money(m.netWorkingCapital, 1), sub: 'AR + inventory − AP', icon: 'scale', tone: 'teal', href: '#overview' },
      { label: 'Cash conversion cycle', value: num(m.ccc, 1) + ' days', sub: 'Target ≤ ' + pol.cccTarget + ' days', icon: 'refresh-ccw', tone: m.ccc > pol.cccTarget ? 'amber' : 'green', href: '#ccc' },
      { label: 'Discount opportunity', value: money(opp.discountSaving, 1), sub: 'Annualised, hurdle ' + pct(pol.discountHurdle, 0), icon: 'percent', tone: 'green', href: '#terms' }
    ];
  }

  /* ----------------------------------------------------------------- aging -- */
  function aging(entityId) {
    var rows = customers(entityId);
    return {
      current: sum(rows, function (c) { return c.current; }),
      b1: sum(rows, function (c) { return c.b1; }),
      b2: sum(rows, function (c) { return c.b2; }),
      b3: sum(rows, function (c) { return c.b3; }),
      b4: sum(rows, function (c) { return c.b4; })
    };
  }

  function customerRows(entityId) {
    return customers(entityId).map(function (c) {
      var overdue = c.b1 + c.b2 + c.b3 + c.b4;
      var weightedDays = (c.b1 * 15 + c.b2 * 45 + c.b3 * 75 + c.b4 * 120) / (overdue || 1);
      var rank = overdue * (0.5 + c.risk / 100);
      var priority = rank >= 600000 ? 'High' : rank >= 250000 ? 'Medium' : 'Low';
      return Object.assign({}, c, {
        overdue: overdue, overduePct: c.balance ? overdue / c.balance : 0,
        avgDaysOverdue: weightedDays, rank: rank, priority: priority,
        utilisation: c.limit ? c.balance / c.limit : 0
      });
    }).sort(function (a, b) { return b.rank - a.rank; });
  }

  /* ------------------------------------------------------------- suppliers -- */
  function supplierRows(entityId) {
    return suppliers(entityId).map(function (s) {
      var returnPct = s.discountPct > 0 && s.terms > s.discountDays
        ? (s.discountPct / (1 - s.discountPct)) * 365 / (s.terms - s.discountDays) : 0;
      var eligible = returnPct > D.policy.discountHurdle;
      var saving = eligible ? s.spend * s.discountPct : 0;
      var stretchDays = (s.discountPct > 0 || s.criticality === 'High') ? 0 : 10;
      var release = s.spend / 365 * stretchDays;
      var action = eligible ? 'Take discount' : s.criticality === 'High' ? 'Maintain terms' : 'Negotiate +' + stretchDays + 'd';
      return Object.assign({}, s, {
        returnPct: returnPct, eligible: eligible, saving: saving, stretchDays: stretchDays,
        release: release, action: action
      });
    }).sort(function (a, b) { return b.saving - a.saving || b.spend - a.spend; });
  }

  function termsOpportunity(entityId) {
    var rows = supplierRows(entityId);
    var discountSaving = sum(rows.filter(function (s) { return s.eligible; }), function (s) { return s.saving; });
    var release = sum(rows.filter(function (s) { return !s.eligible; }), function (s) { return s.release; });
    return {
      discountSaving: discountSaving,
      release: release,
      stretchDays: 10,
      eligibleCount: rows.filter(function (s) { return s.eligible; }).length,
      total: discountSaving + release
    };
  }

  /* ------------------------------------------------------------ inventory -- */
  function inventoryRows(entityId) {
    return inventory(entityId).map(function (i) {
      var status = i.excess >= 0.15 ? 'Excess' : i.excess >= 0.08 ? 'Watch' : 'Healthy';
      return Object.assign({}, i, { status: status, cashOpportunity: i.excessValue });
    }).sort(function (a, b) { return b.value - a.value; });
  }

  /* --------------------------------------------------------------- history -- */
  function history(entityId) {
    var w = weight(entityId);
    return D.months.map(function (m, i) {
      return {
        month: m,
        dso: D.history.dso[i], dpo: D.history.dpo[i], dio: D.history.dio[i], ccc: D.history.ccc[i],
        ar: D.history.ar[i] * w, ap: D.history.ap[i] * w, inv: D.history.inv[i] * w
      };
    });
  }

  /* ---------------------------------------------------------------- levers -- */
  function levers(entityId) {
    var m = metrics(entityId);
    var pol = D.policy;
    var dsoGap = Math.max(0, m.dso - pol.dsoTarget);
    var dioGap = Math.max(0, m.dio - pol.dioTarget);
    var dpoGap = Math.max(0, pol.dpoTarget - m.dpo);
    return [
      { name: 'Collections sprint', days: 3, cash: m.revenue / 365 * 3, note: 'Top-10 accounts, executive sponsorship' },
      { name: 'Invoice-to-cash automation', days: 2, cash: m.revenue / 365 * 2, note: 'Auto-dunning and cash application' },
      { name: 'Inventory & WIP release', days: 3, cash: m.cogs / 365 * 3, note: 'Clear demo kit and aged WIP' },
      { name: 'Supplier terms alignment', days: Math.min(2, dpoGap), cash: m.spend / 365 * Math.min(2, dpoGap), note: 'Extend low-criticality vendors' }
    ];
  }

  function targetPath(entityId) {
    var m = metrics(entityId);
    var lv = levers(entityId);
    var gain = sum(lv, function (l) { return l.days; });
    var target = Math.max(D.policy.cccTarget, m.ccc - gain);
    return { current: m.ccc, gain: gain, target: target, cash: sum(lv, function (l) { return l.cash; }) };
  }

  /* -------------------------------------------------------------- insights -- */
  function insights(entityId) {
    var m = metrics(entityId);
    var rows = customerRows(entityId);
    var top = rows[0];
    var opp = termsOpportunity(entityId);
    var inv = inventoryRows(entityId);
    var worstInv = inv[0];
    var out = [];

    out.push({
      tone: m.ccc > D.policy.cccTarget ? 'warn' : 'good',
      icon: 'refresh-ccw',
      title: 'CCC at ' + num(m.ccc, 1) + ' days vs ' + D.policy.cccTarget + '-day target',
      text: 'Receivables drive ' + num(m.dso, 1) + ' days, inventory ' + num(m.dio, 1) + ' days and payables offset ' + num(m.dpo, 1) + ' days. Closing the gap releases ' + money(targetPath(entityId).cash, 1) + ' of one-off cash.'
    });
    if (top) {
      out.push({
        tone: top.priority === 'High' ? 'warn' : 'info',
        icon: 'hand-coins',
        title: 'Priority collection: ' + top.name,
        text: money(top.overdue, 1) + ' overdue across ' + num(top.avgDaysOverdue, 0) + ' days on average, ' + pct(top.overduePct, 0) + ' of the account balance. Owner ' + top.owner + '.'
      });
    }
    out.push({
      tone: 'good', icon: 'percent',
      title: opp.discountSaving > 0 ? money(opp.discountSaving, 1) + ' annual discount savings available' : 'No discount offers clear the hurdle',
      text: opp.eligibleCount + ' supplier' + (opp.eligibleCount === 1 ? '' : 's') + ' offer terms above the ' + pct(D.policy.discountHurdle, 0) + ' hurdle; a further ' + money(opp.release, 1) + ' can be released by stretching low-criticality payables.'
    });
    out.push({
      tone: worstInv.status === 'Excess' ? 'warn' : 'info', icon: 'boxes',
      title: worstInv.name + ' is the largest inventory lever',
      text: money(worstInv.value, 1) + ' on the balance sheet with ' + pct(worstInv.excess, 0) + ' excess and ' + num(worstInv.dio, 0) + ' days of inventory. ' + money(worstInv.cashOpportunity, 1) + ' is recoverable.'
    });
    out.push({
      tone: 'info', icon: 'shield-check',
      title: 'Overdue exposure ' + pct(m.overduePct, 1) + ' of receivables',
      text: pct(m.overduePct, 1) > D.policy.overdueLimit
        ? 'Above the ' + pct(D.policy.overdueLimit, 0) + ' policy ceiling. Escalate the top four accounts and pause new delivery where credit limits are breached.'
        : 'Within the ' + pct(D.policy.overdueLimit, 0) + ' policy ceiling. Keep the weekly collections cadence.'
    });
    return out;
  }

  /* ---------------------------------------------------------------- alerts -- */
  function alerts(entityId) {
    var m = metrics(entityId);
    var out = [];
    if (m.overduePct > D.policy.overdueLimit) {
      out.push({ tone: 'danger', title: 'Overdue AR above policy', meta: pct(m.overduePct, 1) + ' vs ' + pct(D.policy.overdueLimit, 0) + ' limit', view: 'collections' });
    }
    if (m.dso > D.policy.dsoTarget + 2) {
      out.push({ tone: 'warn', title: 'DSO above target', meta: num(m.dso, 1) + ' vs ' + D.policy.dsoTarget + ' days', view: 'collections' });
    }
    if (m.dio > D.policy.dioTarget + 2) {
      out.push({ tone: 'warn', title: 'Inventory days above target', meta: num(m.dio, 1) + ' vs ' + D.policy.dioTarget + ' days', view: 'ccc' });
    }
    var rows = customerRows(entityId);
    var high = rows.filter(function (c) { return c.priority === 'High'; });
    if (high.length) {
      out.push({ tone: 'warn', title: high.length + ' high-priority collections', meta: money(sum(high, function (c) { return c.overdue; }), 1) + ' overdue', view: 'collections' });
    }
    var opp = termsOpportunity(entityId);
    if (opp.discountSaving > 0) {
      out.push({ tone: 'info', title: 'Discount capture available', meta: money(opp.discountSaving, 1) + ' annual saving', view: 'terms' });
    }
    var worst = D.entities.filter(function (e) { return e.id !== 'all'; })
      .map(function (e) { return { e: e, m: metrics(e.id) }; })
      .sort(function (a, b) { return b.m.ccc - a.m.ccc; })[0];
    if (worst) {
      out.push({ tone: 'info', title: worst.e.short + ' has the longest CCC', meta: num(worst.m.ccc, 1) + ' days', view: 'ccc' });
    }
    return out;
  }

  /* --------------------------------------------------------------- copilot -- */
  function copilotReply(q, entityId) {
    var m = metrics(entityId);
    var pol = D.policy;
    var rows = customerRows(entityId);
    var opp = termsOpportunity(entityId);
    var path = targetPath(entityId);
    var label = entity(entityId).short;
    var s = (q || '').toLowerCase();

    if (s.indexOf('customer') >= 0 || s.indexOf('chase') >= 0 || s.indexOf('collect') >= 0) {
      var top = rows.slice(0, 3);
      return {
        tone: 'warn', title: 'Collections priority — ' + label,
        text: top.map(function (c) { return c.name + ' (' + money(c.overdue, 1) + ' overdue, ' + c.priority.toLowerCase() + ' priority)'; }).join('; ') + '. Start with the high-priority accounts, confirm invoice receipt, and agree dated payment plans before month-end.',
        metrics: [
          { label: 'Overdue', value: money(m.overdue, 1) },
          { label: 'Overdue %', value: pct(m.overduePct, 1) },
          { label: 'DSO', value: num(m.dso, 1) + 'd' }
        ],
        note: 'Use the Collections screen for owner, ageing and a one-click escalation pack.'
      };
    }
    if (s.indexOf('supplier') >= 0 || s.indexOf('term') >= 0 || s.indexOf('discount') >= 0) {
      var best = supplierRows(entityId).filter(function (x) { return x.eligible; }).slice(0, 3);
      return {
        tone: 'good', title: 'Supplier terms — ' + label,
        text: (best.length ? 'Take discounts from ' + best.map(function (x) { return x.name + ' (' + pct(x.returnPct, 1) + ' implied return)'; }).join(', ') + '. ' : 'No discounts clear the hurdle; ') + 'Stretching low-criticality payables by ten days releases a further ' + money(opp.release, 1) + ' once.',
        metrics: [
          { label: 'Discount saving', value: money(opp.discountSaving, 1) + '/yr' },
          { label: 'Payables release', value: money(opp.release, 1) },
          { label: 'DPO', value: num(m.dpo, 1) + 'd' }
        ],
        note: 'Protect critical cloud and subcontractor vendors from any stretch.'
      };
    }
    if (s.indexOf('entity') >= 0 || s.indexOf('worst') >= 0 || s.indexOf('region') >= 0) {
      var ranking = D.entities.filter(function (e) { return e.id !== 'all'; })
        .map(function (e) { return { name: e.short, m: metrics(e.id) }; })
        .sort(function (a, b) { return b.m.ccc - a.m.ccc; });
      return {
        tone: 'info', title: 'Entity working-capital ranking',
        text: ranking.map(function (r) { return r.name + ' ' + num(r.m.ccc, 1) + ' days'; }).join(' · ') + '. The longest cycle carries the largest release opportunity; compare it against its revenue share before setting local targets.',
        metrics: ranking.slice(0, 3).map(function (r) { return { label: r.name, value: num(r.m.ccc, 1) + 'd' }; }),
        note: 'Switch the entity picker to inspect the full P&L, ageing and supplier mix.'
      };
    }
    if (s.indexOf('stuck') >= 0 || s.indexOf('receivable') >= 0 || s.indexOf('overdue') >= 0 || s.indexOf('cash') >= 0) {
      return {
        tone: m.overduePct > pol.overdueLimit ? 'warn' : 'info',
        title: 'Cash trapped in working capital — ' + label,
        text: money(m.overdue, 1) + ' sits in overdue receivables (' + pct(m.overduePct, 1) + ' of AR) and ' + money(sum(inventoryRows(entityId), function (i) { return i.cashOpportunity; }), 1) + ' in excess inventory. The CCC plan can release ' + money(path.cash, 1) + ' in one-off cash.',
        metrics: [
          { label: 'Overdue AR', value: money(m.overdue, 1) },
          { label: 'Excess inventory', value: money(sum(inventoryRows(entityId), function (i) { return i.cashOpportunity; }), 1) },
          { label: 'Release plan', value: money(path.cash, 1) }
        ],
        note: 'Collections and inventory actions are the fastest levers; payment-term changes take one negotiation cycle.'
      };
    }
    if (s.indexOf('target') >= 0 || s.indexOf('plan') >= 0 || s.indexOf('cc') >= 0 || s.indexOf('conversion') >= 0) {
      return {
        tone: m.ccc > pol.cccTarget ? 'warn' : 'good',
        title: 'Path to the ' + pol.cccTarget + '-day CCC target',
        text: 'Current CCC is ' + num(m.ccc, 1) + ' days. The four-lever plan saves ' + num(path.gain, 1) + ' days and reaches ' + num(path.target, 1) + ' days, releasing ' + money(path.cash, 1) + '. Track DSO weekly and DIO monthly; payment terms move slowest.',
        metrics: [
          { label: 'Current', value: num(m.ccc, 1) + 'd' },
          { label: 'Plan', value: num(path.target, 1) + 'd' },
          { label: 'Cash release', value: money(path.cash, 1) }
        ],
        note: 'Open the Cash Conversion Cycle screen for the lever-by-lever bridge.'
      };
    }
    return {
      tone: 'info', title: 'Working capital snapshot — ' + label,
      text: 'Receivables are ' + money(m.ar, 1) + ', payables ' + money(m.ap, 1) + ' and inventory ' + money(m.inv, 1) + '. CCC is ' + num(m.ccc, 1) + ' days against a ' + pol.cccTarget + '-day target, with ' + money(m.overdue, 1) + ' overdue.',
      metrics: [
        { label: 'AR', value: money(m.ar, 1) },
        { label: 'AP', value: money(m.ap, 1) },
        { label: 'CCC', value: num(m.ccc, 1) + 'd' }
      ],
      note: 'Ask about collections, supplier terms, inventory, entities or the CCC target.'
    };
  }

  return {
    money: money, moneyFull: moneyFull, num: num, pct: pct,
    signedMoney: signedMoney, signedPct: signedPct, clamp: clamp, sum: sum,
    entity: entity, weight: weight, scopeLabel: scopeLabel,
    customers: customers, suppliers: suppliers, inventory: inventory,
    metrics: metrics, kpis: kpis, aging: aging,
    customerRows: customerRows, supplierRows: supplierRows,
    termsOpportunity: termsOpportunity,
    inventoryRows: inventoryRows,
    history: history, levers: levers, targetPath: targetPath,
    insights: insights, alerts: alerts, copilotReply: copilotReply
  };
})();
