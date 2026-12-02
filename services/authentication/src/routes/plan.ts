import { Router } from 'express';
import { PLAN_FEATURE_KEYS } from '@pospe/permissions';
import { prisma } from '../lib/prisma';

const router = Router();

/**
 * The caller's business plan: what it unlocks and its limits. The admin
 * portal uses it to show locked modules; the API gateway uses it to enforce
 * them (cached briefly there, so a plan change applies within a minute).
 */
router.get('/plan', async (req, res) => {
  const user = req.authUser!;
  // The platform admin isn't limited by any tenant plan.
  if (user.role === 'super_admin') {
    return res.json({ code: 'PLATFORM', name: 'Platform', features: PLAN_FEATURE_KEYS, maxOutlets: null, maxUsers: null, status: 'ACTIVE' });
  }
  const tenant = await prisma.tenant.findUnique({
    where: { id: user.tenantId },
    select: { status: true, planInfo: { select: { code: true, name: true, features: true, maxOutlets: true, maxUsers: true } } },
  });
  if (!tenant) return res.status(404).json({ error: 'Business not found' });
  res.json({ ...tenant.planInfo, status: tenant.status });
});

export default router;
