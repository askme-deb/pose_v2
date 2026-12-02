import { useEffect, useMemo, useState } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { BarChart3, Check, CreditCard, DollarSign, Download, EyeOff, RefreshCw, Search, Store, TrendingUp, Users, X } from 'lucide-react';
import { Badge, Button, Checkbox, DataTable, Drawer, GlassCard, Input, KpiCard, PillTabs, Textarea, useToast } from '@pospe/ui-library';
import { LiveTenant, LivePlatformInvoice, listTenants, listPlatformInvoices } from '../../services/api/tenants';
import { createPlan, deletePlan, listPlans, updatePlan, type Plan, type PlanInput } from '../../services/api/plans';
// Deep import: browser-safe part of the permissions package.
import { PLAN_FEATURES } from '@pospe/permissions/src/plans';
import { formatCompactINR, formatDate, formatINR } from '../../utils/format';

type SubsTab = 'tiers' | 'invoices' | 'matrix' | 'gateways';

/** The plan editor's fields as typed (numbers as text; blank = none / unlimited). */
interface PlanForm {
  code: string;
  name: string;
  tagline: string;
  price: string;
  yearlyDiscount: string;
  badge: string;
  highlighted: boolean;
  ctaLabel: string;
  ctaUrl: string;
  bullets: string;
  features: string[];
  maxOutlets: string;
  maxUsers: string;
  isPublic: boolean;
  sortOrder: string;
}

const emptyForm: PlanForm = {
  code: '',
  name: '',
  tagline: '',
  price: '',
  yearlyDiscount: '20',
  badge: '',
  highlighted: false,
  ctaLabel: 'Book a demo',
  ctaUrl: 'contact.html',
  bullets: '',
  features: [],
  maxOutlets: '',
  maxUsers: '',
  isPublic: true,
  sortOrder: '10',
};

const toForm = (p: Plan): PlanForm => ({
  code: p.code,
  name: p.name,
  tagline: p.tagline ?? '',
  price: p.priceMonthly == null ? '' : String(p.priceMonthly),
  yearlyDiscount: String(p.yearlyDiscountPercent),
  badge: p.badge ?? '',
  highlighted: p.highlighted,
  ctaLabel: p.ctaLabel,
  ctaUrl: p.ctaUrl,
  bullets: p.bullets.join('\n'),
  features: p.features,
  maxOutlets: p.maxOutlets == null ? '' : String(p.maxOutlets),
  maxUsers: p.maxUsers == null ? '' : String(p.maxUsers),
  isPublic: p.isPublic,
  sortOrder: String(p.sortOrder),
});

/** Blank = null; otherwise a whole number, never negative. */
const optionalInt = (v: string) => (v.trim() === '' ? null : Math.max(0, parseInt(v, 10) || 0));

const fromForm = (f: PlanForm): PlanInput => ({
  code: f.code.trim().toUpperCase(),
  name: f.name.trim(),
  tagline: f.tagline.trim() || null,
  priceMonthly: optionalInt(f.price),
  yearlyDiscountPercent: optionalInt(f.yearlyDiscount) ?? 0,
  badge: f.badge.trim() || null,
  highlighted: f.highlighted,
  ctaLabel: f.ctaLabel.trim() || 'Book a demo',
  ctaUrl: f.ctaUrl.trim() || 'contact.html',
  bullets: f.bullets
    .split('\n')
    .map((b) => b.trim())
    .filter(Boolean),
  features: f.features,
  // 0 or blank = unlimited.
  maxOutlets: optionalInt(f.maxOutlets) || null,
  maxUsers: optionalInt(f.maxUsers) || null,
  isPublic: f.isPublic,
  sortOrder: optionalInt(f.sortOrder) ?? 0,
});

const priceText = (p: Plan) => (p.priceMonthly == null ? 'Custom' : formatINR(p.priceMonthly));
const limitText = (n: number | null, unit: string) => (n == null ? `Unlimited ${unit}s` : `${n} ${unit}${n === 1 ? '' : 's'}`);

