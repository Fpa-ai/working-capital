/* ============================================================================
   FPA AI — Working Capital Studio · sample dataset
   Company: SAPBDC Consulting LLC — a US-based entity (Delaware).
   All amounts in USD. Deterministic sample data derived from a stable hash,
   never Math.random(), so every load shows identical numbers.
   ========================================================================== */
window.WCD = (function () {
  'use strict';

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967296;
  }
  function rand(key) { return hash(key); }
  function signed(key, spread) { return (rand(key) - 0.5) * 2 * spread; }

  var D = {};
  D.hash = hash; D.rand = rand; D.signed = signed;

  /* ------------------------------------------------------------- calendar -- */
  D.months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  D.monthsLong = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  D.quarters = ['Q1', 'Q2', 'Q3', 'Q4'];
  D.fy = 2026;
  D.todayLong = '5 November 2026';
  D.closedThrough = 8;
  D.currentMonth = 9;

  /* ------------------------------------------------------------- org info -- */
  D.org = {
    name: 'SAPBDC Consulting LLC',
    entityType: 'US-based entity · Delaware limited liability company',
    hq: 'Wilmington, Delaware · United States',
    reportingCurrency: 'USD',
    fiscalYear: 'FY2026 (calendar year, Jan–Dec)'
  };

  D.entities = [
    { id: 'all', code: 'GROUP', name: 'Group consolidated', short: 'Group', weight: 1.00, region: 'Global' },
    { id: 'us', code: 'SBC-US', name: 'SAPBDC Consulting LLC (US HQ)', short: 'United States', weight: 0.56, region: 'North America' },
    { id: 'ca', code: 'SBC-CA', name: 'SAPBDC Consulting Canada Ltd.', short: 'Canada', weight: 0.13, region: 'North America' },
    { id: 'uk', code: 'SBC-UK', name: 'SAPBDC Consulting UK Ltd.', short: 'United Kingdom', weight: 0.20, region: 'EMEA' },
    { id: 'in', code: 'SBC-IN', name: 'SAPBDC Consulting India Pvt Ltd.', short: 'India', weight: 0.06, region: 'APAC' },
    { id: 'ae', code: 'SBC-AE', name: 'SAPBDC Consulting Middle East FZE', short: 'Middle East', weight: 0.05, region: 'EMEA' }
  ];

  /* --------------------------------------------------------- annual anchors -- */
  D.annual = { revenue: 176000000, cogs: 88000000, opex: 69000000, spend: 157000000, ebitdaMargin: 0.163 };

  D.policy = {
    dsoTarget: 42, dpoTarget: 48, dioTarget: 52, cccTarget: 46,
    overdueLimit: 0.25, discountHurdle: 0.08, topCustomerLimit: 0.18,
    paymentRunDays: 'Tue & Thu'
  };

  /* ------------------------------------------------------------ customers -- */
  /* buckets: current, b1 (1–30), b2 (31–60), b3 (61–90), b4 (90+)             */
  D.customers = [
    { id: 'C-1001', name: 'Meridian Health Systems', entity: 'us', segment: 'Healthcare', terms: 45, owner: 'J. Alvarez', rating: 'A', risk: 28, limit: 4200000, current: 2100000, b1: 700000, b2: 400000, b3: 180000, b4: 70000 },
    { id: 'C-1002', name: 'Northwind Logistics', entity: 'us', segment: 'Transport', terms: 30, owner: 'K. Russo', rating: 'BBB', risk: 46, limit: 3000000, current: 1600000, b1: 620000, b2: 360000, b3: 140000, b4: 60000 },
    { id: 'C-1003', name: 'Cobalt Energy', entity: 'ca', segment: 'Energy', terms: 60, owner: 'M. Chen', rating: 'A-', risk: 33, limit: 2500000, current: 1200000, b1: 520000, b2: 300000, b3: 90000, b4: 40000 },
    { id: 'C-1004', name: 'Aster Retail Group', entity: 'uk', segment: 'Retail', terms: 45, owner: 'S. Patel', rating: 'A', risk: 24, limit: 2900000, current: 1850000, b1: 480000, b2: 210000, b3: 70000, b4: 30000 },
    { id: 'C-1005', name: 'Vantage Financial', entity: 'us', segment: 'Financial services', terms: 30, owner: 'J. Alvarez', rating: 'AA-', risk: 18, limit: 2400000, current: 1400000, b1: 380000, b2: 140000, b3: 40000, b4: 20000 },
    { id: 'C-1006', name: 'Helix Biotech', entity: 'us', segment: 'Life sciences', terms: 60, owner: 'R. Nair', rating: 'BB', risk: 58, limit: 1900000, current: 900000, b1: 430000, b2: 250000, b3: 90000, b4: 50000 },
    { id: 'C-1007', name: 'Kestrel Manufacturing', entity: 'uk', segment: 'Manufacturing', terms: 45, owner: 'S. Patel', rating: 'BBB', risk: 38, limit: 1800000, current: 1050000, b1: 330000, b2: 150000, b3: 80000, b4: 40000 },
    { id: 'C-1008', name: 'Orbit Media', entity: 'us', segment: 'Media', terms: 30, owner: 'K. Russo', rating: 'B+', risk: 66, limit: 1500000, current: 700000, b1: 380000, b2: 210000, b3: 90000, b4: 40000 },
    { id: 'C-1009', name: 'Summit Education', entity: 'ca', segment: 'Education', terms: 60, owner: 'M. Chen', rating: 'A-', risk: 30, limit: 1400000, current: 760000, b1: 230000, b2: 100000, b3: 40000, b4: 20000 },
    { id: 'C-1010', name: 'Indus Systems', entity: 'in', segment: 'Technology', terms: 45, owner: 'R. Nair', rating: 'BB+', risk: 49, limit: 1200000, current: 520000, b1: 240000, b2: 130000, b3: 60000, b4: 30000 },
    { id: 'C-1011', name: 'Dune Hospitality', entity: 'ae', segment: 'Hospitality', terms: 30, owner: 'A. Haddad', rating: 'BB', risk: 57, limit: 1100000, current: 410000, b1: 250000, b2: 140000, b3: 60000, b4: 30000 },
    { id: 'C-1012', name: 'Pioneer Utilities', entity: 'us', segment: 'Utilities', terms: 60, owner: 'J. Alvarez', rating: 'A+', risk: 20, limit: 1000000, current: 610000, b1: 170000, b2: 70000, b3: 20000, b4: 10000 }
  ];
  D.customers.forEach(function (c) { c.balance = c.current + c.b1 + c.b2 + c.b3 + c.b4; });

  /* ------------------------------------------------------------- suppliers -- */
  D.suppliers = [
    { id: 'S-2001', name: 'CloudCore Infrastructure', entity: 'us', category: 'Cloud & hosting', terms: 30, discountPct: 0, discountDays: 0, spend: 18000000, balance: 3900000, onTime: 0.98, criticality: 'High' },
    { id: 'S-2002', name: 'TalentBridge Partners', entity: 'us', category: 'Subcontractors', terms: 60, discountPct: 0.02, discountDays: 10, spend: 12500000, balance: 3200000, onTime: 0.93, criticality: 'High' },
    { id: 'S-2003', name: 'Helios Data Services', entity: 'uk', category: 'Data & licences', terms: 60, discountPct: 0.015, discountDays: 10, spend: 9000000, balance: 2600000, onTime: 0.95, criticality: 'Medium' },
    { id: 'S-2004', name: 'Apex Real Estate', entity: 'us', category: 'Facilities', terms: 30, discountPct: 0, discountDays: 0, spend: 8200000, balance: 2200000, onTime: 0.99, criticality: 'Medium' },
    { id: 'S-2005', name: 'SecureWorks IT', entity: 'us', category: 'IT & security', terms: 45, discountPct: 0.01, discountDays: 10, spend: 6100000, balance: 1900000, onTime: 0.96, criticality: 'High' },
    { id: 'S-2006', name: 'Brightline Marketing', entity: 'ca', category: 'Marketing', terms: 30, discountPct: 0, discountDays: 0, spend: 5200000, balance: 1700000, onTime: 0.92, criticality: 'Low' },
    { id: 'S-2007', name: 'Global Travel Management', entity: 'uk', category: 'Travel', terms: 30, discountPct: 0.02, discountDays: 7, spend: 4100000, balance: 1400000, onTime: 0.94, criticality: 'Low' },
    { id: 'S-2008', name: 'Nexus Legal LLP', entity: 'us', category: 'Legal & advisory', terms: 60, discountPct: 0, discountDays: 0, spend: 3800000, balance: 1300000, onTime: 0.97, criticality: 'Medium' },
    { id: 'S-2009', name: 'Deccan Delivery Collective', entity: 'in', category: 'Subcontractors', terms: 45, discountPct: 0.01, discountDays: 15, spend: 3400000, balance: 1100000, onTime: 0.90, criticality: 'Medium' },
    { id: 'S-2010', name: 'Gulf Facilities Co.', entity: 'ae', category: 'Facilities', terms: 30, discountPct: 0, discountDays: 0, spend: 2600000, balance: 900000, onTime: 0.93, criticality: 'Low' }
  ];

  /* -------------------------------------------------------------- inventory -- */
  D.inventory = [
    { id: 'wip', name: 'Client work in progress', value: 5400000, dio: 48, turns: 7.6, excess: 0.06, note: 'Unbilled delivery on fixed-fee engagements' },
    { id: 'platform', name: 'Platform licences & hardware', value: 3600000, dio: 62, turns: 5.9, excess: 0.14, note: 'Enterprise appliances and third-party licences' },
    { id: 'demo', name: 'Demo & evaluation kit', value: 2200000, dio: 88, turns: 4.1, excess: 0.22, note: 'Field evaluation units and showcase equipment' },
    { id: 'training', name: 'Training materials', value: 2000000, dio: 44, turns: 8.3, excess: 0.04, note: 'Certification kits and courseware inventory' }
  ];

  /* --------------------------------------------------------- monthly history -- */
  /* Jan..Dec: days are ratios; balances in USD for the group entity.          */
  D.history = {
    dso: [41.2, 42.1, 43.0, 42.4, 44.1, 45.0, 45.8, 45.1, 44.6, 45.0, 44.4, 43.8],
    dpo: [47.2, 47.0, 46.4, 46.1, 45.3, 46.0, 46.2, 45.4, 46.1, 46.6, 47.0, 47.4],
    dio: [51.4, 52.0, 52.9, 52.3, 53.8, 54.8, 55.6, 55.1, 54.6, 54.9, 54.2, 53.6],
    ar: [19.8e6, 20.3e6, 20.7e6, 20.4e6, 21.2e6, 21.7e6, 22.1e6, 21.7e6, 21.5e6, 21.7e6, 21.4e6, 21.1e6],
    ap: [18.9e6, 18.8e6, 18.6e6, 18.4e6, 18.1e6, 18.4e6, 18.5e6, 18.2e6, 18.4e6, 18.7e6, 18.9e6, 19.0e6],
    inv: [12.4e6, 12.5e6, 12.7e6, 12.6e6, 13.0e6, 13.2e6, 13.4e6, 13.3e6, 13.2e6, 13.3e6, 13.1e6, 12.9e6]
  };
  D.history.ccc = D.history.dso.map(function (v, i) { return v + D.history.dio[i] - D.history.dpo[i]; });

  /* -------------------------------------------------------------- complaints -- */
  D.copilotPrompts = [
    'What is our cash conversion cycle?',
    'Which customers should we chase first?',
    'Where can we save on supplier terms?',
    'How much cash is stuck in receivables?',
    'Which entity has the weakest working capital?',
    'What is the plan to hit the CCC target?'
  ];

  D.disclaimer = 'SAPBDC Consulting LLC is a US-based entity. Figures shown are illustrative sample data generated in your browser — no ERP, bank or AP/AR system is connected and no money can move.';

  return D;
})();
