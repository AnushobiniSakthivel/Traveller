/* ══════════════════════════════════════════════════════════════
   THE COACH — one vehicle, drawn once, used everywhere.

   A modern touring coach in true side elevation, facing +x, with
   the tyre contact patch at the origin so it can be dropped onto
   any road path. What keeps it from reading as a cartoon is that
   nothing is a flat fill: the shell carries a vertical light
   gradient and a reflected horizon band, the glass reflects sky
   at the top and cabin at the bottom, the arches and skirt have
   real occlusion, and the ground shadow is soft.
   ══════════════════════════════════════════════════════════════ */

/* ── principal dimensions (user units, y is negative upwards) ── */
export const C = {
  NOSE: 154, TAIL: -152,
  ROOF: -102, HEAD: -90, SILL: -58, BELT: -53,
  BAY_T: -44, SKIRT: -10,
  AXF: 70, AXR: -104, WR: 17, ARCH: 22,
  LEN: 306
};

const r1 = (n) => Math.round(n * 10) / 10;

/* ════════════ the light ════════════
   `k` namespaces the ids so several coaches can share a document. */
export function coachDefs(k = 'c') {
  return `
  <!-- body: sky on the roof curve, core shadow at the waist, road bounce at the skirt -->
  <linearGradient id="${k}-shell" gradientUnits="userSpaceOnUse" x1="0" y1="-104" x2="0" y2="-8">
    <stop offset="0"    stop-color="#FFFFFF" stop-opacity=".34"/>
    <stop offset=".14"  stop-color="#FFFFFF" stop-opacity=".10"/>
    <stop offset=".34"  stop-color="#FFFFFF" stop-opacity="0"/>
    <stop offset=".62"  stop-color="#000000" stop-opacity=".06"/>
    <stop offset=".86"  stop-color="#000000" stop-opacity=".16"/>
    <stop offset="1"    stop-color="#FFFFFF" stop-opacity=".12"/>
  </linearGradient>
  <!-- the ground the flanks reflect back: the single biggest "this is painted metal" cue -->
  <linearGradient id="${k}-horizon" gradientUnits="userSpaceOnUse" x1="0" y1="-56" x2="0" y2="-22">
    <stop offset="0"   stop-color="#0B0410" stop-opacity="0"/>
    <stop offset=".42" stop-color="#0B0410" stop-opacity=".17"/>
    <stop offset=".58" stop-color="#0B0410" stop-opacity=".17"/>
    <stop offset="1"   stop-color="#0B0410" stop-opacity="0"/>
  </linearGradient>
  <!-- occlusion where the roof overhangs and where the skirt meets the shadow -->
  <linearGradient id="${k}-roofAO" gradientUnits="userSpaceOnUse" x1="0" y1="-102" x2="0" y2="-88">
    <stop offset="0" stop-color="#000" stop-opacity=".26"/>
    <stop offset="1" stop-color="#000" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="${k}-skirtAO" gradientUnits="userSpaceOnUse" x1="0" y1="-24" x2="0" y2="-9">
    <stop offset="0" stop-color="#000" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity=".34"/>
  </linearGradient>

  <!-- glazing: sky at the head, horizon streak, cabin at the sill -->
  <linearGradient id="${k}-glass" gradientUnits="userSpaceOnUse" x1="0" y1="-90" x2="0" y2="-58">
    <stop offset="0"   stop-color="#3E6274"/>
    <stop offset=".22" stop-color="#16262F"/>
    <stop offset=".44" stop-color="#0B141A"/>
    <stop offset=".52" stop-color="#2A4655"/>
    <stop offset=".60" stop-color="#0D171D"/>
    <stop offset="1"   stop-color="#182B34"/>
  </linearGradient>
  <linearGradient id="${k}-sheen" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0"   stop-color="#CFEAF2" stop-opacity="0"/>
    <stop offset=".42" stop-color="#CFEAF2" stop-opacity=".22"/>
    <stop offset=".52" stop-color="#EAF6FA" stop-opacity=".38"/>
    <stop offset=".62" stop-color="#CFEAF2" stop-opacity=".18"/>
    <stop offset="1"   stop-color="#CFEAF2" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="${k}-chrome" gradientUnits="userSpaceOnUse" x1="0" y1="-54" x2="0" y2="-50">
    <stop offset="0"   stop-color="#FFFFFF" stop-opacity=".9"/>
    <stop offset=".5"  stop-color="#C9BBD2" stop-opacity=".6"/>
    <stop offset="1"   stop-color="#3A2749" stop-opacity=".75"/>
  </linearGradient>

  <!-- rubber and alloy -->
  <radialGradient id="${k}-tyre" cx=".40" cy=".34" r=".66">
    <stop offset="0"   stop-color="#2A1B3A"/>
    <stop offset=".58" stop-color="#130B1E"/>
    <stop offset="1"   stop-color="#06030C"/>
  </radialGradient>
  <radialGradient id="${k}-alloy" cx=".34" cy=".28" r=".8">
    <stop offset="0"   stop-color="#F2E9F5"/>
    <stop offset=".42" stop-color="#BFAECB"/>
    <stop offset=".78" stop-color="#7C6790"/>
    <stop offset="1"   stop-color="#3E2C4C"/>
  </radialGradient>
  <linearGradient id="${k}-archAO" gradientUnits="userSpaceOnUse" x1="0" y1="-32" x2="0" y2="-10">
    <stop offset="0" stop-color="#000" stop-opacity=".62"/>
    <stop offset="1" stop-color="#000" stop-opacity=".24"/>
  </linearGradient>

  <!-- it sits on the road rather than floating over it -->
  <radialGradient id="${k}-ground" cx=".5" cy=".5" r=".5">
    <stop offset="0"   stop-color="#000" stop-opacity=".52"/>
    <stop offset=".5"  stop-color="#000" stop-opacity=".26"/>
    <stop offset="1"   stop-color="#000" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="${k}-ao" cx=".5" cy="0" r="1">
    <stop offset="0"   stop-color="#000" stop-opacity=".5"/>
    <stop offset="1"   stop-color="#000" stop-opacity="0"/>
  </radialGradient>

  <radialGradient id="${k}-lamp" cx=".5" cy=".5" r=".5">
    <stop offset="0"   stop-color="#FFF6DF" stop-opacity="1"/>
    <stop offset=".45" stop-color="#FFD07A" stop-opacity=".9"/>
    <stop offset="1"   stop-color="#FFD07A" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="${k}-beam" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0"   stop-color="#FFD07A" stop-opacity=".34"/>
    <stop offset=".34" stop-color="#FFD07A" stop-opacity=".11"/>
    <stop offset="1"   stop-color="#FFD07A" stop-opacity="0"/>
  </linearGradient>

  <clipPath id="${k}-glaze">${glazePanels(true)}</clipPath>
  <clipPath id="${k}-shellclip"><path d="${shellPath()}"/></clipPath>`;
}

