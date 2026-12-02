import { useCallback, useEffect, useMemo, useState } from 'react';
import { Inbox, Mail, MessageSquareText, Phone, RefreshCw, Store } from 'lucide-react';
import { Badge, Button, PillTabs, useToast, type BadgeColor } from '@pospe/ui-library';
import { apiClient } from '../../services/api/client';
import { formatDateTime } from '../../utils/format';

type LeadStatus = 'NEW' | 'CONTACTED' | 'CLOSED';
type LeadSource = 'DEMO' | 'NEWSLETTER';

interface Lead {
  id: string;
  source: LeadSource;
  name: string | null;
  phone: string | null;
  email: string;
  product: string | null;
  outlets: string | null;
  message: string | null;
  status: LeadStatus;
  note: string | null;
  createdAt: string;
  contactedAt: string | null;
}

interface LeadsResponse {
  leads: Lead[];
  counts: { source: LeadSource; status: LeadStatus; count: number }[];
}

const STATUS: Record<LeadStatus, { label: string; color: BadgeColor }> = {
  NEW: { label: 'New', color: 'amber' },
  CONTACTED: { label: 'Contacted', color: 'blue' },
  CLOSED: { label: 'Closed', color: 'slate' },
};

const PRODUCT: Record<string, string> = { kitchen: 'Kitchen', stay: 'Stay', retail: 'Retail', field: 'Field' };

/**
 * "Book a demo" requests and newsletter sign-ups from the public website
 * (mypospe.com). Call each one back, then mark it contacted or closed.
 */
export default function SuperAdminLeadsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<LeadsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<string>('NEW');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      setData(await apiClient.get<LeadsResponse>('/api/subscription/leads'));
      setError(null);
    } catch {
      setError('Could not load enquiries.');
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 30000);
    return () => clearInterval(timer);
  }, [load]);

  const count = (source: LeadSource, status?: LeadStatus) =>
    (data?.counts ?? []).filter((c) => c.source === source && (!status || c.status === status)).reduce((a, c) => a + c.count, 0);

  const shown = useMemo(() => {
    const leads = data?.leads ?? [];
    if (tab === 'NEWSLETTER') return leads.filter((l) => l.source === 'NEWSLETTER');
    return leads.filter((l) => l.source === 'DEMO' && (tab === 'ALL' || l.status === tab));
  }, [data, tab]);

  async function update(lead: Lead, body: { status?: LeadStatus; note?: string }) {
    try {
      await apiClient.put(`/api/subscription/leads/${lead.id}`, body);
      showToast(body.status ? `Marked ${STATUS[body.status].label.toLowerCase()}` : 'Note saved', 'success');
      await load();
    } catch {
      showToast('Could not save. Try again.', 'danger');
    }
  }

  const tabs = [
    { value: 'NEW', label: `New (${count('DEMO', 'NEW')})` },
    { value: 'CONTACTED', label: `Contacted (${count('DEMO', 'CONTACTED')})` },
    { value: 'CLOSED', label: `Closed (${count('DEMO', 'CLOSED')})` },
    { value: 'ALL', label: `All demos (${count('DEMO')})` },
    { value: 'NEWSLETTER', label: `Newsletter (${count('NEWSLETTER')})` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 glass-card p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800">
        <div className="space-y-1">
          <h1 className="text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Demo Requests</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sent from the &ldquo;Book your free demo&rdquo; form and the newsletter box on mypospe.com. Call each one back, then
            mark it contacted. Refreshes every 30 seconds.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void load()}>
          <RefreshCw className="w-4 h-4" /> Refresh
        </Button>
      </div>

      <PillTabs options={tabs} value={tab} onChange={setTab} className="flex-wrap" />

      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}

      {data && shown.length === 0 ? (
        <div className="glass-card p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 text-center space-y-2">
          <Inbox className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="font-bold text-slate-900 dark:text-white">Nothing here</p>
          <p className="text-sm text-slate-500">New enquiries from the website will appear here.</p>
        </div>
      ) : tab === 'NEWSLETTER' ? (
        <div className="glass-card rounded-3xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-200/80 dark:divide-slate-800">
          {shown.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
              <a href={`mailto:${l.email}`} className="font-semibold text-blue-600 dark:text-blue-400 break-all">
                {l.email}
              </a>
              <span className="text-xs text-slate-500">{formatDateTime(l.createdAt)}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3">
          {shown.map((l) => (
            <div key={l.id} className="glass-card p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-lg text-slate-900 dark:text-white">{l.name}</p>
                    <Badge color={STATUS[l.status].color} pill dot>
                      {STATUS[l.status].label}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    {formatDateTime(l.createdAt)}
                    {l.contactedAt && <> &middot; contacted {formatDateTime(l.contactedAt)}</>}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {l.status !== 'CONTACTED' && (
                    <Button variant="secondary" onClick={() => void update(l, { status: 'CONTACTED' })}>
                      Mark contacted
                    </Button>
                  )}
                  {l.status !== 'CLOSED' && (
                    <Button variant="secondary" onClick={() => void update(l, { status: 'CLOSED' })}>
                      Close
                    </Button>
                  )}
                  {l.status !== 'NEW' && (
                    <Button variant="secondary" onClick={() => void update(l, { status: 'NEW' })}>
                      Reopen
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                {l.phone && (
                  <a href={`tel:${l.phone}`} className="inline-flex items-center gap-1.5 font-semibold text-blue-600 dark:text-blue-400">
                    <Phone className="w-4 h-4" /> {l.phone}
                  </a>
                )}
                <a href={`mailto:${l.email}`} className="inline-flex items-center gap-1.5 font-semibold text-blue-600 dark:text-blue-400 break-all">
                  <Mail className="w-4 h-4" /> {l.email}
                </a>
                {(l.product || l.outlets) && (
                  <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <Store className="w-4 h-4" />
                    {[l.product && (PRODUCT[l.product] ?? l.product), l.outlets && `${l.outlets} outlet${l.outlets === '1' ? '' : 's'}`]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                )}
              </div>

              {l.message && (
                <p className="flex gap-2 text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 rounded-xl p-3 whitespace-pre-wrap">
                  <MessageSquareText className="w-4 h-4 mt-0.5 shrink-0 text-slate-400" />
                  {l.message}
                </p>
              )}

              <div className="flex gap-2">
                <input
                  value={notes[l.id] ?? l.note ?? ''}
                  onChange={(e) => setNotes((n) => ({ ...n, [l.id]: e.target.value }))}
                  placeholder="Your note (who called, outcome)…"
                  maxLength={2000}
                  className="flex-1 min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                />
                {notes[l.id] !== undefined && notes[l.id] !== (l.note ?? '') && (
                  <Button
                    onClick={() =>
                      void update(l, { note: notes[l.id] }).then(() =>
                        setNotes((n) => {
                          const { [l.id]: _saved, ...rest } = n;
                          return rest;
                        }),
                      )
                    }
                  >
                    Save note
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
