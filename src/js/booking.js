/* ══════════════════════════════════════════════════════════════
   BOOKING — the reason the site exists.

   Three steps, all live: pick the route and the day, pick your
   actual places on the deck, then review and hold. Everything
   recalculates as you touch it — the line redraws, the arrival
   clock moves, the fare recounts — and the hero's quick-search
   and the sticky rail are views onto this same state.
   ══════════════════════════════════════════════════════════════ */
import { gsap, MotionPathPlugin, DrawSVGPlugin, reduced, scrollTo } from './core.js';
import { revealChars, revealFade, countTo, clamp01 } from './util.js';
import { coachGlyph } from './coach.js';

const STOPS = [
  { name: 'Kalvari Coast', short: 'Kalvari', km: 0,    note: 'Depot 4',      f: 0.020 },
  { name: 'Sethra Bay',    short: 'Sethra',  km: 118,  note: 'Harbour halt', f: 0.130 },
  { name: 'Amber Basin',   short: 'Amber',   km: 240,  note: 'Basin gate',   f: 0.300 },
  { name: 'Ouled Wells',   short: 'Ouled',   km: 452,  note: 'Water stop',   f: 0.450 },
  { name: 'Serrat Pass',   short: 'Serrat',  km: 610,  note: 'Summit inn',   f: 0.600 },
  { name: 'Pine Halt',     short: 'Pine',    km: 786,  note: 'Request stop', f: 0.720 },
  { name: 'Vell Lakes',    short: 'Vell',    km: 980,  note: 'Lakeside',     f: 0.860 },
  { name: 'Noctis City',   short: 'Noctis',  km: 1240, note: 'Terminus',     f: 0.985 }
];

const CABINS = [
  { name: 'Seat',  mult: 1.00, rows: 9, across: 4, unit: 'seat',
    note: 'A reclining seat with a table, a lamp and the window beside it.' },
  { name: 'Berth', mult: 1.58, rows: 8,  across: 2, unit: 'berth',
    note: 'A lie-flat berth with a reading lamp and its own window.' },
  { name: 'Cabin', mult: 2.40, rows: 6,  across: 2, unit: 'cabin',
    note: 'A private two-berth cabin with a door, a desk and a basin.' }
];

const SLOTS = [
  { t: '06:10', label: 'first light' },
  { t: '11:45', label: 'midday' },
  { t: '17:20', label: 'golden hour' },
  { t: '22:05', label: 'night run' }
];

const EXTRAS = {
  bags:  { label: 'Hold luggage', each: 18 },
  meals: { label: 'Galley meals', each: 34 },
  flex:  { label: 'Flexible fare', pct: 0.12 }
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 1000) / 1000;
}

function runsOn(d) {
  const m = d.getMonth();
  if (m >= 2 && m <= 9) return true;
  return [2, 5, 0].includes(d.getDay());      // Tue, Fri, Sun
}
function seatsFor(date, slotIdx, cabinIdx) {
  const base = [22, 26, 18, 30][slotIdx];
  return Math.max(0, Math.min(base, Math.round(hash(dayKey(date) + slotIdx + cabinIdx) * base)));
}

/* ════════════ a dropdown that feels like a control, not a <select> ════════════
   One implementation, used by the hero bar and by the form. */
