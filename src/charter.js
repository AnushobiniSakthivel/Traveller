import mountDates, { plusDays } from './trip-calendar.js';

export const LOCATIONS = [
  'Erode', 'Coimbatore', 'Chennai', 'Salem', 'Madurai', 'Coonoor',
  'Ooty', 'Yercaud', 'Valparai', 'Kodaikanal', 'Mamallapuram',
];

export const VEHICLES = [
  { id: 'traveller-12', name: '12-seat Traveller', capacity: 12, rate: 25, driver: 600 },
  { id: 'traveller-17', name: '17-seat Traveller', capacity: 17, rate: 28, driver: 700 },
  { id: 'mini-coach-26', name: '26-seat Mini Coach', capacity: 26, rate: 37, driver: 900 },
];

const MIN_KM_PER_DAY = 300;
const DAY = 86400000;
const inr = Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

function localISO(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function dateStamp(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const stamp = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === value ? stamp : NaN;
}

export function charterEstimate({ pickup, destination, trip, departure, returning, guests, vehicle, distance = null }, today = localISO()) {
  if (!LOCATIONS.includes(pickup) || !LOCATIONS.includes(destination)) {
    return { field: 'pickup', error: 'Choose a pickup and destination from the list.' };
  }
  if (pickup === destination) return { field: 'destination', error: 'Choose a destination different from your pickup.' };
  if (trip !== 'one-way' && trip !== 'return') return { field: 'trip', error: 'Choose a trip type.' };
  const start = dateStamp(departure);
  if (!Number.isFinite(start) || start < dateStamp(today)) {
    return { field: 'departure', error: 'Choose today or a future departure date.' };
  }
  const end = trip === 'return' ? dateStamp(returning) : start;
  const days = (end - start) / DAY + 1;
  if (!Number.isFinite(days) || days < 1) {
    return { field: 'returning', error: 'Return date can’t be before departure.' };
  }
  if (days > 30) return { field: 'returning', error: 'This demo estimates trips of up to 30 days.' };
  if (!Number.isInteger(guests) || guests < 1 || guests > 26) {
    return { field: 'guests', error: 'Enter between 1 and 26 guests.' };
  }
  const coach = VEHICLES.find(item => item.id === vehicle);
  if (!coach) return { field: 'vehicle', error: 'Choose a vehicle.' };
  if (coach.capacity < guests) {
    return { field: 'vehicle', error: `The ${coach.name} seats at most ${coach.capacity} guests. Choose a larger vehicle.` };
  }
  if (distance !== null && (!Number.isInteger(distance) || distance < 1 || distance > 30000)) {
    return { field: 'distance', error: 'Enter a whole number between 1 and 30,000 km, or leave this blank.' };
  }
  const billedKm = Math.max(distance ?? 0, days * MIN_KM_PER_DAY);
  return { days, guests, vehicle: coach.name, billedKm, distance, rate: coach.rate, driver: coach.driver, total: billedKm * coach.rate + days * coach.driver };
}

export default function initCharter(target = document.getElementById('quote')) {
  if (!target || target.dataset.charterReady) return;
  target.dataset.charterReady = 'true';
  const options = LOCATIONS.map(place => `<option value="${place}">${place}</option>`).join('');
  const vehicles = VEHICLES.map(v => `<option value="${v.id}">${v.name}</option>`).join('');
  target.setAttribute('aria-labelledby', 'charter-title');
  target.innerHTML = `
    <div class="charter-shell">
      <div class="charter-intro">
        <p class="charter-kicker">09 / Private hire</p>
        <h2 id="charter-title">One vehicle.<br><em>All yours.</em></h2>
        <p>Plan a family holiday, a friends’ getaway or a college industrial visit. Choose the entire vehicle, not individual tickets.</p>
        <div class="fare-examples" aria-label="Sample charter prices in Indian rupees">
          <p><strong>Family day trip</strong><br>12-seat AC Traveller · <b>₹8,100</b> whole vehicle</p>
          <p><strong>Group day trip</strong><br>17-seat AC Traveller · <b>₹9,100</b> whole vehicle</p>
          <p><strong>College IV, small batch</strong><br>26-seat AC mini coach · <b>₹12,000</b> whole vehicle</p>
          <p><strong>College IV, larger batch</strong><br>40–45-seat AC coach · <b>₹18,300</b> for 1 day or <b>₹36,600</b> for 2 days. Example only; not selectable in the demo fleet.</p>
        </div>
      </div>
      <form class="charter-form" novalidate aria-describedby="charter-terms">
        <fieldset class="charter-trip">
          <legend>Trip type</legend>
          <div class="charter-trip-options">
            <label><input type="radio" name="trip" value="one-way" checked><span>One-way</span></label>
            <label><input type="radio" name="trip" value="return"><span>Return</span></label>
          </div>
        </fieldset>
        <div class="charter-fields">
          <label>Pickup city
            <select name="pickup" required>${options}</select>
          </label>
          <label>Destination
            <select name="destination" required>${options}</select>
          </label>
          <label>Departure date
            <input type="date" name="departure" required>
          </label>
          <label class="charter-return" hidden>Return date
            <input type="date" name="returning" disabled>
          </label>
          <label>Guests
            <input type="number" name="guests" min="1" max="26" step="1" inputmode="numeric" value="6" required>
          </label>
          <label>Vehicle
            <select name="vehicle" required>${vehicles}</select>
          </label>
          <label>Total vehicle km <span class="charter-small">Optional · including garage return</span>
            <input name="distance" type="number" min="1" max="30000" step="1" inputmode="numeric" placeholder="Uses 300 km/day if blank">
          </label>
        </div>
        <p class="charter-small">Travelling solo? <a href="#tours">Explore shared tours ↗</a></p>
        <p id="charter-terms" class="charter-small">Sample INR pricing for this demo. The estimate uses total vehicle kilometres and a daily driver allowance. No live prices, availability checks or bookings.</p>
        <button type="submit" class="charter-submit">See demo estimate <span aria-hidden="true">↗</span></button>
        <p class="charter-error" id="charter-error" role="alert" hidden></p>
        <output class="charter-result" aria-live="polite" aria-atomic="true" hidden>
          <span>Whole-vehicle fare estimate</span>
          <strong></strong>
          <small></small>
        </output>
      </form>
    </div>
  `;
  const form = target.querySelector('form');
  const field = name => form.elements.namedItem(name);
  let picker;
  const status = target.querySelector('.charter-error');
  const result = target.querySelector('.charter-result');
  const today = localISO();
  field('departure').min = today;
  field('departure').value = today;
  field('returning').min = today;
  field('destination').value = 'Ooty';

  function hideMessages() {
    status.hidden = true;
    result.hidden = true;
    form.querySelectorAll('[aria-invalid]').forEach(x => {
      x.removeAttribute('aria-invalid');
      x.removeAttribute('aria-describedby');
    });
  }

  function updateDates() {
    const returning = field('trip').value === 'return';
    target.querySelector('.charter-return').hidden = !returning;
    field('returning').disabled = !returning;
    field('returning').required = returning;
    const start = field('departure').value || today;
    const date = field('returning');
    date.min = start < today ? today : start;
    date.max = plusDays(date.min,29);
    if (returning && (!date.value || date.value < date.min || date.value > date.max)) date.value = date.min;
    picker?.sync();
  }

  picker=mountDates(target);
  updateDates();
  form.addEventListener('input', () => { hideMessages(); picker?.sync(); });
  form.addEventListener('change', () => {
    hideMessages();
    updateDates();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    hideMessages();
    const { pickup, destination, trip, departure, returning, vehicle, guests, distance } = Object.fromEntries(new FormData(form));
    const info = charterEstimate({ pickup, destination, trip, departure, returning, vehicle, guests: Number(guests), distance: distance === '' ? null : Number(distance) });
    if (info.error) {
      const control = picker?.control(info.field) || field(info.field);
      status.textContent = info.error;
      status.hidden = false;
      if (control instanceof HTMLElement) {
        control.setAttribute('aria-invalid', 'true');
        control.setAttribute('aria-describedby', status.id);
        control.focus();
      }
      return;
    }
    result.querySelector('strong').textContent = `${info.distance===null?'From ':''}${inr.format(info.total)}`;
    result.querySelector('small').textContent = `${pickup} → ${destination}${trip === 'return' ? ' → ' + pickup : ''} · ${info.vehicle} · ${info.guests} guest${info.guests === 1 ? '' : 's'} · ${info.days} day${info.days === 1 ? '' : 's'}. ${info.billedKm.toLocaleString('en-IN')} billable km × ${inr.format(info.rate)}/km + ${inr.format(info.days * info.driver)} driver allowance. No booking created.`;
    result.hidden = false;
  });

  document.addEventListener('traveller:route', event => {
    const { pickup, destination, vehicle } = event.detail ?? {};
    if (LOCATIONS.includes(pickup)) field('pickup').value = pickup;
    if (LOCATIONS.includes(destination)) field('destination').value = destination;
    if (VEHICLES.some(item => item.id === vehicle)) field('vehicle').value = vehicle;
    hideMessages();
  });
}
