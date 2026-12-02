import { Router } from 'express';
import { z } from 'zod';
import { UNLIMITED_OUTLETS } from '@pospe/permissions';
import { prisma } from '../lib/prisma';
import { logAudit, actorOf } from '../lib/audit';

const router = Router();

const tenantInput = z.object({
  organizationName: z.string().min(1),
  subdomain: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/, 'Subdomain may only contain lowercase letters, numbers, and hyphens'),
  ownerName: z.string().min(1),
  ownerEmail: z.string().email(),
  // A plan code from Super Admin -> Subscriptions.
  plan: z.string().trim().min(1),
  storesLimit: z.number().int().positive().optional(),
  storageLimitGB: z.number().int().positive().optional(),
  region: z.enum(['MUMBAI', 'VIRGINIA', 'FRANKFURT']).optional(),
  dbStrategy: z.enum(['dedicated', 'shared']).optional(),
});

// Every tenant read includes what the plan costs and the outlet count.
const withPlan = { _count: { select: { stores: true } }, planInfo: { select: { name: true, priceMonthly: true } } } as const;

/** Monthly bill: the plan's per-outlet price x outlets (at least one). Custom-priced plans show 0. */
function withComputed<T extends { _count: { stores: number }; planInfo: { name: string; priceMonthly: number | null } }>(t: T) {
  const { _count, planInfo, ...rest } = t;
  return {
    ...rest,
    planName: planInfo.name,
    storesUsed: _count.stores,
    monthlyBilling: (planInfo.priceMonthly ?? 0) * Math.max(1, _count.stores),
  };
}

async function findPlan(code: string) {
  return prisma.plan.findUnique({ where: { code }, select: { code: true, name: true, maxOutlets: true } });
}

router.get('/tenants', async (_req, res) => {
  const tenants = await prisma.tenant.findMany({
    include: withPlan,
    orderBy: { createdAt: 'desc' },
  });
  res.json(tenants.map(withComputed));
});

router.post('/tenants', async (req, res) => {
  const parsed = tenantInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { organizationName, subdomain, ownerName, ownerEmail, plan, storesLimit, storageLimitGB, region, dbStrategy } = parsed.data;
  const actor = await actorOf(req);

  const existing = await prisma.tenant.findUnique({ where: { slug: subdomain } });
  if (existing) return res.status(409).json({ error: 'A tenant with this subdomain already exists' });
  const planRow = await findPlan(plan);
  if (!planRow) return res.status(400).json({ error: `Unknown plan ${plan}` });

  const tenant = await prisma.tenant.create({
    data: {
      name: organizationName,
      slug: subdomain,
      ownerName,
      ownerEmail,
      plan,
      status: 'ACTIVE',
      storesLimit: storesLimit ?? planRow.maxOutlets ?? UNLIMITED_OUTLETS,
      storageUsedGB: 5,
      storageLimitGB: storageLimitGB ?? 250,
      region: region ?? 'MUMBAI',
      dbInstancePod: dbStrategy === 'shared' ? `pg-shared-schema-${subdomain}` : `pg-pod-${subdomain}-01`,
    },
    include: withPlan,
  });
  await logAudit(tenant.id, actor, 'TENANT_PROVISIONED', `Provisioned tenant ${tenant.name} (${tenant.slug}.pospe.com)`, 'MEDIUM', req.ip);

  // The owner's login account (plus store, profile and starter roles) lives in
  // authentication-service; create it with the admin's own credentials. If it
  // fails the tenant still exists, and the admin portal can retry it.
  let ownerError: string | undefined;
  try {
    const authUrl = process.env.AUTH_SERVICE_URL || 'http://localhost:4001';
    const response = await fetch(`${authUrl}/tenants/${tenant.id}/owner`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', authorization: req.header('authorization') ?? '' },
      body: '{}',
    });
    if (!response.ok) ownerError = ((await response.json().catch(() => ({}))) as { error?: string }).error ?? `HTTP ${response.status}`;
  } catch (err) {
    ownerError = (err as Error).message;
  }
  res.status(201).json({ ...withComputed(tenant), ...(ownerError ? { ownerError } : {}) });
});

router.put('/tenants/:id', async (req, res) => {
  const parsed = tenantInput.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const actor = await actorOf(req);

  const existing = await prisma.tenant.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Tenant not found' });

  const { organizationName, subdomain, ownerName, ownerEmail, plan, storesLimit, storageLimitGB, region, dbStrategy } = parsed.data;
  const planChanged = plan && plan !== existing.plan;
  const planRow = planChanged ? await findPlan(plan) : null;
  if (planChanged && !planRow) return res.status(400).json({ error: `Unknown plan ${plan}` });
  // A new plan brings its outlet limit, unless the admin also typed a different one.
  const nextStoresLimit =
    planRow && (storesLimit === undefined || storesLimit === existing.storesLimit) ? planRow.maxOutlets ?? UNLIMITED_OUTLETS : storesLimit;

  const tenant = await prisma.tenant.update({
    where: { id: req.params.id },
    data: {
      name: organizationName,
      slug: subdomain,
      ownerName,
      ownerEmail,
      plan,
      storesLimit: nextStoresLimit,
      storageLimitGB,
      region,
      dbInstancePod:
        dbStrategy && subdomain
          ? dbStrategy === 'shared'
            ? `pg-shared-schema-${subdomain}`
            : `pg-pod-${subdomain}-01`
          : undefined,
    },
    include: withPlan,
  });

  if (planChanged) {
    await logAudit(tenant.id, actor, 'PLAN_UPGRADE', `Changed ${tenant.name} plan from ${existing.plan} to ${planRow!.name} (${plan})`, 'MEDIUM', req.ip);
  } else {
    await logAudit(tenant.id, actor, 'TENANT_UPDATED', `Updated tenant record for ${tenant.name}`, 'LOW', req.ip);
  }
  res.json(withComputed(tenant));
});

router.post('/tenants/:id/toggle-status', async (req, res) => {
  const actor = await actorOf(req);
  const existing = await prisma.tenant.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Tenant not found' });

  const nextStatus = existing.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
  const tenant = await prisma.tenant.update({
    where: { id: req.params.id },
    data: { status: nextStatus },
    include: withPlan,
  });
  await logAudit(tenant.id, actor, 'STATUS_CHANGED', `Set ${tenant.name} status to ${nextStatus}`, 'HIGH', req.ip);
  res.json(withComputed(tenant));
});

const brandingInput = z.object({
  appTitle: z.string().optional(),
  faviconUrl: z.string().optional(),
  logoUrl: z.string().optional(),
  accentColor: z.string().optional(),
  fontFamily: z.string().optional(),
  customCss: z.string().optional(),
  smtpFromLabel: z.string().optional(),
  smtpHost: z.string().optional(),
});

router.get('/tenants/:id/branding', async (req, res) => {
  const branding = await prisma.tenantBranding.findUnique({ where: { tenantId: req.params.id } });
  res.json(branding);
});

router.put('/tenants/:id/branding', async (req, res) => {
  const parsed = brandingInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const actor = await actorOf(req);

  const tenant = await prisma.tenant.findUnique({ where: { id: req.params.id } });
  if (!tenant) return res.status(404).json({ error: 'Tenant not found' });

  const branding = await prisma.tenantBranding.upsert({
    where: { tenantId: req.params.id },
    update: parsed.data,
    create: { tenantId: req.params.id, ...parsed.data },
  });
  await logAudit(tenant.id, actor, 'BRANDING_UPDATED', `Updated white-label branding config for ${tenant.name}`, 'LOW', req.ip);
  res.json(branding);
});

export default router;
