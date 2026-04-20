/* ───────── Data model ─────────
 *
 * state: 'ready' | 'sync' | 'int'
 *   ready → open, data synced by default
 *   sync  → requires turning on sync (on-demand category)
 *   int   → requires 3rd-party integration
 *
 * Each report lives once in a data-type CATEGORY, and is
 * cross-referenced by name from the job (outcome) buckets.
 */

const CATEGORIES = [
  { id:'inventory', name:'Inventory', icon:'box', color:'blue',
    desc:'Stock levels, cost & availability',
    reports:[
      {n:'Inventory on Hand'}, {n:'Inventory Sale Value Report'},
      {n:'Inventory Cost Report'}, {n:'Out of Stock Product'},
      {n:'Inventory Level Indicator'}, {n:'Inventory by Location'},
      {n:'Inventory by Product Type'}, {n:'Low Stock Product'},
      {n:'Inventory Re-Order Point'}, {n:'Inventory Status'},
      {n:'Inventory by Collections'},
      {n:'Inventory Transfers', state:'sync'},
      {n:'Inventory Shipments', state:'sync'},
      {n:'ABC Analysis'},
    ]
  },
  { id:'sales', name:'Sales & Orders', icon:'chart', color:'green',
    desc:'Revenue, orders, staff & channel performance',
    reports:[
      {n:'Last 24 Hours Orders'}, {n:'Last 30 days Sales Summary'},
      {n:'Order Report'}, {n:'Finance Summary Report'},
      {n:'Sales by Product'}, {n:'Sales by Variant'},
      {n:'Sales by Vendor'}, {n:'Sales by POS'},
      {n:'Sales by Staff'}, {n:'Sales by Discount Code'},
      {n:'Sales by Channel'}, {n:'Sales by Customer'},
      {n:'Refund Report'}, {n:'Commission Report'},
      {n:'Completed Draft Order'},
      {n:'Order Tags and Line Item Properties'},
      {n:'Sales by Collections'}, {n:'Sales Over Time'},
      {n:'Sales by Billing Location'},
      {n:'Sales by Checkout Currency'},
      {n:'Detailed Sales Report'},
      {n:'Weekly Sales Pattern'},
      {n:'Order vs Return (Monthly)'},
      {n:'Sales by Fulfillment Location'},
      {n:'Retail sales by staff attributed to sale'},
      {n:'Retail sales by staff at register (daily)'},
      {n:'Retail sales by staff at register'},
      {n:'Payment outstanding'}, {n:'Payment Term'}, {n:'Payment Due on'},
      {n:'Cash Tracking'}, {n:'Cogs Report'},
      {n:'Bundle item vs Non-bundle item sales', state:'sync'},
      {n:'Deleted products in Order'},
      {n:'Orders over time'},
    ]
  },
  { id:'product', name:'Product & Variant SKU', icon:'tag', color:'purple',
    desc:'Product-level sales, analysis & tagging',
    reports:[
      {n:'Best Selling Products'}, {n:'Total Products Sold'},
      {n:'Never Sold Products'}, {n:'All Product'},
      {n:'Products by Vendor'}, {n:'Products by Product Type'},
      {n:'Sales by Product (existing products)'},
      {n:'Sales by Product Variant (existing skus)'},
      {n:'Shopify Market - Product Variants'},
      {n:'Shopify Bundle Products', state:'sync'},
      {n:'Product Return Rate'},
      {n:'Product Combination'},
      {n:'Products by Tags'},
      {n:'Deleted product list'},
    ]
  },
  { id:'fulfillment', name:'Fulfillment', icon:'truck', color:'amber',
    desc:'Picks, ships & delivery status',
    reports:[
      {n:'Unfulfilled Orders'}, {n:'Orders Paid But Not Fulfilled'},
      {n:'Orders Pending Fulfilment'}, {n:'Shipping Report'},
      {n:'Shipping Label Cost Report', state:'sync'},
      {n:'Partially Shipped'},
    ]
  },
  { id:'customer', name:'Customers', icon:'user', color:'cyan',
    desc:'Retention, value & cohort insights',
    reports:[
      {n:'Customer Information'}, {n:'Most Valuable Customers'},
      {n:'Returning Customers'}, {n:'First Time Order Customers'},
      {n:'Outstanding Customer Payments'},
      {n:'First Time vs Returning Customers sales'},
      {n:'Customers by Location'},
      {n:'Customer Store Credit'},
      {n:'Store Credit Transactions'},
    ]
  },
  { id:'journey', name:'Customer Journey', icon:'route', color:'purple',
    desc:'Attribution, UTM & traffic sources',
    reports:[
      {n:'UTM Report'}, {n:'Customer Journey'},
      {n:'Sales by Referring Site'}, {n:'Sales by UTM Source'},
      {n:'Sales by UTM Medium'}, {n:'Sales by UTM Campaign'},
    ]
  },
  { id:'tax', name:'Tax', icon:'receipt', color:'rose',
    desc:'Jurisdictional & channel tax reports',
    reports:[
      {n:'Tax Report'}, {n:'Product Tax Report'},
      {n:'Tax by State'}, {n:'Tax by Country'},
      {n:'Canadian Tax Report'}, {n:'USA Tax collected (Shopify)'},
      {n:'United state Sales Tax'},
      {n:'Tax report without cancelled orders'},
      {n:'IOSS Tax Report'},
    ]
  },
  { id:'transactions', name:'Transactions & Billing', icon:'card', color:'slate',
    desc:'Gateway, reconciliation & payment status',
    reports:[
      {n:'Successful Transactions'}, {n:'Failed Transactions'},
      {n:'Pending Transactions'},
      {n:'Paypal Details and Reconciliation'},
      {n:'Stripe Details and Reconciliation'},
      {n:'Payment Gateway Report'},
      {n:'Total Transaction Value by Gateway'},
      {n:'Gift Card Transactions'},
    ]
  },
  { id:'payouts', name:'Payouts & Reconciliation', icon:'bank', color:'teal',
    desc:'Shopify & Paypal payouts, order-level',
    reports:[
      {n:'Shopify Payout Report'},
      {n:'Shopify Payment Transaction Export'},
      {n:'Payout Order Report'},
    ]
  },
  { id:'tag', name:'Tag Reports', icon:'tag2', color:'purple',
    desc:'Sales attributed to tags',
    reports:[
      {n:'Sales by Product Tag Group'},
      {n:'Sales by Customer Tag Group'},
      {n:'Sales by Order Tag Group'},
      {n:'Sales Attributed to Each Product Tag'},
      {n:'Sales Attributed to Each Customer Tag'},
      {n:'Sales Attributed to Each Order Tag'},
    ]
  },
  { id:'collection', name:'Collection Reports', icon:'folder', color:'purple',
    desc:'Sales & inventory by collection',
    reports:[
      {n:'Sales by Collections'}, {n:'Best Selling Collections'},
      {n:'Product by Collections'}, {n:'Sales Attributed to Marketing'},
      {n:'Inventory by Collections'},
      {n:'Sales by Collection Group'},
      {n:'Sales Attributed to Each Custom Collections'},
      {n:'Sales Attributed to Each Smart Collections'},
    ]
  },
  { id:'abandoned', name:'Abandoned Cart', icon:'cart', color:'orange',
    desc:'Checkout abandonment & recovery',
    reports:[
      {n:'Abandoned Checkout Report', state:'sync'},
      {n:'Daily checkout summary', state:'sync'},
      {n:'Order Lifecycle Report', state:'sync'},
    ]
  },
  { id:'customprop', name:'Custom Properties', icon:'sliders', color:'slate',
    desc:'Metafields, line-item properties, note attributes',
    reports:[
      {n:'Line Item properties'},
      {n:'Note Attributes (Additional Information)'},
      {n:'Sales and Product Metafields'},
      {n:'Sales and Order Metafields'},
      {n:'Sales and Customer Metafields'},
      {n:'All Product Metafields'},
      {n:'All variant Metafields'},
      {n:'All customer Metafields'},
    ]
  },
  { id:'giftcard', name:'Gift Cards', icon:'gift', color:'rose',
    desc:'Issuance, redemption & balances',
    reports:[
      {n:'Expired or Unused Gift Cards', state:'sync'},
      {n:'Gift Card Issuance and Activation', state:'sync'},
      {n:'Gift Card Redemption by Customer', state:'sync'},
      {n:'Gift Card Report overview', state:'sync'},
    ]
  },
  { id:'imports', name:'Import Feeds / Templates', icon:'download', color:'slate',
    desc:'Accounting-ready exports',
    reports:[
      {n:'Xero inventory Items Import'},
      {n:'QuickBooks Product Import'},
      {n:'QuickBooks Customer Import'},
      {n:'QuickBooks Invoices'},
      {n:'Xero Sales Invoice'},
    ]
  },
  { id:'disputes', name:'Disputes', icon:'shield', color:'rose',
    desc:'Chargebacks & outcomes',
    reports:[
      {n:'Chargeback Win'}, {n:'Chargeback Lost'},
      {n:'Chargeback Overview Report'},
    ]
  },
  // ─── Integrations (state: 'int') ───
  { id:'shipping-int', name:'Shipping Integrations', icon:'ship', color:'slate',
    desc:'Ship Station carrier data',
    integration:'Ship Station',
    reports:[
      {n:'Ship Station Detailed', state:'int', int:'Ship Station'},
      {n:'Ship Station Orders', state:'int', int:'Ship Station'},
    ]
  },
  { id:'inventory-int', name:'Inventory Integrations', icon:'box', color:'slate',
    desc:'Stocky warehouse sync',
    integration:'Stocky',
    reports:[
      {n:'Stocky Transfer Report', state:'int', int:'Stocky'},
      {n:'Stocky Adjustments Report', state:'int', int:'Stocky'},
    ]
  },
  { id:'marketing-int', name:'Marketing Integrations', icon:'megaphone', color:'slate',
    desc:'TikTok & Google Ads performance',
    reports:[
      {n:'TikTok Stats Report', state:'int', int:'TikTok'},
      {n:'Google Ads Conversion - Updated', state:'int', int:'Google Ads'},
      {n:'Google Ads spend and Conversions', state:'int', int:'Google Ads'},
    ]
  },
  { id:'ga4', name:'GA4 Integration', icon:'megaphone', color:'slate',
    desc:'Attribution, visitors, conversions',
    integration:'Google Analytics 4',
    reports:[
      {n:'Attribution Metrics', state:'int', int:'GA4'},
      {n:'Daily Visitor Metrics', state:'int', int:'GA4'},
      {n:'Product Conversion', state:'int', int:'GA4'},
      {n:'Campaign Performance', state:'int', int:'GA4'},
      {n:'Channel Performance', state:'int', int:'GA4'},
    ]
  },
  { id:'returns-int', name:'Returns Integrations', icon:'return', color:'slate',
    desc:'Return Prime & Loop Returns',
    reports:[
      {n:'Detailed Return Report', state:'int', int:'Return Prime'},
      {n:'Return By Type', state:'int', int:'Return Prime'},
      {n:'Return Outcome Overview', state:'int', int:'Loop Returns'},
      {n:'Daily Refunds', state:'int', int:'Loop Returns'},
      {n:'Return Reason Analysis', state:'int', int:'Loop Returns'},
    ]
  },
  { id:'payment-int', name:'Payment Integrations', icon:'card', color:'slate',
    desc:'PayPal & Stripe detail',
    reports:[
      {n:'PayPal Summary Report', state:'int', int:'PayPal'},
      {n:'PayPal Liabilities Report', state:'int', int:'PayPal'},
      {n:'Stripe Transaction Report', state:'int', int:'Stripe'},
      {n:'Stripe Transactions Via Shopify', state:'int', int:'Stripe'},
    ]
  },
  { id:'other-int', name:'Other Integrations', icon:'plug', color:'slate',
    desc:'Amazon, Pinterest, Klarna, Easy Shipments',
    reports:[
      {n:'Authorize.net Charges', state:'int', int:'Authorize.net'},
      {n:'Easy Shipments Report', state:'int', int:'Easy Shipments'},
      {n:'Amazon Ads Report', state:'int', int:'Amazon'},
      {n:'Pinterest Report', state:'int', int:'Pinterest'},
      {n:'Klarna Transactions Report', state:'int', int:'Klarna'},
      {n:'Sales by Product QTD original (Lp promote)', state:'int', int:'LP Promote'},
    ]
  },
];

