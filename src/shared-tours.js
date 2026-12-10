const tours = [
  { name: 'Coonoor tea country', route: 'Erode → Coonoor → Erode', price: 1590, stops: 'Morning pickup in Erode · Tea estate visit · Coonoor viewpoint · Evening return' },
  { name: 'Mamallapuram coast', route: 'Chennai → Mamallapuram → Chennai', price: 1290, stops: 'Morning pickup in Chennai · Shore Temple area · Seaside lunch break · Evening return' },
  { name: 'Yercaud day out', route: 'Salem → Yercaud → Salem', price: 1190, stops: 'Morning pickup in Salem · Yercaud Lake · Viewpoint stop · Evening return' },
];
const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const dateLabel = new Intl.DateTimeFormat('en-IN', { dateStyle: 'full', timeZone: 'Asia/Kolkata' });
function upcomingSaturdays(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {year:'numeric', month:'numeric', day:'numeric', timeZone:'Asia/Kolkata'}).formatToParts(now);
  const value = key => Number(parts.find(x => x.type === key).value);
  const day = new Date(Date.UTC(value('year'), value('month') - 1, value('day'), 12));
  const untilSaturday = (6 - day.getUTCDay() + 7) % 7 || 7;
  return [0, 7, 14].map(wait => new Date(+day + (untilSaturday + wait) * 86400000));
}

export function initSharedTours(root) {
  if (!root) return;
  const dates = upcomingSaturdays();
  root.innerHTML = `
    <div class="shell tours__layout">
      <div>
        <p class="kicker kicker--terra">SHARED TOURS / TAMIL NADU</p>
        <h2 id="tours-title">One seat.<br><em>A whole day out.</em></h2>
        <p class="tours__intro">Join a small group on a set date. Choose a route and see the day plan without hiring the whole coach.</p>
        <a class="tours__back" href="#quote">Prefer a private coach? ↗</a>
      </div>
      <form class="tours__card">
        <p class="tours__eyebrow">SAMPLE DEPARTURES</p>
        <label>Tour<select name="tour">${tours.map((tour,i) => `<option value="${i}">${tour.name}</option>`).join('')}</select></label>
        <div class="tours__fields">
          <label>Departure<select name="date">${dates.map((date,i) => `<option value="${i}">${dateLabel.format(date)}</option>`).join('')}</select></label>
          <label>Travellers<select name="party">${[1,2,3,4].map(n => `<option>${n}</option>`).join('')}</select></label>
        </div>
        <div class="tours__itinerary"><strong data-route></strong><p data-stops></p><p data-price></p></div>
        <button class="button button--dark" type="submit">Preview tour plan <span aria-hidden="true">↗</span></button>
        <p class="charter-small">Demo only. Dates and prices are illustrative. No seat is held or booked.</p>
        <p class="tours__result" role="status" aria-atomic="true"></p>
      </form>
    </div>`;
  const form = root.querySelector('form');
  const result = root.querySelector('[role="status"]');
  const chosen = () => tours[Number(form.elements.tour.value)];
  const update = () => {
    const tour = chosen();
    root.querySelector('[data-route]').textContent = tour.route;
    root.querySelector('[data-stops]').textContent = tour.stops;
    root.querySelector('[data-price]').textContent = money.format(tour.price)+' per person · sample round-trip sightseeing price';
    result.textContent = '';
  };
  form.addEventListener('change', update);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const seats = Number(form.elements.party.value);
    const tour = chosen();
    result.textContent = `${dateLabel.format(dates[Number(form.elements.date.value)])} · ${seats} ${seats === 1 ? 'traveller' : 'travellers'} · ${money.format(tour.price)} per person · ${money.format(tour.price * seats)} sample total`;
  });
  update();
}