function makeSelect({ root, btn, menu, items, valueOf, onPick, renderBtn }) {
  menu.innerHTML = items.map((it, i) =>
    `<button type="button" role="option" data-i="${i}" data-cursor="select">
       <b>${it.name}</b><em>km ${String(it.km).padStart(3, '0')} · ${it.note}</em>
       <svg class="sel__tick" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>
     </button>`).join('');
  const opts = [...menu.querySelectorAll('button')];
  let open = false, focus = 0;

  gsap.set(menu, { autoAlpha: 0, y: -6 });

  const mark = () => {
    const v = valueOf();
    opts.forEach((o, i) => {
      o.classList.toggle('is-on', i === v);
      o.setAttribute('aria-selected', String(i === v));
      o.classList.toggle('is-cursor', i === focus);
    });
  };

  const close = () => {
    if (!open) return;
    open = false; root.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false');
    gsap.to(menu, { autoAlpha: 0, y: -6, duration: 0.22, ease: 'coast' });
  };
  const show = () => {
    if (open) return;
    closeAll(close);
    open = true; focus = valueOf(); root.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    mark();
    gsap.set(menu, { autoAlpha: 1, y: 0 });
    if (!reduced) {
      gsap.fromTo(opts, { y: 16, opacity: 0, scale: 0.985 },
        { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: 'brake', stagger: 0.024, overwrite: true });
    }
    opts[focus]?.scrollIntoView({ block: 'nearest' });
    menu.focus?.({ preventScroll: true });
  };

  btn.addEventListener('click', (e) => { e.stopPropagation(); open ? close() : show(); });
  opts.forEach((o) => o.addEventListener('click', (e) => {
    e.stopPropagation(); onPick(+o.dataset.i); close();
  }));
  menu.addEventListener('click', (e) => e.stopPropagation());

  /* keyboard: the thing most custom dropdowns forget */
  const key = (e) => {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); show(); }
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); close(); btn.focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); focus = Math.min(opts.length - 1, focus + 1); mark(); opts[focus].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focus = Math.max(0, focus - 1); mark(); opts[focus].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter') { e.preventDefault(); onPick(focus); close(); btn.focus(); }
  };
  btn.addEventListener('keydown', key);
  menu.addEventListener('keydown', key);

  const api = { close, sync() { renderBtn(items[valueOf()]); mark(); } };
  OPEN.push(api);
  return api;
}
const OPEN = [];
const closeAll = (except) => OPEN.forEach((s) => s.close !== except && s.close());

