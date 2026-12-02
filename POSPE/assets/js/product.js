// Content for the four product pages. Each page sets <body data-product="...">.
const PRODUCT_DATA = {
  kitchen: {
    name: 'Pospe Kitchen', icon: 'chef-hat', accent: 'ember',
    eyebrow: 'Restaurant ERP & POS',
    title: ['The kitchen that', 'runs itself.'],
    intro: 'A complete ERP & POS for restaurants, cafés, cloud kitchens, food courts and bars. Bill in three taps, route orders to the right station and know your food cost down to the gram.',
    heroImg: 'photo-1517248135467-4c7edcad34c4',
    floatStat: ['40%', 'faster table turnaround'],
    floatChip: ['KOT #2048', 'Table 07 · Ready'],
    features: [
      ['zap', '3-click billing', 'Android or Windows POS that works offline and syncs when you\'re back online.'],
      ['flame', 'KOT & kitchen display', 'Each station sees only its orders, with live prep timers.'],
      ['qr-code', 'QR menu ordering', 'Guests scan, browse and order — straight to the kitchen.'],
      ['scale', 'Recipe & food costing', 'Map dishes to ingredients and watch margins in real time.'],
      ['calendar-days', 'Table reservations', 'Floor plans, waitlists and booking reminders built in.'],
      ['bike', 'Delivery & aggregators', 'Swiggy, Zomato and your own delivery in one queue.'],
      ['package-check', 'Inventory control', 'Auto-deduct stock on every sale with low-stock alerts.'],
      ['users', 'Staff & shifts', 'Roles, attendance and cashier-level reports.'],
      ['line-chart', 'Live sales dashboard', 'Every outlet, every hour — on your phone.'],
    ],
    splitImg: 'photo-1556740758-90de374c12ad',
    benefits: [
      ['Faster customer service', 'Shorter queues and quicker table turns at peak hours.'],
      ['Reduced food wastage', 'Recipe-level tracking flags leakage before it costs you.'],
      ['Centralised outlet control', 'Menus, prices and offers pushed to every branch in one click.'],
      ['Real-time stock visibility', 'Know exactly what\'s in every store room, right now.'],
    ],
    stats: [['22%', 'less food wastage'], ['3×', 'faster month-end close']],
    industries: [
      ['Restaurants & fine dining', 'photo-1414235077428-338989a2e8c0'],
      ['Cafés & bakeries', 'photo-1559339352-11d035aa65de'],
      ['Bars, pubs & lounges', 'photo-1555396273-367ea4eb4db5'],
    ],
    quote: ['We moved 14 cafés to Pospe Kitchen in a single week. Month-end reconciliation went from four days to one afternoon.', 'Ananya Rao', 'Founder, Brew Theory Cafés', 'photo-1494790108377-be9c29b29330'],
  },
  stay: {
    name: 'Pospe Stay', icon: 'bed-double', accent: 'brand',
    eyebrow: 'Hotel & Hospitality ERP',
    title: ['Every stay,', 'beautifully run.'],
    intro: 'Reservations, front desk, housekeeping and your in-house restaurant — all connected, with GST billing and a live occupancy dashboard for hotels, resorts and homestays.',
    heroImg: 'photo-1566073771259-6a8506099945',
    floatStat: ['92%', 'average occupancy'],
    floatChip: ['Room 304', 'Checked in · 2 guests'],
    features: [
      ['calendar-check', 'Room reservations', 'Drag-and-drop booking chart with rate plans and seasons.'],
      ['key-round', 'Express check-in / out', 'ID capture, e-signatures and digital folios in seconds.'],
      ['sparkles', 'Housekeeping board', 'Room status, tasks and inspections synced live.'],
      ['utensils', 'Restaurant POS link', 'Post F&B bills straight to the guest\'s room.'],
      ['receipt', 'GST billing', 'Compliant invoices, split folios and corporate billing.'],
      ['globe', 'Channel manager', 'Sync rates and inventory across OTAs automatically.'],
      ['wallet', 'Payments', 'UPI, cards and advance deposits reconciled for you.'],
      ['wrench', 'Maintenance', 'Log issues, assign staff and track resolution.'],
      ['gauge', 'Occupancy dashboard', 'ADR, RevPAR and occupancy at a glance.'],
    ],
    splitImg: 'photo-1551882547-ff40c63fe5fa',
    benefits: [
      ['Faster check-ins', 'Guests are in their room minutes after arrival.'],
      ['Zero double bookings', 'One live inventory across walk-ins and OTAs.'],
      ['Happier guests', 'Preferences and history remembered across every stay.'],
      ['Clear revenue picture', 'Rooms, F&B and extras in one consolidated report.'],
    ],
    stats: [['35%', 'faster check-ins'], ['0', 'double bookings']],
    industries: [
      ['Hotels & business stays', 'photo-1542314831-068cd1dbfeeb'],
      ['Resorts & retreats', 'photo-1582719478250-c89cae4dc85b'],
      ['Homestays & guest houses', 'photo-1590490360182-c33d57733427'],
    ],
    quote: ['Check-ins, housekeeping and the restaurant all talk to each other now. Our guests notice the difference.', 'Vikram Khanna', 'GM, Hillcrest Resorts', 'photo-1507003211169-0a1dd7228f2d'],
  },
  retail: {
    name: 'Pospe Retail', icon: 'shopping-bag', accent: 'mint',
    eyebrow: 'Retail ERP & POS',
    title: ['Retail at the', 'speed of now.'],
    intro: 'Barcode billing, purchase-to-shelf inventory, loyalty programs and multi-store control — designed for the pace of a busy counter and the scale of a growing chain.',
    heroImg: 'photo-1441986300917-64674bd600d8',
    floatStat: ['99.8%', 'stock accuracy'],
    floatChip: ['Bill #10482', '₹3,240 · UPI paid'],
    features: [
      ['scan-barcode', 'Barcode POS billing', 'Scan, bill and print in under five seconds.'],
      ['boxes', 'Inventory & purchasing', 'Purchase orders, GRNs and vendor payments in one flow.'],
      ['arrow-left-right', 'Multi-store transfers', 'Move stock between stores and warehouses with full traceability.'],
      ['heart', 'Loyalty & offers', 'Points, coupons and combo offers that bring customers back.'],
      ['tags', 'Size & variant matrix', 'Perfect for apparel, footwear and accessories.'],
      ['file-text', 'GST e-invoicing', 'Compliant invoices and GSTR-ready reports.'],
      ['smartphone', 'Mobile POS', 'Bill from the floor during busy hours.'],
      ['user-check', 'Customer CRM', 'Purchase history, birthdays and SMS campaigns.'],
      ['bar-chart-3', 'Sales analytics', 'Best-sellers, dead stock and margins by store.'],
    ],
    splitImg: 'photo-1556742049-0cfed4f6a45d',
    benefits: [
      ['Shorter checkout lines', 'Fast scanning and split payments keep queues moving.'],
      ['Less dead stock', 'Ageing reports show what to discount and what to reorder.'],
      ['Every store in sync', 'Prices, offers and catalogue updated everywhere at once.'],
      ['Customers who return', 'Loyalty and CRM turn one-time buyers into regulars.'],
    ],
    stats: [['28%', 'more repeat customers'], ['5s', 'average checkout']],
    industries: [
      ['Fashion & footwear', 'photo-1567401893414-76b7b1e5a7a5'],
      ['Grocery & supermarkets', 'photo-1604719312566-8912e9227c6a'],
      ['Lifestyle & department stores', 'photo-1472851294608-062f824d29cc'],
    ],
    quote: ['Fifteen stores, one dashboard. I finally know which products are making money and which are just taking space.', 'Rohit Bansal', 'MD, StyleHaus', 'photo-1500648767791-00dcc994a43e'],
  },
  field: {
    name: 'Pospe Field', icon: 'route', accent: 'amber',
    eyebrow: 'Sales Force Automation',
    title: ['Your field team,', 'fully in sync.'],
    intro: 'Order booking, beat planning and GPS tracking in your reps\' pockets — with outstanding, collections and target-vs-achievement in yours. Built for distribution, FMCG and manufacturing.',
    heroImg: 'photo-1586528116311-ad8dd3c8310d',
    floatStat: ['30%', 'higher collections'],
    floatChip: ['Beat · North Zone', '18 / 22 outlets visited'],
    features: [
      ['shopping-cart', 'Mobile order booking', 'Catalogue, schemes and stock right on the rep\'s phone.'],
      ['map', 'Beat & route planning', 'Optimised routes that cover more outlets per day.'],
      ['map-pin', 'Live GPS tracking', 'See where your team is and verify every visit.'],
      ['indian-rupee', 'Outstanding management', 'Ageing, reminders and on-the-spot collections.'],
      ['target', 'Targets vs achievement', 'Daily progress for every rep, region and SKU.'],
      ['refresh-cw', 'Distributor sync', 'Orders flow straight to your distributor\'s billing.'],
      ['camera', 'Photo & merchandising audits', 'Shelf photos and planogram checks from the field.'],
      ['wifi-off', 'Works offline', 'Book orders in low-network areas, sync later.'],
      ['pie-chart', 'Sales analytics', 'Territory, product and rep performance at a glance.'],
    ],
    splitImg: 'photo-1553413077-190dd305871c',
    benefits: [
      ['More outlets per day', 'Smarter beats mean less travel and more selling.'],
      ['Faster collections', 'Reps see what\'s due before they walk in.'],
      ['No more paper orders', 'Orders reach the warehouse the moment they\'re booked.'],
      ['Full field visibility', 'Know what\'s happening in every territory, live.'],
    ],
    stats: [['25%', 'more outlet visits'], ['2 days', 'faster order-to-dispatch']],
    industries: [
      ['Distribution & FMCG', 'photo-1600880292203-757bb62b4baf'],
      ['Manufacturing', 'photo-1581091226825-a6a2a5aee158'],
      ['Wholesale & trading', 'photo-1519389950473-47ba0277781c'],
    ],
    quote: ['My field team books orders on the app and I see every beat on the map. Collections are up 30% in six months.', 'Sourav Mitra', 'Director, Eastline Distributors', 'photo-1472099645785-5658abf4ff4e'],
  },
};