/* ── the outer shell silhouette ── */
function shellPath() {
  const { NOSE, TAIL, ROOF, SKIRT } = C;
  return `M${TAIL},${SKIRT}`
    + `L${TAIL},${ROOF + 18}`
    + `Q${TAIL},${ROOF} ${TAIL + 18},${ROOF}`
    + `L110,${ROOF}`
    + `Q140,${ROOF} 146,${ROOF + 17}`
    + `L${NOSE},-44`
    + `Q${NOSE + 3},${SKIRT} ${NOSE - 18},${SKIRT}`
    + `Z`;
}

/* ── the glazing run: saloon band, door glass, driver's window ── */
function glazePanels(asClip = false) {
  const { HEAD, SILL } = C;
  const h = SILL - HEAD;
  const f = asClip ? '' : ` fill="url(#BUSKEY-glass)"`;
  return ''
    + `<rect x="-140" y="${HEAD}" width="226" height="${h}" rx="8"${f}/>`
    + `<rect x="93" y="${HEAD}" width="21" height="${h - 2}" rx="5"${f}/>`
    + `<path d="M119,${HEAD} L145,${HEAD} L148,${SILL} L119,${SILL} Z"${f}/>`;
}

/* ════════════ the coach ════════════
   Structure is load-bearing: #bus-pos is placed on the road,
   #bus-tilt banks it, #bus-body carries the suspension bob and
   .wheel spins about its own centre. */
