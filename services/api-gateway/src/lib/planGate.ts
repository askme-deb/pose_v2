import type { NextFunction, Request, Response } from 'express';
import { featureLabel, featuresForPath, type PlanFeature } from '@pospe/permissions';

// Each business gets the modules its subscription plan includes (Super Admin
// -> Subscriptions). The gateway is the one place every request passes, from
// the admin portal, the web POS and the mobile app, so the check lives here.

interface PlanInfo {
  name: string;
  features: Set<string>;
}

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:4001';
// A plan change reaches every signed-in device within this long.
const TTL_MS = 60_000;
const cache = new Map<string, { plan: PlanInfo; at: number }>();
const inFlight = new Map<string, Promise<PlanInfo | null>>();

async function fetchPlan(authorization: string): Promise<PlanInfo | null> {
  const response = await fetch(`${AUTH_SERVICE_URL}/plan`, { headers: { authorization } });
  if (!response.ok) return null;
  const body = (await response.json()) as { name: string; features: string[] };
  return { name: body.name, features: new Set(body.features) };
}

async function planFor(tenantId: string, authorization: string): Promise<PlanInfo | null> {
  const hit = cache.get(tenantId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.plan;
  let pending = inFlight.get(tenantId);
  if (!pending) {
    pending = fetchPlan(authorization)
      .then((plan) => {
        if (plan) cache.set(tenantId, { plan, at: Date.now() });
        return plan;
      })
      .finally(() => inFlight.delete(tenantId));
    inFlight.set(tenantId, pending);
  }
  return pending;
}

/**
 * Chain after requireAuth. `extra` adds features a path needs beyond the
 * shared path rules (the mobile app's routes need `mobile_app`).
 */
export function planGate(extra: (req: Request) => PlanFeature[] = () => []) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const needed = [...featuresForPath(req.path), ...extra(req)];
    const user = req.authUser;
    if (!needed.length || !user || user.role === 'super_admin' || user.sub === 'system') return next();

    let plan: PlanInfo | null = null;
    try {
      plan = await planFor(user.tenantId, req.header('authorization') ?? '');
    } catch (err) {
      console.warn('[api-gateway] plan lookup failed', (err as Error).message);
    }
    // Couldn't read the plan (auth service down): let the request through
    // rather than lock every business out of features it may have paid for.
    if (!plan) return next();

    const missing = needed.find((f) => !plan!.features.has(f));
    if (!missing) return next();
    res.status(403).json({
      error: `Your ${plan.name} plan doesn't include ${featureLabel(missing)}. Ask the business owner to upgrade the plan.`,
      code: 'PLAN_FEATURE',
      feature: missing,
    });
  };
}
