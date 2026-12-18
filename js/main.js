const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const EMAIL = 'elatedental@gmail.com';
const WHATSAPP = '639178850233';

/* Header: shadow on scroll, mobile menu, active link */
const header = $('.site-header'), nav = $('#nav'), menuBtn = $('.menu-btn');
const onScroll = () => header.classList.toggle('scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

const setMenu = open => {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
$$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
document.addEventListener('click', e => { if (nav.classList.contains('open') && !nav.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false); });

const links = $$('.nav ul a');
const spy = new IntersectionObserver(entries => entries.forEach(en => {
  if (!en.isIntersecting) return;
  links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
['top', 'about', 'services', 'gallery', 'contact'].forEach(id => spy.observe(document.getElementById(id)));

/* Reveal on scroll */
const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }), { threshold: .12 });
$$('.reveal').forEach(el => rv.observe(el));

/* Service tabs (WAI-ARIA tabs pattern) */
const tabs = $$('[role=tab]');
const select = t => {
  tabs.forEach(x => {
    const on = x === t;
    x.setAttribute('aria-selected', on);
    x.tabIndex = on ? 0 : -1;
    document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
  });
};
tabs.forEach((t, i) => {
  t.addEventListener('click', () => select(t));
  t.addEventListener('keydown', e => {
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let n = null;
    if (k) n = tabs[(i + k + tabs.length) % tabs.length];
    if (e.key === 'Home') n = tabs[0];
    if (e.key === 'End') n = tabs[tabs.length - 1];
    if (n) { e.preventDefault(); select(n); n.focus(); n.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  });
});

/* Before/after strip arrows */
const track = $('.results-track');
$$('.rb').forEach(b => b.addEventListener('click', () => {
  const step = track.querySelector('figure').getBoundingClientRect().width + 18;
  track.scrollBy({ left: step * Number(b.dataset.dir), behavior: 'smooth' });
}));

/* Gallery lightbox */
const lb = $('#lightbox'), lbImg = $('img', lb), lbCap = $('figcaption', lb), tiles = $$('.tile');
let at = 0, lastFocus = null;
const show = i => {
  at = (i + tiles.length) % tiles.length;
  const t = tiles[at];
  lbImg.src = t.dataset.full; lbImg.alt = $('img', t).alt; lbCap.textContent = t.dataset.cap;
};
const openLb = i => { lastFocus = document.activeElement; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; $('.lb-close', lb).focus(); };
const closeLb = () => { lb.hidden = true; document.body.style.overflow = ''; lastFocus?.focus(); };
tiles.forEach((t, i) => t.addEventListener('click', () => openLb(i)));
$('.lb-close', lb).addEventListener('click', closeLb);
$('.lb-prev', lb).addEventListener('click', () => show(at - 1));
$('.lb-next', lb).addEventListener('click', () => show(at + 1));
lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
lb.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeLb();
  if (e.key === 'ArrowRight') show(at + 1);
  if (e.key === 'ArrowLeft') show(at - 1);
  if (e.key === 'Tab') {
    const f = $$('button', lb), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

/* Open-now badge (Manila time, Mon–Sat 10:30–18:00). Holidays are announced on Facebook. */
const manilaNow = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
(() => {
  const n = manilaNow(), mins = n.getHours() * 60 + n.getMinutes(), d = n.getDay();
  const open = d >= 1 && d <= 6 && mins >= 630 && mins < 1080;
  const el = $('#openNow');
  el.textContent = open ? 'Open now' : 'Closed now';
  el.classList.toggle('closed', !open);
  el.hidden = false;
})();
$('#yr').textContent = manilaNow().getFullYear();

/* Appointment request: builds a message and hands it to WhatsApp or email.
   Nothing is stored or sent by this website itself. */
const form = $('#book'), status = $('#status');
const pad = n => String(n).padStart(2, '0');
const today = (() => { const d = manilaNow(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; })();
form.date.min = today;

const checks = {
  name: v => v.trim().length > 1 ? '' : 'Please enter your name.',
  phone: v => {
    const digits = v.replace(/\D/g, '');
    return /^[\d\s()+.-]+$/.test(v.trim()) && digits.length >= 7 && digits.length <= 15
      ? '' : 'Please enter a mobile number we can reach you on.';
  },
  service: v => v ? '' : 'Please choose a reason for your visit.',
  date: v => {
    if (!v) return 'Please choose a date.';
    if (v < today) return 'Please choose today or a later date.';
    if (new Date(v + 'T00:00:00Z').getUTCDay() === 0) return 'The clinic is open Monday to Saturday. Please pick another day.';
    return '';
  }
};
const validate = key => {
  const el = form.elements[key], msg = checks[key](el.value);
  $('#e-' + key).textContent = msg;
  el.setAttribute('aria-invalid', !!msg);
  el.setAttribute('aria-describedby', 'e-' + key);
  return !msg;
};
Object.keys(checks).forEach(k => form.elements[k].addEventListener('change', () => validate(k)));

form.addEventListener('submit', e => {
  e.preventDefault();
  const bad = Object.keys(checks).filter(k => !validate(k));
  if (bad.length) { status.hidden = true; form.elements[bad[0]].focus(); return; }

  const f = form.elements;
  const date = new Date(f.date.value + 'T00:00:00Z').toLocaleDateString('en-PH',
    { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
  const text = [
    'Hello Elate Dental, I would like to request an appointment.', '',
    `Name: ${f.name.value.trim()}`,
    `Mobile: ${f.phone.value.trim()}`,
    `Reason: ${f.service.value}`,
    `Preferred date: ${date}, ${f.time.value.toLowerCase()}`,
    f.message.value.trim() ? `Notes: ${f.message.value.trim()}` : ''
  ].filter((l, i) => l || i === 1).join('\n').trim();

  const viaWa = e.submitter?.value !== 'email';
  const url = viaWa
    ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`
    : `mailto:${EMAIL}?subject=${encodeURIComponent('Appointment request: ' + f.name.value.trim())}&body=${encodeURIComponent(text)}`;

  if (viaWa) window.open(url, '_blank', 'noopener'); else location.href = url;

  const p = document.createElement('p'), a = document.createElement('a'), pre = document.createElement('pre');
  p.textContent = viaWa
    ? 'WhatsApp should open with your message ready. Press send there to reach the clinic. '
    : 'Your email app should open with the message ready. Press send there to reach the clinic. ';
  a.href = url;
  if (viaWa) { a.target = '_blank'; a.rel = 'noopener'; }
  a.textContent = viaWa ? 'Open WhatsApp again' : 'Open email again';
  p.append(a, document.createTextNode(' · Or call 0917 885 0233.'));
  pre.textContent = text;
  status.replaceChildren(p, pre);
  status.hidden = false;
  status.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
});