/* ───────── Jobs (outcome-based buckets) ─────────
 * Each job references reports by name from CATEGORIES.
 * A report may appear in multiple jobs.
 */
const JOBS = [
  {
    id:'sales-going', color:'blue', icon:'trend',
    title:'How are sales going?',
    sub:'Daily, weekly & monthly revenue, orders and trends.',
    reports:[
      'Last 24 Hours Orders','Last 30 days Sales Summary','Sales Over Time',
      'Detailed Sales Report','Weekly Sales Pattern','Sales by Channel',
      'Sales by Product','Sales by Variant','Sales by Customer',
      'Sales by POS','Sales by Vendor','Orders over time',
      'Sales by Billing Location','Sales by Fulfillment Location',
      'Sales by Checkout Currency',
    ]
  },
  {
    id:'profit', color:'green', icon:'coin',
    title:'Am I really making profit?',
    sub:'Margins, COGS, discounts & refunds eating into it.',
    reports:[
      'Cogs Report','Finance Summary Report','Refund Report',
      'Sales by Discount Code','Product Return Rate','Commission Report',
      'Order vs Return (Monthly)','Cash Tracking','Detailed Sales Report',
    ]
  },
  {
    id:'restock', color:'amber', icon:'box',
    title:'What should I restock?',
    sub:'Low stock, reorder points and what\'s selling fastest.',
    reports:[
      'Low Stock Product','Out of Stock Product','Inventory Re-Order Point',
      'Inventory on Hand','Inventory Level Indicator','Inventory by Location',
      'Best Selling Products','Best Selling Collections','ABC Analysis',
      'Never Sold Products','Inventory Status','Inventory by Product Type',
      'Inventory Cost Report','Inventory Sale Value Report',
      'Inventory Transfers','Inventory Shipments',
    ]
  },
  {
    id:'why-drop', color:'rose', icon:'trend-down',
    title:'Why did sales drop?',
    sub:'Returns, refunds, abandoned carts & channel drop-offs.',
    reports:[
      'Refund Report','Product Return Rate','Order vs Return (Monthly)',
      'Abandoned Checkout Report','Daily checkout summary',
      'Order Lifecycle Report','Sales by Channel','Sales by Discount Code',
      'Never Sold Products','Returning Customers',
    ]
  },
  {
    id:'money', color:'teal', icon:'bank',
    title:'Where\'s my money?',
    sub:'Payouts, outstanding payments, gateway reconciliation.',
    reports:[
      'Shopify Payout Report','Shopify Payment Transaction Export',
      'Payout Order Report','Payment outstanding','Payment Term',
      'Payment Due on','Outstanding Customer Payments',
      'Paypal Details and Reconciliation','Stripe Details and Reconciliation',
      'Payment Gateway Report','Total Transaction Value by Gateway',
      'Successful Transactions','Failed Transactions','Pending Transactions',
    ]
  },
  {
    id:'customers', color:'cyan', icon:'users',
    title:'Who are my customers?',
    sub:'Repeat vs new, top spenders, location & store credit.',
    reports:[
      'Most Valuable Customers','Returning Customers','First Time Order Customers',
      'First Time vs Returning Customers sales','Customers by Location',
      'Customer Information','Sales by Customer','Customer Store Credit',
      'Store Credit Transactions','Gift Card Transactions',
      'Expired or Unused Gift Cards','Gift Card Redemption by Customer',
    ]
  },
  {
    id:'where-from', color:'purple', icon:'route',
    title:'Where do customers come from?',
    sub:'Attribution, UTMs, referring sites & ad performance.',
    reports:[
      'UTM Report','Customer Journey','Sales by Referring Site',
      'Sales by UTM Source','Sales by UTM Medium','Sales by UTM Campaign',
      'Sales Attributed to Marketing',
    ]
  },
  {
    id:'fulfil', color:'orange', icon:'truck',
    title:'What needs to ship?',
    sub:'Unfulfilled, partial, shipping costs & carrier status.',
    reports:[
      'Unfulfilled Orders','Orders Paid But Not Fulfilled',
      'Orders Pending Fulfilment','Partially Shipped',
      'Shipping Report','Shipping Label Cost Report',
    ]
  },
  {
    id:'accountant', color:'slate', icon:'receipt',
    title:'Reports for my accountant',
    sub:'Tax by region, COGS, invoices & accounting exports.',
    reports:[
      'Tax Report','Product Tax Report','Tax by State','Tax by Country',
      'Canadian Tax Report','USA Tax collected (Shopify)','United state Sales Tax',
      'Tax report without cancelled orders','IOSS Tax Report',
      'Finance Summary Report','Cogs Report',
      'Xero Sales Invoice','Xero inventory Items Import',
      'QuickBooks Product Import','QuickBooks Customer Import',
      'QuickBooks Invoices','Chargeback Win','Chargeback Lost',
      'Chargeback Overview Report',
    ]
  },
];

