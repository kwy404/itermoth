// Hand written SVG illustrations for the night garden site. Colors come from
// CSS custom properties (--g-*), so every drawing has a night and a dawn
// version. Ids are prefixed per drawing so several can share a page.

/** @param {string} id @param {string} c @param {number} [o] */
const glow = (id, c, o = 1) =>
  `<radialGradient id="${id}"><stop offset="0" style="stop-color:var(${c});stop-opacity:${o}"/><stop offset=".35" style="stop-color:var(${c});stop-opacity:${(o * 0.45).toFixed(2)}"/><stop offset="1" style="stop-color:var(${c});stop-opacity:0"/></radialGradient>`;
/** @param {string} id @param {string} a @param {string} b @param {string} [dir] */
const lin = (id, a, b, dir = 'x1="0" y1="0" x2="0" y2="1"') =>
  `<linearGradient id="${id}" ${dir}><stop offset="0" style="stop-color:var(${a})"/><stop offset="1" style="stop-color:var(${b})"/></linearGradient>`;
/** Soft bloom filter. @param {string} id @param {number} [d] */
const bloom = (id, d = 4) =>
  `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${d}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

/** Deterministic pseudo random numbers so the drawings are stable between builds. @param {number} seed */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fern frond from (x, y) of height h, leaning by `lean`. @param {number} x @param {number} y @param {number} h @param {number} lean */
function fern(x, y, h, lean) {
  let d = '';
  const steps = 11;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const px = x + lean * t * t * h * 0.5;
    const py = y - t * h;
    const len = (1 - t) * h * 0.32 + 4;
    d += `M${px.toFixed(1)} ${py.toFixed(1)}q${(-len * 0.6).toFixed(1)} ${(-len * 0.1).toFixed(1)} ${(-len).toFixed(1)} ${(len * 0.35).toFixed(1)}M${px.toFixed(1)} ${py.toFixed(1)}q${(len * 0.6).toFixed(1)} ${(-len * 0.1).toFixed(1)} ${len.toFixed(1)} ${(len * 0.35).toFixed(1)}`;
  }
  return `<path d="M${x.toFixed(1)} ${y}Q${(x + lean * h * 0.2).toFixed(1)} ${(y - h * 0.6).toFixed(1)} ${(x + lean * h * 0.5).toFixed(1)} ${(y - h).toFixed(1)}${d}" fill="none" stroke-width="3" stroke-linecap="round"/>`;
}

/** A glowing mushroom. @param {number} x @param {number} y @param {number} s @param {string} p */
const mushroom = (x, y, s, p) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="-30" rx="44" ry="30" fill="url(#${p}spore)" class="g-breathe"/><path d="M-4 0Q-6 -14 -3 -22H3Q6 -14 4 0Z" style="fill:var(--g-stem)"/><path d="M-20 -22Q-18 -40 0 -42Q18 -40 20 -22Q0 -26 -20 -22Z" style="fill:var(--g-spore)"/><circle cx="-7" cy="-31" r="2" style="fill:var(--g-core)" opacity=".8"/><circle cx="6" cy="-34" r="1.5" style="fill:var(--g-core)" opacity=".7"/></g>`;

/**
 * Backdrop for the hero: stars (or dawn haze), the moon, a far tree line,
 * ferns and glowing mushrooms along the bottom. viewBox 1440x900, "slice".
 * @param {string} p id prefix
 */
export function gardenBackdrop(p = 'gb') {
  const r = rng(7);
  let stars = '';
  for (let i = 0; i < 90; i++) {
    const x = r() * 1440;
    const y = r() * 520;
    const s = r() * 1.6 + 0.4;
    stars += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(1)}" class="g-star" style="animation-delay:${(-r() * 6).toFixed(1)}s"/>`;
  }
  let trees = 'M0 900V640';
  for (let x = 0; x < 1440; x += 40) {
    const h = 640 + Math.sin(x / 130) * 30 + Math.sin(x / 47) * 14 + r() * 18;
    trees += `Q${x + 20} ${(h - 30 - r() * 30).toFixed(0)} ${x + 40} ${h.toFixed(0)}`;
  }
  trees += 'V900Z';
  let ferns = '';
  for (let i = 0; i < 26; i++) {
    const x = (i / 25) * 1440 + (r() - 0.5) * 40;
    const nearEdge = Math.min(x, 1440 - x) < 380;
    const h = (nearEdge ? 150 : 70) + r() * (nearEdge ? 120 : 50);
    ferns += fern(x, 905, h, (r() - 0.5) * 1.4);
  }
  return `<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="g-backdrop">
<defs>${glow(`${p}spore`, '--g-spore', 0.55)}${glow(`${p}moon`, '--g-moon', 0.9)}</defs>
<g class="g-stars">${stars}</g>
<circle cx="820" cy="130" r="120" fill="url(#${p}moon)" class="g-moonglow"/>
<circle cx="820" cy="130" r="26" style="fill:var(--g-moon)" opacity=".9" class="g-moonglow"/>
<path d="${trees}" style="fill:var(--g-leaf-far)"/>
<g style="stroke:var(--g-leaf)" class="g-sway">${ferns}</g>
${mushroom(118, 900, 1.3, p)}${mushroom(176, 905, 0.8, p)}${mushroom(1290, 902, 1.1, p)}${mushroom(1360, 906, 1.6, p)}${mushroom(1236, 906, 0.7, p)}
<path d="M0 900V860Q120 836 240 858T480 862T720 852T960 864T1200 850T1440 858V900Z" style="fill:var(--g-leaf)"/>
</svg>`;
}

