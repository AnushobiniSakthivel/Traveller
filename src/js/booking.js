/* ══════════════════════════════════════════════════════════════
   BOOKING — a demo that behaves like a ticket desk.

   Not a booking system: one panel, everything live. Change a stop,
   a day, a departure or a berth and the line redraws, the arrival
   clock moves and the fare recounts. Holding the seats folds the
   panel into a pass. The hero's quick-search and the sticky rail
   are views onto this same state.
   ══════════════════════════════════════════════════════════════ */
import { gsap, MotionPathPlugin, DrawSVGPlugin, reduced, scrollTo } from './core.js';
import { revealChars, revealFade, countTo, clamp01 } from './util.js';
import { coachGlyph } from './coach.js';

const STOPS = [
  { name: 'Kalvari Coast', short: 'Kalvari', km: 0,    f: 0.020 },
  { name: 'Sethra Bay',    short: 'Sethra',  km: 118,  f: 0.130 },
  { name: 'Amber Basin',   short: 'Amber',   km: 240,  f: 0.300 },
  { name: 'Ouled Wells',   short: 'Ouled',   km: 452,  f: 0.450 },
  { name: 'Serrat Pass',   short: 'Serrat',  km: 610,  f: 0.600 },
  { name: 'Pine Halt',     short: 'Pine',    km: 786,  f: 0.720 },
  { name: 'Vell Lakes',    short: 'Vell',    km: 980,  f: 0.860 },
  { name: 'Noctis City',   short: 'Noctis',  km: 1240, f: 0.985 }
];
const CABINS = [
  { name: 'Seat',  mult: 1.00 },
  { name: 'Berth', mult: 1.58 },
  { name: 'Cabin', mult: 2.40 }
];
const SLOTS = [
  { t: '06:10', label: 'first light' },
  { t: '11:45', label: 'midday' },
  { t: '17:20', label: 'golden hour' },
  { t: '22:05', label: 'night run' }
];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 1000) / 1000;
}
const runsOn = (d) => (d.getMonth() >= 2 && d.getMonth() <= 9) || [2, 5, 0].includes(d.getDay());
const seatsLeft = (d, i, c) => Math.max(0, Math.round(hash(dayKey(d) + i + c) * [22, 26, 18, 30][i]));

/* ── one dropdown, used by the panel and by the hero bar ── */
const OPEN = [];
const closeAll = (except) => OPEN.forEach((o) => o.close !== except && o.close());

function makeSelect({ root, btn, menu, valueOf, onPick, renderBtn }) {
  menu.innerHTML = STOPS.map((it, i) =>
    `<button type="button" role="option" data-i="${i}" data-cursor="link">
       <b>${it.name}</b><em>km ${String(it.km).padStart(3, '0')}</em>
       <svg class="sel__tick" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>
     </button>`).join('');
  const opts = [...menu.querySelectorAll('button')];
  /* Lenis owns the wheel globally; this tells it to keep its hands off
     so the list scrolls instead of the page behind it. */
  menu.setAttribute('data-lenis-prevent', '');
  let open = false, focus = 0;
  gsap.set(menu, { autoAlpha: 0, y: -6 });

  const mark = () => opts.forEach((o, i) => {
    o.classList.toggle('is-on', i === valueOf());
    o.setAttribute('aria-selected', String(i === valueOf()));
    o.classList.toggle('is-cursor', i === focus);
  });
  const close = () => {
    if (!open) return;
    open = false; root.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false');
    gsap.to(menu, { autoAlpha: 0, y: -6, duration: 0.2, ease: 'coast' });
  };
  const show = () => {
    if (open) return;
    closeAll(close);
    open = true; focus = valueOf(); root.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    mark();
    gsap.set(menu, { autoAlpha: 1, y: 0 });
    if (!reduced) gsap.fromTo(opts, { y: 14, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.45, ease: 'brake', stagger: 0.022, overwrite: true });
    opts[focus]?.scrollIntoView({ block: 'nearest' });
  };
  btn.addEventListener('click', (e) => { e.stopPropagation(); open ? close() : show(); });
  opts.forEach((o) => o.addEventListener('click', (e) => { e.stopPropagation(); onPick(+o.dataset.i); close(); }));
  menu.addEventListener('click', (e) => e.stopPropagation());

  const key = (e) => {
    if (!open) { if (['Enter', ' ', 'ArrowDown'].includes(e.key)) { e.preventDefault(); show(); } return; }
    if (e.key === 'Escape') { e.preventDefault(); close(); btn.focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); focus = Math.min(opts.length - 1, focus + 1); mark(); opts[focus].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focus = Math.max(0, focus - 1); mark(); opts[focus].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter') { e.preventDefault(); onPick(focus); close(); btn.focus(); }
  };
  btn.addEventListener('keydown', key);
  menu.addEventListener('keydown', key);

  const api = { close, sync: () => { renderBtn(STOPS[valueOf()]); mark(); } };
  OPEN.push(api);
  return api;
}

