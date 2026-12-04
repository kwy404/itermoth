// Hand written SVG illustrations for the site. Colors come from CSS custom
// properties (--a-*) so every drawing follows the light and dark palettes.
// Ids are prefixed per drawing so several can live on one page.

/** Two-stop gradient. @param {string} id @param {string} a @param {string} b @param {string} [dir] */
const lin = (id, a, b, dir = 'x1="0" y1="0" x2="1" y2="1"') =>
  `<linearGradient id="${id}" ${dir}><stop offset="0" style="stop-color:var(${a})"/><stop offset="1" style="stop-color:var(${b})"/></linearGradient>`;
/** @param {string} id @param {string} c @param {number} [o] */
const glow = (id, c, o = 0.9) =>
  `<radialGradient id="${id}"><stop offset="0" style="stop-color:var(${c});stop-opacity:${o}"/><stop offset="1" style="stop-color:var(${c});stop-opacity:0"/></radialGradient>`;

/** A four point sparkle. @param {number} x @param {number} y @param {number} r @param {string} [cls] */
const spark = (x, y, r, cls = 'sp') =>
  `<path class="${cls}" d="M${x} ${y - r}Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y}Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r}Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y}Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r}Z" style="fill:var(--a-gold)"/>`;

/** A circular "loop" arrow, the iteration motif on the wings. @param {number} cx @param {number} cy @param {number} r */
const loop = (cx, cy, r) => {
  const a0 = -0.35;
  const a1 = Math.PI * 1.55;
  const p = (/** @type {number} */ a) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  const tip = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
  const w = r * 0.42;
  return `<path d="M${p(a0)}A${r} ${r} 0 1 1 ${p(a1)}" fill="none" style="stroke:var(--a-gold)" stroke-width="${(r * 0.32).toFixed(1)}" stroke-linecap="round"/>
<path d="M${(tip[0] - w).toFixed(1)} ${(tip[1] - w * 0.2).toFixed(1)}L${(tip[0] + w * 0.35).toFixed(1)} ${(tip[1] - w * 1.15).toFixed(1)}L${(tip[0] + w * 0.75).toFixed(1)} ${(tip[1] + w * 0.4).toFixed(1)}Z" style="fill:var(--a-gold)"/>`;
};

/** Feathered antenna from (x, y), curling outward. @param {number} x @param {number} y @param {number} s side (1 or -1) */
const antenna = (x, y, s) => {
  const pts = [];
  let barbs = '';
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const px = x + s * (t * 46 + Math.sin(t * 2.4) * 8);
    const py = y - t * 70 + t * t * 18;
    pts.push(`${px.toFixed(1)} ${py.toFixed(1)}`);
    if (i > 1) {
      const len = 9 - t * 3;
      barbs += `M${px.toFixed(1)} ${py.toFixed(1)}l${(s * len * 0.9).toFixed(1)} ${(len * 0.3).toFixed(1)}M${px.toFixed(1)} ${py.toFixed(1)}l${(-s * len * 0.25).toFixed(1)} ${(-len).toFixed(1)}`;
    }
  }
  return `<path d="M${pts.join('L')}" fill="none" style="stroke:var(--a-gold)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${barbs}" style="stroke:var(--a-gold)" stroke-width="2" stroke-linecap="round" opacity=".85"/>`;
};

/**
 * The hero mascot: a round, friendly moth carrying a glowing value it has
 * just pulled, wings marked with loop arrows. viewBox 0 0 400 400.
 * @param {string} p id prefix
 */
