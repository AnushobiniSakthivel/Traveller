/* ══════════════════════════════════════════════════════════════
   CARD ART — six small procedural scenes drawn with the same
   vocabulary as the journey world, so the routes rail and the
   cinematic sequence read as one place.
   ══════════════════════════════════════════════════════════════ */
const VW = 420, VH = 280;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const p2 = (n) => Math.round(n * 10) / 10;

function ridge(y0, amp, freq, phase, fill, op = 1) {
  let d = `M0,${VH}`;
  for (let x = 0; x <= VW; x += 10) {
    const y = y0 - Math.abs(Math.sin(x * freq + phase)) * amp - Math.sin(x * freq * 2.7 + phase) * amp * 0.18;
    d += `L${x},${p2(y)}`;
  }
  d += `L${VW},${VH}Z`;
  return `<path d="${d}" fill="${fill}" opacity="${op}"/>`;
}
function peak(x, w, h, base, fill, snow) {
  let s = `<path d="M${p2(x)},${base} L${p2(x + w / 2)},${p2(base - h)} L${p2(x + w)},${base} Z" fill="${fill}"/>`;
  if (snow) s += `<path d="M${p2(x + w / 2)},${p2(base - h)} L${p2(x + w * 0.36)},${p2(base - h * 0.68)} L${p2(x + w * 0.44)},${p2(base - h * 0.74)} L${p2(x + w / 2)},${p2(base - h * 0.62)} L${p2(x + w * 0.58)},${p2(base - h * 0.76)} L${p2(x + w * 0.64)},${p2(base - h * 0.68)} Z" fill="${snow}"/>`;
  return s;
}
function pine(x, y, h, fill) {
  const w = h * 0.44;
  let d = `M${p2(x)},${p2(y)}`;
  for (let i = 0; i < 3; i++) {
    const yy = y - (h / 3) * i, ww = w * (1 - i * 0.24);
    d += `L${p2(x - ww / 2)},${p2(yy)} L${p2(x)},${p2(yy - h / 2.1)} L${p2(x + ww / 2)},${p2(yy)} `;
  }
  return `<path d="${d}L${p2(x)},${p2(y - h)}Z" fill="${fill}"/>`;
}
function coach(x, y, sc, body, band) {
  let win = '';
  for (let i = 0; i < 7; i++) win += `<rect x="${-31 + i * 7.6}" y="${-19}" width="6" height="7" rx="1.4" fill="#0A1216" opacity=".92"/>`;
  return `<g transform="translate(${x},${y}) scale(${sc})">
    <ellipse cx="-1" cy="0" rx="34" ry="1.8" fill="#000" opacity=".35"/>
    <path d="M-34,-2 L-34,-19 Q-34,-23 -30,-23 L22,-23 Q31,-23 33,-18 L36,-9 Q37,-2 32,-2 Z" fill="${body}"/>
    <path d="M-34,-2 L-34,-8 L8,-8 Q20,-8 24,-13 L36,-13 L37,-4 Q37,-2 32,-2 Z" fill="${band}"/>
    ${win}
    <path d="M23,-19 L31,-19 L33,-11 L23,-11 Z" fill="#0A1216" opacity=".92"/>
    <rect x="14" y="-19" width="6" height="16" rx="1.6" fill="none" stroke="#0B0410" stroke-width=".8" opacity=".45"/>
    <rect x="-30" y="-25" width="34" height="2.4" rx="1.2" fill="#2C1738" opacity=".8"/>
    <circle cx="-22" cy="-2" r="4.6" fill="#0A0410"/><circle cx="-22" cy="-2" r="2" fill="#AC98B8"/>
    <circle cx="21" cy="-2" r="4.6" fill="#0A0410"/><circle cx="21" cy="-2" r="2" fill="#AC98B8"/>
  </g>`;
}
function road(y, tilt, tarmac, dash) {
  return `<path d="M-10,${y + tilt} L${VW + 10},${y - tilt}" stroke="${tarmac}" stroke-width="26" fill="none"/>`
    + `<path d="M-10,${y + tilt} L${VW + 10},${y - tilt}" stroke="${dash}" stroke-width="2" stroke-dasharray="14 16" opacity=".75" fill="none"/>`;
}
function stars(seed, n, maxY) {
  const r = rng(seed); let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${p2(r() * VW)}" cy="${p2(r() * maxY)}" r="${(r() * 1.1 + 0.35).toFixed(2)}" fill="#F4EEE3" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`;
  return s;
}

