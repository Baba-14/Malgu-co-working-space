// Malgu Space — small, dependency-free interactions.
const CONTACT_EMAIL = 'hello@malgu.space'; // TODO: replace with the real address

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Nav: dark glass over the hero, light glass over the page
const nav = $('#nav');
const hero = document.querySelector('.hero-card');
const onScroll = () => {
  nav.classList.toggle('scrolled', scrollY > 12);
  nav.classList.toggle('light', scrollY > hero.offsetHeight - 80);
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Hero: gentle parallax on the photo, copy fades as you scroll away
if (!reduced) {
  const heroImg = $('.hero-img');
  const heroFade = [$('.hero-copy'), $('.hero-pills')];
  let ticking = false;
  const parallax = () => {
    const y = Math.min(scrollY, hero.offsetHeight);
    heroImg.style.translate = `0 ${y * 0.3}px`;
    heroFade.forEach((el) => { el.style.opacity = Math.max(0, 1 - y / (hero.offsetHeight * 0.6)); });
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(parallax); } }, { passive: true });
}

// Mobile menu sheet
const toggle = $('#navToggle');
const sheet = $('#sheet');
const setMenu = (open) => {
  sheet.hidden = !open;
  toggle.setAttribute('aria-expanded', open);
  toggle.querySelector('use').setAttribute('href', open ? '#i-x' : '#i-menu');
  document.body.classList.toggle('locked', open);
};
toggle.addEventListener('click', () => setMenu(sheet.hidden));
sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) setMenu(false); });

// Reveal on scroll
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
$$('.reveal').forEach((el, i) => {
  el.style.transitionDelay = `${(i % 4) * 70}ms`;
  io.observe(el);
});

// Active nav link
const links = $$('.nav-links a');
const spy = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${e.target.id}`));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
['spaces', 'included', 'pricing', 'faq'].forEach((id) => spy.observe(document.getElementById(id)));

// Count-up stats
const counters = new IntersectionObserver((entries) => {
  entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    counters.unobserve(target);
    const end = +target.dataset.count;
    const suffix = target.dataset.suffix || '';
    if (reduced) return;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min((t - t0) / 1200, 1);
      target.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}, { threshold: 0.6 });
$$('[data-count]').forEach((el) => counters.observe(el));

// Any "data-need" link preselects the tour form choice
const form = $('#visitForm');
const choose = (need) => {
  const map = { 'Day pass': 'Desk', 'Flex desk': 'Desk', 'Fixed desk': 'Desk' };
  const value = map[need] || need;
  const radio = form.querySelector(`input[name="need"][value="${value}"]`);
  if (radio) radio.checked = true;
  form.dataset.plan = need;
};
$$('[data-need]').forEach((el) => el.addEventListener('click', () => choose(el.dataset.need)));

// Tour request → opens the visitor's email app, prefilled
const toast = $('#toast');
const showToast = (msg) => {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => toast.classList.remove('show'), 3200);
};
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const err = $('#formError');
  const fields = ['name', 'email'].map((n) => form.elements[n]);
  fields.forEach((f) => f.setAttribute('aria-invalid', !f.checkValidity()));
  const bad = fields.find((f) => !f.checkValidity());
  if (bad) {
    err.textContent = bad.name === 'email' && bad.value ? 'Check your email address.' : 'Add your name and email.';
    err.hidden = false;
    bad.focus();
    return;
  }
  err.hidden = true;
  const d = Object.fromEntries(new FormData(form));
  const plan = form.dataset.plan && form.dataset.plan !== d.need ? ` (${form.dataset.plan})` : '';
  const body = [
    `Name: ${d.name}`, `Email: ${d.email}`, d.phone && `Phone: ${d.phone}`,
    `Interested in: ${d.need}${plan}`, d.date && `Preferred day: ${d.date}`,
  ].filter(Boolean).join('\n');
  location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Tour request — ${d.need}`)}&body=${encodeURIComponent(body)}`;
  showToast('Opening your email app…');
});

$('#year').textContent = new Date().getFullYear();
