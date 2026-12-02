import { apiClient } from './client';

/** A subscription plan as the platform admin edits it (Super Admin -> Subscriptions). */
export interface Plan {
  code: string;
  name: string;
  tagline: string | null;
  /** Per outlet per month (INR). Null = custom pricing. */
  priceMonthly: number | null;
  yearlyDiscountPercent: number;
  badge: string | null;
  highlighted: boolean;
  ctaLabel: string;
  ctaUrl: string;
  bullets: string[];
  features: string[];
  maxOutlets: number | null;
  maxUsers: number | null;
  isPublic: boolean;
  sortOrder: number;
  tenantCount: number;
}

export type PlanInput = Omit<Plan, 'tenantCount'>;

/** The signed-in business's plan: what it unlocks and its limits. */
export interface MyPlan {
  code: string;
  name: string;
  features: string[];
  maxOutlets: number | null;
  maxUsers: number | null;
  status: string;
}

export const listPlans = () => apiClient.get<Plan[]>('/api/subscription/admin/plans');
export const createPlan = (input: PlanInput) => apiClient.post<Plan>('/api/subscription/admin/plans', input);
export const updatePlan = (code: string, input: Partial<PlanInput>) => apiClient.put<Plan>(`/api/subscription/admin/plans/${code}`, input);
export const deletePlan = (code: string) => apiClient.delete<void>(`/api/subscription/admin/plans/${code}`);
export const getMyPlan = () => apiClient.get<MyPlan>('/api/auth/plan');
