import { Router } from 'express';
import crypto from 'node:crypto';
import { requireAnyPermission, requireAppMenu, isFrontline, HttpError } from '@pospe/permissions';
import { prisma, ctxOf } from '../lib/prisma';
import { ddmmyyyyHhmm, num, rangeFor, round2, titleCaseMethod, ymd } from '../lib/util';

export const publicRouter = Router();
const router = Router();

const REPORTS = [
  { id: 1, name: 'Sales Report' },
  { id: 2, name: 'Payment Mode Report' },
  { id: 3, name: 'Product Sales Report' },
  { id: 4, name: 'Stock Report' },
  { id: 5, name: 'Purchase Report' },
  { id: 6, name: 'Expiry Product Report' },
];
// A cashier (frontline) downloads only these, and only their own bills:
// stock, purchase and expiry describe the store, not anyone's sales.
const OWN_SALES_REPORTS = new Set([1, 2, 3]);
// Managers (report:view) get every report; counter staff (billing:create) their own sales.
const canDownload = requireAnyPermission('report:view', 'billing:create');
const FILTERS = new Set(['today', 'yesterday', '15days', 'monthly', 'quarterly', 'custom']);
const FILTER_TO_KEY: Record<string, string> = { today: 'TD', yesterday: 'YD', '15days': '15D', monthly: '1M', quarterly: '3M', custom: 'Custom' };
const LINK_TTL_MS = 15 * 60 * 1000;

interface LinkPayload {
  t: string; // tenant
  s: string; // store
  r: number; // report id
  f: string; // filter
  a?: string; // custom start
  b?: string; // custom end
  e: number; // expiry (ms)
  u?: string; // only this user's bills (a cashier's own sales)
}

// The app downloads the link with a bare GET and no Authorization header
// (contract §9.2), so the link carries its own proof: an HMAC over the
// scope + expiry, signed with the shared server secret.
const sign = (body: string) => crypto.createHmac('sha256', process.env.JWT_SECRET ?? '').update(body).digest('base64url');
function makeToken(p: LinkPayload) {
  const body = Buffer.from(JSON.stringify(p)).toString('base64url');
  return `${body}.${sign(body)}`;
}
function readToken(token: string): LinkPayload | null {
  const [body, mac] = token.split('.');
  if (!body || !mac || !process.env.JWT_SECRET) return null;
  const expected = sign(body);
  if (expected.length !== mac.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(mac))) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as LinkPayload;
    return p.e > Date.now() ? p : null;
  } catch {
    return null;
  }
}

router.get('/get-report-list', canDownload, requireAppMenu('report'), (req, res) => {
  const own = isFrontline(req.authUser);
  res.json({ data: { reports_list: own ? REPORTS.filter((r) => OWN_SALES_REPORTS.has(r.id)) : REPORTS } });
});

