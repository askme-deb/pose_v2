import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Uniform demo password for every seeded user, now that /login actually
// verifies it — see services/authentication/src/routes/auth.ts.
const DEMO_PASSWORD = 'Demo@12345';

const roleCodeToUserRole = {
  ROLE_SUPER_ADMIN: 'TENANT_OWNER',
  ROLE_STORE_MGR: 'STORE_MANAGER',
  ROLE_CASHIER: 'CASHIER',
  ROLE_INVENTORY_LEAD: 'INVENTORY_MANAGER',
  ROLE_FINANCE_AUDITOR: 'ACCOUNTANT',
  ROLE_CRM_SPEC: 'SALES_EXECUTIVE',
} as const;

async function main() {
  const apexPlatformFields = {
    ownerName: 'Alexander Wright',
    ownerEmail: 'admin@apexsupermarket.com',
    storesLimit: 25,
    storageUsedGB: 142,
    storageLimitGB: 500,
    dbInstancePod: 'pg-pod-apex-01',
    region: 'MUMBAI' as const,
  };
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'apex-supermarket' },
    update: apexPlatformFields,
    create: {
      name: 'Apex Supermarket Chain',
      slug: 'apex-supermarket',
      plan: 'ENTERPRISE',
      status: 'ACTIVE',
      ...apexPlatformFields,
    },
  });

  const categoryDefs = [
    { name: 'Dairy', key: 'dairy', gstRate: 5, description: 'Milk, cheese, curd and paneer products', imageUrl: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=200' },
    { name: 'Confectionery', key: 'confectionery', gstRate: 18, description: 'Chocolates, candies and sweets', imageUrl: 'https://images.unsplash.com/photo-1481391319762-47dff72954d9?w=200' },
    { name: 'Gourmet', key: 'gourmet', gstRate: 12, description: 'Imported and specialty food items', imageUrl: 'https://images.unsplash.com/photo-1543168256-418811576931?w=200' },
    { name: 'Beverages', key: 'beverages', gstRate: 18, description: 'Soft drinks, juices and packaged water', imageUrl: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=200' },
    { name: 'Bakery', key: 'bakery', gstRate: 5, description: 'Breads, cakes and pastries', imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=200' },
    { name: 'Fresh Goods', key: 'fresh', gstRate: 0, description: 'Fruits, vegetables and fresh produce', imageUrl: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=200' },
  ];

  const categories: Record<string, string> = {};
  for (const c of categoryDefs) {
    const existing = await prisma.category.findFirst({ where: { tenantId: tenant.id, name: c.name } });
    const category =
      existing ??
      (await prisma.category.create({
        data: {
          tenantId: tenant.id,
          name: c.name,
          gstRate: c.gstRate,
          description: c.description,
          imageUrl: c.imageUrl,
        },
      }));
    categories[c.key] = category.id;
  }

  const brandDefs = [
    { name: 'Amul', countryOfOrigin: 'India', categoryKeys: ['dairy'] },
    { name: 'Cadbury', countryOfOrigin: 'United Kingdom', categoryKeys: ['confectionery'] },
    { name: 'Nestle', countryOfOrigin: 'Switzerland', categoryKeys: ['confectionery', 'beverages'] },
    { name: 'Britannia', countryOfOrigin: 'India', categoryKeys: ['bakery', 'confectionery'] },
    { name: 'Coca-Cola', countryOfOrigin: 'United States', categoryKeys: ['beverages'] },
    { name: "Haldiram's", countryOfOrigin: 'India', categoryKeys: ['gourmet', 'confectionery'] },
  ];

  for (const b of brandDefs) {
    const existing = await prisma.brand.findFirst({ where: { tenantId: tenant.id, name: b.name } });
    if (!existing) {
      await prisma.brand.create({
        data: {
          tenantId: tenant.id,
          name: b.name,
          countryOfOrigin: b.countryOfOrigin,
          categoryIds: b.categoryKeys.map((k) => categories[k]),
        },
      });
    }
  }

  const products = [
    { name: 'Amul Gold Milk 1L', sku: 'AML-GLD-1L', barcode: '8901063511019', category: 'dairy', price: 68, mrp: 72, costPrice: 58, gstRate: 5, stockQty: 240, minThreshold: 50, imageUrl: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=200' },
    { name: 'Amul Processed Cheese 200g', sku: 'AML-CHZ-200', barcode: '8901063511026', category: 'dairy', price: 125, mrp: 135, costPrice: 98, gstRate: 12, stockQty: 86, minThreshold: 30, imageUrl: 'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=200' },
    { name: 'Cadbury Dairy Milk Silk 60g', sku: 'CDB-DMS-60', barcode: '7622210292319', category: 'confectionery', price: 90, mrp: 95, costPrice: 72, gstRate: 18, stockQty: 12, minThreshold: 25, imageUrl: 'https://images.unsplash.com/photo-1549007994-cb92caebd54b?w=200' },
    { name: 'Nescafe Classic Coffee 100g', sku: 'NSC-CLC-100', barcode: '7613036021094', category: 'beverages', price: 285, mrp: 299, costPrice: 231, gstRate: 18, stockQty: 54, minThreshold: 20, imageUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=200' },
    { name: 'Britannia Good Day Cashew 200g', sku: 'BRT-GDC-200', barcode: '8901063017450', category: 'bakery', price: 45, mrp: 49, costPrice: 36, gstRate: 5, stockQty: 0, minThreshold: 40, imageUrl: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=200' },
    { name: 'Coca-Cola 750ml Bottle', sku: 'COC-750-BTL', barcode: '5449000000996', category: 'beverages', price: 40, mrp: 45, costPrice: 31, gstRate: 18, stockQty: 320, minThreshold: 80, imageUrl: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=200' },
    { name: "Haldiram's Aloo Bhujia 200g", sku: 'HLD-ALB-200', barcode: '8901138511209', category: 'gourmet', price: 65, mrp: 70, costPrice: 50, gstRate: 12, stockQty: 18, minThreshold: 30, imageUrl: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=200' },
    { name: 'Amul Fresh Paneer 200g', sku: 'AML-PNR-200', barcode: '8901063511033', category: 'dairy', price: 90, mrp: 95, costPrice: 74, gstRate: 5, stockQty: 46, minThreshold: 25, imageUrl: 'https://images.unsplash.com/photo-1631206753348-db44968fd440?w=200' },
    { name: 'Nestle Munch 4-Pack', sku: 'NSC-MNC-4PK', barcode: '7613036028529', category: 'confectionery', price: 50, mrp: 55, costPrice: 39, gstRate: 18, stockQty: 8, minThreshold: 20, imageUrl: 'https://images.unsplash.com/photo-1511381939415-e44015466834?w=200' },
    { name: 'Britannia Brown Bread 400g', sku: 'BRT-BRB-400', barcode: '8901063017467', category: 'bakery', price: 55, mrp: 58, costPrice: 42, gstRate: 0, stockQty: 62, minThreshold: 30, imageUrl: 'https://images.unsplash.com/photo-1598373182133-52452f7691ef?w=200' },
    { name: 'Fresh Alphonso Mango 1kg', sku: 'FRS-MNG-1KG', barcode: '2000000000019', category: 'fresh', price: 220, mrp: 240, costPrice: 165, gstRate: 0, stockQty: 34, minThreshold: 15, imageUrl: 'https://images.unsplash.com/photo-1553279768-865429fa0078?w=200' },
    { name: 'Coca-Cola Zero 300ml Can', sku: 'COC-ZR-300', barcode: '5449000131805', category: 'beverages', price: 45, mrp: 49, costPrice: 35, gstRate: 18, stockQty: 5, minThreshold: 40, imageUrl: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=200' },
  ];

  const productIdBySku: Record<string, string> = {};
  for (const p of products) {
    const product = await prisma.product.upsert({
      where: { tenantId_sku: { tenantId: tenant.id, sku: p.sku } },
      update: {},
      create: {
        tenantId: tenant.id,
        categoryId: categories[p.category],
        name: p.name,
        sku: p.sku,
        barcode: p.barcode,
        price: p.price,
        mrp: p.mrp,
        costPrice: p.costPrice,
        gstRate: p.gstRate,
        stockQty: p.stockQty,
        minThreshold: p.minThreshold,
        imageUrl: p.imageUrl,
      },
    });
    productIdBySku[p.sku] = product.id;
  }

  // Illustrative audit history only — these are inserted directly (not via the
  // service's increment-on-create logic) so they don't perturb the stockQty
  // values seeded above.
  const adjustmentDefs = [
    { sku: 'BRT-GDC-200', action: 'SUBTRACT' as const, qty: 40, reasonCode: 'Expired / Damaged', auditor: 'Rohit Sharma', status: 'APPROVED' as const, createdAt: '2026-08-01T10:15:00+05:30' },
    { sku: 'COC-ZR-300', action: 'SUBTRACT' as const, qty: 15, reasonCode: 'Shrinkage / Missing', auditor: 'Priya Nair', status: 'APPROVED' as const, createdAt: '2026-08-03T14:30:00+05:30' },
    { sku: 'NSC-MNC-4PK', action: 'SUBTRACT' as const, qty: 12, reasonCode: 'Store Consumption / Tasting', auditor: 'Manager Alex', status: 'PENDING' as const, createdAt: '2026-08-05T09:00:00+05:30' },
    { sku: 'CDB-DMS-60', action: 'SUBTRACT' as const, qty: 8, reasonCode: 'Expired / Damaged', auditor: 'Rohit Sharma', status: 'APPROVED' as const, createdAt: '2026-08-06T11:45:00+05:30' },
    { sku: 'AML-GLD-1L', action: 'ADD' as const, qty: 60, reasonCode: 'Audit Variance Correction', auditor: 'Sunita Rao', status: 'APPROVED' as const, createdAt: '2026-08-07T08:20:00+05:30' },
    { sku: 'HLD-ALB-200', action: 'SUBTRACT' as const, qty: 10, reasonCode: 'Shrinkage / Missing', auditor: 'Priya Nair', status: 'PENDING' as const, createdAt: '2026-08-09T16:10:00+05:30' },
    { sku: 'AML-CHZ-200', action: 'ADD' as const, qty: 20, reasonCode: 'Audit Variance Correction', auditor: 'Sunita Rao', status: 'APPROVED' as const, createdAt: '2026-08-12T10:30:00+05:30' },
    { sku: 'FRS-MNG-1KG', action: 'SUBTRACT' as const, qty: 18, reasonCode: 'Shrinkage / Missing', auditor: 'Rohit Sharma', status: 'PENDING' as const, createdAt: '2026-08-14T09:50:00+05:30' },
    { sku: 'COC-750-BTL', action: 'ADD' as const, qty: 100, reasonCode: 'Audit Variance Correction', auditor: 'Priya Nair', status: 'APPROVED' as const, createdAt: '2026-08-15T13:15:00+05:30' },
  ];

  for (const a of adjustmentDefs) {
    const productId = productIdBySku[a.sku];
    const existing = await prisma.stockAdjustment.findFirst({ where: { tenantId: tenant.id, productId, createdAt: new Date(a.createdAt) } });
    if (!existing) {
      const product = products.find((p) => p.sku === a.sku)!;
      const signedQty = a.action === 'ADD' ? a.qty : -a.qty;
      await prisma.stockAdjustment.create({
        data: {
          tenantId: tenant.id,
          productId,
          action: a.action,
          qty: a.qty,
          reasonCode: a.reasonCode,
          auditor: a.auditor,
          valueImpact: signedQty * product.costPrice,
          status: a.status,
          createdAt: new Date(a.createdAt),
        },
      });
    }
  }

  const branchDefs = [
    { name: 'Downtown Flagship', code: 'BR-DT-01', type: 'FLAGSHIP' as const, manager: 'Sarah Jenkins', phone: '+91 (022) 4988-7701', address: 'Plot 12, Main MG Road, Fort, Mumbai - 400001', gstin: '27AAACA1234F1Z9', isPrimary: true, printers: 3 },
    { name: 'Suburban Outlet', code: 'BR-SUB-02', type: 'FLAGSHIP' as const, manager: 'Marcus Vance', phone: '+91 (022) 4988-7702', address: 'Shop 4-7, Hyper City Mall, Andheri West, Mumbai - 400053', gstin: null, isPrimary: false, printers: 2 },
    { name: 'Airport Express Kiosk', code: 'BR-AIR-03', type: 'EXPRESS' as const, manager: 'Priya Sharma', phone: '+91 (022) 4988-7703', address: 'Terminal 2 Departure Hall, Chhatrapati Shivaji Airport, Mumbai - 400099', gstin: null, isPrimary: false, printers: 1 },
    { name: 'Central Warehouse A', code: 'WH-CEN-01', type: 'CENTRAL_WAREHOUSE' as const, manager: 'Elena Rostova', phone: '+91 (022) 4988-7704', address: 'Bhiwandi Logistics Hub, Gate 4, Thane - 421302', gstin: null, isPrimary: false, printers: 1 },
  ];

  for (const b of branchDefs) {
    const existing = await prisma.store.findFirst({ where: { tenantId: tenant.id, name: b.name } });
    if (existing) {
      await prisma.store.update({ where: { id: existing.id }, data: b });
    } else {
      await prisma.store.create({ data: { ...b, tenantId: tenant.id } });
    }
  }
  // Invoice/StockAdjustment seeding below bills against the primary branch.
  const store = await prisma.store.findFirstOrThrow({ where: { tenantId: tenant.id, isPrimary: true } });

  const tenantProfileData = {
    registeredName: 'Apex Supermarket Chain Pvt Ltd',
    tagline: 'Fresh Organic Produce & Daily Essentials',
    retailCategory: 'supermarket',
    cin: 'U52100MH2021PTC368920',
    yearEstablished: 2021,
    supportEmail: 'support@apexsupermarket.com',
    helplinePhone: '+91 (022) 4988-7700',
    hqAddress: 'Apex Tower, 4th Floor, Commercial Zone 9, BKC, Bandra East, Mumbai - 400051, Maharashtra, India',
    gstin: '27AAAAA0000A1Z5',
    pan: 'AAAAA0000A',
    stateCode: '27',
    defaultTaxSlab: 18,
    invoicePrefix: 'INV-2026-',
    nextInvoiceNumber: 9833,
    currencySymbol: '₹',
    financialYearStart: 'April',
    ewayBillThreshold: 50000,
    receiptHeader: 'APEX SUPERMARKET',
    receiptSubHeader: 'Downtown Flagship Branch • Call: 022-49887700',
    receiptFooter: 'Thank you for shopping at Apex Supermarket! Visit again soon.',
    receiptReturnPolicy: 'Returns accepted within 7 days with original invoice receipt. Perishables non-returnable.',
    receiptPaperWidth: '80mm',
    receiptShowUpiQr: true,
    razorpayKeyId: 'rzp_live_98820199481729',
    whatsappPhoneId: '+91 98201 99887',
  };
  // The invoice counter is only seeded on create: re-running the seed must
  // never rewind it below invoices that already exist, or every checkout
  // collides on @@unique([storeId, invoiceNumber]).
  const { nextInvoiceNumber: _seedCounter, ...tenantProfileUpdate } = tenantProfileData;
  await prisma.tenantProfile.upsert({
    where: { tenantId: tenant.id },
    update: tenantProfileUpdate,
    create: { tenantId: tenant.id, ...tenantProfileData },
  });

  // Same people who appear on the invoices below (tenantId+name is how they're
  // linked at seed time) — one customer list shared between CRM and the sales
  // ledger, rather than two disconnected mock datasets like the original prototype
  // had. Plus two loyalty-program-only members with no purchase history yet, to
  // show the empty-LTV case.
  const customerDefs = [
    { name: 'Aarav Kapoor', phone: '+91 98450 11221', email: 'aarav.kapoor@gmail.com', tier: 'STANDARD' as const, loyaltyPoints: 420 },
    { name: 'Meera Iyer', phone: '+91 98450 22332', email: 'meera.iyer@yahoo.in', tier: 'STANDARD' as const, loyaltyPoints: 200 },
    { name: 'Rohan Malhotra', phone: '+91 98450 33443', email: 'rohan.malhotra@gmail.com', tier: 'STANDARD' as const, loyaltyPoints: 460 },
    { name: 'Simran Kaur', phone: '+91 98450 44554', email: 'simran.kaur@outlook.com', tier: 'STANDARD' as const, loyaltyPoints: 100 },
    { name: 'Devansh Rao', phone: '+91 98450 55665', email: 'devansh.rao@gmail.com', tier: 'SILVER' as const, loyaltyPoints: 1450 },
    { name: 'Ananya Bose', phone: '+91 98450 66776', email: 'ananya.bose@rediffmail.com', tier: 'GOLD' as const, loyaltyPoints: 3820 },
    { name: 'Kabir Singh', phone: '+91 98450 77887', email: 'kabir.singh@hotmail.com', tier: 'STANDARD' as const, loyaltyPoints: 480 },
    { name: 'Neha Kulkarni', phone: '+91 98450 88998', email: 'neha.kulkarni@gmail.com', tier: 'SILVER' as const, loyaltyPoints: 1120 },
    { name: 'Vikram Sethi', phone: '+91 98300 44556', email: 'vikram.sethi@techcorp.in', tier: 'VIP_DIAMOND' as const, loyaltyPoints: 5240 },
    { name: 'Priya Sharma', phone: '+91 98765 43210', email: 'priya.sharma@gmail.com', tier: 'GOLD' as const, loyaltyPoints: 2100 },
  ];

  const customerIdByName: Record<string, string> = {};
  for (const c of customerDefs) {
    const existing = await prisma.customer.findFirst({ where: { tenantId: tenant.id, name: c.name } });
    const customer =
      existing ??
      (await prisma.customer.create({
        data: { tenantId: tenant.id, name: c.name, phone: c.phone, email: c.email, tier: c.tier, loyaltyPoints: c.loyaltyPoints },
      }));
    customerIdByName[c.name] = customer.id;
  }

  // Invoice totals are computed from real seeded product prices/GST rates rather
  // than hand-typed round numbers, so subtotal + tax actually equals total.
  function buildInvoiceItems(lines: { sku: string; qty: number }[]) {
    return lines.map(({ sku, qty }) => {
      const product = products.find((p) => p.sku === sku)!;
      const lineSubtotal = product.price * qty;
      const lineTax = Math.round(lineSubtotal * (product.gstRate / 100) * 100) / 100;
      return { productId: productIdBySku[sku], quantity: qty, price: product.price, gstRate: product.gstRate, total: lineSubtotal + lineTax, lineSubtotal, lineTax };
    });
  }

  const invoiceDefs = [
    { seq: 9821, customerName: 'Aarav Kapoor', paymentMethod: 'UPI' as const, status: 'PAID' as const, createdAt: '2026-08-16T09:12:00+05:30', lines: [{ sku: 'AML-GLD-1L', qty: 2 }, { sku: 'NSC-CLC-100', qty: 1 }] },
    { seq: 9822, customerName: 'Walk-in Customer', paymentMethod: 'CASH' as const, status: 'PAID' as const, createdAt: '2026-08-16T08:40:00+05:30', lines: [{ sku: 'COC-750-BTL', qty: 6 }, { sku: 'CDB-DMS-60', qty: 3 }] },
    { seq: 9823, customerName: 'Meera Iyer', paymentMethod: 'CARD' as const, status: 'PAID' as const, createdAt: '2026-08-15T19:05:00+05:30', lines: [{ sku: 'BRT-BRB-400', qty: 2 }, { sku: 'AML-PNR-200', qty: 1 }] },
    { seq: 9824, customerName: 'Rohan Malhotra', paymentMethod: 'UPI' as const, status: 'PAID' as const, createdAt: '2026-08-15T17:52:00+05:30', lines: [{ sku: 'HLD-ALB-200', qty: 4 }, { sku: 'NSC-MNC-4PK', qty: 2 }] },
    { seq: 9825, customerName: 'Walk-in Customer', paymentMethod: 'CASH' as const, status: 'PAID' as const, createdAt: '2026-08-15T16:20:00+05:30', lines: [{ sku: 'FRS-MNG-1KG', qty: 2 }] },
    { seq: 9826, customerName: 'Simran Kaur', paymentMethod: 'CARD' as const, status: 'REFUNDED' as const, createdAt: '2026-08-15T12:10:00+05:30', lines: [{ sku: 'COC-ZR-300', qty: 10 }] },
    { seq: 9827, customerName: 'Devansh Rao', paymentMethod: 'UPI' as const, status: 'PAID' as const, createdAt: '2026-08-14T20:33:00+05:30', lines: [{ sku: 'AML-GLD-1L', qty: 3 }, { sku: 'AML-CHZ-200', qty: 2 }] },
    { seq: 9828, customerName: 'Walk-in Customer', paymentMethod: 'CASH' as const, status: 'PAID' as const, createdAt: '2026-08-14T18:15:00+05:30', lines: [{ sku: 'BRT-GDC-200', qty: 5 }] },
    { seq: 9829, customerName: 'Ananya Bose', paymentMethod: 'CARD' as const, status: 'PAID' as const, createdAt: '2026-08-14T14:02:00+05:30', lines: [{ sku: 'CDB-DMS-60', qty: 6 }, { sku: 'NSC-CLC-100', qty: 1 }] },
    { seq: 9830, customerName: 'Kabir Singh', paymentMethod: 'UPI' as const, status: 'PAID' as const, createdAt: '2026-08-14T11:47:00+05:30', lines: [{ sku: 'COC-750-BTL', qty: 12 }] },
    { seq: 9831, customerName: 'Walk-in Customer', paymentMethod: 'CASH' as const, status: 'REFUNDED' as const, createdAt: '2026-08-13T19:58:00+05:30', lines: [{ sku: 'HLD-ALB-200', qty: 2 }, { sku: 'FRS-MNG-1KG', qty: 1 }] },
    { seq: 9832, customerName: 'Neha Kulkarni', paymentMethod: 'UPI' as const, status: 'PAID' as const, createdAt: '2026-08-13T10:24:00+05:30', lines: [{ sku: 'AML-PNR-200', qty: 3 }, { sku: 'BRT-BRB-400', qty: 2 }] },
  ];

  for (const inv of invoiceDefs) {
    const invoiceNumber = `INV-${inv.seq}`;
    const existing = await prisma.invoice.findFirst({ where: { storeId: store.id, invoiceNumber } });
    if (existing) continue;

    const items = buildInvoiceItems(inv.lines);
    const subtotal = items.reduce((sum, i) => sum + i.lineSubtotal, 0);
    const taxTotal = items.reduce((sum, i) => sum + i.lineTax, 0);
    const total = subtotal + taxTotal;

    await prisma.invoice.create({
      data: {
        storeId: store.id,
        customerId: customerIdByName[inv.customerName] ?? null,
        customerName: inv.customerName,
        invoiceNumber,
        status: inv.status,
        paymentMethod: inv.paymentMethod,
        subtotal,
        taxTotal,
        total,
        createdAt: new Date(inv.createdAt),
        items: {
          create: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            price: i.price,
            gstRate: i.gstRate,
            total: i.total,
          })),
        },
      },
    });
  }

  // Rolling 30-day trailing invoice history, generated (not hand-typed) so the
  // Dashboard's revenue trend/KPIs have real day-by-day shape to aggregate
  // regardless of when this seed is actually run — unlike invoiceDefs above,
  // which use fixed 2026-08 dates and would otherwise "age out" of the
  // dashboard's 7d/30d windows a few days after seeding. Keyed by calendar
  // date (not day-offset) so re-running the seed on the same day is a no-op,
  // while running it again later just adds that new day's history.
  function mulberry32(seed: number) {
    let s = seed;
    return () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const trendRand = mulberry32(20260817);
  const trendCustomerNames = ['Walk-in Customer', 'Walk-in Customer', ...customerDefs.map((c) => c.name)];
  const trendPaymentMethods: Array<'UPI' | 'CARD' | 'CASH'> = ['UPI', 'UPI', 'UPI', 'CARD', 'CARD', 'CASH'];
  const trendSkus = products.map((p) => p.sku);
  let trendInvoiceCount = 0;

  for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - daysAgo);
    const dateKey = `${day.getFullYear()}${String(day.getMonth() + 1).padStart(2, '0')}${String(day.getDate()).padStart(2, '0')}`;
    const isWeekend = day.getDay() === 0 || day.getDay() === 6;
    const invoicesToday = Math.round((isWeekend ? 4 : 2) + trendRand() * (isWeekend ? 3 : 3));

    for (let n = 0; n < invoicesToday; n++) {
      // Draw every random value unconditionally, before checking whether this
      // invoice already exists — skipping draws on an idempotent no-op would
      // desync trendRand()'s position from the first run, cascading into a
      // completely different (and endlessly "new") sequence on every re-run.
      const lineCount = 1 + Math.floor(trendRand() * 3);
      const lines: { sku: string; qty: number }[] = [];
      for (let i = 0; i < lineCount; i++) {
        const sku = trendSkus[Math.floor(trendRand() * trendSkus.length)];
        lines.push({ sku, qty: 1 + Math.floor(trendRand() * 4) });
      }
      const customerName = trendCustomerNames[Math.floor(trendRand() * trendCustomerNames.length)];
      const paymentMethod = trendPaymentMethods[Math.floor(trendRand() * trendPaymentMethods.length)];
      const status = trendRand() < 0.06 ? ('REFUNDED' as const) : ('PAID' as const);
      const hour = 9 + Math.floor(trendRand() * 12);
      const minute = Math.floor(trendRand() * 60);

      const invoiceNumber = `INV-D${dateKey}-${n + 1}`;
      const existing = await prisma.invoice.findFirst({ where: { storeId: store.id, invoiceNumber } });
      if (existing) continue;

      const createdAt = new Date(day);
      createdAt.setHours(hour, minute, 0, 0);

      const items = buildInvoiceItems(lines);
      const subtotal = items.reduce((sum, i) => sum + i.lineSubtotal, 0);
      const taxTotal = items.reduce((sum, i) => sum + i.lineTax, 0);
      const total = subtotal + taxTotal;

      await prisma.invoice.create({
        data: {
          storeId: store.id,
          customerId: customerIdByName[customerName] ?? null,
          customerName,
          invoiceNumber,
          status,
          paymentMethod,
          subtotal,
          taxTotal,
          total,
          createdAt,
          items: {
            create: items.map((i) => ({ productId: i.productId, quantity: i.quantity, price: i.price, gstRate: i.gstRate, total: i.total })),
          },
        },
      });
      trendInvoiceCount++;
    }
  }

  const supplierDefs = [
    { key: 'amul', name: 'Amul Dairy Cooperative Ltd', contactPerson: 'Rajesh Sharma', phone: '+91 98201 12345', email: 'supply@amuldairy.com', gstin: '24AAACA1234F1Z9' },
    { key: 'britannia', name: 'Britannia Industries Ltd', contactPerson: 'Sanjay Verma', phone: '+91 98450 99887', email: 'procurement@britannia.co.in', gstin: '29AAACB9876D1Z1' },
    { key: 'nestle', name: 'Nestle India Distribution', contactPerson: 'Anita Desai', phone: '+91 98110 54321', email: 'orders@nestle.co.in', gstin: '07AAACN4321E1Z5' },
    { key: 'mondelez', name: 'Mondelez India Foods Pvt Ltd', contactPerson: 'Karan Mehta', phone: '+91 98200 33210', email: 'trade@mondelezindia.com', gstin: '27AAACM5566K1Z8' },
    { key: 'cocacola', name: 'Hindustan Coca-Cola Beverages', contactPerson: 'Deepak Nair', phone: '+91 98330 77654', email: 'distribution@hccb.in', gstin: '33AAACH7890L1Z3' },
    { key: 'haldirams', name: "Haldiram's Snacks Foods Pvt Ltd", contactPerson: 'Pooja Agarwal', phone: '+91 98110 22456', email: 'supply@haldirams.com', gstin: '09AAACH3456M1Z6' },
  ];

  const supplierIdByKey: Record<string, string> = {};
  for (const s of supplierDefs) {
    const existing = await prisma.supplier.findFirst({ where: { tenantId: tenant.id, name: s.name } });
    const supplier =
      existing ??
      (await prisma.supplier.create({
        data: { tenantId: tenant.id, name: s.name, contactPerson: s.contactPerson, phone: s.phone, email: s.email, gstin: s.gstin },
      }));
    supplierIdByKey[s.key] = supplier.id;
  }

  const poDefs = [
    { seq: 8041, supplierKey: 'amul', paymentStatus: 'PAID' as const, orderStatus: 'RECEIVED' as const, expectedDeliveryDate: '2026-08-05', createdAt: '2026-07-30T10:15:00+05:30', lines: [{ sku: 'AML-GLD-1L', qty: 200 }, { sku: 'AML-PNR-200', qty: 100 }] },
    { seq: 8042, supplierKey: 'britannia', paymentStatus: 'PARTIAL' as const, orderStatus: 'PENDING' as const, expectedDeliveryDate: '2026-08-10', createdAt: '2026-08-02T09:40:00+05:30', lines: [{ sku: 'BRT-GDC-200', qty: 300 }, { sku: 'BRT-BRB-400', qty: 150 }] },
    { seq: 8043, supplierKey: 'nestle', paymentStatus: 'PAID' as const, orderStatus: 'RECEIVED' as const, expectedDeliveryDate: '2026-08-01', createdAt: '2026-07-28T14:05:00+05:30', lines: [{ sku: 'NSC-CLC-100', qty: 120 }, { sku: 'NSC-MNC-4PK', qty: 200 }] },
    { seq: 8044, supplierKey: 'mondelez', paymentStatus: 'UNPAID' as const, orderStatus: 'PENDING' as const, expectedDeliveryDate: '2026-08-12', createdAt: '2026-08-05T11:22:00+05:30', lines: [{ sku: 'CDB-DMS-60', qty: 400 }] },
    { seq: 8045, supplierKey: 'cocacola', paymentStatus: 'PAID' as const, orderStatus: 'RECEIVED' as const, expectedDeliveryDate: '2026-08-03', createdAt: '2026-07-29T08:50:00+05:30', lines: [{ sku: 'COC-750-BTL', qty: 600 }, { sku: 'COC-ZR-300', qty: 250 }] },
    { seq: 8046, supplierKey: 'haldirams', paymentStatus: 'PARTIAL' as const, orderStatus: 'PENDING' as const, expectedDeliveryDate: '2026-08-14', createdAt: '2026-08-07T16:12:00+05:30', lines: [{ sku: 'HLD-ALB-200', qty: 180 }, { sku: 'FRS-MNG-1KG', qty: 80 }] },
    { seq: 8047, supplierKey: 'amul', paymentStatus: 'PAID' as const, orderStatus: 'RECEIVED' as const, expectedDeliveryDate: '2026-07-31', createdAt: '2026-07-25T09:00:00+05:30', lines: [{ sku: 'AML-CHZ-200', qty: 150 }] },
    { seq: 8048, supplierKey: 'britannia', paymentStatus: 'UNPAID' as const, orderStatus: 'PENDING' as const, expectedDeliveryDate: '2026-08-16', createdAt: '2026-08-10T13:35:00+05:30', lines: [{ sku: 'BRT-GDC-200', qty: 220 }, { sku: 'BRT-BRB-400', qty: 100 }] },
  ];

  for (const po of poDefs) {
    const poNumber = `PO-${po.seq}`;
    const existing = await prisma.purchaseOrder.findFirst({ where: { tenantId: tenant.id, poNumber } });
    if (existing) continue;

    const lineItems = po.lines.map(({ sku, qty }) => {
      const product = products.find((p) => p.sku === sku)!;
      return { productId: productIdBySku[sku], qty, unitPrice: product.costPrice };
    });
    const totalAmount = lineItems.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);

    await prisma.purchaseOrder.create({
      data: {
        tenantId: tenant.id,
        supplierId: supplierIdByKey[po.supplierKey],
        poNumber,
        totalAmount,
        expectedDeliveryDate: new Date(po.expectedDeliveryDate),
        paymentStatus: po.paymentStatus,
        orderStatus: po.orderStatus,
        createdAt: new Date(po.createdAt),
        items: { create: lineItems.map((i) => ({ productId: i.productId, qty: i.qty, unitPrice: i.unitPrice })) },
      },
    });
  }

  const warehouseDefs = [
    { key: 'central-mumbai', name: 'Central Distribution Warehouse', code: 'WH-CENTRAL-01', totalRacks: 24, address: 'Plot 14, Industrial Zone 4, Bhiwandi, Mumbai 421302', manager: 'David Miller' },
    { key: 'cold-pune', name: 'Cold Storage Hub', code: 'WH-COLD-02', totalRacks: 16, address: 'Cold Chain Logistics Park, Chakan, Pune 410501', manager: 'Pooja Nair' },
    { key: 'gourmet-thane', name: 'Gourmet & Specialty Vault', code: 'WH-GOURMET-03', totalRacks: 8, address: 'Specialty Foods Depot, Wagle Estate, Thane 400604', manager: 'Vikram Roy' },
    { key: 'north-delhi', name: 'North Regional Hub', code: 'WH-NORTH-04', totalRacks: 20, address: 'Sector 18, Logistics Park, Gurugram, Haryana 122015', manager: 'Simran Kaur' },
  ];

  const warehouseIdByKey: Record<string, string> = {};
  for (const w of warehouseDefs) {
    const existing = await prisma.warehouse.findFirst({ where: { tenantId: tenant.id, name: w.name } });
    const warehouse =
      existing ??
      (await prisma.warehouse.create({
        data: { tenantId: tenant.id, name: w.name, code: w.code, totalRacks: w.totalRacks, address: w.address, manager: w.manager },
      }));
    warehouseIdByKey[w.key] = warehouse.id;
  }

  const transferDefs = [
    { seq: 6011, source: 'central-mumbai', dest: 'cold-pune', carrier: 'Apex Fleet Truck #4 (Driver Manoj Kumar)', status: 'COMPLETED' as const, createdAt: '2026-08-10T16:30:00+05:30', lines: [{ sku: 'AML-GLD-1L', qty: 150 }, { sku: 'AML-PNR-200', qty: 80 }] },
    { seq: 6012, source: 'cold-pune', dest: 'gourmet-thane', carrier: 'Refrigerated Logistics Unit #2', status: 'IN_TRANSIT' as const, createdAt: '2026-08-14T09:15:00+05:30', lines: [{ sku: 'CDB-DMS-60', qty: 200 }] },
    { seq: 6013, source: 'central-mumbai', dest: 'north-delhi', carrier: 'Apex Fleet Truck #1', status: 'COMPLETED' as const, createdAt: '2026-08-08T11:45:00+05:30', lines: [{ sku: 'COC-750-BTL', qty: 400 }, { sku: 'COC-ZR-300', qty: 150 }] },
    { seq: 6014, source: 'gourmet-thane', dest: 'central-mumbai', carrier: 'Secured Transit Logistics', status: 'IN_TRANSIT' as const, createdAt: '2026-08-15T08:50:00+05:30', lines: [{ sku: 'HLD-ALB-200', qty: 120 }, { sku: 'FRS-MNG-1KG', qty: 60 }] },
    { seq: 6015, source: 'north-delhi', dest: 'cold-pune', carrier: 'Cargo Express Van #3', status: 'COMPLETED' as const, createdAt: '2026-08-07T14:20:00+05:30', lines: [{ sku: 'AML-CHZ-200', qty: 100 }] },
    { seq: 6016, source: 'central-mumbai', dest: 'gourmet-thane', carrier: 'Apex Fleet Truck #2', status: 'COMPLETED' as const, createdAt: '2026-08-05T10:00:00+05:30', lines: [{ sku: 'NSC-MNC-4PK', qty: 250 }, { sku: 'NSC-CLC-100', qty: 90 }] },
    { seq: 6017, source: 'cold-pune', dest: 'north-delhi', carrier: 'Northbound Freight Carrier', status: 'IN_TRANSIT' as const, createdAt: '2026-08-16T07:40:00+05:30', lines: [{ sku: 'BRT-GDC-200', qty: 300 }, { sku: 'BRT-BRB-400', qty: 150 }] },
    { seq: 6018, source: 'north-delhi', dest: 'central-mumbai', carrier: 'Apex Fleet Truck #3', status: 'COMPLETED' as const, createdAt: '2026-08-06T13:10:00+05:30', lines: [{ sku: 'AML-GLD-1L', qty: 180 }] },
  ];

  for (const t of transferDefs) {
    const transferNumber = `TRF-${t.seq}`;
    const existing = await prisma.warehouseTransfer.findFirst({ where: { tenantId: tenant.id, transferNumber } });
    if (existing) continue;

    const lineItems = t.lines.map(({ sku, qty }) => {
      const product = products.find((p) => p.sku === sku)!;
      return { productId: productIdBySku[sku], qty, costPrice: product.costPrice };
    });
    const totalValuation = lineItems.reduce((sum, i) => sum + i.qty * i.costPrice, 0);

    await prisma.warehouseTransfer.create({
      data: {
        tenantId: tenant.id,
        transferNumber,
        sourceWarehouseId: warehouseIdByKey[t.source],
        destinationWarehouseId: warehouseIdByKey[t.dest],
        totalValuation,
        carrier: t.carrier,
        status: t.status,
        createdAt: new Date(t.createdAt),
        items: { create: lineItems.map((i) => ({ productId: i.productId, qty: i.qty })) },
      },
    });
  }

  const gstReturnDefs = [
    { formType: 'GSTR1' as const, periodMonth: '2026-08-01', billedTurnover: 148920, taxLiability: 17870.4, arn: null, status: 'PENDING' as const },
    { formType: 'GSTR3B' as const, periodMonth: '2026-07-01', billedTurnover: 215400, taxLiability: 25848, arn: 'AA270726098712', status: 'FILED' as const },
    { formType: 'GSTR1' as const, periodMonth: '2026-06-01', billedTurnover: 198600, taxLiability: 23832, arn: 'AA270626084123', status: 'FILED' as const },
    { formType: 'GSTR3B' as const, periodMonth: '2026-05-01', billedTurnover: 182500, taxLiability: 21900, arn: 'AA270526071490', status: 'FILED' as const },
    { formType: 'GSTR1' as const, periodMonth: '2026-04-01', billedTurnover: 245000, taxLiability: 29400, arn: 'AA270426061234', status: 'FILED' as const },
    { formType: 'GSTR3B' as const, periodMonth: '2026-03-01', billedTurnover: 160000, taxLiability: 19200, arn: 'AA270326051982', status: 'FILED' as const },
    { formType: 'GSTR1' as const, periodMonth: '2026-02-01', billedTurnover: 172400, taxLiability: 20688, arn: 'AA270226043765', status: 'FILED' as const },
    { formType: 'GSTR3B' as const, periodMonth: '2026-01-01', billedTurnover: 158900, taxLiability: 19068, arn: 'AA270126039981', status: 'FILED' as const },
  ];

  for (const g of gstReturnDefs) {
    const existing = await prisma.gstReturn.findFirst({ where: { tenantId: tenant.id, formType: g.formType, periodMonth: new Date(g.periodMonth) } });
    if (!existing) {
      await prisma.gstReturn.create({
        data: {
          tenantId: tenant.id,
          formType: g.formType,
          periodMonth: new Date(g.periodMonth),
          billedTurnover: g.billedTurnover,
          taxLiability: g.taxLiability,
          arn: g.arn,
          status: g.status,
        },
      });
    }
  }

  const allBranches = await prisma.store.findMany({ where: { tenantId: tenant.id } });
  const branchIdByName: Record<string, string> = Object.fromEntries(allBranches.map((b) => [b.name, b.id]));

  const rbacPerms = (pos: boolean[], inv: boolean[], fin: boolean[], crm: boolean[]) => {
    const keys = ['view', 'create', 'edit', 'delete', 'approve', 'export'] as const;
    const zip = (vals: boolean[]) => Object.fromEntries(keys.map((k, i) => [k, vals[i]]));
    return { pos: zip(pos), inventory: zip(inv), finance: zip(fin), crm: zip(crm) };
  };

  const roleDefs = [
    { code: 'ROLE_SUPER_ADMIN', title: 'Super Administrator', accessScope: 'Global System Wide', colorTheme: 'purple', isSystem: true, description: 'Unrestricted enterprise access to all tenant configurations, financial records, white label parameters, and user roles.', permissions: rbacPerms([true, true, true, true, true, true], [true, true, true, true, true, true], [true, true, true, true, true, true], [true, true, true, true, true, true]) },
    { code: 'ROLE_STORE_MGR', title: 'Store General Manager', accessScope: 'Branch Operations', colorTheme: 'blue', isSystem: false, description: 'Manages daily store workflow, cashier shifts, stock overrides, supplier purchase orders, and local sales reports.', permissions: rbacPerms([true, true, true, true, true, true], [true, true, true, false, true, true], [true, false, false, false, false, true], [true, true, true, false, true, true]) },
    { code: 'ROLE_CASHIER', title: 'POS Terminal Cashier', accessScope: 'POS Counter Only', colorTheme: 'indigo', isSystem: false, description: 'Front-desk barcode scanning, cart management, customer selection, cash/UPI receipt generation, and hold bill recalls.', permissions: rbacPerms([true, true, true, false, false, false], [true, false, false, false, false, false], [false, false, false, false, false, false], [true, true, false, false, false, false]) },
    { code: 'ROLE_INVENTORY_LEAD', title: 'Inventory & Stock Lead', accessScope: 'Warehouse & Catalog', colorTheme: 'emerald', isSystem: false, description: 'Full control over SKU creation, barcode generation, warehouse rack transfers, damage adjustments, and purchase receiving.', permissions: rbacPerms([true, false, false, false, false, false], [true, true, true, true, true, true], [false, false, false, false, false, false], [false, false, false, false, false, false]) },
    { code: 'ROLE_FINANCE_AUDITOR', title: 'Finance & GST Auditor', accessScope: 'Read-Only Financials', colorTheme: 'amber', isSystem: false, description: 'Audits GSTR-1/3B tax reports, sales invoices, ledger balances, and profit margins. No operational editing privileges.', permissions: rbacPerms([true, false, false, false, false, true], [true, false, false, false, false, true], [true, true, false, false, true, true], [true, false, false, false, false, true]) },
    { code: 'ROLE_CRM_SPEC', title: 'CRM & Loyalty Specialist', accessScope: 'Branch Operations', colorTheme: 'pink', isSystem: false, description: 'Oversees customer database, assigns VIP loyalty tiers, issues promotional coupons, and handles store membership credit.', permissions: rbacPerms([true, false, false, false, false, false], [false, false, false, false, false, false], [false, false, false, false, false, false], [true, true, true, true, true, true]) },
  ];

  const roleIdByCode: Record<string, string> = {};
  for (const r of roleDefs) {
    const existing = await prisma.rbacRole.findFirst({ where: { tenantId: tenant.id, code: r.code } });
    const role = existing ?? (await prisma.rbacRole.create({ data: { tenantId: tenant.id, ...r } }));
    roleIdByCode[r.code] = role.id;
  }

  const userDefs = [
    // twoFaEnabled starts false for everyone — a flag with no stored TOTP
    // secret would otherwise be an unusable lock now that login actually
    // enforces it. Enroll a real account by hand (POST /2fa/setup) to test.
    { name: 'Aarav Sharma', email: 'aarav.sharma@apexsupermarket.com', roleCode: 'ROLE_SUPER_ADMIN', branch: 'Downtown Flagship', twoFaEnabled: false, isActive: true, lastActivityAt: '2026-08-16T09:20:00+05:30' },
    { name: 'Priya Nair', email: 'priya.nair@apexsupermarket.com', roleCode: 'ROLE_STORE_MGR', branch: 'Downtown Flagship', twoFaEnabled: false, isActive: true, lastActivityAt: '2026-08-16T08:55:00+05:30' },
    { name: 'Rohan Verma', email: 'rohan.verma@apexsupermarket.com', roleCode: 'ROLE_STORE_MGR', branch: 'Suburban Outlet', twoFaEnabled: false, isActive: true, lastActivityAt: '2026-08-15T19:40:00+05:30' },
    { name: 'Simran Kaur', email: 'simran.kaur@apexsupermarket.com', roleCode: 'ROLE_CASHIER', branch: 'Suburban Outlet', twoFaEnabled: false, isActive: true, lastActivityAt: '2026-08-16T07:15:00+05:30', pin: '1234' },
    { name: 'Karthik Iyer', email: 'karthik.iyer@apexsupermarket.com', roleCode: 'ROLE_CASHIER', branch: 'Airport Express Kiosk', twoFaEnabled: false, isActive: false, lastActivityAt: '2026-08-10T13:05:00+05:30', pin: '9999' },
    { name: 'Ananya Reddy', email: 'ananya.reddy@apexsupermarket.com', roleCode: 'ROLE_CASHIER', branch: 'Downtown Flagship', twoFaEnabled: false, isActive: true, lastActivityAt: '2026-08-16T06:30:00+05:30', pin: '5678' },
    { name: 'Vikram Desai', email: 'vikram.desai@apexsupermarket.com', roleCode: 'ROLE_INVENTORY_LEAD', branch: 'Central Warehouse A', twoFaEnabled: false, isActive: true, lastActivityAt: '2026-08-15T22:10:00+05:30' },
    { name: 'Meera Pillai', email: 'meera.pillai@apexsupermarket.com', roleCode: 'ROLE_INVENTORY_LEAD', branch: 'Central Warehouse A', twoFaEnabled: false, isActive: true, lastActivityAt: '2026-08-14T17:45:00+05:30' },
    { name: 'Rajesh Khanna', email: 'rajesh.khanna@apexsupermarket.com', roleCode: 'ROLE_FINANCE_AUDITOR', branch: 'Downtown Flagship', twoFaEnabled: false, isActive: true, lastActivityAt: '2026-08-15T11:25:00+05:30' },
    { name: 'Divya Menon', email: 'divya.menon@apexsupermarket.com', roleCode: 'ROLE_CRM_SPEC', branch: 'Airport Express Kiosk', twoFaEnabled: false, isActive: true, lastActivityAt: '2026-08-13T09:50:00+05:30' },
  ];

  const demoPasswordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const u of userDefs as Array<(typeof userDefs)[number] & { pin?: string }>) {
    const data = {
      tenantId: tenant.id,
      name: u.name,
      email: u.email,
      rbacRoleId: roleIdByCode[u.roleCode],
      storeId: branchIdByName[u.branch],
      twoFaEnabled: u.twoFaEnabled,
      isActive: u.isActive,
      lastActivityAt: new Date(u.lastActivityAt),
      role: roleCodeToUserRole[u.roleCode as keyof typeof roleCodeToUserRole],
      passwordHash: demoPasswordHash,
      pinHash: u.pin ? await bcrypt.hash(u.pin, 10) : null,
      emailVerifiedAt: new Date(),
    };
    const existing = await prisma.user.findFirst({ where: { tenantId: tenant.id, email: u.email } });
    if (existing) {
      await prisma.user.update({ where: { id: existing.id }, data });
    } else {
      await prisma.user.create({ data });
    }
  }

  const auditLogDefs = [
    { timestamp: '2026-08-16T09:15:00+05:30', actor: 'Aarav Sharma', eventType: 'ROLE_MODIFIED', details: 'Updated POS Terminal Cashier permission: Void Invoice toggled to Approved only', ipAddress: '192.168.1.104', riskRating: 'MEDIUM' as const },
    { timestamp: '2026-08-16T08:40:00+05:30', actor: 'Priya Nair', eventType: 'USER_REASSIGNED', details: 'Promoted Simran Kaur from POS Cashier to Assistant Store Manager candidate', ipAddress: '192.168.1.112', riskRating: 'LOW' as const },
    { timestamp: '2026-08-16T07:20:00+05:30', actor: 'System Security', eventType: '2FA_ENFORCED', details: 'Mandated 2-Factor Authentication for Ananya Reddy (ROLE_CASHIER)', ipAddress: '10.0.0.1', riskRating: 'LOW' as const },
    { timestamp: '2026-08-16T06:05:00+05:30', actor: 'Aarav Sharma', eventType: 'LOGIN_SUCCESS', details: 'Super Administrator authenticated via hardware security key from Downtown Flagship', ipAddress: '192.168.1.104', riskRating: 'LOW' as const },
    { timestamp: '2026-08-15T22:30:00+05:30', actor: 'Aarav Sharma', eventType: 'ROLE_CREATED', details: 'Created new custom role: CRM & Loyalty Specialist (ROLE_CRM_SPEC)', ipAddress: '192.168.1.104', riskRating: 'LOW' as const },
    { timestamp: '2026-08-15T19:45:00+05:30', actor: 'Rohan Verma', eventType: 'LOGIN_SUCCESS', details: 'Store General Manager authenticated from Suburban Outlet terminal', ipAddress: '192.168.4.22', riskRating: 'LOW' as const },
    { timestamp: '2026-08-15T16:10:00+05:30', actor: 'Rajesh Khanna', eventType: 'PERMISSION_ESCALATION_ATTEMPT', details: 'Attempted to access Ledger Edit without Finance Auditor approval scope, request blocked', ipAddress: '192.168.2.45', riskRating: 'HIGH' as const },
    { timestamp: '2026-08-15T14:30:00+05:30', actor: 'Rajesh Khanna', eventType: 'SECURITY_AUDIT', details: 'Exported GSTR-1 Permission Audit Matrix for Q2 Compliance review', ipAddress: '192.168.2.45', riskRating: 'LOW' as const },
    { timestamp: '2026-08-15T11:25:00+05:30', actor: 'Vikram Desai', eventType: 'USER_REASSIGNED', details: 'Transferred Meera Pillai branch authorization to Central Warehouse A', ipAddress: '192.168.5.11', riskRating: 'LOW' as const },
    { timestamp: '2026-08-14T20:15:00+05:30', actor: 'System Security', eventType: 'ACCOUNT_SUSPENDED', details: 'Auto-suspended Karthik Iyer account after 5 failed login attempts, 2FA disabled flag raised', ipAddress: '10.0.0.1', riskRating: 'HIGH' as const },
    { timestamp: '2026-08-14T17:50:00+05:30', actor: 'Priya Nair', eventType: 'ROLE_MODIFIED', details: 'Granted Inventory & Stock Lead role Stock Adjust approval privilege', ipAddress: '192.168.1.112', riskRating: 'MEDIUM' as const },
    { timestamp: '2026-08-13T18:05:00+05:30', actor: 'Divya Menon', eventType: 'LOGIN_SUCCESS', details: 'CRM & Loyalty Specialist authenticated from Airport Express Kiosk', ipAddress: '192.168.6.30', riskRating: 'LOW' as const },
    { timestamp: '2026-08-12T12:40:00+05:30', actor: 'Aarav Sharma', eventType: 'TENANT_SETTINGS_CHANGED', details: 'Updated white label branding parameters and enforced org-wide password rotation policy', ipAddress: '192.168.1.104', riskRating: 'MEDIUM' as const },
    { timestamp: '2026-08-11T09:55:00+05:30', actor: 'System Security', eventType: 'LOGIN_FAILED', details: 'Three consecutive failed login attempts detected for account rajesh.khanna@apexsupermarket.com', ipAddress: '203.0.113.77', riskRating: 'HIGH' as const },
    { timestamp: '2026-08-10T15:20:00+05:30', actor: 'Aarav Sharma', eventType: 'ROLE_DELETED', details: 'Removed deprecated custom role Weekend Shift Supervisor (ROLE_WEEKEND_SUP)', ipAddress: '192.168.1.104', riskRating: 'MEDIUM' as const },
  ];

  for (const l of auditLogDefs) {
    const existing = await prisma.auditLog.findFirst({ where: { tenantId: tenant.id, details: l.details } });
    if (!existing) {
      await prisma.auditLog.create({ data: { tenantId: tenant.id, ...l, timestamp: new Date(l.timestamp) } });
    }
  }

  console.log(
    `Seeded tenant "${tenant.name}" with ${categoryDefs.length} categories, ${brandDefs.length} brands, ${products.length} products, ${adjustmentDefs.length} stock adjustments, ${branchDefs.length} branches, 1 business profile, ${customerDefs.length} customers, ${invoiceDefs.length} invoices + ${trendInvoiceCount} rolling trend invoices, ${supplierDefs.length} suppliers, ${poDefs.length} purchase orders, ${warehouseDefs.length} warehouses, ${transferDefs.length} warehouse transfers, ${gstReturnDefs.length} GST returns, ${roleDefs.length} RBAC roles, ${userDefs.length} users, and ${auditLogDefs.length} audit logs.`,
  );

  // ---------- Superadmin platform: other SaaS tenants on the platform ----------
  // Unlike the primary tenant above, these are lightweight platform-directory
  // records for the superadmin suite — they only carry Store rows (so
  // storesUsed can be computed live, same "compute don't store" rule as
  // everywhere else) rather than a full operational dataset, since no
  // operational service ever resolves anything but the seeded demo tenant.
  const platformTenantDefs = [
    { name: 'Metro Hypermarket Ltd', slug: 'metro', plan: 'ENTERPRISE' as const, status: 'ACTIVE' as const, storeCount: 12, storesLimit: 50, storageUsedGB: 380, storageLimitGB: 1000, dbInstancePod: 'pg-pod-metro-02', region: 'MUMBAI' as const, ownerName: 'Vikramaditya Rao', ownerEmail: 'v.rao@metrohyper.com', createdAt: '2023-11-05T09:00:00Z' },
    { name: 'QuickBite Restaurant Group', slug: 'quickbite', plan: 'PROFESSIONAL' as const, status: 'ACTIVE' as const, storeCount: 6, storesLimit: 10, storageUsedGB: 85, storageLimitGB: 250, dbInstancePod: 'pg-pod-quickbite-03', region: 'MUMBAI' as const, ownerName: 'Ananya Deshmukh', ownerEmail: 'ananya@quickbite.com', createdAt: '2024-06-18T09:00:00Z' },
    { name: 'Zenith Pharma Labs', slug: 'zenithpharma', plan: 'ENTERPRISE' as const, status: 'ACTIVE' as const, storeCount: 8, storesLimit: 20, storageUsedGB: 210, storageLimitGB: 500, dbInstancePod: 'pg-pod-zenith-04', region: 'VIRGINIA' as const, ownerName: 'Dr. Cyrus Poonawalla', ownerEmail: 'cyrus@zenithpharma.com', createdAt: '2024-01-22T09:00:00Z' },
    { name: 'Luxe Fashion Retail', slug: 'luxefashion', plan: 'PROFESSIONAL' as const, status: 'ACTIVE' as const, storeCount: 3, storesLimit: 5, storageUsedGB: 45, storageLimitGB: 250, dbInstancePod: 'pg-pod-luxe-05', region: 'FRANKFURT' as const, ownerName: 'Natasha Kapoor', ownerEmail: 'natasha@luxefashion.com', createdAt: '2024-08-02T09:00:00Z' },
    { name: 'Organic Pantry Co', slug: 'organicpantry', plan: 'STARTER' as const, status: 'TRIAL' as const, storeCount: 1, storesLimit: 1, storageUsedGB: 12, storageLimitGB: 50, dbInstancePod: 'pg-shared-schema-organicpantry', region: 'MUMBAI' as const, ownerName: 'Karan Malhotra', ownerEmail: 'karan@organicpantry.com', createdAt: '2026-08-02T09:00:00Z' },
    { name: 'Sundar Departmental Stores', slug: 'sundarstores', plan: 'STARTER' as const, status: 'PAST_DUE' as const, storeCount: 1, storesLimit: 2, storageUsedGB: 22, storageLimitGB: 50, dbInstancePod: 'pg-shared-schema-sundarstores', region: 'MUMBAI' as const, ownerName: 'Rohit Sundaram', ownerEmail: 'rohit@sundarstores.com', createdAt: '2024-05-14T09:00:00Z' },
    { name: 'Bharat Electronics Retail', slug: 'bharatelectronics', plan: 'PROFESSIONAL' as const, status: 'SUSPENDED' as const, storeCount: 5, storesLimit: 10, storageUsedGB: 130, storageLimitGB: 250, dbInstancePod: 'pg-pod-bharat-08', region: 'VIRGINIA' as const, ownerName: 'Priya Nair', ownerEmail: 'priya@bharatelectronics.com', createdAt: '2023-09-28T09:00:00Z' },
    { name: 'Coastal Seafood Mart', slug: 'coastalseafood', plan: 'STARTER' as const, status: 'ACTIVE' as const, storeCount: 1, storesLimit: 1, storageUsedGB: 8, storageLimitGB: 50, dbInstancePod: 'pg-shared-schema-coastalseafood', region: 'MUMBAI' as const, ownerName: 'Meera Pillai', ownerEmail: 'meera@coastalseafood.com', createdAt: '2025-02-10T09:00:00Z' },
    { name: 'Highland Coffee Roasters', slug: 'highlandcoffee', plan: 'PROFESSIONAL' as const, status: 'ACTIVE' as const, storeCount: 4, storesLimit: 10, storageUsedGB: 60, storageLimitGB: 250, dbInstancePod: 'pg-pod-highland-10', region: 'FRANKFURT' as const, ownerName: 'Devraj Singh', ownerEmail: 'devraj@highlandcoffee.com', createdAt: '2025-07-21T09:00:00Z' },
  ];

  const platformTenantIds: Record<string, string> = { apex: tenant.id };
  for (const t of platformTenantDefs) {
    const platformTenant = await prisma.tenant.upsert({
      where: { slug: t.slug },
      update: {},
      create: {
        name: t.name,
        slug: t.slug,
        plan: t.plan,
        status: t.status,
        storesLimit: t.storesLimit,
        storageUsedGB: t.storageUsedGB,
        storageLimitGB: t.storageLimitGB,
        dbInstancePod: t.dbInstancePod,
        region: t.region,
        ownerName: t.ownerName,
        ownerEmail: t.ownerEmail,
        createdAt: new Date(t.createdAt),
      },
    });
    platformTenantIds[t.slug] = platformTenant.id;

    const existingStores = await prisma.store.count({ where: { tenantId: platformTenant.id } });
    for (let i = existingStores; i < t.storeCount; i++) {
      await prisma.store.create({
        data: { tenantId: platformTenant.id, name: `Outlet ${i + 1}`, type: 'FLAGSHIP', isPrimary: i === 0 },
      });
    }
  }

  const platformInvoiceDefs = [
    { tenantSlug: 'apex', plan: 'ENTERPRISE' as const, gateway: 'RAZORPAY' as const, gatewayRef: 'pay_Rz91f8bL20', amountINR: 149999, status: 'PAID' as const, issuedAt: '2026-08-01T09:00:00Z' },
    { tenantSlug: 'metro', plan: 'ENTERPRISE' as const, gateway: 'RAZORPAY' as const, gatewayRef: 'pay_Rz92f9cL21', amountINR: 249999, status: 'PAID' as const, issuedAt: '2026-08-01T09:00:00Z' },
    { tenantSlug: 'quickbite', plan: 'PROFESSIONAL' as const, gateway: 'STRIPE' as const, gatewayRef: 'ch_3M000aX991', amountINR: 49999, status: 'PAID' as const, issuedAt: '2026-08-02T09:00:00Z' },
    { tenantSlug: 'zenithpharma', plan: 'ENTERPRISE' as const, gateway: 'RAZORPAY' as const, gatewayRef: 'pay_Rz94f1dL23', amountINR: 149999, status: 'PAID' as const, issuedAt: '2026-08-03T09:00:00Z' },
    { tenantSlug: 'luxefashion', plan: 'PROFESSIONAL' as const, gateway: 'RAZORPAY' as const, gatewayRef: 'pay_Rz95f2eL24', amountINR: 49999, status: 'PAID' as const, issuedAt: '2026-08-04T09:00:00Z' },
    { tenantSlug: 'organicpantry', plan: 'STARTER' as const, gateway: 'RAZORPAY' as const, gatewayRef: 'pay_Rz96f3fL25', amountINR: 14999, status: 'PENDING' as const, issuedAt: '2026-08-05T09:00:00Z' },
    { tenantSlug: 'sundarstores', plan: 'STARTER' as const, gateway: 'RAZORPAY' as const, gatewayRef: 'pay_Rz97f4gL26', amountINR: 14999, status: 'FAILED' as const, issuedAt: '2026-08-06T09:00:00Z' },
    { tenantSlug: 'bharatelectronics', plan: 'PROFESSIONAL' as const, gateway: 'STRIPE' as const, gatewayRef: 'ch_3M001bY882', amountINR: 49999, status: 'FAILED' as const, issuedAt: '2026-08-07T09:00:00Z' },
    { tenantSlug: 'coastalseafood', plan: 'STARTER' as const, gateway: 'RAZORPAY' as const, gatewayRef: 'pay_Rz99f6iL28', amountINR: 14999, status: 'PAID' as const, issuedAt: '2026-08-08T09:00:00Z' },
    { tenantSlug: 'highlandcoffee', plan: 'PROFESSIONAL' as const, gateway: 'RAZORPAY' as const, gatewayRef: 'pay_Rz9A0f7jL29', amountINR: 49999, status: 'PAID' as const, issuedAt: '2026-08-09T09:00:00Z' },
  ];

  for (const inv of platformInvoiceDefs) {
    const existing = await prisma.platformInvoice.findFirst({ where: { gatewayRef: inv.gatewayRef } });
    if (!existing) {
      await prisma.platformInvoice.create({
        data: {
          tenantId: platformTenantIds[inv.tenantSlug],
          plan: inv.plan,
          gateway: inv.gateway,
          gatewayRef: inv.gatewayRef,
          amountINR: inv.amountINR,
          status: inv.status,
          issuedAt: new Date(inv.issuedAt),
        },
      });
    }
  }

  const cnameDomainDefs = [
    { tenantSlug: 'apex', cnameDomain: 'pos.apexsupermarket.com', edgeIngressTarget: 'ingress-mumbai-01.pospe.com', sslSlaStatus: "Let's Encrypt TLS 1.3", dnsPropagationStatus: 'Propagated (6ms)' },
    { tenantSlug: 'metro', cnameDomain: 'billing.metrohyper.com', edgeIngressTarget: 'ingress-mumbai-01.pospe.com', sslSlaStatus: 'Cloudflare TLS 1.3', dnsPropagationStatus: 'Propagated (8ms)' },
    { tenantSlug: 'quickbite', cnameDomain: 'pos.quickbite.com', edgeIngressTarget: 'ingress-mumbai-01.pospe.com', sslSlaStatus: "Let's Encrypt TLS 1.3", dnsPropagationStatus: 'Propagated (12ms)' },
    { tenantSlug: 'zenithpharma', cnameDomain: 'billing.zenithpharma.com', edgeIngressTarget: 'ingress-virginia-02.pospe.com', sslSlaStatus: 'DigiCert TLS 1.3', dnsPropagationStatus: 'Propagated (4ms)' },
    { tenantSlug: 'luxefashion', cnameDomain: 'checkout.luxefashion.com', edgeIngressTarget: 'ingress-frankfurt-03.pospe.com', sslSlaStatus: "Let's Encrypt TLS 1.3", dnsPropagationStatus: 'Propagated (9ms)' },
    { tenantSlug: 'bharatelectronics', cnameDomain: 'pos.bharatelectronics.com', edgeIngressTarget: 'ingress-virginia-02.pospe.com', sslSlaStatus: 'Cloudflare TLS 1.3', dnsPropagationStatus: 'Propagated (11ms)' },
    { tenantSlug: 'highlandcoffee', cnameDomain: 'billing.highlandcoffee.com', edgeIngressTarget: 'ingress-frankfurt-03.pospe.com', sslSlaStatus: "Let's Encrypt TLS 1.3", dnsPropagationStatus: 'Propagated (7ms)' },
    { tenantSlug: 'sundarstores', cnameDomain: 'pos.sundarstores.com', edgeIngressTarget: 'ingress-mumbai-01.pospe.com', sslSlaStatus: "Let's Encrypt TLS 1.3", dnsPropagationStatus: 'Propagated (5ms)' },
  ];

  for (const d of cnameDomainDefs) {
    const existing = await prisma.cnameDomain.findUnique({ where: { cnameDomain: d.cnameDomain } });
    if (!existing) {
      await prisma.cnameDomain.create({
        data: {
          tenantId: platformTenantIds[d.tenantSlug],
          cnameDomain: d.cnameDomain,
          edgeIngressTarget: d.edgeIngressTarget,
          sslSlaStatus: d.sslSlaStatus,
          dnsPropagationStatus: d.dnsPropagationStatus,
        },
      });
    }
  }

  const platformAuditLogDefs = [
    { tenantSlug: 'organicpantry', timestamp: '2026-08-16T13:15:00Z', actor: 'Super Administrator', eventType: 'TENANT_PROVISIONED', details: 'Initialized 14-day trial on Starter POS Single plan.', ipAddress: '10.0.0.1', riskRating: 'LOW' as const },
    { tenantSlug: 'metro', timestamp: '2026-08-16T12:45:00Z', actor: 'Super Administrator', eventType: 'STORAGE_SCALE_UP', details: 'Increased database storage allocation from 750GB to 1TB.', ipAddress: '10.0.0.1', riskRating: 'LOW' as const },
    { tenantSlug: 'apex', timestamp: '2026-08-16T10:20:00Z', actor: 'Super Administrator', eventType: 'ADMIN_LOGIN', details: 'Super Admin impersonated login for Alexander Wright.', ipAddress: '10.0.0.1', riskRating: 'MEDIUM' as const },
    { tenantSlug: 'zenithpharma', timestamp: '2026-08-15T09:00:00Z', actor: 'System Security', eventType: 'SSL_RENEWED', details: "Wildcard SSL certificate auto-renewed for zenithpharma.pospe.com.", ipAddress: '10.0.0.1', riskRating: 'LOW' as const },
    { tenantSlug: 'quickbite', timestamp: '2026-08-14T09:00:00Z', actor: 'Super Administrator', eventType: 'PLAN_UPGRADE', details: 'Upgraded from Starter POS Single to Pro Business Retail.', ipAddress: '10.0.0.1', riskRating: 'MEDIUM' as const },
    { tenantSlug: 'bharatelectronics', timestamp: '2026-08-13T09:00:00Z', actor: 'Billing Engine', eventType: 'BILLING_FAILED', details: 'Auto-debit declined by issuing bank; tenant marked past due.', ipAddress: '10.0.0.1', riskRating: 'HIGH' as const },
    { tenantSlug: 'sundarstores', timestamp: '2026-08-12T09:00:00Z', actor: 'System Security', eventType: 'STORAGE_ALERT', details: 'Cloud storage usage crossed 80% of allocated quota.', ipAddress: '10.0.0.1', riskRating: 'MEDIUM' as const },
    { tenantSlug: 'metro', timestamp: '2026-08-16T18:00:00Z', actor: 'Billing Engine', eventType: 'BILLING_SUCCESS', details: 'Collected ₹249,999.00 subscription payment from Metro Hypermarket.', ipAddress: '10.0.0.1', riskRating: 'LOW' as const },
  ];

  for (const l of platformAuditLogDefs) {
    const existing = await prisma.auditLog.findFirst({ where: { tenantId: platformTenantIds[l.tenantSlug], details: l.details } });
    if (!existing) {
      await prisma.auditLog.create({
        data: {
          tenantId: platformTenantIds[l.tenantSlug],
          actor: l.actor,
          eventType: l.eventType,
          details: l.details,
          ipAddress: l.ipAddress,
          riskRating: l.riskRating,
          timestamp: new Date(l.timestamp),
        },
      });
    }
  }

  console.log(
    `Seeded SaaS platform directory with ${platformTenantDefs.length + 1} total tenants, ${platformInvoiceDefs.length} platform invoices, ${cnameDomainDefs.length} CNAME domains, and ${platformAuditLogDefs.length} platform audit log entries.`,
  );

  // Platform operator for the Super Admin console (subscription-service is
  // gated on platform:manage, which only SUPER_ADMIN holds). Lives in its own
  // "platform" tenant purely to satisfy User.tenantId.
  const operatorTenant = await prisma.tenant.upsert({
    where: { slug: 'pospe-platform' },
    update: {},
    create: { name: 'PosPe Platform', slug: 'pospe-platform', status: 'ACTIVE', plan: 'ENTERPRISE', storesLimit: 1 },
  });
  const operatorEmail = process.env.SUPER_ADMIN_EMAIL || 'superadmin@pospe.com';
  const operatorData = {
    tenantId: operatorTenant.id,
    name: 'Platform Super Admin',
    email: operatorEmail,
    role: 'SUPER_ADMIN' as const,
    passwordHash: await bcrypt.hash(process.env.SUPER_ADMIN_PASSWORD || DEMO_PASSWORD, 10),
    isActive: true,
    emailVerifiedAt: new Date(),
  };
  const existingOperator = await prisma.user.findFirst({ where: { email: operatorEmail } });
  if (existingOperator) await prisma.user.update({ where: { id: existingOperator.id }, data: operatorData });
  else await prisma.user.create({ data: operatorData });
  console.log(`Seeded platform super admin ${operatorEmail}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
