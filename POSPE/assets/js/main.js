// Shared layout (header + footer) and site-wide interactions
const PRODUCTS_NAV = [
  { href: 'kitchen.html', name: 'Pospe Kitchen', desc: 'Restaurants, cafés & cloud kitchens', icon: 'chef-hat', color: 'text-ember-500 bg-ember-50' },
  { href: 'stay.html', name: 'Pospe Stay', desc: 'Hotels, resorts & homestays', icon: 'bed-double', color: 'text-brand-600 bg-brand-50' },
  { href: 'retail.html', name: 'Pospe Retail', desc: 'Stores, chains & franchises', icon: 'shopping-bag', color: 'text-mint-600 bg-mint-50' },
  { href: 'field.html', name: 'Pospe Field', desc: 'Distribution & field sales', icon: 'route', color: 'text-amber-600 bg-amber-50' },
];

// Enquiries (demo form, newsletter) are saved by the PosPe API and listed in
// the Super Admin portal under "Demo Requests".
const LEADS_URL = (/(^|\.)mypospe\.com$/.test(location.hostname) ? 'https://api.mypospe.com' : 'http://localhost:4000') + '/api/subscription/leads';
async function sendLead(body) {
  let res;
  try {
    res = await fetch(LEADS_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new Error('Could not reach our server. Check your connection and try again.');
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(typeof data.error === 'string' ? data.error : 'Something went wrong. Please try again.');
  }
}

const page = location.pathname.split('/').pop() || 'index.html';
const isProduct = PRODUCTS_NAV.some(p => p.href === page);
const linkCls = active => `rounded-lg px-3 py-2 transition ${active ? 'text-ink-950 bg-slate-100' : 'text-ink-500 hover:text-ink-950 hover:bg-slate-50'}`;

const LOGO = `
  <a href="index.html" class="flex items-center gap-2.5">
    <img src="assets/img/pospe-mark.png" alt="" class="h-12 w-12 sm:h-14 sm:w-14" width="56" height="56">
    <span class="text-2xl font-extrabold tracking-tight text-brand-600 sm:text-[1.7rem]">POSPE</span>
  </a>`;

function renderHeader() {
  const el = document.getElementById('site-header');
  if (!el) return;
  el.outerHTML = `
  <header id="nav" class="fixed inset-x-0 top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl transition-shadow">
    <div class="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5">
      ${LOGO}
      <ul class="hidden items-center gap-1 text-sm font-medium lg:flex">
        <li><a href="index.html" class="${linkCls(page === 'index.html')}">Home</a></li>
        <li class="group relative">
          <button class="flex items-center gap-1 ${linkCls(isProduct)}">Products <i data-lucide="chevron-down" class="h-4 w-4 transition group-hover:rotate-180"></i></button>
          <div class="invisible absolute left-1/2 top-full w-[540px] -translate-x-1/2 translate-y-2 pt-3 opacity-0 transition-all group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
            <div class="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-lift">
              ${PRODUCTS_NAV.map(p => `
                <a href="${p.href}" class="flex gap-3 rounded-xl p-3 transition hover:bg-slate-50">
                  <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl ${p.color}"><i data-lucide="${p.icon}" class="h-5 w-5"></i></span>
                  <span><b class="block text-ink-950">${p.name}</b><span class="text-xs text-ink-400">${p.desc}</span></span>
                </a>`).join('')}
            </div>
          </div>
        </li>
        <li><a href="pricing.html" class="${linkCls(page === 'pricing.html')}">Pricing</a></li>
        <li><a href="about.html" class="${linkCls(page === 'about.html')}">About</a></li>
        <li><a href="contact.html" class="${linkCls(page === 'contact.html')}">Contact</a></li>
      </ul>
      <div class="flex items-center gap-2">
        <a href="https://app.mypospe.com/login" class="hidden px-3 text-sm font-semibold text-ink-700 hover:text-ink-950 sm:block">Sign in</a>
        <a href="contact.html" class="group hidden items-center gap-2 rounded-xl bg-ink-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600 sm:inline-flex">
          Book a demo <i data-lucide="arrow-up-right" class="h-4 w-4 transition group-hover:rotate-45"></i>
        </a>
        <button id="menuBtn" class="grid h-10 w-10 place-items-center rounded-xl hover:bg-slate-100 lg:hidden" aria-label="Open menu" aria-expanded="false">
          <i data-lucide="menu" class="h-5 w-5 text-ink-950"></i>
        </button>
      </div>
    </div>
    <div id="mobileMenu" class="hidden border-t border-slate-200 bg-white px-4 pb-4 lg:hidden">
      <a href="index.html" class="block rounded-lg px-3 py-3 font-medium hover:bg-slate-50">Home</a>
      <p class="px-3 pt-3 text-xs font-semibold uppercase tracking-wider text-ink-400">Products</p>
      ${PRODUCTS_NAV.map(p => `<a href="${p.href}" class="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-slate-50"><i data-lucide="${p.icon}" class="h-4 w-4 text-ink-400"></i>${p.name}</a>`).join('')}
      <a href="pricing.html" class="block rounded-lg px-3 py-3 font-medium hover:bg-slate-50">Pricing</a>
      <a href="about.html" class="block rounded-lg px-3 py-3 font-medium hover:bg-slate-50">About</a>
      <a href="contact.html" class="block rounded-lg px-3 py-3 font-medium hover:bg-slate-50">Contact</a>
      <a href="https://app.mypospe.com/login" class="block rounded-lg px-3 py-3 font-medium hover:bg-slate-50">Sign in</a>
      <a href="contact.html" class="mt-2 block rounded-xl bg-ink-950 px-3 py-3 text-center font-semibold text-white">Book a demo</a>
    </div>
  </header>`;
}

function renderFooter() {
  const el = document.getElementById('site-footer');
  if (!el) return;
  el.outerHTML = `
  <footer class="border-t border-slate-200 bg-slate-50">
    <div class="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:grid-cols-12">
      <div class="md:col-span-4">
        ${LOGO}
        <p class="mt-4 max-w-xs text-sm leading-relaxed text-ink-500">NextGen cloud POS & ERP for restaurants, hotels, retail stores and field sales teams.</p>
        <div class="mt-6 flex gap-2">
          ${['linkedin', 'instagram', 'youtube', 'twitter'].map(s => `<a href="#" aria-label="${s}" class="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-ink-500 transition hover:border-brand-300 hover:text-brand-600"><i data-lucide="${s}" class="h-4 w-4"></i></a>`).join('')}
        </div>
      </div>
      <div class="md:col-span-2">
        <h4 class="text-sm font-bold text-ink-950">Products</h4>
        <ul class="mt-4 space-y-2.5 text-sm text-ink-500">${PRODUCTS_NAV.map(p => `<li><a href="${p.href}" class="hover:text-brand-600">${p.name}</a></li>`).join('')}</ul>
      </div>
      <div class="md:col-span-2">
        <h4 class="text-sm font-bold text-ink-950">Company</h4>
        <ul class="mt-4 space-y-2.5 text-sm text-ink-500">
          <li><a href="about.html" class="hover:text-brand-600">About us</a></li>
          <li><a href="pricing.html" class="hover:text-brand-600">Pricing</a></li>
          <li><a href="contact.html" class="hover:text-brand-600">Contact</a></li>
          <li><a href="contact.html" class="hover:text-brand-600">Careers</a></li>
        </ul>
      </div>
      <div class="md:col-span-4">
        <h4 class="text-sm font-bold text-ink-950">Get product updates</h4>
        <p class="mt-2 text-sm text-ink-500">Tips, releases and retail insights. Once a month.</p>
        <form class="js-subscribe mt-4 flex gap-2">
          <input type="email" required placeholder="you@business.com" class="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100" />
          <button class="rounded-xl bg-ink-950 px-4 text-sm font-semibold text-white hover:bg-brand-600">Subscribe</button>
        </form>
      </div>
    </div>
    <div class="overflow-hidden">
      <p class="pointer-events-none select-none text-center text-[22vw] font-extrabold leading-[.78] tracking-tighter text-slate-200/70">POSPE</p>
    </div>
    <div class="border-t border-slate-200 bg-white">
      <div class="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-ink-400 sm:flex-row">
        <p>© ${new Date().getFullYear()} POSPE. All rights reserved.</p>
        <div class="flex gap-5"><a href="#" class="hover:text-ink-950">Privacy policy</a><a href="#" class="hover:text-ink-950">Terms</a><a href="#" class="hover:text-ink-950">Refund policy</a></div>
      </div>
    </div>
  </footer>`;
}

function initInteractions() {
  // Mobile menu
  const menuBtn = document.getElementById('menuBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  menuBtn?.addEventListener('click', () => {
    const open = !mobileMenu.classList.toggle('hidden');
    menuBtn.setAttribute('aria-expanded', open);
  });

  // Header shadow on scroll
  const nav = document.getElementById('nav');
  const onScroll = () => nav?.classList.toggle('nav-scrolled', scrollY > 10);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Reveal on scroll + counters
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      e.target.querySelectorAll('.counter').forEach(animateCounter);
      io.unobserve(e.target);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 70}ms`;
    io.observe(el);
  });

  // Rotating word (home hero)
  const rot = document.getElementById('rotWord');
  if (rot) {
    const words = rot.dataset.words.split(',');
    let i = 0;
    setInterval(() => {
      rot.classList.add('out');
      setTimeout(() => { i = (i + 1) % words.length; rot.textContent = words[i]; rot.classList.remove('out'); }, 400);
    }, 2400);
  }

  // Footer newsletter
  document.querySelectorAll('.js-subscribe').forEach(f => f.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = f.querySelector('button');
    if (btn.disabled) return;
    btn.disabled = true;
    btn.textContent = 'Saving…';
    try {
      await sendLead({ source: 'NEWSLETTER', email: f.querySelector('input[type=email]').value });
      btn.textContent = 'Subscribed ✓';
      f.reset();
    } catch (err) {
      btn.textContent = 'Subscribe';
      btn.disabled = false;
      alert(err.message);
    }
  }));

  // Hide broken images and leave the gradient frame visible
  document.querySelectorAll('img').forEach(img => {
    if (img.complete && !img.naturalWidth) img.style.opacity = 0;
    img.addEventListener('error', () => { img.style.opacity = 0; });
  });
}

function animateCounter(el) {
  const to = parseFloat(el.dataset.to), dec = +el.dataset.dec || 0, start = performance.now(), dur = 1600;
  const tick = now => {
    const t = Math.min((now - start) / dur, 1), eased = 1 - Math.pow(1 - t, 3);
    el.textContent = (to * eased).toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Builds a Unsplash URL at the requested width
const img = (id, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

document.addEventListener('DOMContentLoaded', () => {
  renderHeader();
  renderFooter();
  if (window.renderProductPage) window.renderProductPage();
  lucide.createIcons();
  initInteractions();
});