const SCENES = [
  /* 01 — Kalvari Coast */
  (id) => `
    <defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2A1330"/><stop offset="52%" stop-color="#7E3B4B"/><stop offset="100%" stop-color="#E9A24E"/>
    </linearGradient></defs>
    <rect width="${VW}" height="${VH}" fill="url(#g${id})"/>
    <circle cx="300" cy="118" r="30" fill="#FFD07A" opacity=".92"/>
    <circle cx="300" cy="118" r="52" fill="#FFD07A" opacity=".14"/>
    ${ridge(158, 26, 0.017, 1.4, '#4B2242', 0.8)}
    <rect x="0" y="164" width="${VW}" height="${VH - 164}" fill="#1B6D5C" opacity=".75"/>
    ${[...Array(22)].map((_, i) => `<rect x="${(i * 37) % VW}" y="${172 + (i * 13) % 62}" width="${16 + (i % 4) * 8}" height="1.6" rx="1" fill="#7FE0C8" opacity=".35"/>`).join('')}
    <path d="M0,196 L96,166 L150,198 Z" fill="#2C1738"/>
    <path d="M330,192 L392,158 L${VW},192 Z" fill="#2C1738"/>
    <path d="M-4,206 C90,198 150,214 250,206 S380,196 ${VW + 4},202 L${VW + 4},${VH} L-4,${VH} Z" fill="#33192E"/>
    ${road(238, 10, '#241432', '#EFAE43')}
    ${coach(140, 234, 1.05, '#F4EEE3', '#38BFA2')}
    <path d="M60,74 q7,-6 14,0 q7,-6 14,0" fill="none" stroke="#3A2049" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M104,52 q6,-5 12,0 q6,-5 12,0" fill="none" stroke="#3A2049" stroke-width="1.6" stroke-linecap="round"/>`,

  /* 02 — Amber Basin */
  (id) => `
    <defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2E6E86"/><stop offset="48%" stop-color="#9FC9BE"/><stop offset="100%" stop-color="#F0CE96"/>
    </linearGradient></defs>
    <rect width="${VW}" height="${VH}" fill="url(#g${id})"/>
    <circle cx="322" cy="72" r="26" fill="#FFF0C9"/><circle cx="322" cy="72" r="46" fill="#FFF0C9" opacity=".22"/>
    ${ridge(150, 22, 0.011, 0.3, '#8A6E72', 0.55)}
    ${ridge(178, 30, 0.008, 2.2, '#B0703F', 0.9)}
    ${ridge(206, 24, 0.013, 4.1, '#C9803C')}
    ${road(240, -10, '#3E2F3C', '#F4EEE3')}
    ${coach(268, 234, 1.05, '#FFFFFF', '#38BFA2')}
    <g fill="#1E4A3C">
      <rect x="52" y="196" width="7" height="26" rx="3.5"/><rect x="42" y="204" width="7" height="14" rx="3.5"/>
      <rect x="42" y="204" width="16" height="7" rx="3.5"/>
      <rect x="376" y="206" width="6" height="20" rx="3"/><rect x="386" y="212" width="6" height="12" rx="3"/>
      <rect x="376" y="212" width="16" height="6" rx="3"/>
    </g>`,

  /* 03 — Serrat Pass */
  (id) => `
    <defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1C0E28"/><stop offset="56%" stop-color="#5E2A44"/><stop offset="100%" stop-color="#C9743A"/>
    </linearGradient></defs>
    <rect width="${VW}" height="${VH}" fill="url(#g${id})"/>
    <circle cx="120" cy="96" r="24" fill="#FFD07A" opacity=".9"/><circle cx="120" cy="96" r="44" fill="#FFD07A" opacity=".15"/>
    ${peak(180, 190, 150, 214, '#43204A', '#E7CFCF')}
    ${peak(60, 150, 108, 214, '#31163A', '#CFC3D6')}
    ${peak(290, 170, 124, 214, '#3A1B44', '#E7CFCF')}
    ${ridge(216, 14, 0.02, 1.1, '#231129')}
    ${[...Array(16)].map((_, i) => pine(14 + i * 27, 226 + (i % 3) * 4, 24 + (i % 4) * 9, '#12211F')).join('')}
    ${road(250, 8, '#2C1738', '#EFAE43')}
    ${coach(150, 244, 1.05, '#F0DFCE', '#38BFA2')}`,

  /* 04 — Noctis Night Run */
  (id) => `
    <defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#07040C"/><stop offset="60%" stop-color="#170C24"/><stop offset="100%" stop-color="#2A1740"/>
    </linearGradient></defs>
    <rect width="${VW}" height="${VH}" fill="url(#g${id})"/>
    ${stars(31, 60, 170)}
    <circle cx="316" cy="60" r="22" fill="#F6F1E6"/><circle cx="316" cy="60" r="40" fill="#F6F1E6" opacity=".14"/>
    ${(() => { const r = rng(88); let s = ''; for (let i = 0; i < 26; i++) {
      const w = 14 + r() * 26, x = i * 17 + r() * 6, h = 34 + r() * 96, y = 214 - h;
      s += `<rect x="${p2(x)}" y="${p2(y)}" width="${p2(w)}" height="${p2(h + 20)}" fill="#120820"/>`;
      for (let cy = 0; cy < Math.min(6, Math.floor(h / 15)); cy++) for (let cx = 0; cx < Math.max(1, Math.floor(w / 10)); cx++)
        if (r() > 0.42) s += `<rect x="${p2(x + 3 + cx * 10)}" y="${p2(y + 7 + cy * 15)}" width="4" height="6" fill="#FFD07A" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`;
    } return s; })()}
    ${road(246, -6, '#1E1128', '#A76F1E')}
    <path d="M186,238 L300,214 L300,254 Z" fill="#FFD07A" opacity=".16"/>
    ${coach(160, 242, 1.05, '#C8BCC8', '#1B6D5C')}`,

  /* 05 — Vell Lakes */
  (id) => `
    <defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#241033"/><stop offset="54%" stop-color="#6E5A88"/><stop offset="100%" stop-color="#C3AEC6"/>
    </linearGradient>
    <linearGradient id="l${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2E6E7E"/><stop offset="100%" stop-color="#132C3A"/>
    </linearGradient></defs>
    <rect width="${VW}" height="${VH}" fill="url(#g${id})"/>
    <circle cx="96" cy="70" r="24" fill="#E9E1F0" opacity=".9"/>
    ${peak(210, 200, 140, 172, '#3E2A52', '#EDE6F2')}
    ${peak(90, 160, 96, 172, '#4A3260', '#DCD2E4')}
    ${ridge(176, 10, 0.02, 0.6, '#241432')}
    <rect x="0" y="176" width="${VW}" height="60" fill="url(#l${id})"/>
    ${peak(210, 200, 60, 236, '#2A1C3A', null)}
    ${[...Array(18)].map((_, i) => `<rect x="${(i * 29) % VW}" y="${184 + (i * 11) % 44}" width="${14 + (i % 3) * 10}" height="1.4" rx="1" fill="#9FD8DE" opacity=".28"/>`).join('')}
    ${[...Array(10)].map((_, i) => pine(20 + i * 44, 180, 22 + (i % 3) * 8, '#132A26')).join('')}
    ${road(254, 6, '#2C1738', '#EFAE43')}
    ${coach(300, 248, 1.05, '#F4EEE3', '#38BFA2')}`,

  /* 06 — The Full Overland */
  (id) => `
    <defs><linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#150A1E"/><stop offset="46%" stop-color="#3A1D46"/><stop offset="100%" stop-color="#164E48"/>
    </linearGradient></defs>
    <rect width="${VW}" height="${VH}" fill="url(#g${id})"/>
    ${stars(7, 34, 120)}
    ${ridge(210, 34, 0.009, 0.9, '#221030', 0.9)}
    ${ridge(238, 22, 0.015, 3.4, '#170B22')}
    <path id="cardRoute" d="M48,216 C104,216 118,142 176,140 S276,206 322,176 S368,116 376,110"
          fill="none" stroke="#38BFA2" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="4 7"/>
    ${[[48, 216, 'KALVARI'], [176, 140, 'AMBER'], [322, 176, 'SERRAT'], [376, 110, 'NOCTIS']]
      .map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="#EFAE43"/>`
        + `<text x="${x}" y="${y - 12}" font-family="Space Mono, monospace" font-size="8" fill="#F4EEE3" opacity=".8" text-anchor="middle" letter-spacing="1">${n}</text>`).join('')}
    ${coach(112, 194, 0.9, '#F4EEE3', '#38BFA2')}`
];

export default function paintCards() {
  document.querySelectorAll('.card__art').forEach((art, i) => {
    const scene = SCENES[i % SCENES.length];
    art.innerHTML = `<svg class="card__scene" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid slice">${scene(i)}</svg>`;
  });
}