export function mothHero(p = 'mh') {
  const wingL = `
    <path d="M196 196C160 128 88 76 46 92 14 104 18 160 52 200 84 236 146 246 196 222Z" fill="url(#${p}w1)"/>
    <path d="M190 200C158 146 100 106 66 114 44 120 44 156 68 186 94 216 146 226 190 214Z" fill="url(#${p}wh)" opacity=".5"/>
    <path d="M196 196C160 128 88 76 46 92" fill="none" style="stroke:var(--a-wing-edge)" stroke-width="3" stroke-linecap="round" opacity=".7"/>
    <circle cx="102" cy="150" r="30" style="fill:var(--a-ink)" opacity=".92"/>
    ${loop(102, 150, 17)}
    <circle cx="150" cy="128" r="5" style="fill:var(--a-wing-hi)"/>
    <circle cx="64" cy="118" r="4" style="fill:var(--a-wing-hi)" opacity=".8"/>
    <path d="M194 232C150 236 104 258 100 296 97 326 128 340 158 320 182 304 192 268 198 244Z" fill="url(#${p}w2)"/>
    <path d="M186 246C156 252 126 268 122 292 120 310 138 318 156 306 172 294 182 270 186 256Z" fill="url(#${p}wh)" opacity=".35"/>
    <circle cx="140" cy="290" r="15" style="fill:var(--a-ink)" opacity=".9"/>
    ${loop(140, 290, 8.5)}
    <circle cx="118" cy="268" r="3.5" style="fill:var(--a-wing-hi)"/>`;
  return `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art art-moth">
<defs>
  ${lin(`${p}w1`, '--a-wing-1', '--a-wing-2')}
  ${lin(`${p}w2`, '--a-wing-2', '--a-wing-3', 'x1="0" y1="0" x2="1" y2="1"')}
  ${lin(`${p}wh`, '--a-wing-hi', '--a-wing-1', 'x1="0" y1="0" x2="0" y2="1"')}
  ${lin(`${p}body`, '--a-body-1', '--a-ink', 'x1="0" y1="0" x2="1" y2="0"')}
  ${glow(`${p}orb`, '--a-gold', 1)}
  ${glow(`${p}halo`, '--a-gold', 0.55)}
  <radialGradient id="${p}shadow"><stop offset="0" style="stop-color:var(--a-shadow);stop-opacity:.45"/><stop offset="1" style="stop-color:var(--a-shadow);stop-opacity:0"/></radialGradient>
</defs>
<ellipse cx="200" cy="372" rx="110" ry="14" fill="url(#${p}shadow)"/>
<circle cx="292" cy="268" r="70" fill="url(#${p}halo)" class="art-pulse"/>
<g class="art-bob">
  <g class="art-wing-l">${wingL}</g>
  <g class="art-wing-r" transform="translate(400 0) scale(-1 1)">${wingL}</g>
  ${antenna(186, 124, -1)}
  ${antenna(214, 124, 1)}
  <g>
    <ellipse cx="200" cy="236" rx="27" ry="74" fill="url(#${p}body)"/>
    <path d="M176 214Q200 224 224 214M174 240Q200 250 226 240M178 266Q200 276 222 266" fill="none" style="stroke:var(--a-gold)" stroke-width="4" stroke-linecap="round" opacity=".9"/>
    <path d="M186 180Q194 172 202 176" fill="none" style="stroke:var(--a-wing-hi)" stroke-width="4" stroke-linecap="round" opacity=".55"/>
    ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${174 + i * 8.7}" cy="${172 + Math.abs(i - 3) * 2.5}" r="7" style="fill:var(--a-body-1)"/>`).join('')}
  </g>
  <circle cx="200" cy="152" r="34" fill="url(#${p}body)"/>
  <ellipse cx="190" cy="136" rx="14" ry="8" style="fill:var(--a-wing-hi)" opacity=".18"/>
  <g class="art-eyes">
    <ellipse cx="186" cy="152" rx="10" ry="12" fill="#fff"/>
    <ellipse cx="216" cy="152" rx="10" ry="12" fill="#fff"/>
    <circle cx="190" cy="155" r="6" style="fill:var(--a-ink)"/>
    <circle cx="220" cy="155" r="6" style="fill:var(--a-ink)"/>
    <circle cx="192" cy="152" r="2.2" fill="#fff"/>
    <circle cx="222" cy="152" r="2.2" fill="#fff"/>
  </g>
  <ellipse cx="174" cy="170" rx="7" ry="4" style="fill:var(--a-blush)" opacity=".55"/>
  <ellipse cx="228" cy="170" rx="7" ry="4" style="fill:var(--a-blush)" opacity=".55"/>
  <path d="M194 172Q201 179 208 172" fill="none" style="stroke:var(--a-gold)" stroke-width="3" stroke-linecap="round"/>
  <path d="M222 250Q246 254 262 266M220 270Q240 280 256 280" fill="none" style="stroke:var(--a-ink)" stroke-width="4" stroke-linecap="round"/>
  <circle cx="276" cy="272" r="22" fill="url(#${p}orb)"/>
  <circle cx="276" cy="272" r="13" style="fill:var(--a-gold)"/>
  <circle cx="271" cy="267" r="4" fill="#fff" opacity=".8"/>
  <text x="276" y="277" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" font-weight="700" style="fill:var(--a-ink)">9</text>
