import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';

// Enquiries from the public website (mypospe.com): "Book a demo" and the
// footer newsletter box. Anyone can submit (the gateway rate-limits it);
// only the platform admin can read or update them.

/** Mounted before requireAuth: the website's visitors aren't signed in. */
export const publicRouter = Router();
/** Mounted after requireAuth + platform:manage. */
const router = Router();

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

const leadInput = z.discriminatedUnion('source', [
  z.object({
    source: z.literal('DEMO'),
    name: z.string().trim().min(1, 'Name is required').max(100),
    phone: z.string().trim().min(6, 'Phone is required').max(20),
    email: z.string().trim().toLowerCase().email().max(200),
    product: z.enum(['kitchen', 'stay', 'retail', 'field']).optional(),
    outlets: text(20),
    message: text(2000),
    // Honeypot: hidden from people, filled in by bots.
    website: z.string().optional(),
  }),
  z.object({
    source: z.literal('NEWSLETTER'),
    email: z.string().trim().toLowerCase().email().max(200),
    website: z.string().optional(),
  }),
]);

publicRouter.post('/leads', async (req, res) => {
  const parsed = leadInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please fill in your name, phone and a valid email.' });
  const { website, ...lead } = parsed.data;
  // Bots get the same answer as people, so they don't learn to skip the trap.
  if (website) return res.status(201).json({ ok: true });

  // Subscribing twice is one subscription, not two leads.
  if (lead.source === 'NEWSLETTER') {
    const existing = await prisma.lead.findFirst({ where: { source: 'NEWSLETTER', email: lead.email }, select: { id: true } });
    if (existing) return res.status(201).json({ ok: true });
  }

  await prisma.lead.create({
    data: { ...lead, ip: req.ip, userAgent: req.header('user-agent')?.slice(0, 300) },
  });
  res.status(201).json({ ok: true });
});

const listQuery = z.object({
  status: z.enum(['NEW', 'CONTACTED', 'CLOSED']).optional(),
  source: z.enum(['DEMO', 'NEWSLETTER']).optional(),
});

router.get('/leads', async (req, res) => {
  const parsed = listQuery.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const [leads, counts] = await Promise.all([
    prisma.lead.findMany({ where: parsed.data, orderBy: { createdAt: 'desc' }, take: 500 }),
    prisma.lead.groupBy({ by: ['source', 'status'], _count: { _all: true } }),
  ]);
  res.json({ leads, counts: counts.map((c) => ({ source: c.source, status: c.status, count: c._count._all })) });
});

const updateInput = z.object({
  status: z.enum(['NEW', 'CONTACTED', 'CLOSED']).optional(),
  note: z.string().trim().max(2000).optional(),
});

router.put('/leads/:id', async (req, res) => {
  const parsed = updateInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const existing = await prisma.lead.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Enquiry not found' });
  const { status, note } = parsed.data;
  const lead = await prisma.lead.update({
    where: { id: existing.id },
    data: {
      ...(status ? { status } : {}),
      ...(note !== undefined ? { note: note || null } : {}),
      // First time it's marked contacted (kept if it later moves to closed).
      ...(status && status !== 'NEW' && !existing.contactedAt ? { contactedAt: new Date() } : {}),
      ...(status === 'NEW' ? { contactedAt: null } : {}),
    },
  });
  res.json(lead);
});

export default router;