/* ════════════════════════════════════════════════════════════ */
export default function initBooking() {
  const sec = document.getElementById('plan');
  const form = document.getElementById('book-form');
  if (!sec || !form) return;

  revealChars(sec.querySelector('.book__intro'));
  revealFade(sec);

  const today = midnight(new Date());
  const S = { from: 0, to: 7, date: null, slot: -1, people: 2, cabin: 1 };
  let d = new Date(today);
  for (let i = 0; i < 40 && !runsOn(d); i++) d.setDate(d.getDate() + 1);
  S.date = midnight(d);
  S.slot = SLOTS.findIndex((_, i) => seatsLeft(S.date, i, S.cabin) > 0);

  /* ── the line ── */
  const base = document.getElementById('plan-base');
  const live = document.getElementById('plan-live');
  const nodesG = document.getElementById('plan-nodes');
  const busG = document.getElementById('plan-bus');
  const raw = MotionPathPlugin.getRawPath(base);
  MotionPathPlugin.cacheRawPathMeasurements(raw);
  busG.innerHTML = `<g>${coachGlyph()}</g>`;
  nodesG.innerHTML = STOPS.map((st, i) => {
    const pp = MotionPathPlugin.getPositionOnPath(raw, st.f);
    return `<g data-n="${i}"><circle cx="${pp.x.toFixed(1)}" cy="${pp.y.toFixed(1)}" r="4.6"/>`
      + `<text x="${pp.x.toFixed(1)}" y="${(pp.y + (i % 2 ? 18 : -12)).toFixed(1)}">${st.short}</text></g>`;
  }).join('');
  const nodeEls = [...nodesG.querySelectorAll('[data-n]')];

  /* ── selects ── */
  const sels = {};
  const mkSel = (root, which, qs) => {
    const btn = root.querySelector(qs ? '.qs__btn' : '.sel__btn');
    const menu = root.querySelector(qs ? '.qs__menu' : '.sel__menu');
    return makeSelect({
      root, btn, menu,
      valueOf: () => S[which],
      onPick: (i) => {
        const other = which === 'from' ? 'to' : 'from';
        if (i === S[other]) S[other] = i === STOPS.length - 1 ? i - 1 : i + 1;
        S[which] = i; apply();
      },
      renderBtn: (st) => {
        if (qs) { btn.querySelector('.qs__v').textContent = st.name; return; }
        btn.querySelector('.sel__val').textContent = st.name;
        btn.querySelector('.sel__sub').textContent = `km ${String(st.km).padStart(3, '0')}`;
      }
    });
  };
  ['from', 'to'].forEach((w) => {
    sels[w] = mkSel(sec.querySelector(`[data-sel="${w}"]`), w, false);
    const q = document.querySelector(`.qs__f[data-qs="${w}"]`);
    if (q) sels[`q${w}`] = mkSel(q, w, true);
  });

  document.getElementById('bk-swap').addEventListener('click', (e) => {
    [S.from, S.to] = [S.to, S.from];
    if (!reduced) gsap.fromTo(e.currentTarget, { rotate: 0 }, { rotate: 180, duration: 0.7, ease: 'brake' });
    apply();
  });

  /* ── calendar ── */
  const cal = document.getElementById('bk-cal');
  const calBtn = cal.querySelector('.cal__btn');
  const calPop = cal.querySelector('.cal__pop');
  const calGrid = cal.querySelector('.cal__grid');
  let view = new Date(S.date.getFullYear(), S.date.getMonth(), 1);
  let calOpen = false;

  function paintMonth() {
    cal.querySelector('.cal__month').textContent = `${MONTHS[view.getMonth()]} ${view.getFullYear()}`;
    const lead = (new Date(view.getFullYear(), view.getMonth(), 1).getDay() + 6) % 7;
    const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    const max = new Date(today.getFullYear() + 1, today.getMonth(), today.getDate());
    let html = '';
    for (let i = 0; i < lead; i++) html += `<span class="cal__pad"></span>`;
    for (let n = 1; n <= days; n++) {
      const dd = new Date(view.getFullYear(), view.getMonth(), n);
      const off = dd < today || dd > max || !runsOn(dd);
      const on = dayKey(dd) === dayKey(S.date);
      html += `<button type="button" class="cal__d${on ? ' is-on' : ''}" ${off ? 'disabled' : 'data-cursor="link"'}
        data-d="${dd.getTime()}" aria-pressed="${on}">${n}</button>`;
    }
    calGrid.innerHTML = html;
    if (!reduced) gsap.fromTo(calGrid.children, { opacity: 0, scale: 0.9 },
      { opacity: 1, scale: 1, duration: 0.32, ease: 'brake', stagger: 0.004, overwrite: true });
  }
  const closeCal = () => {
    if (!calOpen) return;
    calOpen = false; cal.classList.remove('is-open');
    calBtn.setAttribute('aria-expanded', 'false');
    gsap.to(calPop, { autoAlpha: 0, y: -6, duration: 0.2, ease: 'coast' });
  };
  const openCal = () => {
    closeAll(); calOpen = true; cal.classList.add('is-open');
    calBtn.setAttribute('aria-expanded', 'true');
    view = new Date(S.date.getFullYear(), S.date.getMonth(), 1);
    paintMonth();
    gsap.fromTo(calPop, { autoAlpha: 0, y: -10, scale: 0.98 },
      { autoAlpha: 1, y: 0, scale: 1, duration: 0.34, ease: 'brake' });
  };
  OPEN.push({ close: closeCal });
  calPop.setAttribute('data-lenis-prevent', '');
  gsap.set(calPop, { autoAlpha: 0, y: -6 });
  calBtn.addEventListener('click', (e) => { e.stopPropagation(); calOpen ? closeCal() : openCal(); });
  cal.querySelectorAll('.cal__nav').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    view = new Date(view.getFullYear(), view.getMonth() + (+b.dataset.cal), 1);
    paintMonth();
  }));
  calGrid.addEventListener('click', (e) => {
    const b = e.target.closest('.cal__d'); if (!b || b.disabled) return;
    S.date = midnight(new Date(+b.dataset.d));
    closeCal(); apply();
  });
  calPop.addEventListener('click', (e) => e.stopPropagation());

  /* ── departures ── */
  const slotRow = document.getElementById('bk-slots');
  slotRow.innerHTML = SLOTS.map((sl, i) =>
    `<button type="button" class="slot" data-slot="${i}" data-cursor="link">
       <b>${sl.t}</b><em>${sl.label}</em><i class="slot__seats"></i></button>`).join('');
  const slotEls = [...slotRow.querySelectorAll('.slot')];
  slotRow.addEventListener('click', (e) => {
    const b = e.target.closest('.slot'); if (!b || b.disabled) return;
    S.slot = +b.dataset.slot; apply();
  });

  /* ── travellers ── */
  const stepper = sec.querySelector('.stepper');
  const stepVal = stepper.querySelector('b');
  stepper.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    const next = Math.max(+stepper.dataset.min, Math.min(+stepper.dataset.max, S.people + (+b.dataset.d)));
    if (next === S.people) {
      if (!reduced) gsap.fromTo(stepper, { x: 0 }, { x: 5, duration: 0.34, ease: 'brake', clearProps: 'x' });
      return;
    }
    S.people = next;
    if (!reduced) gsap.fromTo(stepVal, { y: (+b.dataset.d) * 12, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.4, ease: 'brake' });
    apply();
  }));

  /* ── cabin ── */
  const cabinRow = document.getElementById('bk-cabin');
  const cabinBtns = [...cabinRow.querySelectorAll('[data-cabin]')];
  const ink = cabinRow.querySelector('.seg__ink');
  cabinBtns.forEach((b) => b.addEventListener('click', () => { S.cabin = +b.dataset.cabin; apply(); }));
  const moveInk = (animate = true) => {
    const b = cabinBtns[S.cabin];
    if (reduced || !animate) gsap.set(ink, { x: b.offsetLeft, width: b.offsetWidth });
    else gsap.to(ink, { x: b.offsetLeft, width: b.offsetWidth, duration: 0.55, ease: 'arrive' });
  };

  /* ── derived ── */
  function trip() {
    const dist = Math.abs(STOPS[S.to].km - STOPS[S.from].km);
    const legs = Math.abs(S.to - S.from);
    const hours = dist / 58 + legs * 0.55;
    const nights = Math.max(0, Math.floor(hours / 11));
    const fare = Math.round((dist * 0.86 + 180) * CABINS[S.cabin].mult);
    const total = fare * S.people;
    let arrives = null;
    if (S.slot >= 0) {
      const [hh, mm] = SLOTS[S.slot].t.split(':').map(Number);
      arrives = new Date(S.date.getTime());
      arrives.setHours(hh, mm, 0, 0);
      arrives = new Date(arrives.getTime() + hours * 3600e3);
    }
    return { dist, legs, hours, nights, fare, total, arrives };
  }

  const fDay = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const fShort = { format: (d) => `${d.getDate()} ${MON[d.getMonth()]}` };
  const fFull = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const fTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  const money = (n) => '€ ' + n.toLocaleString('en-US').replace(/,/g, ' ');

  const out = {
    km: document.getElementById('plan-km'), time: document.getElementById('plan-time'),
    arr: document.getElementById('plan-arr'), price: document.getElementById('plan-price'),
    per: document.getElementById('plan-per')
  };
  const rail = {
    el: document.getElementById('rail'),
    from: document.getElementById('rail-from'), to: document.getElementById('rail-to'),
    when: document.getElementById('rail-when'), pax: document.getElementById('rail-pax'),
    price: document.getElementById('rail-price')
  };
  const qsDate = document.getElementById('qs-date');
  let busTween, first = true;

  function apply() {
    if (S.from === S.to) S.to = S.from === STOPS.length - 1 ? S.from - 1 : S.from + 1;
    if (S.slot >= 0 && !seatsLeft(S.date, S.slot, S.cabin)) S.slot = -1;
    const T = trip();
    Object.values(sels).forEach((x) => x.sync());

    cal.querySelector('.cal__val').textContent = fDay.format(S.date);
    cal.querySelector('.cal__sub').textContent = runsOn(S.date) ? 'running' : 'no service';
    if (qsDate) qsDate.textContent = fDay.format(S.date);

    slotEls.forEach((el, i) => {
      const left = seatsLeft(S.date, i, S.cabin);
      el.querySelector('.slot__seats').textContent = left ? `${left} left` : 'full';
      el.classList.toggle('is-full', left === 0);
      el.disabled = left === 0;
      el.classList.toggle('is-on', i === S.slot && left > 0);
    });

    stepVal.textContent = S.people;
    cabinBtns.forEach((b, i) => {
      b.classList.toggle('is-on', i === S.cabin);
      b.setAttribute('aria-checked', String(i === S.cabin));
    });
    moveInk(!first);

    const lo = Math.min(S.from, S.to), hi = Math.max(S.from, S.to);
    const a = STOPS[lo].f * 100, b = STOPS[hi].f * 100;
    if (reduced || first) gsap.set(live, { drawSVG: `${a}% ${b}%` });
    else gsap.to(live, { drawSVG: `${a}% ${b}%`, duration: 0.85, ease: 'arrive' });
    nodeEls.forEach((n, i) => n.classList.toggle('is-on', i >= lo && i <= hi));

    busTween?.kill();
    const back = S.to < S.from;
    const run = { p: STOPS[S.from].f };
    const place = () => {
      const pp = MotionPathPlugin.getPositionOnPath(raw, clamp01(run.p), true);
      busG.setAttribute('transform',
        `translate(${pp.x.toFixed(2)},${pp.y.toFixed(2)}) rotate(${(pp.angle + (back ? 180 : 0)).toFixed(2)}) `
        + `scale(${back ? '-0.62,0.62' : '0.62'}) translate(-20,-19)`);
    };
    place();
    if (!reduced) busTween = gsap.to(run, {
      p: STOPS[S.to].f, duration: 2.2 + T.legs * 0.5, ease: 'none',
      repeat: -1, repeatDelay: 0.6, onUpdate: place
    });

    countTo(out.km, T.dist, { suffix: ' km', duration: reduced || first ? 0 : 0.8 });
    out.time.textContent = T.nights ? `${T.nights} night${T.nights > 1 ? 's' : ''}` : `${Math.round(T.hours)} hours`;
    out.arr.textContent = T.arrives ? `${fTime.format(T.arrives)} · ${fShort.format(T.arrives)}` : '—';
    out.arr.classList.toggle('is-idle', !T.arrives);
    if (reduced || first) out.price.textContent = money(T.total);
    else {
      const o = { v: parseInt(out.price.textContent.replace(/\D/g, ''), 10) || 0 };
      gsap.to(o, { v: T.total, duration: 0.7, ease: 'arrive',
        onUpdate: () => { out.price.textContent = money(Math.round(o.v)); } });
    }
    out.per.textContent = `${money(T.fare)} each · ${CABINS[S.cabin].name.toLowerCase()}`;

    if (rail.el) {
      rail.from.textContent = STOPS[S.from].short;
      rail.to.textContent = STOPS[S.to].short;
      rail.when.textContent = S.slot >= 0 ? `${fShort.format(S.date)}, ${SLOTS[S.slot].t}` : fShort.format(S.date);
      rail.pax.textContent = `${S.people} travelling`;
      rail.price.textContent = money(T.total);
    }

    form.classList.toggle('is-ready', S.slot >= 0);
    first = false;
  }

  /* ── the pass ── */
  const ticket = document.getElementById('bk-ticket');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (S.slot < 0) {
      if (!reduced) gsap.fromTo(slotRow, { x: -7 }, { x: 0, duration: 0.7, ease: 'brake' });
      return;
    }
    const T = trip();
    const ref = (STOPS[S.from].short.slice(0, 2) + STOPS[S.to].short.slice(0, 2)).toUpperCase()
      + '-' + String(Math.floor(hash(dayKey(S.date) + S.slot + S.cabin) * 9000) + 1000);
    document.getElementById('tk-from').textContent = STOPS[S.from].name;
    document.getElementById('tk-to').textContent = STOPS[S.to].name;
    document.getElementById('tk-dep').textContent = `${SLOTS[S.slot].t} · ${fFull.format(S.date)}`;
    document.getElementById('tk-arr').textContent = `${fTime.format(T.arrives)} · ${fFull.format(T.arrives)}`;
    document.getElementById('tk-pax').textContent = `${S.people} ${S.people > 1 ? 'people' : 'person'}`;
    document.getElementById('tk-cabin').textContent = CABINS[S.cabin].name;
    document.getElementById('tk-ref').textContent = ref;
    document.getElementById('tk-total').textContent = money(T.total);
    document.getElementById('tk-bars').innerHTML = [...ref, ...[...ref].reverse()].map((ch, i) =>
      `<i style="width:${1 + (ch.charCodeAt(0) + i) % 4}px;opacity:${0.32 + ((ch.charCodeAt(0) >> 2) % 5) / 7}"></i>`).join('');

    ticket.hidden = false;
    form.setAttribute('aria-hidden', 'true');
    if (reduced) { gsap.set(form, { opacity: 0, visibility: 'hidden' }); return; }
    const pr = ticket.parentElement.getBoundingClientRect();
    if (pr.top < 0 || pr.top > 170) scrollTo(Math.max(0, window.scrollY + pr.top - 110));
    gsap.timeline()
      .to(form, { opacity: 0, y: -12, scale: 0.985, duration: 0.42, ease: 'travel' })
      .set(form, { visibility: 'hidden' })
      .fromTo(ticket, { opacity: 0, y: 30, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.75, ease: 'brake' }, '-=0.2')
      .fromTo('#bk-ticket .ticket__top, #bk-ticket .ticket__od, #bk-ticket .ticket__meta > div',
        { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: 'travel', stagger: 0.06 }, '-=0.42')
      .fromTo('#tk-bars i', { scaleY: 0 },
        { scaleY: 1, duration: 0.45, ease: 'brake', stagger: 0.007, transformOrigin: 'bottom' }, '-=0.3');
  });

  document.getElementById('bk-again').addEventListener('click', () => {
    form.removeAttribute('aria-hidden');
    if (reduced) { gsap.set(form, { opacity: 1, visibility: 'visible' }); ticket.hidden = true; return; }
    gsap.timeline()
      .to(ticket, { opacity: 0, y: 18, duration: 0.34, ease: 'travel' })
      .add(() => { ticket.hidden = true; })
      .set(form, { visibility: 'visible' })
      .to(form, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'arrive' })
      .add(() => moveInk(false));
  });

  /* ── the hero bar hands off ── */
  document.getElementById('quick-search')?.addEventListener('submit', (e) => {
    e.preventDefault();
    scrollTo('#plan', -80);
  });
  document.getElementById('qs-date-btn')?.addEventListener('click', () => {
    scrollTo('#plan', -80);
    gsap.delayedCall(reduced ? 0 : 1, openCal);
  });

  document.addEventListener('click', () => closeAll());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
  window.addEventListener('resize', () => moveInk(false));

  apply();
  requestAnimationFrame(() => moveInk(false));
}
