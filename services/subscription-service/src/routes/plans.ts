import { Router } from 'express';
import { z } from 'zod';
import { PLAN_FEATURES, PLAN_FEATURE_KEYS, UNLIMITED_OUTLETS } from '@pospe/permissions';
import { prisma } from '../lib/prisma';
import { logAudit, actorOf } from '../lib/audit';

// Subscription plans: the website's pricing page reads them (public), the
// platform admin edits them, and each tenant gets the features of its plan
// (enforced by the API gateway, see packages/permissions/src/plans.ts).

/** Mounted before requireAuth: the website's visitors aren't signed in. */
export const publicRouter = Router();
/** Mounted after requireAuth + platform:manage. */
const router = Router();

const PUBLIC_FIELDS = {
  code: true,
  name: true,
  tagline: true,
  priceMonthly: true,
  yearlyDiscountPercent: true,
  badge: true,
  highlighted: true,
  ctaLabel: true,
  ctaUrl: true,
  bullets: true,
  features: true,
  maxOutlets: true,
  maxUsers: true,
} as const;

/** Published plans plus the module names, for the website's cards and comparison table. */
publicRouter.get('/plans', async (_req, res) => {
  const plans = await prisma.plan.findMany({ where: { isPublic: true }, select: PUBLIC_FIELDS, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] });
  res.set('Cache-Control', 'public, max-age=60');
  res.json({ plans, modules: PLAN_FEATURES.map(({ key, label }) => ({ key, label })) });
});

router.get('/admin/plans', async (_req, res) => {
  const [plans, counts] = await Promise.all([
    prisma.plan.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] }),
    prisma.tenant.groupBy({ by: ['plan'], _count: { _all: true } }),
  ]);
  const tenantsByPlan = new Map(counts.map((c) => [c.plan, c._count._all]));
  res.json(plans.map((p) => ({ ...p, tenantCount: tenantsByPlan.get(p.code) ?? 0 })));
});

const optionalLimit = z.number().int().positive().nullable().optional();

const planFields = z.object({
  name: z.string().trim().min(1).max(60),
  tagline: z.string().trim().max(120).nullable().optional(),
  priceMonthly: z.number().int().nonnegative().nullable().optional(),
  yearlyDiscountPercent: z.number().int().min(0).max(90).optional(),
  badge: z.string().trim().max(30).nullable().optional(),
  highlighted: z.boolean().optional(),
  ctaLabel: z.string().trim().min(1).max(40).optional(),
  ctaUrl: z.string().trim().min(1).max(300).optional(),
  bullets: z.array(z.string().trim().min(1).max(80)).max(12).optional(),
  features: z.array(z.enum(PLAN_FEATURE_KEYS as [string, ...string[]])).optional(),
  maxOutlets: optionalLimit,
  maxUsers: optionalLimit,
  isPublic: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(1000).optional(),
});

const createInput = planFields.extend({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z][A-Z0-9_]{1,29}$/, 'Code: 2-30 capital letters, digits or _, starting with a letter'),
});

const blankToNull = <T extends Record<string, unknown>>(data: T) => {
  const out: Record<string, unknown> = { ...data };
  for (const key of ['tagline', 'badge'] as const) if (out[key] === '') out[key] = null;
  return out as T;
};

/** Outlet limit stored on each tenant of the plan (branches.ts enforces it). */
const outletLimit = (maxOutlets: number | null) => maxOutlets ?? UNLIMITED_OUTLETS;

router.post('/admin/plans', async (req, res) => {
  const parsed = createInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  if (await prisma.plan.findUnique({ where: { code: parsed.data.code } })) {
    return res.status(409).json({ error: `A plan with code ${parsed.data.code} already exists` });
  }
  const plan = await prisma.plan.create({ data: blankToNull(parsed.data) });
  const actor = await actorOf(req);
  await logAudit(req.authUser!.tenantId, actor, 'PLAN_CREATED', `Created subscription plan ${plan.name} (${plan.code})`, 'MEDIUM', req.ip);
  res.status(201).json({ ...plan, tenantCount: 0 });
});

router.put('/admin/plans/:code', async (req, res) => {
  const parsed = planFields.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const existing = await prisma.plan.findUnique({ where: { code: req.params.code } });
  if (!existing) return res.status(404).json({ error: 'Plan not found' });

  const data = blankToNull(parsed.data);
  const plan = await prisma.$transaction(async (tx) => {
    const updated = await tx.plan.update({ where: { code: existing.code }, data });
    // A new outlet limit applies to every business on the plan.
    if (data.maxOutlets !== undefined && data.maxOutlets !== existing.maxOutlets) {
      await tx.tenant.updateMany({ where: { plan: existing.code }, data: { storesLimit: outletLimit(updated.maxOutlets) } });
    }
    return updated;
  });
  const tenantCount = await prisma.tenant.count({ where: { plan: plan.code } });
  const actor = await actorOf(req);
  await logAudit(req.authUser!.tenantId, actor, 'PLAN_UPDATED', `Updated subscription plan ${plan.name} (${plan.code})`, 'MEDIUM', req.ip);
  res.json({ ...plan, tenantCount });
});

router.delete('/admin/plans/:code', async (req, res) => {
  const existing = await prisma.plan.findUnique({ where: { code: req.params.code } });
  if (!existing) return res.status(404).json({ error: 'Plan not found' });
  const tenantCount = await prisma.tenant.count({ where: { plan: existing.code } });
  if (tenantCount > 0) {
    return res.status(409).json({ error: `${tenantCount} business${tenantCount === 1 ? ' is' : 'es are'} on this plan. Move them to another plan first.` });
  }
  if (existing.code === 'STARTER') return res.status(409).json({ error: 'Starter is the plan new sign-ups get, so it cannot be deleted.' });
  await prisma.plan.delete({ where: { code: existing.code } });
  const actor = await actorOf(req);
  await logAudit(req.authUser!.tenantId, actor, 'PLAN_DELETED', `Deleted subscription plan ${existing.name} (${existing.code})`, 'HIGH', req.ip);
  res.status(204).end();
});

export default router;