</g>
${spark(70, 300, 9)}${spark(330, 110, 12)}${spark(300, 52, 6)}${spark(52, 54, 7)}${spark(352, 320, 7)}
<circle cx="340" cy="190" r="3" style="fill:var(--a-wing-1)"/><circle cx="40" cy="230" r="3" style="fill:var(--a-gold)"/><circle cx="250" cy="40" r="2.5" style="fill:var(--a-wing-1)"/>
</svg>`;
}

/** Lazy tape: a row of values where only the first few were ever pulled. */
export function artTape(p = 'tp') {
  let cells = '';
  for (let i = 0; i < 9; i++) {
    const x = 24 + i * 40;
    const on = i < 4;
    cells += on
      ? `<rect x="${x}" y="54" width="32" height="32" rx="9" fill="url(#${p}on)" class="tape-on" style="animation-delay:${i * 0.35}s"/><text x="${x + 16}" y="75" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" font-weight="700" style="fill:var(--a-ink)">${i}</text>`
      : `<rect x="${x}" y="54" width="32" height="32" rx="9" fill="none" style="stroke:var(--a-line)" stroke-width="2" stroke-dasharray="4 4" opacity="${(1 - (i - 4) * 0.16).toFixed(2)}"/>`;
  }
  return `<svg viewBox="0 0 400 130" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art">
<defs>${lin(`${p}on`, '--a-gold-hi', '--a-gold')}${glow(`${p}g`, '--a-gold', 0.5)}</defs>
<ellipse cx="96" cy="70" rx="110" ry="46" fill="url(#${p}g)"/>
${cells}
<path d="M186 36Q240 10 300 30" fill="none" style="stroke:var(--a-wing-1)" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round"/>
<text x="24" y="114" font-family="ui-monospace, monospace" font-size="12" style="fill:var(--a-muted)">take(naturals(), 4)</text>
<text x="376" y="114" text-anchor="end" font-family="ui-monospace, monospace" font-size="12" style="fill:var(--a-muted)">never computed</text>
</svg>`;
}

/** An iterator box whose lid closes, with a return() arrow. */
export function artClose(p = 'cl') {
  return `<svg viewBox="0 0 220 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art">
<defs>${lin(`${p}box`, '--a-wing-1', '--a-wing-3')}${lin(`${p}lid`, '--a-wing-hi', '--a-wing-1')}${glow(`${p}g`, '--a-wing-1', 0.35)}</defs>
<ellipse cx="110" cy="90" rx="100" ry="56" fill="url(#${p}g)"/>
<ellipse cx="110" cy="136" rx="58" ry="7" style="fill:var(--a-shadow)" opacity=".18"/>
<path d="M62 70H158V122Q158 132 148 132H72Q62 132 62 122Z" fill="url(#${p}box)"/>
<path d="M62 70H158" style="stroke:var(--a-wing-hi)" stroke-width="3" opacity=".6"/>
<g class="art-lid"><path d="M56 58Q56 50 64 50H156Q164 50 164 58V66H56Z" fill="url(#${p}lid)"/></g>
<circle cx="88" cy="98" r="8" style="fill:var(--a-gold)"/><circle cx="110" cy="98" r="8" style="fill:var(--a-gold)" opacity=".7"/><circle cx="132" cy="98" r="8" fill="none" style="stroke:var(--a-gold)" stroke-width="2.5" stroke-dasharray="3 3"/>
<path d="M176 92Q200 60 176 30" fill="none" style="stroke:var(--a-gold)" stroke-width="4" stroke-linecap="round"/>
<path d="M168 36L178 26L184 40Z" style="fill:var(--a-gold)"/>
<text x="196" y="22" text-anchor="end" font-family="ui-monospace, monospace" font-size="12" font-weight="700" style="fill:var(--a-fg)">return()</text>
${spark(34, 40, 7)}${spark(196, 120, 5)}
</svg>`;
}

