-- Cashiers work the counter only: their own sales, no store reports and no
-- stock-in. Undoes 20261129090000_cashier_reports_purchase for every
-- business's starter "POS Terminal Cashier" role; reports and stock-in are
-- the store manager's (report:view / inventory:manage).
UPDATE "rbac_roles"
SET "permissions" = jsonb_set(
      jsonb_set("permissions", '{finance,view}', 'false'::jsonb, true),
      '{inventory,create}', 'false'::jsonb, true)
WHERE "code" = 'ROLE_CASHIER'
  AND "permissions" ? 'finance'
  AND "permissions" ? 'inventory';