/**
 * The mascot: a luminous moth with loop eyespots on its wings, lit from
 * inside. viewBox 0 0 240 200.
 * @param {string} p id prefix
 */
export function mothGlow(p = 'mg') {
  const wing = `
    <path d="M118 92C96 50 52 18 24 30 4 40 10 82 40 102 64 118 98 116 118 104Z" fill="url(#${p}w1)"/>
    <path d="M118 92C96 50 52 18 24 30" fill="none" style="stroke:var(--g-core)" stroke-width="1.6" opacity=".7"/>
    <path d="M112 96C90 80 62 64 34 58M108 100C86 96 64 92 40 90M104 88C88 62 70 44 50 34" fill="none" style="stroke:var(--g-core)" stroke-width="1" opacity=".45"/>
    <circle cx="64" cy="66" r="15" fill="none" style="stroke:var(--g-lamp)" stroke-width="4"/>
    <path d="M64 51A15 15 0 1 1 51 58" fill="none" style="stroke:var(--g-core)" stroke-width="2"/>
    <circle cx="64" cy="66" r="4" style="fill:var(--g-core)"/>
    <path d="M118 108C96 112 70 128 70 150 70 168 90 172 104 158 116 146 120 126 120 112Z" fill="url(#${p}w2)"/>
    <circle cx="92" cy="146" r="7" fill="none" style="stroke:var(--g-pollen)" stroke-width="2.5"/>`;
  return `<svg viewBox="0 0 240 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art art-moth">
<defs>
  ${lin(`${p}w1`, '--g-moth', '--g-moth2', 'x1="1" y1="0" x2="0" y2="1"')}
  ${lin(`${p}w2`, '--g-moth2', '--g-pollen', 'x1="1" y1="0" x2="0" y2="1"')}
  ${glow(`${p}halo`, '--g-moth', 0.5)}
  ${bloom(`${p}b`, 3)}
</defs>
<ellipse cx="120" cy="104" rx="118" ry="92" fill="url(#${p}halo)"/>
<g filter="url(#${p}b)">
  <g class="g-wing-l">${wing}</g>
  <g class="g-wing-r">${wing}</g>
  <path d="M114 70Q100 40 84 30M126 70Q140 40 156 30" fill="none" style="stroke:var(--g-lamp)" stroke-width="2" stroke-linecap="round"/>
  <path d="M106 52l-7 1M100 44l-7 0M93 37l-6 -1M134 52l7 1M140 44l7 0M147 37l6 -1" style="stroke:var(--g-lamp)" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>
  <ellipse cx="120" cy="112" rx="9" ry="34" style="fill:var(--g-body)"/>
  <path d="M112 104h16M111 116h18M113 128h14" style="stroke:var(--g-lamp)" stroke-width="2" stroke-linecap="round" opacity=".85"/>
  <circle cx="120" cy="76" r="11" style="fill:var(--g-body)"/>
  <circle cx="115" cy="75" r="3" style="fill:var(--g-core)"/><circle cx="125" cy="75" r="3" style="fill:var(--g-core)"/>
</g>
</svg>`;
}

/** Hanging lamp with its glow. viewBox 0 0 200 320. @param {string} p */
export function lamp(p = 'lp') {
  return `<svg viewBox="0 0 200 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art art-lamp">
<defs>${glow(`${p}g`, '--g-lamp', 0.9)}${lin(`${p}shade`, '--g-shade', '--g-shade2')}${glow(`${p}c`, '--g-core', 1)}</defs>
<circle cx="100" cy="190" r="110" fill="url(#${p}g)" class="g-breathe"/>
<path d="M100 0V128" style="stroke:var(--g-cord)" stroke-width="2"/>
<path d="M92 126h16v10h-16z" style="fill:var(--g-shade2)"/>
<path d="M64 168Q66 136 100 134Q134 136 136 168Z" fill="url(#${p}shade)"/>
<path d="M70 160Q100 150 130 160" fill="none" style="stroke:var(--g-core)" stroke-width="1.5" opacity=".5"/>
<circle cx="100" cy="182" r="26" fill="url(#${p}c)"/>
<circle cx="100" cy="180" r="13" style="fill:var(--g-core)"/>
</svg>`;
}