// Tailwind needs full class names in source, so accents map to complete strings
const ACCENTS = {
  ember: { soft: 'bg-ember-50 text-ember-600 ring-ember-100', icon: 'bg-ember-50 text-ember-500', dot: 'bg-ember-500' },
  brand: { soft: 'bg-brand-50 text-brand-700 ring-brand-100', icon: 'bg-brand-50 text-brand-600', dot: 'bg-brand-500' },
  mint: { soft: 'bg-mint-50 text-mint-600 ring-mint-100', icon: 'bg-mint-50 text-mint-600', dot: 'bg-mint-500' },
  amber: { soft: 'bg-amber-50 text-amber-700 ring-amber-100', icon: 'bg-amber-50 text-amber-600', dot: 'bg-amber-500' },
};

window.renderProductPage = function () {
  const key = document.body.dataset.product;
  const p = PRODUCT_DATA[key];
  const root = document.getElementById('product-root');
  if (!p || !root) return;
  const a = ACCENTS[p.accent];
  const others = PRODUCTS_NAV.filter(o => !o.href.startsWith(key));
  document.title = `${p.name} — ${p.eyebrow} | POSPE`;

  root.innerHTML = `
  <!-- Hero -->
  <section class="relative overflow-hidden pt-32 pb-20 md:pt-40">
    <div class="dot-bg absolute inset-0"></div>
    <div class="pointer-events-none absolute -top-32 right-0 h-[480px] w-[480px] rounded-full bg-brand-200/50 blur-[120px]"></div>
    <div class="pointer-events-none absolute top-40 -left-32 h-[380px] w-[380px] rounded-full bg-ember-100 blur-[110px]"></div>
    <div class="relative mx-auto grid max-w-7xl items-center gap-14 px-4 lg:grid-cols-2">
      <div>
        <span class="reveal inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${a.soft}"><i data-lucide="${p.icon}" class="h-4 w-4"></i>${p.name} · ${p.eyebrow}</span>
        <h1 class="reveal mt-6 text-5xl font-extrabold leading-[1.03] tracking-tight text-ink-950 md:text-6xl">${p.title[0]}<br><span class="font-serif text-[1.1em] font-normal italic text-gradient">${p.title[1]}</span></h1>
        <p class="reveal mt-6 max-w-xl text-lg leading-relaxed text-ink-500">${p.intro}</p>
        <div class="reveal mt-9 flex flex-wrap gap-3">
          <a href="contact.html" class="inline-flex items-center gap-2 rounded-2xl bg-ink-950 px-6 py-4 font-semibold text-white shadow-lift transition hover:bg-brand-600">Book a free demo <i data-lucide="arrow-right" class="h-5 w-5"></i></a>
          <a href="pricing.html" class="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-4 font-semibold text-ink-950 transition hover:border-slate-300 hover:bg-slate-50">See pricing</a>
        </div>
        <div class="reveal mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-500">
          ${['Live in 48 hours', 'GST-ready', '24×7 support'].map(t => `<span class="flex items-center gap-1.5"><i data-lucide="check-circle-2" class="h-4 w-4 text-mint-500"></i>${t}</span>`).join('')}
        </div>
      </div>
      <div class="reveal relative">
        <div class="img-frame aspect-[4/5] rounded-[2rem] shadow-lift sm:aspect-[5/5]"><img src="${img(p.heroImg, 1200)}" alt="${p.name} in use"></div>
        <div class="absolute -left-4 bottom-10 animate-float rounded-2xl border border-slate-100 bg-white/95 p-5 shadow-lift backdrop-blur sm:-left-10">
          <p class="text-4xl font-extrabold text-ink-950">${p.floatStat[0]}</p>
          <p class="text-sm text-ink-500">${p.floatStat[1]}</p>
        </div>
        <div class="absolute -right-3 top-10 animate-float-slow rounded-2xl border border-slate-100 bg-white/95 px-4 py-3 shadow-lift backdrop-blur sm:-right-8">
          <div class="flex items-center gap-3">
            <span class="grid h-9 w-9 place-items-center rounded-xl ${a.icon}"><i data-lucide="${p.icon}" class="h-4 w-4"></i></span>
            <div><p class="font-mono text-xs text-ink-400">${p.floatChip[0]}</p><p class="text-sm font-semibold text-ink-950">${p.floatChip[1]}</p></div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Features -->
  <section class="bg-slate-50 py-24">
    <div class="mx-auto max-w-7xl px-4">
      <div class="reveal mx-auto max-w-2xl text-center">
        <p class="font-mono text-xs font-medium uppercase tracking-[.25em] text-ember-500">Features</p>
        <h2 class="mt-4 text-4xl font-extrabold tracking-tight text-ink-950 md:text-5xl">Everything you need, <span class="font-serif font-normal italic text-gradient">nothing you don't.</span></h2>
      </div>
      <div class="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        ${p.features.map(([icon, t, d]) => `
          <div class="reveal group rounded-3xl border border-slate-200/80 bg-white p-7 shadow-soft transition hover:-translate-y-1 hover:shadow-lift">
            <span class="grid h-12 w-12 place-items-center rounded-2xl transition group-hover:scale-110 ${a.icon}"><i data-lucide="${icon}" class="h-6 w-6"></i></span>
            <h3 class="mt-5 text-lg font-bold text-ink-950">${t}</h3>
            <p class="mt-2 text-sm leading-relaxed text-ink-500">${d}</p>
          </div>`).join('')}
      </div>
    </div>
  </section>

  <!-- Benefits split -->
  <section class="py-24">
    <div class="mx-auto grid max-w-7xl items-center gap-14 px-4 lg:grid-cols-2">
      <div class="reveal relative">
        <div class="img-frame aspect-[4/3] rounded-[2rem] shadow-lift"><img src="${img(p.splitImg, 1100)}" alt="${p.name} at work" loading="lazy"></div>
        <div class="absolute -bottom-6 right-6 grid grid-cols-2 gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-lift">
          ${p.stats.map(([n, l]) => `<div class="px-2"><p class="text-2xl font-extrabold text-ink-950">${n}</p><p class="text-xs text-ink-500">${l}</p></div>`).join('')}
        </div>
      </div>
      <div>
        <p class="reveal font-mono text-xs font-medium uppercase tracking-[.25em] text-ember-500">Why teams switch</p>
        <h2 class="reveal mt-4 text-4xl font-extrabold tracking-tight text-ink-950 md:text-5xl">Built to grow <span class="font-serif font-normal italic text-gradient">your margins.</span></h2>
        <ul class="mt-10 space-y-6">
          ${p.benefits.map(([t, d], i) => `
            <li class="reveal flex gap-5">
              <span class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink-950 font-mono text-sm font-bold text-white">0${i + 1}</span>
              <div><h3 class="text-lg font-bold text-ink-950">${t}</h3><p class="mt-1 text-ink-500">${d}</p></div>
            </li>`).join('')}
        </ul>
      </div>
    </div>
  </section>

  <!-- Industries -->
  <section class="py-24">
    <div class="mx-auto max-w-7xl px-4">
      <div class="reveal flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <h2 class="max-w-xl text-4xl font-extrabold tracking-tight text-ink-950 md:text-5xl">Made for <span class="font-serif font-normal italic text-gradient">businesses like yours.</span></h2>
        <a href="contact.html" class="inline-flex items-center gap-2 font-semibold text-brand-600 hover:text-brand-700">Talk to an industry expert <i data-lucide="arrow-right" class="h-4 w-4"></i></a>
      </div>
      <div class="mt-12 grid gap-5 md:grid-cols-3">
        ${p.industries.map(([t, id]) => `
          <a href="contact.html" class="reveal group relative block overflow-hidden rounded-3xl">
            <div class="img-frame aspect-[4/5]"><img class="zoom" src="${img(id, 800)}" alt="${t}" loading="lazy"></div>
            <div class="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-ink-950/10 to-transparent"></div>
            <div class="absolute inset-x-0 bottom-0 flex items-end justify-between p-6">
              <h3 class="text-xl font-bold text-white">${t}</h3>
              <span class="grid h-10 w-10 place-items-center rounded-full bg-white/90 text-ink-950 transition group-hover:rotate-45"><i data-lucide="arrow-up-right" class="h-4 w-4"></i></span>
            </div>
          </a>`).join('')}
      </div>
    </div>
  </section>

  <!-- Testimonial -->
  <section class="py-12">
    <div class="mx-auto max-w-5xl px-4">
      <figure class="reveal relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-50 via-white to-ember-50 p-10 ring-1 ring-slate-200 md:p-14">
        <i data-lucide="quote" class="h-10 w-10 text-brand-300"></i>
        <blockquote class="mt-6 font-serif text-3xl leading-snug text-ink-950 md:text-4xl">"${p.quote[0]}"</blockquote>
        <figcaption class="mt-10 flex items-center gap-4">
          <span class="img-frame h-14 w-14 rounded-full ring-4 ring-white"><img src="${img(p.quote[3], 160)}" alt="${p.quote[1]}"></span>
          <span><b class="block text-ink-950">${p.quote[1]}</b><span class="text-sm text-ink-500">${p.quote[2]}</span></span>
        </figcaption>
      </figure>
    </div>
  </section>

  <!-- Other products -->
  <section class="py-24">
    <div class="mx-auto max-w-7xl px-4">
      <h2 class="reveal text-center text-3xl font-extrabold tracking-tight text-ink-950">Explore the rest of the suite</h2>
      <div class="mt-10 grid gap-4 md:grid-cols-3">
        ${others.map(o => `
          <a href="${o.href}" class="reveal group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-brand-200 hover:shadow-lift">
            <span class="grid h-12 w-12 place-items-center rounded-xl ${o.color}"><i data-lucide="${o.icon}" class="h-6 w-6"></i></span>
            <span class="flex-1"><b class="block text-ink-950">${o.name}</b><span class="text-sm text-ink-500">${o.desc}</span></span>
            <i data-lucide="arrow-right" class="h-5 w-5 text-ink-400 transition group-hover:translate-x-1 group-hover:text-brand-600"></i>
          </a>`).join('')}
      </div>
    </div>
  </section>

  ${ctaBand(`Ready to try ${p.name}?`)}`;
};

function ctaBand(title) {
  return `
  <section class="px-4 pb-24">
    <div class="reveal relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] bg-ink-950">
      <div class="img-frame absolute inset-0 opacity-25"><img src="${img('photo-1600880292203-757bb62b4baf', 1600)}" alt="" loading="lazy"></div>
      <div class="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/90 to-brand-700/60"></div>
      <div class="relative flex flex-col items-start justify-between gap-8 p-10 md:flex-row md:items-center md:p-16">
        <div>
          <h2 class="text-3xl font-extrabold tracking-tight text-white md:text-5xl">${title}</h2>
          <p class="mt-3 max-w-lg text-lg text-slate-300">Book a free 30-minute demo. No credit card, no obligation.</p>
        </div>
        <a href="contact.html" class="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-white px-7 py-4 font-semibold text-ink-950 transition hover:bg-ember-100">Schedule my demo <i data-lucide="calendar-check" class="h-5 w-5"></i></a>
      </div>
    </div>
  </section>`;
}
