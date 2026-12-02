import { Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
// Deep import: browser-safe part of the permissions package.
import { PLAN_FEATURES } from '@pospe/permissions/src/plans';

const LANDING_URL = (import.meta.env.VITE_LANDING_URL as string | undefined) ?? 'https://mypospe.com';

/** Shown instead of an admin page whose module isn't in the business's plan. */
export default function PlanLockedNotice({ feature, planName }: { feature: string; planName: string | null }) {
  const info = PLAN_FEATURES.find((f) => f.key === feature);
  return (
    <div className="max-w-lg mx-auto my-16 glass-card rounded-3xl border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-4">
      <span className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
        <Lock className="w-6 h-6" />
      </span>
      <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">{info?.label ?? 'This module'} isn&apos;t in your plan</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        {info?.description} Your business is on the <strong className="text-slate-700 dark:text-slate-200">{planName ?? 'current'}</strong> plan.
        Upgrade to unlock it.
      </p>
      <div className="flex flex-wrap justify-center gap-2 pt-2">
        <a
          href={`${LANDING_URL}/pricing.html`}
          target="_blank"
          rel="noreferrer"
          className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700"
        >
          Compare plans
        </a>
        <a href={`${LANDING_URL}/contact.html`} target="_blank" rel="noreferrer" className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-bold text-slate-700 dark:text-slate-200">
          Talk to us about upgrading
        </a>
        <Link to="/dashboard" className="px-4 py-2.5 rounded-xl text-sm font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