/* ───────── Icon set ───────── */
const ICONS = {
  // category icons
  box: `<svg viewBox="0 0 20 20" fill="none"><path d="M3 6l7-3 7 3v8l-7 3-7-3V6z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M3 6l7 3 7-3M10 9v9" stroke="currentColor" stroke-width="1.5"/></svg>`,
  chart:`<svg viewBox="0 0 20 20" fill="none"><path d="M3 17V9m5 8V5m5 12v-6m4 6V8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  tag:  `<svg viewBox="0 0 20 20" fill="none"><path d="M3 10V4h6l8 8-6 6-8-8z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="7" cy="7" r="1.2" fill="currentColor"/></svg>`,
  tag2: `<svg viewBox="0 0 20 20" fill="none"><path d="M3 10V4h6l8 8-6 6-8-8z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="7" cy="7" r="1.2" fill="currentColor"/></svg>`,
  truck:`<svg viewBox="0 0 20 20" fill="none"><path d="M2 5h10v9H2zM12 8h4l2 3v3h-6" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="6" cy="15.5" r="1.5" stroke="currentColor" stroke-width="1.4"/><circle cx="14.5" cy="15.5" r="1.5" stroke="currentColor" stroke-width="1.4"/></svg>`,
  receipt:`<svg viewBox="0 0 20 20" fill="none"><path d="M5 2v16l2-1.5 2 1.5 2-1.5 2 1.5 2-1.5 2 1.5V2H5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 7h6M8 10h6M8 13h4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`,
  user: `<svg viewBox="0 0 20 20" fill="none"><circle cx="10" cy="7" r="3" stroke="currentColor" stroke-width="1.5"/><path d="M3 17c0-3 3-5 7-5s7 2 7 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  users:`<svg viewBox="0 0 20 20" fill="none"><circle cx="8" cy="7" r="3" stroke="currentColor" stroke-width="1.5"/><path d="M2 17c0-3 2.5-5 6-5s6 2 6 5M14 8a2.5 2.5 0 100-5 M18 17c0-2-1-4-3.5-4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  route:`<svg viewBox="0 0 20 20" fill="none"><circle cx="5" cy="5" r="2" stroke="currentColor" stroke-width="1.5"/><circle cx="15" cy="15" r="2" stroke="currentColor" stroke-width="1.5"/><path d="M5 7v3a3 3 0 003 3h4a3 3 0 003 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/></svg>`,
  card: `<svg viewBox="0 0 20 20" fill="none"><rect x="2" y="5" width="16" height="11" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M2 9h16M5 13h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  cart: `<svg viewBox="0 0 20 20" fill="none"><path d="M2 3h2l2 10h10l2-7H6" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="8" cy="16" r="1.3" stroke="currentColor" stroke-width="1.4"/><circle cx="15" cy="16" r="1.3" stroke="currentColor" stroke-width="1.4"/></svg>`,
  ship: `<svg viewBox="0 0 20 20" fill="none"><path d="M3 13l1 4h12l1-4M5 13V6h10v7" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M10 6V3M7 6l3-2 3 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  gift: `<svg viewBox="0 0 20 20" fill="none"><rect x="3" y="8" width="14" height="9" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M3 11h14M10 8v9M7 8c-2 0-2-3 0-3s3 3 3 3M13 8c2 0 2-3 0-3s-3 3-3 3" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
  bank: `<svg viewBox="0 0 20 20" fill="none"><path d="M2 9l8-5 8 5M4 9v7M16 9v7M8 9v7M12 9v7M2 17h16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  folder:`<svg viewBox="0 0 20 20" fill="none"><path d="M2 5a2 2 0 012-2h4l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
  sliders:`<svg viewBox="0 0 20 20" fill="none"><path d="M4 4v12M10 4v12M16 4v12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="4" cy="8" r="1.6" fill="currentColor"/><circle cx="10" cy="13" r="1.6" fill="currentColor"/><circle cx="16" cy="6" r="1.6" fill="currentColor"/></svg>`,
  download:`<svg viewBox="0 0 20 20" fill="none"><path d="M10 3v10m0 0l-4-4m4 4l4-4M3 16h14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  shield:`<svg viewBox="0 0 20 20" fill="none"><path d="M10 2l7 3v5c0 4-3 7-7 8-4-1-7-4-7-8V5l7-3z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
  megaphone:`<svg viewBox="0 0 20 20" fill="none"><path d="M3 8v4h3l7 4V4L6 8H3zM16 7a3 3 0 010 6" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
  return:`<svg viewBox="0 0 20 20" fill="none"><path d="M4 9l3-3 3 3M7 6v6a3 3 0 003 3h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  plug: `<svg viewBox="0 0 20 20" fill="none"><path d="M7 3v5M13 3v5M5 8h10v3a5 5 0 01-5 5v2M5 8v2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  // job icons
  trend:`<svg viewBox="0 0 20 20" fill="none"><path d="M3 14l5-5 3 3 6-7M13 5h4v4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  'trend-down':`<svg viewBox="0 0 20 20" fill="none"><path d="M3 6l5 5 3-3 6 7M13 15h4v-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  coin: `<svg viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7" stroke="currentColor" stroke-width="1.5"/><path d="M12 7.5c0-1-1-1.5-2-1.5s-2 .5-2 1.5.8 1.3 2 1.6c1.2.3 2 .7 2 1.8 0 1.1-1 1.6-2 1.6s-2-.5-2-1.6M10 5v1M10 14v1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`,
};

