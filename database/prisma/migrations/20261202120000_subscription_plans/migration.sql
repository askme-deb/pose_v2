-- Subscription plans become data the platform admin edits (Super Admin ->
-- Subscriptions) instead of a fixed enum. Existing tenants and platform
-- invoices keep their plan: the enum values become plan codes.

CREATE TABLE "plans" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tagline" TEXT,
    "priceMonthly" INTEGER,
    "yearlyDiscountPercent" INTEGER NOT NULL DEFAULT 20,
    "badge" TEXT,
    "highlighted" BOOLEAN NOT NULL DEFAULT false,
    "ctaLabel" TEXT NOT NULL DEFAULT 'Book a demo',
    "ctaUrl" TEXT NOT NULL DEFAULT 'contact.html',
    "bullets" TEXT[],
    "features" TEXT[],
    "maxOutlets" INTEGER,
    "maxUsers" INTEGER,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "plans_pkey" PRIMARY KEY ("code")
);

-- The three plans on the website's pricing page. Prices are per outlet per
-- month. Features are the modules each plan unlocks on top of the core
-- (POS billing, invoices, products, customers, dashboard, staff, settings).
INSERT INTO "plans" ("code", "name", "tagline", "priceMonthly", "badge", "highlighted", "ctaLabel", "ctaUrl", "bullets", "features", "maxOutlets", "maxUsers", "sortOrder", "updatedAt") VALUES
('STARTER', 'Starter', 'For a single outlet getting started', 999, NULL, false,
  'Start 14-day free trial', 'https://app.mypospe.com/register',
  ARRAY['POS billing & KOT', 'Basic inventory', 'GST invoices & reports', '1 user login', 'Email support'],
  ARRAY['purchasing', 'gst_suite'],
  1, 1, 1, CURRENT_TIMESTAMP),
('PROFESSIONAL', 'Growth', 'For growing businesses & small chains', 1999, 'Most popular', true,
  'Book a demo', 'contact.html',
  ARRAY['Everything in Starter', 'Recipe costing & QR ordering', 'Multi-outlet dashboard', 'Loyalty & CRM', 'Owner mobile app', '24x7 phone support'],
  ARRAY['purchasing', 'stock_control', 'sales_documents', 'gst_suite', 'crm_loyalty', 'analytics', 'mobile_app'],
  50, NULL, 2, CURRENT_TIMESTAMP),
('ENTERPRISE', 'Enterprise', 'For 50+ outlets & franchise networks', NULL, NULL, false,
  'Contact sales', 'contact.html',
  ARRAY['Everything in Growth', 'Franchise & central kitchen', 'API & ERP integrations', 'Custom reports', 'Dedicated success manager'],
  ARRAY['purchasing', 'stock_control', 'sales_documents', 'gst_suite', 'crm_loyalty', 'analytics', 'mobile_app'],
  NULL, NULL, 3, CURRENT_TIMESTAMP);

-- Enum -> plan code, keeping every row's value.
ALTER TABLE "tenants" ALTER COLUMN "plan" DROP DEFAULT;
ALTER TABLE "tenants" ALTER COLUMN "plan" TYPE TEXT USING "plan"::TEXT;
ALTER TABLE "tenants" ALTER COLUMN "plan" SET DEFAULT 'STARTER';
ALTER TABLE "platform_invoices" ALTER COLUMN "plan" TYPE TEXT USING "plan"::TEXT;
DROP TYPE "SubscriptionPlan";

ALTER TABLE "tenants" ADD CONSTRAINT "tenants_plan_fkey" FOREIGN KEY ("plan") REFERENCES "plans"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Outlet limits now come from the plan (9999 = unlimited), but never below
-- the outlets a tenant already has.
UPDATE "tenants" t
SET "storesLimit" = GREATEST(COALESCE(p."maxOutlets", 9999), (SELECT COUNT(*) FROM "stores" s WHERE s."tenantId" = t."id"))
FROM "plans" p
WHERE p."code" = t."plan";