/** A switch between the native helper and the spec code. */
export function artSwitch(p = 'sw') {
  return `<svg viewBox="0 0 220 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art">
<defs>${lin(`${p}a`, '--a-gold-hi', '--a-gold')}${lin(`${p}b`, '--a-wing-1', '--a-wing-3')}${glow(`${p}g`, '--a-gold', 0.4)}</defs>
<ellipse cx="110" cy="76" rx="96" ry="60" fill="url(#${p}g)"/>
<rect x="30" y="26" width="108" height="40" rx="12" fill="url(#${p}a)"/>
<text x="84" y="51" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" font-weight="700" style="fill:var(--a-ink)">native</text>
<rect x="82" y="86" width="108" height="40" rx="12" fill="url(#${p}b)"/>
<text x="136" y="111" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" font-weight="700" fill="#fff">spec code</text>
<path d="M150 46Q186 46 186 78" fill="none" style="stroke:var(--a-line)" stroke-width="2.5" stroke-dasharray="3 5"/>
<path transform="translate(-74 2)" d="M120 74L104 100H116L108 122L132 92H118L128 74Z" style="fill:var(--a-gold);stroke:var(--a-ink)" stroke-width="2" stroke-linejoin="round"/>
</svg>`;
}

/** A balance: a feather outweighs a stack of blocks (it is the small one). */
export function artScale(p = 'sc') {
  return `<svg viewBox="0 0 220 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art">
<defs>${lin(`${p}f`, '--a-wing-hi', '--a-wing-1')}${lin(`${p}k`, '--a-muted', '--a-line')}</defs>
<path d="M110 40V128M80 132H140" style="stroke:var(--a-fg)" stroke-width="4" stroke-linecap="round" opacity=".7"/>
<g transform="rotate(12 110 40)">
  <path d="M30 40H190" style="stroke:var(--a-fg)" stroke-width="4" stroke-linecap="round" opacity=".7"/>
  <path d="M30 40L14 74H46ZM190 40L174 74H206Z" fill="none" style="stroke:var(--a-fg)" stroke-width="2" opacity=".45"/>
  <path d="M12 74H48Q48 86 30 86Q12 86 12 74Z" style="fill:var(--a-wing-1)" opacity=".35"/>
  <path d="M172 74H208Q208 86 190 86Q172 86 172 74Z" style="fill:var(--a-line)" opacity=".5"/>
  <path d="M24 70Q24 52 40 46Q34 58 34 70Z" fill="url(#${p}f)"/>
  <rect x="176" y="46" width="28" height="28" rx="4" fill="url(#${p}k)"/><rect x="180" y="26" width="20" height="20" rx="4" fill="url(#${p}k)" opacity=".8"/>
</g>
<text x="30" y="122" font-family="ui-monospace, monospace" font-size="12" font-weight="700" style="fill:var(--a-wing-1)">2.6 kB</text>
</svg>`;
}

/** Empty playground: a dim lamp and a resting moth. */
export function artEmpty(p = 'em') {
  return `<svg viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art">
<defs>${lin(`${p}w`, '--a-wing-1', '--a-wing-3')}</defs>
<path d="M60 92Q100 70 140 92" fill="none" style="stroke:var(--a-line)" stroke-width="2" stroke-dasharray="4 5"/>
<g transform="translate(78 44)"><path d="M22 20C14 6 0 2 -2 10 -3 18 8 24 22 24Z" fill="url(#${p}w)"/><path d="M22 20C30 6 44 2 46 10 47 18 36 24 22 24Z" fill="url(#${p}w)"/><ellipse cx="22" cy="24" rx="5" ry="12" style="fill:var(--a-ink)"/><path d="M18 14Q20 16 22 14M23 14Q25 16 27 14" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/></g>
<text x="138" y="40" font-family="ui-monospace, monospace" font-size="13" style="fill:var(--a-muted)">z</text><text x="148" y="28" font-family="ui-monospace, monospace" font-size="10" style="fill:var(--a-muted)">z</text>
</svg>`;
}

