import { create } from 'zustand';
// Deep import: the package root also exports Express/JWT middleware, which
// must not end up in the browser bundle.
import { featureForAdminPath } from '@pospe/permissions/src/plans';
import { getMyPlan, type MyPlan } from '../services/api/plans';

interface PlanState {
  plan: MyPlan | null;
  /** Token the plan was loaded for, so a new sign-in reloads it. */
  loadedFor: string | null;
  load: (token: string) => Promise<void>;
  clear: () => void;
}

/**
 * The signed-in business's subscription plan. Only decides what the portal
 * shows as locked; the API gateway enforces the same features.
 */
export const usePlanStore = create<PlanState>((set, get) => ({
  plan: null,
  loadedFor: null,
  load: async (token) => {
    if (get().loadedFor === token) return;
    set({ loadedFor: token });
    try {
      set({ plan: await getMyPlan() });
    } catch {
      // Unknown plan: show everything; the server still enforces it.
      set({ plan: null });
    }
  },
  clear: () => set({ plan: null, loadedFor: null }),
}));

/** Is this admin page outside the business's plan? False while the plan is loading. */
export function usePageLocked(path: string): { locked: boolean; feature: string | null; planName: string | null } {
  const plan = usePlanStore((s) => s.plan);
  const feature = featureForAdminPath(path);
  return { locked: !!(plan && feature && !plan.features.includes(feature)), feature, planName: plan?.name ?? null };
}
