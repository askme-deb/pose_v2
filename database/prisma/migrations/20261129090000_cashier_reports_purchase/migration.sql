-- Mobile POS: cashiers download store reports (finance.view = report:view)
-- and record stock-in purchases (inventory.create = purchase:manage).
-- Applies to every business's starter "POS Terminal Cashier" role.
UPDATE "rbac_roles"
SET "permissions" = jsonb_set(
      jsonb_set("permissions", '{finance,view}', 'true'::jsonb, true),
      '{inventory,create}', 'true'::jsonb, true)
WHERE "code" = 'ROLE_CASHIER'
  AND "permissions" ? 'finance'
  AND "permissions" ? 'inventory';