/** Lazy: a stem with spores, only the first four lit. @param {string} p */
export function artTape(p = 'tp') {
  let s = '';
  const y = (/** @type {number} */ i) => (64 + Math.sin(i * 0.9) * 14).toFixed(1);
  for (let i = 0; i < 9; i++) {
    const x = 30 + i * 42;
    s += i < 4
      ? `<circle cx="${x}" cy="${y(i)}" r="16" fill="url(#${p}g)"/><circle cx="${x}" cy="${y(i)}" r="10" class="g-pop" style="fill:var(--g-spore);animation-delay:${i * 0.3}s"/><text x="${x}" y="${(Number(y(i)) + 4).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" style="fill:var(--g-on-spore)">${i}</text>`
      : `<circle cx="${x}" cy="${y(i)}" r="8" fill="none" style="stroke:var(--g-line)" stroke-width="1.5" stroke-dasharray="2 3" opacity="${(1 - (i - 4) * 0.17).toFixed(2)}"/>`;
  }
  return `<svg viewBox="0 0 400 130" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art">
<defs>${glow(`${p}g`, '--g-spore', 0.7)}</defs>
<path d="M10 64${Array.from({ length: 9 }, (_, i) => `L${30 + i * 42} ${y(i)}`).join('')}L396 64" fill="none" style="stroke:var(--g-stem)" stroke-width="2"/>
${s}
<text x="10" y="120" font-family="ui-monospace, monospace" font-size="11" style="fill:var(--g-muted)">take(naturals(), 4)</text>
</svg>`;
}

/** Close: a flower folding its petals shut, return(). @param {string} p */
export function artClose(p = 'cl') {
  const petal = (/** @type {number} */ a) => `<path d="M100 80Q84 50 100 24Q116 50 100 80Z" transform="rotate(${a} 100 80)" style="fill:var(--g-pollen)" opacity=".85"/>`;
  return `<svg viewBox="0 0 200 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art">
<defs>${glow(`${p}g`, '--g-pollen', 0.5)}</defs>
<circle cx="100" cy="74" r="66" fill="url(#${p}g)"/>
<path d="M100 80Q96 110 100 138" fill="none" style="stroke:var(--g-stem)" stroke-width="3"/>
<path d="M100 116Q120 100 136 108Q120 124 100 116Z" style="fill:var(--g-leaf2)"/>
<g class="g-fold">${petal(-40)}${petal(40)}</g>${petal(-14)}${petal(14)}
<circle cx="100" cy="78" r="7" style="fill:var(--g-lamp)"/>
<text x="140" y="36" font-family="ui-monospace, monospace" font-size="11" font-weight="700" style="fill:var(--g-ink)">return()</text>
</svg>`;
}

/** Native first: a lit lamp (native) and a lantern (spec code) on one branch. @param {string} p */
export function artSwitch(p = 'sw') {
  return `<svg viewBox="0 0 220 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art">
<defs>${glow(`${p}a`, '--g-lamp', 0.8)}${glow(`${p}b`, '--g-spore', 0.6)}</defs>
<path d="M6 24Q110 6 214 26" fill="none" style="stroke:var(--g-stem)" stroke-width="3"/>
<path d="M62 18V46M158 20V54" style="stroke:var(--g-cord)" stroke-width="1.5"/>
<circle cx="62" cy="68" r="46" fill="url(#${p}a)"/>
<path d="M46 58Q48 46 62 46Q76 46 78 58Z" style="fill:var(--g-shade)"/><circle cx="62" cy="66" r="9" style="fill:var(--g-core)"/>
<circle cx="158" cy="76" r="40" fill="url(#${p}b)"/>
<rect x="146" y="54" width="24" height="34" rx="9" fill="none" style="stroke:var(--g-spore)" stroke-width="2"/><circle cx="158" cy="72" r="6" style="fill:var(--g-spore)"/>
<text x="62" y="130" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" style="fill:var(--g-muted)">native</text>
<text x="158" y="130" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" style="fill:var(--g-muted)">spec code</text>
</svg>`;
}

