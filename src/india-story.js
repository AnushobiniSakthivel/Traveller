const asset = (name, ext = 'webp') => `${import.meta.env.BASE_URL}tamil-nadu/${name}.${ext}`;

// [x, y, apparent width] in each scene's original 16:9 plate.
// Values follow the paved lane, not an artificial page-horizontal path.
const shots = [
  { key: 'erode', light: 'brightness(.88) saturate(.85)', points: [[.480,.95,.20],[.519,.81,.155],[.550,.67,.104],[.582,.57,.069],[.609,.51,.041]] },
  { key: 'coonoor', light: 'brightness(.84) saturate(.75)', points: [[.435,.96,.20],[.472,.81,.155],[.516,.68,.10],[.565,.58,.067],[.620,.52,.041]] },
  { key: 'valparai', light: 'brightness(.86) saturate(.84)', points: [[.442,.96,.20],[.457,.83,.145],[.489,.72,.101],[.516,.64,.067],[.574,.58,.041]] },
  { key: 'mamallapuram', light: 'brightness(.84) saturate(.84)', points: [[.445,.94,.20],[.497,.81,.15],[.545,.70,.105],[.570,.60,.071],[.616,.53,.043]] },
];

const clip = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
const lerp = (a, b, t) => a + (b - a) * t;

function image(url) {
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  if (img.decode) return img.decode().then(() => img);
  return new Promise((resolve, reject) => {
    if (img.complete && img.naturalWidth) resolve(img);
    else { img.onload = () => resolve(img); img.onerror = reject; }
  });
}

function coachAt(path, t) {
  // Catmull–Rom interpolation follows the bends while keeping movement continuous
  // across segment boundaries. Width changes continuously as the coach recedes.
  const frame = clip(t) * (path.length - 1);
  const i = Math.min(path.length - 2, Math.floor(frame));
  const u = frame - i;
  return path[i].map((a, j) => {
    const p = path[Math.max(0, i - 1)][j], b = path[i + 1][j], q = path[Math.min(i + 2, path.length - 1)][j];
    return a + .5 * u * (((3 * (a - b) + q - p) * u + (2 * p - 5 * a + 4 * b - q)) * u + b - p);
  });
}

function paint(target, ctx, plate, coach, shot, t, portraitFocus = .59, hero = false) {
  const h = target.clientHeight, w = target.clientWidth;
  if (!w || !h) return null;
  const dpr = Math.min(1.6, devicePixelRatio || 1);
  const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
  if (target.width !== pw || target.height !== ph) { target.width = pw; target.height = ph; }
  const [x, y, size] = coachAt(shot.points, t);
  const narrow = w / h < 1.05;
  const zoom = lerp(1.005,narrow ? 1.025 : 1.064,t);
  const factor = Math.max(w / plate.naturalWidth, h / plate.naturalHeight) * zoom;
  const iw = plate.naturalWidth * factor, ih = plate.naturalHeight * factor;
  const offsetX = clip((narrow ? w * portraitFocus : w * (hero ? .56 : .57)) - x * iw, w - iw, 0);
  const offsetY = narrow ? clip(h * (hero ? .68 : .69) - y * ih, h - ih, 0) : (h - ih) * .53;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.drawImage(plate, offsetX, offsetY, iw, ih);

  const mx = offsetX + iw * x, my = offsetY + ih * y;
  const busW = Math.min(iw * size, w * (narrow ? .34 : .23));
  const busH = coach.naturalHeight * busW / coach.naturalWidth;
  ctx.save();
  ctx.translate(mx, my - busH * .03);
  ctx.scale(busW * .47, busH * .13);
  const shadow = ctx.createRadialGradient(0,0,0,0,0,1);
  shadow.addColorStop(0,'rgba(16,22,15,.52)');
  shadow.addColorStop(1,'rgba(16,22,15,0)');
  ctx.fillStyle = shadow;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  ctx.save();
  ctx.translate(mx, my);
  ctx.scale(-1, 1);
  ctx.filter = shot.light;
  ctx.drawImage(coach, -busW * .5, -busH, busW, busH);
  ctx.restore();
  return [x, y];
}

export default function initJourney() {
  const story = document.getElementById('road-story');
  const canvas = document.getElementById('journey-film');
  const ctx = canvas?.getContext('2d', { alpha: false });
  if (!story || !ctx) return;
  const captions = [...story.querySelectorAll('.story__static')].map(el => ({
    kicker: el.querySelector('.kicker').textContent,
    title: el.querySelector('h3').textContent,
    text: el.querySelector('p:last-child').textContent,
  }));
  const kicker = story.querySelector('#story-kicker');
  const title = story.querySelector('#story-title');
  const description = story.querySelector('#story-description');
  const bar = story.querySelector('#story-progress');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let plates;
  let coach;
  let queued = false;
  let active = -1;
  let previous = '';
  let visible = true;
  const hero = document.getElementById('hero-film');
  const heroContext = hero?.getContext('2d', { alpha: false });
  let heroFrame = '';

  function drawHero() {
    if (!heroContext || !plates) return;
    const r = hero.parentElement.getBoundingClientRect();
    if (r.bottom < 0) return;
    hero.hidden = false;
    const phase = motion.matches ? 0 : Math.round(clip(-r.top / r.height) * 90);
    const fingerprint = [phase, hero.clientWidth, hero.clientHeight].join(':');
    if (fingerprint === heroFrame) return;
    heroFrame = fingerprint;
    paint(hero, heroContext, plates[0], coach, shots[0], .30 + phase / 450, .68, true);
  }

  function render() {
    queued = false;
    drawHero();
    if (!plates || motion.matches || !visible) return;
    const rect = story.getBoundingClientRect();
    const h = canvas.clientHeight, w = canvas.clientWidth;
    if (!w || !h) return;
    const overall = clip(-rect.top / Math.max(1, rect.height - h));
    const scene = Math.min(shots.length - 1, Math.floor(overall * shots.length));
    const unit = clip(overall * shots.length - scene);
    const frame = Math.round(unit * 240);
    const t = frame / 240;
    const signature = `${scene}:${frame}:${w}:${h}`;
    if (signature === previous) return;
    previous = signature;

    const [x, y] = paint(canvas, ctx, plates[scene], coach, shots[scene], t);
    story.dataset.frame = String(frame);
    story.dataset.coachProgress = x.toFixed(5) + ',' + y.toFixed(5);
    bar.style.transform = `scaleX(${overall})`;

    if (active !== scene) {
      active = scene;
      story.dataset.scene = shots[scene].key;
      const c = captions[scene];
      kicker.textContent = c.kicker;
      title.textContent = c.title;
      description.textContent = c.text;
    }
  }

  const request = () => { if (!queued) { queued = true; requestAnimationFrame(render); } };
  const mode = () => {
    story.classList.toggle('story--ready', Boolean(plates) && !motion.matches);
    previous = '';
    request();
  };
  motion.addEventListener('change', mode);
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request, { passive: true });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) request(); }, { rootMargin: '650px 0px' }).observe(story);
  }
  Promise.all([Promise.all(shots.map(shot => image(asset(shot.key)))), image(asset('sprite'))])
    .then(([newPlates, newCoach]) => { plates = newPlates; coach = newCoach; mode(); })
    .catch(() => { story.dataset.fallback = 'static'; });
}