const STARRED = new Set(['Sales by Variant','Best Selling Products']);

/* ───────── Lookup helpers ───────── */
function totalReports() {
  return CATEGORIES.reduce((n,c) => n + c.reports.length, 0);
}

// Flat name→report map (so jobs can reference by name and pull state/int)
const REPORT_INDEX = (() => {
  const m = new Map();
  for (const c of CATEGORIES) {
    for (const r of c.reports) {
      m.set(r.n, { ...r, catId: c.id, catName: c.name, state: r.state || 'ready' });
    }
  }
  return m;
})();

function lookupReport(name) {
  return REPORT_INDEX.get(name) || { n: name, state: 'ready', catId: null };
}

function jobReports(job) {
  return job.reports.map(lookupReport);
}

/* ───────── 3rd-party Integrations (grouped by provider) ───────── */
const INTEGRATIONS = [
  { id:'shipstation', name:'Ship Station', color:'#5C6BC0', initial:'S', icon:'ship',
    kind:'Shipping & carriers',
    providers:['Ship Station'],
    connected:false },
  { id:'stocky', name:'Stocky', color:'#0F7B39', initial:'St', icon:'box',
    kind:'Inventory & warehouse',
    providers:['Stocky'],
    connected:true },
  { id:'ga4', name:'Google Analytics 4', color:'#E8710A', initial:'G', icon:'megaphone',
    kind:'Analytics & attribution',
    providers:['GA4'],
    connected:false },
  { id:'googleads', name:'Google Ads', color:'#4285F4', initial:'Gd', icon:'megaphone',
    kind:'Ads & marketing',
    providers:['Google Ads'],
    connected:false },
  { id:'tiktok', name:'TikTok Ads', color:'#111', initial:'Tt', icon:'megaphone',
    kind:'Ads & marketing',
    providers:['TikTok'],
    connected:false },
  { id:'amazon', name:'Amazon Ads', color:'#FF9900', initial:'A', icon:'megaphone',
    kind:'Ads & marketing',
    providers:['Amazon'],
    connected:false },
  { id:'pinterest', name:'Pinterest Ads', color:'#E60023', initial:'P', icon:'megaphone',
    kind:'Ads & marketing',
    providers:['Pinterest'],
    connected:false },
  { id:'paypal', name:'PayPal', color:'#003087', initial:'Pp', icon:'card',
    kind:'Payment processors',
    providers:['PayPal'],
    connected:true },
  { id:'stripe', name:'Stripe', color:'#635BFF', initial:'S', icon:'card',
    kind:'Payment processors',
    providers:['Stripe'],
    connected:false },
  { id:'klarna', name:'Klarna', color:'#FFA8CD', initial:'K', fg:'#000', icon:'card',
    kind:'Payment processors',
    providers:['Klarna'],
    connected:false },
  { id:'authorize', name:'Authorize.net', color:'#1E4C82', initial:'Au', icon:'card',
    kind:'Payment processors',
    providers:['Authorize.net'],
    connected:false },
  { id:'returnprime', name:'Return Prime', color:'#22C55E', initial:'Rp', icon:'return',
    kind:'Returns & refunds',
    providers:['Return Prime'],
    connected:false },
  { id:'loopreturns', name:'Loop Returns', color:'#7C3AED', initial:'L', icon:'return',
    kind:'Returns & refunds',
    providers:['Loop Returns'],
    connected:false },
  { id:'easyshipments', name:'Easy Shipments', color:'#0EA5E9', initial:'Es', icon:'ship',
    kind:'Shipping & carriers',
    providers:['Easy Shipments'],
    connected:false },
  { id:'lppromote', name:'LP Promote', color:'#64748B', initial:'Lp', icon:'megaphone',
    kind:'Ads & marketing',
    providers:['LP Promote'],
    connected:false },
];

function integrationReports(integ) {
  const set = new Set(integ.providers);
  const out = [];
  CATEGORIES.forEach(cat => {
    cat.reports.forEach(r => {
      if (r.state === 'int' && set.has(r.int)) out.push(r);
    });
  });
  return out;
}