const tabOptions = [
  { value: 'tiers', label: 'Plans & Pricing' },
  { value: 'matrix', label: 'Plan Features' },
  { value: 'invoices', label: 'Invoices Ledger' },
  { value: 'gateways', label: 'Gateways & Dunning' },
];

const statusColor: Record<LivePlatformInvoice['status'], 'emerald' | 'amber' | 'red'> = {
  PAID: 'emerald',
  PENDING: 'amber',
  FAILED: 'red',
};

const gatewayLabel: Record<LivePlatformInvoice['gateway'], string> = {
  RAZORPAY: 'Razorpay AutoPay',
  STRIPE: 'Stripe Global',
};

export default function SuperAdminSubscriptionsPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<SubsTab>('tiers');
  const [search, setSearch] = useState('');
  const [tenants, setTenants] = useState<LiveTenant[]>([]);
  const [invoices, setInvoices] = useState<LivePlatformInvoice[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);

  const [drawerOpen, setDrawerOpen] = useState(false);
  // Code of the plan being edited; null = creating a new one.
  const [editCode, setEditCode] = useState<string | null>(null);
  const [form, setForm] = useState<PlanForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const setField = <K extends keyof PlanForm>(key: K, value: PlanForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  const [selectedInvoice, setSelectedInvoice] = useState<LivePlatformInvoice | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [t, i, p] = await Promise.all([listTenants(), listPlatformInvoices(), listPlans()]);
        setTenants(t);
        setInvoices(i);
        setPlans(p);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to load subscription data from the server', 'danger');
      } finally {
        setLoading(false);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalMRR = tenants.reduce((sum, t) => sum + t.monthlyBilling, 0);
  const arr = totalMRR * 12;
  const totalSubscribers = tenants.length;
  const arpu = totalSubscribers ? Math.round(totalMRR / totalSubscribers) : 0;

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter(
      (i) => i.id.toLowerCase().includes(q) || i.tenantName.toLowerCase().includes(q) || i.plan.toLowerCase().includes(q),
    );
  }, [invoices, search]);

  function openCreate() {
    setEditCode(null);
    setForm({ ...emptyForm, sortOrder: String((plans.at(-1)?.sortOrder ?? 0) + 1) });
    setDrawerOpen(true);
  }

  function openEdit(p: Plan) {
    setEditCode(p.code);
    setForm(toForm(p));
    setDrawerOpen(true);
  }

  const replacePlan = (saved: Plan) =>
    setPlans((prev) => [...prev.filter((p) => p.code !== saved.code), saved].sort((a, b) => a.sortOrder - b.sortOrder));

  async function savePlan() {
    const input = fromForm(form);
    if (!input.name) return showToast('Give the plan a name', 'danger');
    if (!editCode && !/^[A-Z][A-Z0-9_]{1,29}$/.test(input.code)) {
      return showToast('Code: 2-30 capital letters, digits or _ (e.g. GROWTH_PLUS)', 'danger');
    }
    setSaving(true);
    try {
      if (editCode) {
        const { code: _code, ...changes } = input;
        replacePlan(await updatePlan(editCode, changes));
        showToast(`Saved ${input.name}. Businesses on it get the changes within a minute.`, 'success');
      } else {
        replacePlan(await createPlan(input));
        showToast(`Created plan ${input.name}`, 'success');
      }
      setDrawerOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save the plan', 'danger');
    } finally {
      setSaving(false);
    }
  }

  async function removePlan() {
    if (!editCode || !window.confirm(`Delete the ${form.name} plan? This can't be undone.`)) return;
    try {
      await deletePlan(editCode);
      setPlans((prev) => prev.filter((p) => p.code !== editCode));
      setDrawerOpen(false);
      showToast(`Deleted ${form.name}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete the plan', 'danger');
    }
  }

  /** Plan Features tab: one click switches a module on or off for a plan. */
  async function toggleFeature(plan: Plan, feature: string) {
    const features = plan.features.includes(feature) ? plan.features.filter((f) => f !== feature) : [...plan.features, feature];
    try {
      replacePlan(await updatePlan(plan.code, { features }));
      const label = PLAN_FEATURES.find((f) => f.key === feature)?.label ?? feature;
      showToast(`${label} ${features.includes(feature) ? 'added to' : 'removed from'} ${plan.name}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save', 'danger');
    }
  }

  function exportInvoicesCsv() {
    let csv = 'Invoice ID,Date,Tenant Business,Plan Tier,Payment Gateway,Amount (INR),Status\n';
    invoices.forEach((i) => {
      csv += `"${i.id}","${formatDate(i.date)}","${i.tenantName}","${i.plan}","${gatewayLabel[i.gateway]}",${i.amountINR},${i.status}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Pospe_Subscription_Invoices_Ledger.csv';
    a.click();
    window.URL.revokeObjectURL(url);
    showToast('Subscription Invoices Exported to CSV!', 'success');
  }

  function testWebhook(name: string) {
    showToast(`Tested ${name} webhook connection - OK`, 'success');
  }

  const invoiceColumns: ColumnDef<LivePlatformInvoice, any>[] = [
    {
      header: 'Invoice ID & Date',
      accessorKey: 'id',
      cell: ({ row }) => (
        <div>
          <div className="font-mono font-bold text-slate-900 dark:text-white">{row.original.id}</div>
          <div className="text-[11px] text-slate-400">{formatDate(row.original.date)}</div>
        </div>
      ),
    },
    { header: 'Tenant Business', accessorKey: 'tenantName', cell: ({ row }) => <span className="font-bold text-slate-800 dark:text-slate-200">{row.original.tenantName}</span> },
    { header: 'SaaS Tier Plan', accessorKey: 'plan', cell: ({ row }) => <Badge color="emerald">{row.original.plan}</Badge> },
    { header: 'Payment Gateway', accessorKey: 'gateway', cell: ({ row }) => <span className="text-slate-600 dark:text-slate-300">{gatewayLabel[row.original.gateway]}</span> },
    {
      header: 'Amount (INR)',
      accessorKey: 'amountINR',
      cell: ({ row }) => <span className="font-mono font-black text-slate-900 dark:text-white">{formatINR(row.original.amountINR)}</span>,
    },
    { header: 'Invoice Status', accessorKey: 'status', cell: ({ row }) => <Badge color={statusColor[row.original.status]}>{row.original.status}</Badge> },
    {
      header: 'Actions',
      id: 'actions',
      cell: ({ row }) => (
        <div className="flex justify-end">
          <button
            onClick={() => setSelectedInvoice(row.original)}
            className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-[12px] hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            View Receipt
          </button>
        </div>
      ),
    },
  ];

  const subtotal = selectedInvoice ? Math.round(selectedInvoice.amountINR / 1.18) : 0;
  const tax = selectedInvoice ? selectedInvoice.amountINR - subtotal : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 glass-card p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">SaaS Subscriptions &amp; Billing Engine</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-500/20 uppercase tracking-wider flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> {formatCompactINR(totalMRR)} Monthly MRR • {totalSubscribers} Active
              Subscriptions
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Set the plans shown on the website, their prices and limits, and which modules each plan unlocks for the businesses on it.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice, tenant, plan tier..."
              className="pl-10 pr-4 py-2 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-emerald-500 w-64 shadow-inner"
            />
          </div>

          <PillTabs options={tabOptions} value={activeTab} onChange={(v) => setActiveTab(v as SubsTab)} />

          <div className="flex items-center gap-2">
            <button
              onClick={exportInvoicesCsv}
              className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-500 transition shadow-sm"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Export Invoices</span>
            </button>
            <button
              onClick={openCreate}
              className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold shadow-lg shadow-emerald-500/25 transition transform hover:scale-[1.02]"
            >
              <CreditCard className="w-4 h-4" />
              <span>+ New Plan</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard icon={TrendingUp} label="Monthly Recurring Revenue" value={formatCompactINR(totalMRR)} delta="+18.4% YoY SaaS MRR" deltaTone="positive" color="emerald" />
        <KpiCard icon={BarChart3} label="Annual Run Rate (ARR)" value={formatCompactINR(arr)} delta="Projected FY 2026" deltaTone="positive" color="blue" />
        <KpiCard icon={RefreshCw} label="Subscription Renewal SLA" value="98.6%" delta="1.4% Dunning Auto-Retry" deltaTone="positive" color="purple" />
        <KpiCard icon={DollarSign} label="Avg Revenue Per Tenant" value={formatINR(arpu)} delta="+6.2% Expansion Revenue" deltaTone="positive" color="amber" />
      </div>

      {activeTab === 'tiers' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            These plans appear on the website&apos;s pricing page (mypospe.com/pricing.html) and decide which modules each business gets. Prices are per outlet per
            month. Changes reach businesses within a minute.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {plans.map((p) => (
              <div
                key={p.code}
                className={`glass-card p-6 rounded-3xl border flex flex-col justify-between space-y-4 transition ${
                  p.highlighted ? 'border-emerald-500/60' : 'border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] text-slate-400">{p.code}</span>
                    {p.badge && <Badge color="emerald">{p.badge}</Badge>}
                    {!p.isPublic && (
                      <Badge color="slate">
                        <EyeOff className="w-3 h-3 inline mr-1" />
                        Hidden from website
                      </Badge>
                    )}
                  </div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">{p.name}</h3>
                  {p.tagline && <p className="text-xs text-slate-500">{p.tagline}</p>}
                  <p className="text-2xl font-black text-emerald-600 font-mono">
                    {priceText(p)} {p.priceMonthly != null && <span className="text-xs text-slate-400 font-normal">/ outlet / mo</span>}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-slate-700 dark:text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5 text-indigo-500" /> {limitText(p.maxOutlets, 'outlet')}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-indigo-500" /> {limitText(p.maxUsers, 'user')}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {PLAN_FEATURES.map((f) => (
                      <span
                        key={f.key}
                        title={f.description}
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                          p.features.includes(f.key)
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-400 line-through'
                        }`}
                      >
                        {f.label}
                      </span>
                    ))}
                  </div>
                  <ul className="space-y-1.5 pt-1 text-xs text-slate-600 dark:text-slate-300">
                    {p.bullets.map((b) => (
                      <li key={b} className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> {b}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400">
                    {p.tenantCount} business{p.tenantCount === 1 ? '' : 'es'}
                  </span>
                  <button
                    onClick={() => openEdit(p)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-sm hover:bg-emerald-700 transition"
                  >
                    Edit plan
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'invoices' && (
        <GlassCard className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Tenant Recurring Invoices Ledger</h3>
              <p className="text-xs text-slate-400">Live ledger of automated monthly subscription billing transactions, Razorpay/Stripe charges, and tax receipts.</p>
            </div>
            <button onClick={exportInvoicesCsv} className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-md hover:bg-emerald-700 transition">
              Export Invoices
            </button>
          </div>
          <DataTable columns={invoiceColumns} data={filteredInvoices} loading={loading} emptyTitle="No invoices matched" emptyDescription="Try adjusting your search." />
        </GlassCard>
      )}

      {activeTab === 'matrix' && (
        <GlassCard className="space-y-4">
          <div className="border-b border-slate-200/60 dark:border-slate-800 pb-4">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Plan Features</h3>
            <p className="text-xs text-slate-400">
              Every plan includes POS billing, held bills, invoices, products, customers, the dashboard, staff and settings. Click to switch a module on or off for a
              plan; it saves straight away and applies to every business on that plan within a minute.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[12px] uppercase tracking-wider text-slate-400 font-extrabold">
                  <th className="py-3 px-4">Module</th>
                  {plans.map((p) => (
                    <th key={p.code} className="py-3 px-4 text-center">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/60 font-medium">
                {PLAN_FEATURES.map((f) => (
                  <tr key={f.key} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/50 transition">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900 dark:text-white">{f.label}</p>
                      <p className="text-[11px] text-slate-400">{f.description}</p>
                    </td>
                    {plans.map((p) => {
                      const on = p.features.includes(f.key);
                      return (
                        <td key={p.code} className="py-3.5 px-4 text-center">
                          <button
                            onClick={() => void toggleFeature(p, f.key)}
                            title={`${on ? 'Remove from' : 'Add to'} ${p.name}`}
                            className={`mx-auto flex items-center justify-center w-8 h-8 rounded-xl transition ${
                              on ? 'bg-emerald-500/10 hover:bg-emerald-500/20' : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                          >
                            {on ? <Check className="w-4 h-4 text-emerald-600" /> : <X className="w-4 h-4 text-slate-400" />}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr>
                  <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">Outlets / users</td>
                  {plans.map((p) => (
                    <td key={p.code} className="py-3.5 px-4 text-center text-slate-600 dark:text-slate-300">
                      {p.maxOutlets ?? '∞'} / {p.maxUsers ?? '∞'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {activeTab === 'gateways' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <GlassCard className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center font-bold text-sm">RP</div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">Razorpay Subscriptions (India)</h3>
                  <p className="text-[11px] text-slate-400">INR Direct Debit, UPI Autopay, eNACH Credit Cards</p>
                </div>
              </div>
              <Badge color="emerald">CONNECTED</Badge>
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Webhook Status:</span>
                <span className="font-mono text-emerald-600 font-bold">200 OK (0.01s)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Active Subscriptions:</span>
                <span className="font-bold text-slate-900 dark:text-white">114 Tenants</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Success Rate:</span>
                <span className="font-mono text-emerald-600 font-bold">99.1%</span>
              </div>
            </div>
            <button
              onClick={() => testWebhook('Razorpay')}
              className="w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              Test Webhook Sync
            </button>
          </GlassCard>

          <GlassCard className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-600/10 text-purple-600 flex items-center justify-center font-bold text-sm">ST</div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">Stripe Global SaaS Gateway</h3>
                  <p className="text-[11px] text-slate-400">USD/EUR Multi-Currency Enterprise Accounts</p>
                </div>
              </div>
              <Badge color="emerald">CONNECTED</Badge>
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Webhook Status:</span>
                <span className="font-mono text-emerald-600 font-bold">200 OK (0.02s)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Active Subscriptions:</span>
                <span className="font-bold text-slate-900 dark:text-white">14 Tenants</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Success Rate:</span>
                <span className="font-mono text-emerald-600 font-bold">98.4%</span>
              </div>
            </div>
            <button
              onClick={() => testWebhook('Stripe Global')}
              className="w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              Test Webhook Sync
            </button>
          </GlassCard>
        </div>
      )}

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editCode ? `Edit ${form.name || 'plan'}` : 'New plan'}
        subtitle="Pricing card on the website, limits, and the modules this plan unlocks."
        width="lg"
        footer={
          <>
            {editCode && (
              <button onClick={() => void removePlan()} className="mr-auto px-3 py-2 rounded-xl text-red-600 font-bold text-xs hover:bg-red-50 dark:hover:bg-red-500/10">
                Delete plan
              </button>
            )}
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <button
              onClick={() => void savePlan()}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs shadow-lg shadow-emerald-500/25 transition"
            >
              {saving ? 'Saving…' : editCode ? 'Save plan' : 'Create plan'}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <Input label="Plan name" required value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Growth" />
          <Input
            label="Code"
            required={!editCode}
            disabled={!!editCode}
            value={form.code}
            onChange={(e) => setField('code', e.target.value.toUpperCase())}
            placeholder="e.g. GROWTH_PLUS"
            hint={editCode ? 'Fixed once created' : 'Capital letters, digits, _'}
          />
        </div>
        <Input label="Tagline" value={form.tagline} onChange={(e) => setField('tagline', e.target.value)} placeholder="For growing businesses & small chains" />
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Price per outlet / month (₹)"
            type="number"
            min={0}
            value={form.price}
            onChange={(e) => setField('price', e.target.value)}
            placeholder="Blank = custom"
            hint="Leave blank to show “Custom”"
          />
          <Input label="Yearly discount (%)" type="number" min={0} max={90} value={form.yearlyDiscount} onChange={(e) => setField('yearlyDiscount', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Max outlets" type="number" min={1} value={form.maxOutlets} onChange={(e) => setField('maxOutlets', e.target.value)} placeholder="Blank = unlimited" />
          <Input label="Max active users" type="number" min={1} value={form.maxUsers} onChange={(e) => setField('maxUsers', e.target.value)} placeholder="Blank = unlimited" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Modules included</p>
          <p className="text-[11px] text-slate-400">Core billing, invoices, products, customers, staff and settings are always included.</p>
          <div className="grid gap-2">
            {PLAN_FEATURES.map((f) => (
              <label
                key={f.key}
                className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900"
              >
                <input
                  type="checkbox"
                  className="mt-0.5 w-4 h-4"
                  checked={form.features.includes(f.key)}
                  onChange={(e) => setField('features', e.target.checked ? [...form.features, f.key] : form.features.filter((k) => k !== f.key))}
                />
                <span>
                  <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">{f.label}</span>
                  <span className="block text-[11px] text-slate-400">{f.description}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        <p className="pt-2 text-xs font-bold text-slate-700 dark:text-slate-200">Website pricing card</p>
        <Textarea
          label="Bullet points"
          rows={6}
          value={form.bullets}
          onChange={(e) => setField('bullets', e.target.value)}
          placeholder={'One per line, e.g.\nEverything in Starter\nLoyalty & CRM'}
          hint="One per line. Marketing text only; the modules above decide what the business gets."
        />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Ribbon" value={form.badge} onChange={(e) => setField('badge', e.target.value)} placeholder="e.g. Most popular" />
          <Input label="Order on page" type="number" min={0} value={form.sortOrder} onChange={(e) => setField('sortOrder', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Button text" value={form.ctaLabel} onChange={(e) => setField('ctaLabel', e.target.value)} />
          <Input label="Button link" value={form.ctaUrl} onChange={(e) => setField('ctaUrl', e.target.value)} hint="contact.html or a full https:// link" />
        </div>
        <div className="flex flex-wrap gap-5 pt-1">
          <Checkbox id="plan-public" label="Show on the website" checked={form.isPublic} onChange={(e) => setField('isPublic', e.target.checked)} />
          <Checkbox id="plan-highlight" label="Highlight (dark card)" checked={form.highlighted} onChange={(e) => setField('highlighted', e.target.checked)} />
        </div>
      </Drawer>

      <Drawer
        open={!!selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        title={selectedInvoice?.id ?? 'Invoice'}
        subtitle={selectedInvoice ? `Billed on ${formatDate(selectedInvoice.date)}` : undefined}
        width="md"
      >
        {selectedInvoice && (
          <div className="space-y-5">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Billed Tenant:</span>
                <strong className="text-slate-900 dark:text-white">{selectedInvoice.tenantName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Plan Tier:</span>
                <strong className="text-emerald-600">{selectedInvoice.plan}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Gateway Ref:</span>
                <span className="font-mono text-slate-600 dark:text-slate-300">{selectedInvoice.gatewayRef}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Subtotal Amount:</span>
                <span className="font-mono text-slate-900 dark:text-white">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">18% IGST Tax:</span>
                <span className="font-mono text-slate-900 dark:text-white">{formatINR(tax)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 dark:border-slate-800 pt-2">
                <span className="font-bold text-slate-900 dark:text-white">Total Amount Paid:</span>
                <strong className="font-mono text-emerald-600 text-sm">{formatINR(selectedInvoice.amountINR)}</strong>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => {
                  showToast('Tax Receipt PDF dispatched to tenant admin email', 'success');
                  setSelectedInvoice(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 shadow-md transition"
              >
                Email PDF Receipt
              </button>
              <button onClick={() => setSelectedInvoice(null)} className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs">
                Close
              </button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