/** Closing band: the moth heading for a big lamp, values trailing behind. */
export function artLamp(p = 'lp') {
  let trail = '';
  for (let i = 0; i < 6; i++) trail += `<circle cx="${40 + i * 34}" cy="${150 - i * 14 + (i % 2) * 6}" r="${5 + i}" style="fill:var(--a-gold)" opacity="${(0.25 + i * 0.12).toFixed(2)}"/>`;
  return `<svg viewBox="0 0 420 220" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art">
<defs>${glow(`${p}g`, '--a-gold', 0.9)}${lin(`${p}w`, '--a-wing-1', '--a-wing-3')}${lin(`${p}b`, '--a-gold-hi', '--a-gold')}</defs>
<circle cx="340" cy="90" r="90" fill="url(#${p}g)" class="art-pulse"/>
<path d="M340 0V44" style="stroke:var(--a-fg)" stroke-width="3" opacity=".5"/>
<path d="M316 44H364L372 70H308Z" style="fill:var(--a-ink)"/>
<circle cx="340" cy="86" r="22" fill="url(#${p}b)"/>
${trail}
<g transform="translate(206 58) rotate(-14) scale(1.5)"><g class="art-bob">
  <path d="M30 30C14 4 -10 -4 -14 10 -16 24 4 36 30 38Z" fill="url(#${p}w)"/>
  <path d="M30 30C46 4 70 -4 74 10 76 24 56 36 30 38Z" fill="url(#${p}w)"/>
  <circle cx="2" cy="16" r="7" style="fill:var(--a-ink)"/><circle cx="2" cy="16" r="4" fill="none" style="stroke:var(--a-gold)" stroke-width="2"/>
  <circle cx="58" cy="16" r="7" style="fill:var(--a-ink)"/><circle cx="58" cy="16" r="4" fill="none" style="stroke:var(--a-gold)" stroke-width="2"/>
  <ellipse cx="30" cy="36" rx="7" ry="20" style="fill:var(--a-ink)"/>
  <circle cx="30" cy="16" r="8" style="fill:var(--a-ink)"/><circle cx="33" cy="15" r="2.4" fill="#fff"/>
  <path d="M27 9Q22 -4 12 -8M33 9Q38 -4 48 -8" fill="none" style="stroke:var(--a-gold)" stroke-width="2.2" stroke-linecap="round"/>
</g></g>
${spark(120, 40, 8)}${spark(400, 190, 7)}${spark(250, 190, 5)}
</svg>`;
}

/** 404: the moth flies off along a looping dotted path. */
export function art404(p = 'nf') {
  return `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art">
<defs>${lin(`${p}w`, '--a-wing-1', '--a-wing-3')}</defs>
<path d="M20 170C80 170 90 90 140 100S170 170 210 140 250 40 300 30" fill="none" style="stroke:var(--a-line)" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
<g transform="translate(244 26) rotate(18)"><g class="art-bob">
  <path d="M30 30C14 4 -10 -4 -14 10 -16 24 4 36 30 38Z" fill="url(#${p}w)"/>
  <path d="M30 30C46 4 70 -4 74 10 76 24 56 36 30 38Z" fill="url(#${p}w)"/>
  <ellipse cx="30" cy="36" rx="7" ry="20" style="fill:var(--a-ink)"/>
  <circle cx="30" cy="16" r="8" style="fill:var(--a-ink)"/>
  <path d="M27 9Q22 -4 12 -8M33 9Q38 -4 48 -8" fill="none" style="stroke:var(--a-gold)" stroke-width="2.2" stroke-linecap="round"/>
</g></g>
<text x="20" y="120" font-family="ui-monospace, monospace" font-size="54" font-weight="700" style="fill:var(--a-wing-1)" opacity=".25">404</text>
${spark(60, 40, 8)}${spark(180, 30, 5)}
</svg>`;
}
