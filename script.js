// Malgu Co-working Space — small, dependency-free interactions.
const WHATSAPP = '233543212835'; // registrations are sent to this WhatsApp number
// Google Sheet: paste the Apps Script web-app URL here (see google-sheet/SETUP.md).
// When set, every registration is saved to the sheet before WhatsApp opens.
const SHEET_ENDPOINT = '';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Nav: dark glass over the hero, light glass over the page
const nav = $('#nav');
const hero = $('.hero-card');
const onScroll = () => {
  nav.classList.toggle('scrolled', scrollY > 12);
  nav.classList.toggle('light', scrollY > hero.offsetHeight - 80);
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Hero: gentle parallax on the photo, copy fades as you scroll away
if (!reduced) {
  const heroImg = $('.hero-img');
  const heroFade = [$('.hero-copy'), $('.hero-pills')].filter(Boolean);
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

// Active nav link: the section in view, or the current page when no section is
const page = document.body.dataset.page;
const links = $$('.nav-links a');
const here = (a) => new URL(a.href).pathname === location.pathname;
const sectionLinks = links.filter((a) => here(a) && a.hash && $(a.hash));
const pageLink = links.find((a) => a.dataset.page === page);
const visible = new Set();
const mark = () => {
  const id = [...visible].pop();
  links.forEach((a) => a.classList.toggle('active', id ? a.hash === `#${id}` : a === pageLink));
};
const spy = new IntersectionObserver((entries) => {
  entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
  mark();
}, { rootMargin: '-45% 0px -50% 0px' });
sectionLinks.forEach((a) => spy.observe($(a.hash)));
mark();

// Toast
const toast = $('#toast');
const showToast = (msg) => {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => toast.classList.remove('show'), 3600);
};

// Registration form (register page) → WhatsApp message
const form = $('#registerForm');
if (form) {
  // register.html?package=Daily preselects the package
  const pkg = new URLSearchParams(location.search).get('package');
  const radio = pkg && form.querySelector(`input[name="package"][value="${CSS.escape(pkg)}"]`);
  if (radio) radio.checked = true;

  const err = $('#formError');
  const fail = (msg, field) => {
    err.textContent = msg;
    err.hidden = false;
    if (field) { field.setAttribute('aria-invalid', 'true'); field.focus(); }
  };
  form.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const { name, email, phone } = form.elements;
    if (!name.value.trim()) return fail('Add your full name.', name);
    if (!email.value.trim() && !phone.value.trim()) return fail('Add an email or phone number.', email);
    if (email.value && !email.checkValidity()) return fail('Check your email address.', email);
    if (phone.value && phone.value.replace(/\D/g, '').length < 9) return fail('Check your phone number.', phone);
    err.hidden = true;

    const d = Object.fromEntries(new FormData(form));
    const rows = [
      ['Name', d.name], ['Email', d.email], ['Phone', d.phone], ['I am a', d.category],
      ['How often', d.frequency], ['Package', d.package], ['Biggest challenge', d.challenge],
      ['Malgu updates', d.consent ? 'Yes' : 'No'],
    ].filter(([, v]) => v);
    if (SHEET_ENDPOINT) {
      // Fire-and-forget: keepalive lets it finish even if the page loses focus to WhatsApp
      fetch(SHEET_ENDPOINT, { method: 'POST', mode: 'no-cors', keepalive: true, body: new URLSearchParams(Object.fromEntries(rows)) })
        .catch(() => {});
    }
    const text = ["Hi Malgu! I'd like to register my interest.", '', ...rows.map(([k, v]) => `${k}: ${v.trim()}`)].join('\n');
    const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
    const win = window.open(url, '_blank');
    if (win) win.opener = null; else location.href = url;
    showToast('Opening WhatsApp… tap send to finish.');
  });
}

$('#year').textContent = new Date().getFullYear();
