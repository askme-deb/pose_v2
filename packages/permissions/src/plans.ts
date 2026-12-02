// Subscription plan features. Browser-safe (no Express/JWT imports), so the
// admin portal can deep-import it like roles.ts.
//
// Every plan includes the core: POS billing, held bills, invoices, products,
// categories, HSN/GST rates, customers, the dashboard, staff and settings.
// These are the extra modules a plan can switch on. Each one is enforced by
// the API gateway (featuresForPath) and shown as locked in the admin portal
// (featureForAdminPath), so a business only gets what its plan includes.

export const PLAN_FEATURES = [
  { key: 'purchasing', label: 'Purchases & suppliers', description: 'Purchase orders, goods received, supplier ledgers and returns; stock-in on the mobile app.' },
  { key: 'stock_control', label: 'Stock control & warehouses', description: 'Stock adjustments, warehouses, racks, transfers, damage reports and batch expiry.' },
  { key: 'sales_documents', label: 'Sales documents', description: 'Quotations, delivery challans, credit notes and debit notes.' },
  { key: 'gst_suite', label: 'GST tax suite', description: 'GSTR summaries and GST return filing.' },
  { key: 'crm_loyalty', label: 'CRM & loyalty', description: 'Membership plans, customer wallet, bonus points and birthday offers.' },
  { key: 'analytics', label: 'Analytics & reports', description: 'Multi-outlet analytics, report exports and scheduled reports.' },
  { key: 'mobile_app', label: 'PosPe mobile app', description: 'Billing, reports and stock-in from the Android app.' },
] as const;

export type PlanFeature = (typeof PLAN_FEATURES)[number]['key'];

export const PLAN_FEATURE_KEYS = PLAN_FEATURES.map((f) => f.key) as PlanFeature[];

export function featureLabel(key: string): string {
  return PLAN_FEATURES.find((f) => f.key === key)?.label ?? key;
}

/** Gateway paths (/api/<service>/...) and the feature each needs. */
const API_RULES: { feature: PlanFeature; pattern: RegExp }[] = [
  { feature: 'purchasing', pattern: /^\/api\/purchase\// },
  { feature: 'purchasing', pattern: /^\/api\/(purchase-store|get-sellers)(\/|$)/ },
  { feature: 'stock_control', pattern: /^\/api\/inventory\/(stock-adjustments|warehouses|warehouse-transfers|warehouse-damage-reports|racks|batches)(\/|$)/ },
  { feature: 'sales_documents', pattern: /^\/api\/sales\/(quotations|delivery-challans|credit-notes|debit-notes)(\/|$)/ },
  { feature: 'gst_suite', pattern: /^\/api\/sales\/(gst-returns|gst-summary)(\/|$)/ },
  { feature: 'crm_loyalty', pattern: /^\/api\/sales\/(membership-plans(\/|$)|customers\/birthday-offers|customers\/[^/]+\/(wallet|bonus-points))/ },
  { feature: 'analytics', pattern: /^\/api\/reporting\/reports\// },
];

/** Features a gateway request path needs (empty = core, always allowed). */
export function featuresForPath(path: string): PlanFeature[] {
  return API_RULES.filter((r) => r.pattern.test(path)).map((r) => r.feature);
}

/** Admin portal pages and the feature each needs. */
const ADMIN_RULES: { feature: PlanFeature; prefix: string }[] = [
  { feature: 'purchasing', prefix: '/purchases' },
  { feature: 'stock_control', prefix: '/inventory/stock-adjustments' },
  { feature: 'stock_control', prefix: '/warehouse' },
  { feature: 'sales_documents', prefix: '/sales/documents' },
  { feature: 'gst_suite', prefix: '/gst' },
  { feature: 'crm_loyalty', prefix: '/crm' },
  { feature: 'analytics', prefix: '/reports' },
  { feature: 'mobile_app', prefix: '/mobile-apps' },
];

export function featureForAdminPath(path: string): PlanFeature | null {
  return ADMIN_RULES.find((r) => path === r.prefix || path.startsWith(`${r.prefix}/`))?.feature ?? null;
}

/** Stored in tenants.storesLimit for plans without an outlet limit. */
export const UNLIMITED_OUTLETS = 9999;