/** Tiny: one seed resting on a leaf. @param {string} p */
export function artScale(p = 'sc') {
  return `<svg viewBox="0 0 200 130" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art">
<defs>${glow(`${p}g`, '--g-lamp', 0.7)}${lin(`${p}l`, '--g-leaf2', '--g-leaf', 'x1="0" y1="0" x2="1" y2="1"')}</defs>
<path d="M20 100Q60 40 180 50Q130 110 20 100Z" fill="url(#${p}l)"/>
<path d="M20 100Q100 70 180 50" fill="none" style="stroke:var(--g-core)" stroke-width="1.2" opacity=".5"/>
<circle cx="112" cy="62" r="26" fill="url(#${p}g)"/>
<ellipse cx="112" cy="64" rx="7" ry="9" style="fill:var(--g-lamp)"/>
<text x="20" y="124" font-family="ui-monospace, monospace" font-size="11" font-weight="700" style="fill:var(--g-ink)">2.6 kB</text>
</svg>`;
}

/** Empty chain in the playground: one dormant seed. @param {string} p */
export function artEmpty(p = 'em') {
  return `<svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art">
<defs>${glow(`${p}g`, '--g-spore', 0.4)}</defs>
<path d="M10 60Q60 40 110 60" fill="none" style="stroke:var(--g-line)" stroke-width="1.5" stroke-dasharray="3 4"/>
<circle cx="60" cy="40" r="20" fill="url(#${p}g)"/><ellipse cx="60" cy="42" rx="6" ry="8" style="fill:var(--g-spore)" opacity=".6"/>
</svg>`;
}

/** Closing band: the jar of gathered spores under the lamp, with resting moths. @param {string} p */
export function artLamp(p = 'cj') {
  const r = rng(3);
  let spores = '';
  for (let i = 0; i < 14; i++) spores += `<circle cx="${(84 + r() * 52).toFixed(0)}" cy="${(208 + r() * 50).toFixed(0)}" r="${(3 + r() * 3).toFixed(1)}" class="g-flicker" style="fill:var(--g-spore);animation-delay:${(-r() * 3).toFixed(1)}s"/>`;
  const mini = (/** @type {string} */ c) => `<path d="M0 0C-10 -16 -24 -16 -24 -6 -24 2 -12 6 0 4Z" style="fill:var(${c})"/><path d="M0 0C10 -16 24 -16 24 -6 24 2 12 6 0 4Z" style="fill:var(${c})"/><ellipse cx="0" cy="2" rx="2.5" ry="8" style="fill:var(--g-body)"/>`;
  return `<svg viewBox="0 0 220 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art">
<defs>${glow(`${p}g`, '--g-lamp', 0.9)}${glow(`${p}s`, '--g-spore', 0.6)}${glow(`${p}c`, '--g-core', 1)}</defs>
<circle cx="110" cy="96" r="90" fill="url(#${p}g)" class="g-breathe"/>
<path d="M110 0V60" style="stroke:var(--g-cord)" stroke-width="2"/>
<path d="M78 96Q80 62 110 60Q140 62 142 96Z" style="fill:var(--g-shade)"/>
<circle cx="110" cy="106" r="18" fill="url(#${p}c)"/><circle cx="110" cy="104" r="9" style="fill:var(--g-core)"/>
<circle cx="110" cy="236" r="64" fill="url(#${p}s)"/>
<path d="M80 180H140V196Q156 206 156 232V270Q156 286 140 286H80Q64 286 64 270V232Q64 206 80 196Z" fill="none" style="stroke:var(--g-glass)" stroke-width="3"/>
<path d="M76 172H144V182H76Z" style="fill:var(--g-shade)"/>
${spores}
<g transform="translate(150 140) rotate(20)">${mini('--g-moth')}</g>
<g transform="translate(58 150) rotate(-24) scale(.8)">${mini('--g-moth2')}</g>
</svg>`;
}

/** 404: an empty lamp hook and one moth drifting away. @param {string} p */
export function art404(p = 'nf') {
  return `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="art">
<defs>${glow(`${p}g`, '--g-moth', 0.5)}</defs>
<path d="M60 0V70" style="stroke:var(--g-cord)" stroke-width="2"/><path d="M60 70q0 12 -10 12" fill="none" style="stroke:var(--g-cord)" stroke-width="2"/>
<path d="M60 100C120 140 170 40 230 80S280 60 300 40" fill="none" style="stroke:var(--g-line)" stroke-width="2" stroke-dasharray="2 8" stroke-linecap="round"/>
<circle cx="286" cy="44" r="40" fill="url(#${p}g)"/>
<g transform="translate(286 44) rotate(24)"><g class="g-bob"><path d="M0 0C-12 -20 -30 -20 -30 -7 -30 3 -15 7 0 5Z" style="fill:var(--g-moth)"/><path d="M0 0C12 -20 30 -20 30 -7 30 3 15 7 0 5Z" style="fill:var(--g-moth)"/><ellipse cx="0" cy="3" rx="3" ry="10" style="fill:var(--g-body)"/></g></g>
<text x="40" y="200" font-family="Georgia, serif" font-style="italic" font-size="64" style="fill:var(--g-moth)" opacity=".35">404</text>
</svg>`;
}