router.get('/get-report-excel-link', canDownload, requireAppMenu('report'), async (req, res) => {
  const ctx = await ctxOf(req);
  const id = Number(req.query.id);
  const filter = typeof req.query.filter === 'string' ? req.query.filter : 'today';
  if (!REPORTS.some((r) => r.id === id)) throw new HttpError(400, 'Unknown report');
  const own = isFrontline(req.authUser);
  if (own && !OWN_SALES_REPORTS.has(id)) throw new HttpError(403, 'Not available to cashier accounts');
  if (!FILTERS.has(filter) && !(req.query.start_date && req.query.end_date)) throw new HttpError(400, 'Unknown date filter');
  const custom = typeof req.query.start_date === 'string' && typeof req.query.end_date === 'string';
  const token = makeToken({
    t: ctx.tenantId,
    s: ctx.storeId,
    r: id,
    f: custom ? 'custom' : filter,
    ...(custom ? { a: String(req.query.start_date), b: String(req.query.end_date) } : {}),
    e: Date.now() + LINK_TTL_MS,
    ...(own ? { u: ctx.userId } : {}),
  });
  const base = (process.env.PUBLIC_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');
  res.json({ data: { excel_link: `${base}/report-download/${token}` } });
});

const csvCell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  // Leading = + - @ would be run as a formula by Excel; defuse it.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const toCsv = (rows: unknown[][]) => `﻿${rows.map((r) => r.map(csvCell).join(',')).join('\r\n')}\r\n`;

publicRouter.get('/report-download/:token', async (req, res) => {
  const p = readToken(req.params.token);
  if (!p) return res.status(403).json({ status: false, message: 'This download link is invalid or has expired' });
  const range = rangeFor(FILTER_TO_KEY[p.f] ?? 'TD', p.a, p.b);
  const store = await prisma.store.findFirst({ where: { id: p.s, tenantId: p.t }, select: { id: true, name: true } });
  if (!store) return res.status(404).json({ status: false, message: 'Branch not found' });

  let rows: unknown[][];
  if (p.r === 5) {
    const orders = await prisma.purchaseOrder.findMany({
      where: { tenantId: p.t, createdAt: { gte: range.from, lte: range.to } },
      include: { supplier: true, items: { include: { product: true } } },
      orderBy: { createdAt: 'asc' },
    });
    rows = [
      ['PO no', 'Date', 'Supplier', 'Product', 'Quantity', 'Received', 'Unit cost', 'Amount', 'Order status', 'Payment'],
      ...orders.flatMap((o) =>
        o.items.map((it) => [o.poNumber, ddmmyyyyHhmm(o.createdAt), o.supplier.name, it.optionName ? `${it.product.name} (${it.optionName})` : it.product.name, it.qty, it.receivedQty, num(it.unitPrice), round2(it.qty * num(it.unitPrice)), o.orderStatus, o.paymentStatus]),
      ),
    ];
  } else if (p.r === 6) {
    // Expiry looks ahead: "15 days" is what expires in the next 15 days.
    // Yesterday and a custom range are taken as given.
    const today = rangeFor('TD').from;
    const window = p.f === 'custom' || p.f === 'yesterday' ? range : { from: today, to: new Date(today.getTime() + (range.to.getTime() - range.from.getTime())) };
    const batches = await prisma.productBatch.findMany({
      where: { tenantId: p.t, quantity: { gt: 0 }, expiryDate: { gte: window.from, lte: window.to } },
      include: { product: true },
      orderBy: { expiryDate: 'asc' },
    });
    const DAY = 24 * 60 * 60 * 1000;
    rows = [
      ['Product', 'SKU', 'Batch', 'Quantity', 'Expiry date', 'Days left', 'Cost value'],
      ...batches.map((b) => [b.product.name, b.product.sku, b.batchNumber, b.quantity, b.expiryDate ? ymd(b.expiryDate) : '', b.expiryDate ? Math.floor((b.expiryDate.getTime() - today.getTime()) / DAY) : '', round2(num(b.costPrice) * b.quantity)]),
    ];
  } else if (p.r === 4) {
    const products = await prisma.product.findMany({ where: { tenantId: p.t }, orderBy: { name: 'asc' } });
    rows = [['Product', 'SKU', 'Stock', 'Minimum', 'Price', 'Stock value'], ...products.map((x) => [x.name, x.sku, x.stockQty, x.minThreshold, num(x.price), round2(num(x.costPrice) * x.stockQty)])];
  } else {
    const invoices = await prisma.invoice.findMany({
      where: { storeId: p.s, status: 'PAID', createdAt: { gte: range.from, lte: range.to }, ...(p.u ? { createdById: p.u } : {}) },
      include: { items: { include: { product: true } } },
      orderBy: { createdAt: 'asc' },
    });
    if (p.r === 1) {
      rows = [
        ['Bill no', 'Date', 'Payment', 'Seat', 'Phone', 'Subtotal', 'Discount', 'Tax', 'Total'],
        ...invoices.map((i) => [i.invoiceNumber, ddmmyyyyHhmm(i.createdAt), titleCaseMethod(i.paymentMethod), i.seatNo, i.customerPhone, num(i.subtotal), num(i.discountTotal), num(i.taxTotal), num(i.total)]),
      ];
    } else if (p.r === 2) {
      // Every bill with how it was paid, then the totals per payment mode.
      const m = new Map<string, { n: number; amount: number }>();
      for (const i of invoices) {
        const e = m.get(i.paymentMethod) ?? { n: 0, amount: 0 };
        e.n += 1;
        e.amount += num(i.total);
        m.set(i.paymentMethod, e);
      }
      const grand = round2(invoices.reduce((a, i) => a + num(i.total), 0));
      rows = [
        ['Date & time', 'Bill no', 'Payment mode', 'TXN ID', 'Customer phone', 'Seat', 'Amount'],
        ...invoices.map((i) => [ddmmyyyyHhmm(i.createdAt), i.invoiceNumber, titleCaseMethod(i.paymentMethod), i.posTxnId || i.paymentReference || '', i.customerPhone, i.seatNo, num(i.total)]),
        ['', '', '', '', '', 'Total', grand],
        [],
        ['Summary by payment mode'],
        ['Payment mode', 'Bills', 'Amount', 'Share %'],
        ...[...m.entries()].map(([k, v]) => [titleCaseMethod(k), v.n, round2(v.amount), grand ? round2((v.amount / grand) * 100) : 0]),
        ['All', invoices.length, grand, grand ? 100 : 0],
      ];
    } else {
      // One row per product size (e.g. "Whisky (750 ML)").
      const m = new Map<string, { name: string; qty: number; amount: number }>();
      for (const i of invoices) {
        for (const it of i.items) {
          const key = it.optionId ?? it.productId;
          const e = m.get(key) ?? { name: it.optionName ? `${it.product.name} (${it.optionName})` : it.product.name, qty: 0, amount: 0 };
          e.qty += it.quantity;
          e.amount += num(it.total);
          m.set(key, e);
        }
      }
      rows = [['Product', 'Quantity sold', 'Amount'], ...[...m.values()].sort((a, b) => b.amount - a.amount).map((v) => [v.name, v.qty, round2(v.amount)])];
    }
  }

  const name = `${REPORTS.find((r) => r.id === p.r)?.name.replace(/\s+/g, '-')}-${ymd(range.from)}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.send(toCsv(rows));
});

export default router;