/* ════════════════════════════════════════════════════════════ */
export default function initBooking() {
  const sec = document.getElementById('plan');
  const form = document.getElementById('book-form');
  if (!sec || !form) return;

  revealChars(sec.querySelector('.book__intro'));
  revealFade(sec);

  const today = midnight(new Date());
  const S = {
    from: 0, to: 7, date: null, slot: -1,
    adults: 2, children: 0, cabin: 1,
    seats: new Set(), extras: { bags: false, meals: false, flex: false },
    step: 0
  };
  let d = new Date(today);
  for (let i = 0; i < 40 && !runsOn(d); i++) d.setDate(d.getDate() + 1);
  S.date = midnight(d);
  S.slot = SLOTS.findIndex((_, i) => seatsFor(S.date, i, S.cabin) > 0);

  const need = () => S.adults + S.children;

  /* ═════ the line ═════ */
  const base = document.getElementById('plan-base');
  const live = document.getElementById('plan-live');
  const nodesG = document.getElementById('plan-nodes');
  const busG = document.getElementById('plan-bus');
  const raw = MotionPathPlugin.getRawPath(base);
  MotionPathPlugin.cacheRawPathMeasurements(raw);
  busG.innerHTML = `<g class="plan-bus__in">${coachGlyph()}</g>`;
  nodesG.innerHTML = STOPS.map((s, i) => {
    const pp = MotionPathPlugin.getPositionOnPath(raw, s.f);
    const flip = i % 2 ? 1 : -1;
    return `<g data-n="${i}"><circle cx="${pp.x.toFixed(1)}" cy="${pp.y.toFixed(1)}" r="5.4"/>`
      + `<text x="${pp.x.toFixed(1)}" y="${(pp.y + (flip < 0 ? -14 : 20)).toFixed(1)}">${s.short}</text></g>`;
  }).join('');
  const nodeEls = [...nodesG.querySelectorAll('[data-n]')];

  /* ═════ selects — form and hero share the component ═════ */
  const sels = {};
  const mkStopSelect = (root, which, kind) => {
    const btn = root.querySelector(kind === 'qs' ? '.qs__btn' : '.sel__btn');
    const menu = root.querySelector(kind === 'qs' ? '.qs__menu' : '.sel__menu');
    return makeSelect({
      root, btn, menu, items: STOPS,
      valueOf: () => S[which],
      onPick: (i) => {
        const other = which === 'from' ? 'to' : 'from';
        if (i === S[other]) S[other] = i === STOPS.length - 1 ? i - 1 : i + 1;
        S[which] = i; apply();
      },
      renderBtn: (stop) => {
        if (kind === 'qs') { btn.querySelector('.qs__v').textContent = stop.name; return; }
        btn.querySelector('.sel__val').textContent = stop.name;
        btn.querySelector('.sel__sub').textContent = `km ${String(stop.km).padStart(3, '0')} · ${stop.note}`;
      }
    });
  };
  ['from', 'to'].forEach((w) => {
    sels[w] = mkStopSelect(sec.querySelector(`[data-sel="${w}"]`), w, 'form');
    const q = document.querySelector(`.qs__f[data-qs="${w}"]`);
    if (q) sels[`qs-${w}`] = mkStopSelect(q, w, 'qs');
  });

  document.getElementById('bk-swap').addEventListener('click', (e) => {
    const t = S.from; S.from = S.to; S.to = t;
    if (!reduced) gsap.fromTo(e.currentTarget, { rotate: 0 }, { rotate: 180, duration: 0.7, ease: 'brake' });
    apply();
  });

  /* ═════ calendar ═════ */
  const cal = document.getElementById('bk-cal');
  const calBtn = cal.querySelector('.cal__btn');
  const calPop = cal.querySelector('.cal__pop');
  const calGrid = cal.querySelector('.cal__grid');
  const calMonth = cal.querySelector('.cal__month');
  let view = new Date(S.date.getFullYear(), S.date.getMonth(), 1);
  let calOpen = false;

  function paintMonth() {
    calMonth.textContent = `${MONTHS[view.getMonth()]} ${view.getFullYear()}`;
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const lead = (first.getDay() + 6) % 7;
    const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    const max = new Date(today.getFullYear() + 1, today.getMonth(), today.getDate());
    let html = '';
    for (let i = 0; i < lead; i++) html += `<span class="cal__pad"></span>`;
    for (let n = 1; n <= days; n++) {
      const dd = new Date(view.getFullYear(), view.getMonth(), n);
      const past = dd < today || dd > max;
      const off = !runsOn(dd);
      const on = dayKey(dd) === dayKey(S.date);
      html += `<button type="button" class="cal__d${on ? ' is-on' : ''}${off ? ' is-off' : ''}"
        ${past || off ? 'disabled' : 'data-cursor="date"'} data-d="${dd.getTime()}" aria-pressed="${on}">${n}</button>`;
    }
    calGrid.innerHTML = html;
    if (!reduced) gsap.fromTo(calGrid.children, { opacity: 0, y: 5, scale: 0.94 },
      { opacity: 1, y: 0, scale: 1, duration: 0.34, ease: 'brake', stagger: 0.005, overwrite: true });
  }

  const closeCal = () => {
    if (!calOpen) return;
    calOpen = false; cal.classList.remove('is-open');
    calBtn.setAttribute('aria-expanded', 'false');
    gsap.to(calPop, { autoAlpha: 0, y: -6, duration: 0.22, ease: 'coast' });
  };
  const openCal = () => {
    closeAll(); calOpen = true; cal.classList.add('is-open');
    calBtn.setAttribute('aria-expanded', 'true');
    view = new Date(S.date.getFullYear(), S.date.getMonth(), 1);
    paintMonth();
    gsap.fromTo(calPop, { autoAlpha: 0, y: -10, scale: 0.985 },
      { autoAlpha: 1, y: 0, scale: 1, duration: 0.36, ease: 'brake' });
  };
  OPEN.push({ close: closeCal });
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
    S.seats.clear();
    closeCal(); apply();
  });
  calPop.addEventListener('click', (e) => e.stopPropagation());

  /* ═════ nearby dates — the cheapest day is rarely the one you picked ═════ */
  const nearby = document.getElementById('bk-nearby');
  function paintNearby() {
    const opts = [];
    for (let off = -3; off <= 4 && opts.length < 3; off++) {
      if (off === 0) continue;
      const dd = new Date(S.date.getTime() + off * 864e5);
      if (dd < today || !runsOn(dd)) continue;
      opts.push(dd);
    }
    const base = fareFor(S.date);
    nearby.innerHTML = opts.map((dd) => {
      const f = fareFor(dd);
      const delta = f - base;
      return `<button type="button" data-d="${dd.getTime()}" class="${delta < 0 ? 'is-cheap' : ''}" data-cursor="date">`
        + `<b>${fmtShort.format(dd)}</b>`
        + `<em>${delta === 0 ? 'same fare' : (delta < 0 ? '−' : '+') + '€' + Math.abs(delta)}</em></button>`;
    }).join('') || '<button type="button" disabled><b>—</b><em>no nearby service</em></button>';
  }
  /* fares drift a little day to day, deterministically */
  function fareFor(dd) {
    const T = trip();
    return Math.round(T.fare * (0.9 + hash(dayKey(dd) + 'f') * 0.24));
  }
  nearby.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-d]'); if (!b) return;
    S.date = midnight(new Date(+b.dataset.d));
    S.seats.clear(); apply();
  });

  /* ═════ slots ═════ */
  const slotRow = document.getElementById('bk-slots');
  slotRow.innerHTML = SLOTS.map((s, i) =>
    `<button type="button" class="slot" data-slot="${i}" data-cursor="link">
       <b>${s.t}</b><em>${s.label}</em><i class="slot__seats"></i></button>`).join('');
  const slotEls = [...slotRow.querySelectorAll('.slot')];
  slotRow.addEventListener('click', (e) => {
    const b = e.target.closest('.slot'); if (!b || b.disabled) return;
    S.slot = +b.dataset.slot; S.seats.clear(); apply();
  });

  /* ═════ steppers ═════ */
  sec.querySelectorAll('.stepper').forEach((st) => {
    const key = st.dataset.step;
    const min = +st.dataset.min, max = +st.dataset.max;
    const val = st.querySelector('b');
    st.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      const next = Math.max(min, Math.min(max, S[key] + (+b.dataset.d)));
      if (next === S[key]) {
        if (!reduced) gsap.fromTo(st, { x: 0 }, { x: 5, duration: 0.34, ease: 'brake', clearProps: 'x' });
        return;
      }
      S[key] = next;
      while (S.seats.size > need()) S.seats.delete([...S.seats][S.seats.size - 1]);
      if (!reduced) gsap.fromTo(val, { y: (+b.dataset.d) * 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, ease: 'brake' });
      apply();
    }));
    st.__val = val;
  });

  /* ═════ cabin ═════ */
  const cabinRow = document.getElementById('bk-cabin');
  const cabinBtns = [...cabinRow.querySelectorAll('[data-cabin]')];
  const ink = cabinRow.querySelector('.seg__ink');
  const cabinNote = document.getElementById('bk-cabin-note');
  cabinBtns.forEach((b) => b.addEventListener('click', () => {
    S.cabin = +b.dataset.cabin; S.seats.clear(); apply(); paintDeck();
  }));
  function moveInk(animate = true) {
    const b = cabinBtns[S.cabin];
    if (reduced || !animate) gsap.set(ink, { x: b.offsetLeft, width: b.offsetWidth });
    else gsap.to(ink, { x: b.offsetLeft, width: b.offsetWidth, duration: 0.55, ease: 'arrive' });
  }

  /* ═════ the deck ═════ */
  const grid = document.getElementById('bk-grid');
  const seatNeed = document.getElementById('seat-need');
  const seatHint = document.getElementById('seat-hint');

  const seatId = (row, col) => `${row + 1}${'ABCD'[col]}`;
  const isTaken = (id) =>
    hash(dayKey(S.date) + S.slot + S.cabin + id) < 0.34;

  function paintDeck() {
    const C = CABINS[S.cabin];
    grid.style.setProperty('--across', String(C.across));
    let html = '';
    for (let rIdx = 0; rIdx < C.rows; rIdx++) {
      html += `<span class="deck__no">${rIdx + 1}</span>`;
      for (let c = 0; c < C.across; c++) {
        if (C.across === 4 && c === 2) html += `<span class="deck__aisle"></span>`;
        const id = seatId(rIdx, c);
        const taken = isTaken(id);
        const win = c === 0 || c === C.across - 1;
        html += `<button type="button" class="seat${taken ? ' is-taken' : ''}${win ? ' is-window' : ''}"
          data-seat="${id}" ${taken ? 'disabled aria-disabled="true"' : 'data-cursor="link"'}
          aria-pressed="false" aria-label="${C.unit} ${id}${win ? ', window' : ''}${taken ? ', taken' : ''}">
          <span>${id}</span></button>`;
      }
    }
    grid.innerHTML = html;
    if (!reduced) gsap.fromTo(grid.querySelectorAll('.seat'),
      { opacity: 0, scale: 0.8, y: 6 },
      { opacity: 1, scale: 1, y: 0, duration: 0.42, ease: 'brake', stagger: { each: 0.008, from: 'start' }, overwrite: true });
    syncSeats();
  }

  function syncSeats() {
    const C = CABINS[S.cabin];
    seatNeed.textContent = String(need());
    grid.querySelectorAll('.seat').forEach((b) => {
      const on = S.seats.has(b.dataset.seat);
      b.classList.toggle('is-pick', on);
      b.setAttribute('aria-pressed', String(on));
    });
    const left = need() - S.seats.size;
    seatHint.textContent = left > 0
      ? `Pick ${left} more ${C.unit}${left > 1 ? 's' : ''}. Window places are on the outside of each row.`
      : `${[...S.seats].sort().join(' · ')} — that's everyone.`;
    seatHint.classList.toggle('is-done', left === 0);
  }

  grid.addEventListener('click', (e) => {
    const b = e.target.closest('.seat');
    if (!b || b.disabled) return;
    const id = b.dataset.seat;
    if (S.seats.has(id)) S.seats.delete(id);
    else {
      if (S.seats.size >= need()) {
        if (!reduced) gsap.fromTo(seatHint, { x: -6 }, { x: 0, duration: 0.6, ease: 'brake' });
        return;
      }
      S.seats.add(id);
      if (!reduced) gsap.fromTo(b, { scale: 0.72 }, { scale: 1, duration: 0.6, ease: 'brake' });
    }
    syncSeats(); apply();
  });

  /* ═════ extras ═════ */
  sec.querySelectorAll('[data-extra]').forEach((cb) => cb.addEventListener('change', () => {
    S.extras[cb.dataset.extra] = cb.checked;
    if (!reduced) gsap.fromTo(cb.closest('.xtra'), { scale: 0.985 }, { scale: 1, duration: 0.5, ease: 'brake' });
    apply();
  }));

  /* ═════ steps ═════ */
  const panes = [...sec.querySelectorAll('.pane')];
  const stepsEl = document.getElementById('bk-steps');
  const stepLis = [...stepsEl.querySelectorAll('li')];
  const stepsInk = stepsEl.querySelector('.steps__ink');
  const panesWrap = document.getElementById('bk-panes');
  const goBtn = document.getElementById('bk-go');
  const backBtn = document.getElementById('bk-back');
  const goLabels = goBtn.querySelectorAll('.btn__label em');
  const LABELS = ['Choose places', 'Review the fare', 'Hold these places'];

  function moveStepInk(animate = true) {
    const li = stepLis[S.step];
    if (reduced || !animate) gsap.set(stepsInk, { x: li.offsetLeft, width: li.offsetWidth });
    else gsap.to(stepsInk, { x: li.offsetLeft, width: li.offsetWidth, duration: 0.6, ease: 'arrive' });
  }

  function goStep(n, dir = 1) {
    n = Math.max(0, Math.min(2, n));
    if (n === S.step) return;
    const from = panes[S.step], to = panes[n];
    S.step = n;
    stepLis.forEach((li, i) => li.classList.toggle('is-on', i === n));
    stepLis.forEach((li, i) => li.classList.toggle('is-done', i < n));
    moveStepInk();
    if (n === 1) paintDeck();
    if (n === 2) paintReview();

    backBtn.style.visibility = n === 0 ? 'hidden' : 'visible';
    goLabels.forEach((em) => { em.textContent = LABELS[n]; });

    if (reduced) {
      panes.forEach((pn, i) => pn.classList.toggle('is-on', i === n));
      apply(); return;
    }
    /* the pane box grows or shrinks into the new height rather than jumping */
    const h0 = panesWrap.offsetHeight;
    to.classList.add('is-on');
    from.classList.remove('is-on');
    const h1 = panesWrap.offsetHeight;
    gsap.fromTo(panesWrap, { height: h0 }, {
      height: h1, duration: 0.55, ease: 'arrive',
      onComplete: () => { panesWrap.style.height = ''; }
    });
    gsap.fromTo(to, { opacity: 0, x: dir * 26 }, { opacity: 1, x: 0, duration: 0.55, ease: 'arrive' });
    apply();
  }

  stepLis.forEach((li, i) => li.querySelector('button').addEventListener('click', () => {
    if (i > S.step && !canAdvance()) return;
    goStep(i, i > S.step ? 1 : -1);
  }));
  backBtn.addEventListener('click', () => goStep(S.step - 1, -1));

  const canAdvance = () => {
    if (S.step === 0) return S.slot >= 0;
    if (S.step === 1) return S.seats.size === need();
    return true;
  };

  /* ═════ derived ═════ */
  function trip() {
    const a = STOPS[S.from], b = STOPS[S.to];
    const dist = Math.abs(b.km - a.km);
    const legs = Math.abs(S.to - S.from);
    const hours = dist / 58 + legs * 0.55;
    const nights = Math.max(0, Math.floor(hours / 11));
    const fare = Math.round((dist * 0.86 + 180) * CABINS[S.cabin].mult);
    let total = Math.round(fare * S.adults + fare * 0.62 * S.children);
    const heads = need();
    if (S.extras.bags) total += EXTRAS.bags.each * heads;
    if (S.extras.meals) total += EXTRAS.meals.each * heads * Math.max(1, nights);
    if (S.extras.flex) total = Math.round(total * (1 + EXTRAS.flex.pct));
    let arrives = null;
    if (S.slot >= 0) {
      const [hh, mm] = SLOTS[S.slot].t.split(':').map(Number);
      arrives = new Date(S.date.getTime());
      arrives.setHours(hh, mm, 0, 0);
      arrives = new Date(arrives.getTime() + hours * 3600e3);
    }
    return { a, b, dist, legs, hours, nights, fare, total, arrives, heads };
  }

  const fmtDay = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const fmtShort = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
  const fmtFull = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  const money = (n) => '€ ' + n.toLocaleString('en-US').replace(/,/g, ' ');

  const out = {
    km: document.getElementById('plan-km'), time: document.getElementById('plan-time'),
    arr: document.getElementById('plan-arr'), price: document.getElementById('plan-price'),
    per: document.getElementById('plan-per'), legs: document.getElementById('plan-legs'),
    ref: document.getElementById('bk-ref')
  };
  const rail = {
    el: document.getElementById('rail'),
    from: document.getElementById('rail-from'), to: document.getElementById('rail-to'),
    when: document.getElementById('rail-when'), pax: document.getElementById('rail-pax'),
    price: document.getElementById('rail-price')
  };
  const qsDate = document.getElementById('qs-date');

  function paintReview() {
    const T = trip();
    const rows = [
      ['Route', `${STOPS[S.from].name} → ${STOPS[S.to].name}`],
      ['Departs', S.slot >= 0 ? `${SLOTS[S.slot].t} · ${fmtFull.format(S.date)}` : '—'],
      ['Arrives', T.arrives ? `${fmtTime.format(T.arrives)} · ${fmtFull.format(T.arrives)}` : '—'],
      ['On board', `${T.nights ? `${T.nights} night${T.nights > 1 ? 's' : ''}` : `${Math.round(T.hours)} hours`} · ${T.dist} km`],
      ['Travelling', `${S.adults} adult${S.adults > 1 ? 's' : ''}${S.children ? `, ${S.children} child${S.children > 1 ? 'ren' : ''}` : ''}`],
      [CABINS[S.cabin].name, [...S.seats].sort().join(' · ') || 'not chosen'],
      ['Fare each', money(T.fare)]
    ];
    document.getElementById('bk-review').innerHTML = rows.map(([k, v]) =>
      `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    if (!reduced) gsap.fromTo('#bk-review > div', { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.45, ease: 'travel', stagger: 0.05, overwrite: true });
  }

  let busTween, first = true;

  function apply() {
    if (S.from === S.to) S.to = S.from === STOPS.length - 1 ? S.from - 1 : S.from + 1;
    const T = trip();

    Object.values(sels).forEach((s) => s.sync());

    cal.querySelector('.cal__val').textContent = fmtDay.format(S.date);
    cal.querySelector('.cal__sub').textContent = runsOn(S.date) ? 'departures running' : 'no service';
    if (qsDate) qsDate.textContent = fmtDay.format(S.date);
    paintNearby();

    slotEls.forEach((el, i) => {
      const left = seatsFor(S.date, i, S.cabin);
      el.querySelector('.slot__seats').textContent = left ? `${left} left` : 'full';
      el.classList.toggle('is-full', left === 0);
      el.disabled = left === 0;
      el.classList.toggle('is-on', i === S.slot && left > 0);
      if (i === S.slot && left === 0) S.slot = -1;
    });

    sec.querySelectorAll('.stepper').forEach((st) => { st.__val.textContent = S[st.dataset.step]; });

    cabinBtns.forEach((b, i) => {
      b.classList.toggle('is-on', i === S.cabin);
      b.setAttribute('aria-checked', String(i === S.cabin));
    });
    cabinNote.textContent = CABINS[S.cabin].note;
    moveInk(!first);

    const lo = Math.min(S.from, S.to), hi = Math.max(S.from, S.to);
    const p0 = STOPS[lo].f * 100, p1 = STOPS[hi].f * 100;
    if (reduced || first) gsap.set(live, { drawSVG: `${p0}% ${p1}%` });
    else gsap.to(live, { drawSVG: `${p0}% ${p1}%`, duration: 0.85, ease: 'arrive' });
    nodeEls.forEach((n, i) => n.classList.toggle('is-on', i >= lo && i <= hi));

    busTween?.kill();
    const back = S.to < S.from;
    const run = { p: STOPS[S.from].f };
    const place = () => {
      const pp = MotionPathPlugin.getPositionOnPath(raw, clamp01(run.p), true);
      busG.setAttribute('transform',
        `translate(${pp.x.toFixed(2)},${pp.y.toFixed(2)}) rotate(${(pp.angle + (back ? 180 : 0)).toFixed(2)}) `
        + `scale(${back ? '-0.7,0.7' : '0.7'}) translate(-20,-19)`);
    };
    place();
    if (!reduced) busTween = gsap.to(run, {
      p: STOPS[S.to].f, duration: 2.2 + T.legs * 0.5, ease: 'none',
      repeat: -1, repeatDelay: 0.55, onUpdate: place
    });

    out.legs.textContent = `${T.legs + 1} stops · ${back ? 'southbound' : 'northbound'}`;
    countTo(out.km, T.dist, { suffix: ' km', duration: reduced || first ? 0 : 0.8 });
    out.time.textContent = T.nights ? `${T.nights} night${T.nights > 1 ? 's' : ''}` : `${Math.round(T.hours)} hours`;
    out.arr.textContent = T.arrives ? `${fmtTime.format(T.arrives)} · ${fmtShort.format(T.arrives)}` : '—';
    out.arr.classList.toggle('is-idle', !T.arrives);
    if (reduced || first) out.price.textContent = money(T.total);
    else {
      const o = { v: parseInt(out.price.textContent.replace(/\D/g, ''), 10) || 0 };
      gsap.to(o, { v: T.total, duration: 0.7, ease: 'arrive',
        onUpdate: () => { out.price.textContent = money(Math.round(o.v)); } });
    }
    out.per.textContent = `${money(T.fare)} × ${S.adults} adult${S.adults > 1 ? 's' : ''}`
      + (S.children ? ` + ${S.children} child${S.children > 1 ? 'ren' : ''}` : '')
      + (S.seats.size ? ` · ${[...S.seats].sort().join(' ')}` : '');

    if (rail.el) {
      rail.from.textContent = STOPS[S.from].short;
      rail.to.textContent = STOPS[S.to].short;
      rail.when.textContent = S.slot >= 0 ? `${fmtShort.format(S.date)}, ${SLOTS[S.slot].t}` : fmtShort.format(S.date);
      rail.pax.textContent = `${T.heads} travelling`;
      rail.price.textContent = money(T.total);
    }

    if (S.step === 1) syncSeats();
    if (S.step === 2) paintReview();

    form.classList.toggle('is-ready', canAdvance());
    goBtn.setAttribute('aria-disabled', String(!canAdvance()));
    first = false;
  }

  /* ═════ the boarding pass ═════ */
  const ticket = document.getElementById('bk-ticket');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!canAdvance()) {
      const target = S.step === 0 ? slotRow : document.getElementById('bk-deck');
      target.classList.add('is-asking');
      if (!reduced) gsap.fromTo(target, { x: -7 }, { x: 0, duration: 0.7, ease: 'brake' });
      setTimeout(() => target.classList.remove('is-asking'), 1200);
      return;
    }
    if (S.step < 2) { goStep(S.step + 1, 1); return; }

    const T = trip();
    const ref = (STOPS[S.from].short.slice(0, 2) + STOPS[S.to].short.slice(0, 2)).toUpperCase()
      + '-' + String(Math.floor(hash(dayKey(S.date) + S.slot + S.cabin + S.adults) * 9000) + 1000);

    document.getElementById('tk-from').textContent = STOPS[S.from].name;
    document.getElementById('tk-to').textContent = STOPS[S.to].name;
    document.getElementById('tk-dep').textContent = `${SLOTS[S.slot].t} · ${fmtFull.format(S.date)}`;
    document.getElementById('tk-arr').textContent = `${fmtTime.format(T.arrives)} · ${fmtFull.format(T.arrives)}`;
    document.getElementById('tk-pax').textContent =
      `${S.adults} adult${S.adults > 1 ? 's' : ''}${S.children ? `, ${S.children} child${S.children > 1 ? 'ren' : ''}` : ''}`;
    document.getElementById('tk-cabin').textContent =
      `${CABINS[S.cabin].name} · ${[...S.seats].sort().join(' ')}`;
    document.getElementById('tk-ref').textContent = ref;
    document.getElementById('tk-total').textContent = money(T.total);
    out.ref.textContent = ref;

    document.getElementById('tk-bars').innerHTML = [...ref].map((ch, i) =>
      `<i style="width:${1 + (ch.charCodeAt(0) + i) % 4}px;opacity:${0.35 + ((ch.charCodeAt(0) >> 2) % 5) / 7}"></i>`
    ).join('') + [...ref].reverse().map((ch) =>
      `<i style="width:${1 + ch.charCodeAt(0) % 3}px;opacity:${0.3 + (ch.charCodeAt(0) % 6) / 8}"></i>`).join('');

    ticket.hidden = false;
    form.setAttribute('aria-hidden', 'true');
    if (reduced) { gsap.set(form, { opacity: 0, visibility: 'hidden' }); return; }
    const pr = ticket.parentElement.getBoundingClientRect();
    if (pr.top < 0 || pr.top > 170) scrollTo(Math.max(0, window.scrollY + pr.top - 118));
    gsap.timeline()
      .to(form, { opacity: 0, y: -10, duration: 0.42, ease: 'travel' })
      .set(form, { visibility: 'hidden' })
      .fromTo(ticket, { opacity: 0, y: 34, rotate: -1.4 },
        { opacity: 1, y: 0, rotate: 0, duration: 0.8, ease: 'arrive' }, '-=0.24')
      .fromTo('#bk-ticket .ticket__top, #bk-ticket .ticket__od, #bk-ticket .ticket__meta > div',
        { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: 'travel', stagger: 0.07 }, '-=0.45')
      .fromTo('#tk-bars i', { scaleY: 0 },
        { scaleY: 1, duration: 0.5, ease: 'brake', stagger: 0.008, transformOrigin: 'bottom' }, '-=0.35');
  });

  document.getElementById('bk-again').addEventListener('click', () => {
    form.removeAttribute('aria-hidden');
    if (reduced) { gsap.set(form, { opacity: 1, visibility: 'visible' }); ticket.hidden = true; return; }
    gsap.timeline()
      .to(ticket, { opacity: 0, y: 22, duration: 0.36, ease: 'travel' })
      .add(() => { ticket.hidden = true; })
      .set(form, { visibility: 'visible' })
      .to(form, { opacity: 1, y: 0, duration: 0.6, ease: 'arrive' })
      .add(() => { moveInk(false); moveStepInk(false); });
  });

  /* ═════ the hero's quick search hands off to the form ═════ */
  const qs = document.getElementById('quick-search');
  qs?.addEventListener('submit', (e) => {
    e.preventDefault();
    scrollTo('#plan', -90);
    if (reduced) return;
    gsap.delayedCall(0.9, () => gsap.fromTo(form,
      { boxShadow: '0 0 0 0 rgba(56,191,162,.55)' },
      { boxShadow: '0 0 0 14px rgba(56,191,162,0)', duration: 1.1, ease: 'coast', clearProps: 'boxShadow' }));
  });
  document.getElementById('qs-date-btn')?.addEventListener('click', () => {
    scrollTo('#plan', -90);
    gsap.delayedCall(reduced ? 0 : 1.0, () => { openCal(); });
  });

  /* ═════ dismissals ═════ */
  document.addEventListener('click', () => closeAll());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
  window.addEventListener('resize', () => { moveInk(false); moveStepInk(false); });

  apply();
  paintDeck();
  requestAnimationFrame(() => { moveInk(false); moveStepInk(false); backBtn.style.visibility = 'hidden'; });
  return { rail: rail.el };
}