export function coach(k = 'c') {
  const { NOSE, TAIL, ROOF, HEAD, SILL, BELT, BAY_T, SKIRT, AXF, AXR, WR, ARCH } = C;
  const G = (s) => s.replace(/BUSKEY/g, k);

  /* saloon interior — silhouetted passengers behind the glass */
  let pax = '';
  for (let i = 0; i < 9; i++) {
    const px = -128 + i * 25;
    const lean = (i % 3) - 1;
    pax += `<g class="pax" style="--k:${(0.42 + (i % 4) * 0.16).toFixed(2)}">`
      + `<circle cx="${px + lean}" cy="${SILL - 20}" r="5.4" fill="var(--pax,#2C1738)"/>`
      + `<path d="M${px - 6.4},${SILL - 2} q6.4,-12 12.8,0 Z" fill="var(--pax,#2C1738)"/></g>`;
  }
  /* the warm cabin glow that comes up after dusk */
  let lit = '';
  for (let i = 0; i < 9; i++) {
    lit += `<rect class="win-lit" style="--k:${(0.55 + (i % 3) * 0.2).toFixed(2)}" `
      + `x="${-137 + i * 25}" y="${HEAD + 2}" width="22" height="${SILL - HEAD - 4}" rx="4" fill="var(--win-lit,#FFD07A)"/>`;
  }

  /* window pillars, cut back out of the glazing run and lit down one edge */
  let pillars = '';
  for (let i = 1; i < 9; i++) {
    const px = -140 + i * 25 - 1.6;
    pillars += `<rect x="${px}" y="${HEAD - 1}" width="3.4" height="${SILL - HEAD + 2}" fill="var(--bus-body,#F4EEE3)"/>`
      + `<rect x="${px}" y="${HEAD - 1}" width="1" height="${SILL - HEAD + 2}" fill="#000" opacity=".16"/>`;
  }

  const roof = `
    <rect x="-24" y="${ROOF - 9}" width="86" height="9.5" rx="4" fill="var(--bus-roof,#2C1738)" opacity=".92"/>
    <rect x="-24" y="${ROOF - 9}" width="86" height="3" rx="1.5" fill="#FFFFFF" opacity=".2"/>
    <rect x="-104" y="${ROOF - 5}" width="34" height="5.5" rx="2.5" fill="var(--bus-roof,#2C1738)" opacity=".7"/>
    <rect x="72" y="${ROOF - 4}" width="20" height="4.5" rx="2" fill="var(--bus-roof,#2C1738)" opacity=".7"/>
    <path d="M96,${ROOF} L99,${ROOF - 26}" stroke="var(--bus-roof,#2C1738)" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".85"/>`;

  const bays = `
    <rect x="-78" y="${BAY_T}" width="60" height="${SKIRT - BAY_T - 2}" rx="3" fill="#0F0714" opacity=".2"/>
    <rect x="-78" y="${BAY_T}" width="60" height="1.4" rx=".7" fill="#FFFFFF" opacity=".14"/>
    <rect x="-12" y="${BAY_T}" width="58" height="${SKIRT - BAY_T - 2}" rx="3" fill="#0F0714" opacity=".2"/>
    <rect x="-12" y="${BAY_T}" width="58" height="1.4" rx=".7" fill="#FFFFFF" opacity=".14"/>
    <rect x="-54" y="${BAY_T + 13}" width="13" height="2.6" rx="1.3" fill="#0F0714" opacity=".5"/>
    <rect x="10" y="${BAY_T + 13}" width="13" height="2.6" rx="1.3" fill="#0F0714" opacity=".5"/>`;

  const arch = (cx) => `
    <path d="M${cx - ARCH},${SKIRT} a${ARCH},${ARCH} 0 0 1 ${ARCH * 2},0 Z" fill="#150C1E"/>
    <path d="M${cx - ARCH},${SKIRT} a${ARCH},${ARCH} 0 0 1 ${ARCH * 2},0 Z" fill="url(#BUSKEY-archAO)"/>
    <path d="M${cx - ARCH},${SKIRT} a${ARCH},${ARCH} 0 0 1 ${ARCH * 2},0" fill="none"
          stroke="var(--bus-body,#F4EEE3)" stroke-width="2.6" opacity=".55"/>
    <path d="M${cx - ARCH + 1.4},${SKIRT} a${ARCH - 1.4},${ARCH - 1.4} 0 0 1 ${(ARCH - 1.4) * 2},0" fill="none"
          stroke="#000" stroke-width="1.6" opacity=".28"/>`;

  return G(`<g id="bus-pos">
  <g id="bus-tilt">
   <g id="bus-scale" transform="scale(1.24)">
    <ellipse id="bus-shadow" cx="-6" cy="2" rx="184" ry="16" fill="url(#BUSKEY-ground)"/>
    <ellipse cx="-4" cy="-2" rx="120" ry="26" fill="url(#BUSKEY-ao)" opacity=".55"/>

    <g id="bus-body">
      <!-- headlight throw and the pool it lays on the tarmac, after dark -->
      <path id="bus-beam" d="M${NOSE - 4},-38 L${NOSE + 290},-104 L${NOSE + 300},22 Z" fill="url(#BUSKEY-beam)"/>
      <ellipse class="bus-halo" cx="${NOSE + 130}" cy="-3" rx="150" ry="17"
               fill="url(#BUSKEY-lamp)" opacity=".34"/>

      <!-- shell -->
      <path id="bus-shell" d="${shellPath()}" fill="var(--bus-body,#F4EEE3)"/>

      <!-- livery: skirt band rising into a chevron at the nose -->
      <g clip-path="url(#BUSKEY-shellclip)">
        <path d="M${TAIL - 4},${SKIRT + 2} L${TAIL - 4},-27 L26,-27 C74,-27 92,-50 132,-50 L${NOSE + 6},-50 L${NOSE + 6},${SKIRT + 2} Z"
              fill="var(--bus-band,#38BFA2)"/>
        <path d="M${TAIL - 4},-30 L26,-30 C74,-30 92,-53 132,-53 L${NOSE + 6},-53"
              fill="none" stroke="var(--dash,#EFAE43)" stroke-width="1.7" opacity=".9"/>
        <path d="M-96,${SILL} L-96,${SKIRT}M46,${SILL} L46,${SKIRT}"
              stroke="#000" stroke-width=".8" opacity=".14" fill="none"/>
      </g>

      <!-- painted metal: light down the body, the road reflected across the flank -->
      <g clip-path="url(#BUSKEY-shellclip)">
        <path d="${shellPath()}" fill="url(#BUSKEY-shell)"/>
        <rect x="${TAIL - 6}" y="-58" width="${NOSE - TAIL + 14}" height="38" fill="url(#BUSKEY-horizon)"/>
        <rect x="${TAIL - 6}" y="${ROOF}" width="${NOSE - TAIL + 14}" height="16" fill="url(#BUSKEY-roofAO)"/>
        <rect x="${TAIL - 6}" y="-26" width="${NOSE - TAIL + 14}" height="18" fill="url(#BUSKEY-skirtAO)"/>
      </g>
      <!-- rim light along the roofline -->
      <path d="M${TAIL},${ROOF + 18} Q${TAIL},${ROOF} ${TAIL + 18},${ROOF} L110,${ROOF} Q140,${ROOF} 146,${ROOF + 17}"
            fill="none" stroke="#FFFFFF" stroke-width="1.5" opacity=".4"/>

      <!-- chrome beltline -->
      <rect x="${TAIL - 2}" y="${BELT}" width="${NOSE - TAIL + 6}" height="2.6" fill="url(#BUSKEY-chrome)"/>

      ${bays}

      <!-- glazing -->
      <g clip-path="url(#BUSKEY-shellclip)">
        ${glazePanels()}
        <g clip-path="url(#BUSKEY-glaze)">
          ${pax}
          ${lit}
          <rect id="bus-sheen" x="-260" y="${ROOF - 8}" width="86" height="${SILL - ROOF + 20}"
                fill="url(#BUSKEY-sheen)" transform="skewX(-18)"/>
        </g>
        <!-- the glass sits in a rubber seal, not flush with the paint -->
        <g fill="none" stroke="#000" stroke-width="1.2" opacity=".34">
          <rect x="-140" y="${HEAD}" width="226" height="${SILL - HEAD}" rx="8"/>
          <path d="M119,${HEAD} L145,${HEAD} L148,${SILL} L119,${SILL} Z"/>
        </g>
        ${pillars}
        <rect x="93" y="${HEAD}" width="21" height="${SKIRT - HEAD - 1}" rx="4"
              fill="none" stroke="var(--bus-door,#2C1738)" stroke-width="1.4" opacity=".55"/>
        <path d="M103.5,${HEAD + 2} L103.5,${SKIRT - 3}" stroke="var(--bus-door,#2C1738)"
              stroke-width="1.2" opacity=".45"/>
        <rect x="95" y="${SILL + 4}" width="17" height="2.2" rx="1"
              fill="var(--bus-door,#2C1738)" opacity=".35"/>
      </g>

      ${roof}

      <!-- destination board -->
      <rect x="112" y="${ROOF + 1}" width="40" height="10" rx="1.8" fill="#080510" opacity=".94"/>
      <text x="132" y="${ROOF + 8.6}" font-family="Space Mono, monospace" font-size="6.4"
            letter-spacing=".7" fill="var(--ochre-2,#FFD07A)" text-anchor="middle">NOCTIS</text>

      <!-- wordmark -->
      <text x="${TAIL + 38}" y="-33" font-family="Archivo, sans-serif" font-weight="800"
            font-size="13" letter-spacing="3.4" fill="var(--void,#100713)" opacity=".78">TRAVELLER</text>

      <!-- driver's mirror -->
      <path d="M148,-86 q14,-3 18,-9" fill="none" stroke="var(--bus-roof,#2C1738)"
            stroke-width="2.2" stroke-linecap="round"/>
      <rect x="163" y="-101" width="7" height="15" rx="2.4" fill="var(--bus-roof,#2C1738)"/>
      <rect x="163" y="-101" width="2.4" height="15" rx="1.2" fill="#FFFFFF" opacity=".22"/>
      <path d="M150,-56 L142,-76" fill="none" stroke="var(--bus-roof,#2C1738)"
            stroke-width="1.3" stroke-linecap="round" opacity=".8"/>

      <!-- lamps -->
      <g id="bus-lamps">
        <rect x="${NOSE - 11}" y="-38" width="13" height="11" rx="3.2" fill="#0B0410" opacity=".75"/>
        <rect id="bus-head" x="${NOSE - 9.5}" y="-36.5" width="10" height="8" rx="2.4" fill="var(--ochre-2,#FFD07A)"/>
        <ellipse class="bus-halo" cx="${NOSE - 4}" cy="-32.5" rx="26" ry="18" fill="url(#BUSKEY-lamp)"/>
        <rect x="${NOSE - 10}" y="-24" width="9" height="4.5" rx="1.6" fill="var(--ochre,#EFAE43)" opacity=".75"/>
        <rect x="${TAIL - 2}" y="-38" width="9" height="13" rx="2.6" fill="#0B0410" opacity=".65"/>
        <rect id="bus-tail" x="${TAIL - 0.5}" y="-36.5" width="6" height="10" rx="2" fill="var(--clay,#C96B4E)"/>
        <ellipse class="bus-halo" cx="${TAIL + 2}" cy="-31.5" rx="15" ry="11"
                 fill="url(#BUSKEY-lamp)" opacity=".5"/>
      </g>

      <!-- bumpers -->
      <path d="M${NOSE - 20},${SKIRT - 1} q20,0 21,-11" fill="none" stroke="var(--bus-roof,#2C1738)"
            stroke-width="3" stroke-linecap="round" opacity=".55"/>
      <path d="M${TAIL + 18},${SKIRT - 1} L${TAIL - 1},${SKIRT - 1}" stroke="var(--bus-roof,#2C1738)"
            stroke-width="3" stroke-linecap="round" opacity=".55"/>

      ${arch(AXR)}
      ${arch(AXF)}
      <rect x="${AXR - ARCH - 3}" y="-14" width="4" height="12" rx="1.4" fill="#0B0410" opacity=".55"/>
      <rect x="${AXF - ARCH - 3}" y="-14" width="4" height="12" rx="1.4" fill="#0B0410" opacity=".55"/>
    </g>

    ${wheel(AXR, -WR, WR, k)}
    ${wheel(AXF, -WR, WR, k)}
   </g>
  </g>
</g>`);
}

