/**
 * Four stills, one scroll clock. The previous frame stays opaque under the
 * next, so no gaps or black flashes appear while dissolving in either direction.
 * The original SVG ride remains available when photos cannot be displayed.
 */
export const scenePath = (scene) => `${import.meta.env.BASE_URL}cinema/${scene}.webp`;
const scenes = [
  { key: 'coast', from: 0, to: 0.25, focus: '61% 52%' },
  { key: 'basin', from: 0.21, to: 0.58, focus: '76% 56%' },
  { key: 'pass', from: 0.53, to: 0.86, focus: '80% 53%' },
  { key: 'city', from: 0.82, to: 1, focus: '72% 54%' },
];

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => x * x * (3 - 2 * x);

export default function initCinema(world, reduced) {
  const frame = world.querySelector('#cinema');
  if (!frame) return;
  let update = () => {};
  const entries = scenes.map((scene, i) => {
    const img = new Image();
    img.className = 'cinema__frame';
    img.dataset.scene = scene.key;
    img.alt = '';
    img.decoding = 'async';
    img.fetchPriority = i === 0 ? 'high' : 'low';
    img.style.objectPosition = scene.focus;
    const entry = { ...scene, img, ready: false };
    img.addEventListener('load', async () => {
      try { await img.decode(); } catch { /* natural width is definitive */ }
      entry.ready = img.naturalWidth > 0;
      update();
    }, { once: true });
    img.addEventListener('error', update, { once: true });
    img.src = scenePath(scene.key);
    frame.append(img);
    return entry;
  });

  return {
    onChange(fn) { update = fn; },
    render(progress) {
      const desired = entries.reduce((index, scene, i) => progress >= scene.from ? i : index, 0);
      const upper = entries[desired];
      const previous = entries[Math.max(0, desired - 1)];
      const fallback = entries.slice(0, desired + 1).reverse().find((scene) => scene.ready);
      const blend = desired === 0 ? 1 : clamp((progress - upper.from) / (previous.to - upper.from));
      const nextReady = upper.ready && (blend >= 0.5 || !reduced || !previous.ready);
      const base = nextReady && blend < 1 && !reduced && previous.ready ? previous : fallback;
      if (!fallback) { world.removeAttribute('data-cinema'); return false; }
      const chosen = nextReady ? upper : (previous.ready ? previous : fallback);
      world.dataset.cinema = 'photo';
      frame.dataset.active = chosen.key;

      entries.forEach((scene) => {
        const shown = scene === chosen || (scene === base && !reduced);
        const amount = scene === chosen && scene !== base && !reduced ? ease(blend) : 1;
        scene.img.style.opacity = shown ? amount.toFixed(3) : '0';
        if (!shown || reduced) return;
        const p = clamp((progress - scene.from) / (scene.to - scene.from));
        scene.img.style.transform = `translate3d(${(1.5 - p * 3).toFixed(2)}%,${(p * 1.4 - 0.7).toFixed(2)}%,0) scale(${(1.065 + p * 0.09).toFixed(4)})`;
      });
      return true;
    }
  };
}
