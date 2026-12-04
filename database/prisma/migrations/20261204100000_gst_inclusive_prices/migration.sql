-- Selling prices contain GST (MRP style) unless the business says otherwise.
ALTER TABLE "tenant_profiles" ADD COLUMN "pricesIncludeGst" BOOLEAN NOT NULL DEFAULT true;

-- How each bill was priced. Every existing bill had GST added on top.
ALTER TABLE "invoices" ADD COLUMN "gstInclusive" BOOLEAN NOT NULL DEFAULT false;