/* ── an alloy wheel that reads at any size ── */
function wheel(cx, cy, r, k) {
  let spokes = '';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x1 = cx + Math.cos(a) * r * 0.2, y1 = cy + Math.sin(a) * r * 0.2;
    const x2 = cx + Math.cos(a) * r * 0.58, y2 = cy + Math.sin(a) * r * 0.58;
    spokes += `<path d="M${r1(x1)},${r1(y1)} L${r1(x2)},${r1(y2)}" stroke="#150C22" `
      + `stroke-width="${r1(r * 0.19)}" stroke-linecap="round" opacity=".9"/>`;
  }
  return `<g class="wheel">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${k}-tyre)"/>
    <circle cx="${cx}" cy="${cy}" r="${r1(r * 0.9)}" fill="none" stroke="#3A2A4A" stroke-width="1.1" opacity=".7"/>
    <circle cx="${cx}" cy="${cy}" r="${r1(r * 0.66)}" fill="url(#${k}-alloy)"/>
    ${spokes}
    <circle cx="${cx}" cy="${cy}" r="${r1(r * 0.66)}" fill="none" stroke="#F6EFF8" stroke-width=".9" opacity=".45"/>
    <circle cx="${cx}" cy="${cy}" r="${r1(r * 0.21)}" fill="#241733"/>
    <circle cx="${r1(cx - r * 0.07)}" cy="${r1(cy - r * 0.08)}" r="${r1(r * 0.09)}" fill="#F6EFF8" opacity=".55"/>
  </g>`;
}

/* ════════════ compact glyph ════════════ */
export function coachGlyph() {
  return `
  <path d="M1.6 17.4V7.4a2.6 2.6 0 0 1 2.6-2.6h24.6c3.6 0 6.4 1.7 8.6 5.2l2.1 3.4v4h-2.2" fill="none"
        stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M1.6 13.6h35.9" stroke="currentColor" stroke-width="1.4" opacity=".55"/>
  <rect x="4.4" y="7.4" width="22.5" height="4.6" rx="1.2" fill="currentColor" opacity=".38"/>
  <path d="M29.6 7.4h.9c1.9 0 3.4 1 4.6 3l1 1.6h-6.5z" fill="currentColor" opacity=".38"/>
  <circle cx="10.6" cy="17.6" r="3.4" fill="currentColor"/>
  <circle cx="10.6" cy="17.6" r="1.3" fill="#100713"/>
  <circle cx="28.8" cy="17.6" r="3.4" fill="currentColor"/>
  <circle cx="28.8" cy="17.6" r="1.3" fill="#100713"/>`;
}
