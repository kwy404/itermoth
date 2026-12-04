// Writes the brand SVGs (logo, favicon, banners, social card) from one moth
// drawing, so every asset stays in sync. Run: node scripts/build-assets.mjs

import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { moth } from '../site/moth.js';

const root = fileURLToPath(new URL('..', import.meta.url));

const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-labelledby="t">
<title id="t">itermoth</title>
${moth()}
</svg>
`;

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
${moth()}
</svg>
`;

const FONT = `font-family="system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"`;
const SERIF = `font-family="'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, 'Times New Roman', serif"`;
const MONO = `font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"`;

/** Deterministic pseudo random numbers, so the drawings are stable. @param {number} seed */
function rng(seed) {
  let x = seed >>> 0;
  return () => {
    x = (x + 0x6d2b79f5) >>> 0;
    let t = x;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Point on a cubic Bezier. @param {number[][]} p @param {number} t */
const bez = (p, t) => {
  const u = 1 - t;
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1].map((i) => k.reduce((acc, kk, j) => acc + kk * p[j][i], 0));
};

/**
 * The README banner and the social card: the night garden (dark) or the
 * dawn garden (light). A lamp hangs over a jar on the right; glowing spores
 * drift along a path into the jar; a moth circles the lamp.
 * @param {'light' | 'dark'} mode @param {number} w @param {number} h
 */
function card(mode, w, h) {
  const dark = mode === 'dark';
  const c = dark
    ? { sky1: '#07060f', sky2: '#1a0f33', text: '#f4f0ff', sub: '#c3bbe6', lamp: '#ffc857', core: '#fff1c4', spore: '#7cf5d0', moth: '#b9a3ff', leaf: '#0b2423', leaf2: '#123a33', cord: '#4b4278', glass: '#efeaff', shade: '#2a1f4e', pill: '#ffffff' }
    : { sky1: '#fff6ea', sky2: '#efe4ff', text: '#22163a', sub: '#5a4f78', lamp: '#e9a02a', core: '#fff3cf', spore: '#14a386', moth: '#6b4fd8', leaf: '#8db596', leaf2: '#5e8a6c', cord: '#8b7fae', glass: '#22163a', shade: '#4a3a7a', pill: '#22163a' };
  const r = rng(11);
  const unit = Math.min(h, w / 3.2);
  const big = Math.round(unit * 0.25);
  const small = Math.round(unit * 0.058);
  const tx = w * 0.07;
  const ty = h * 0.44;
  const lx = w * 0.85;
  const ly = h * 0.3;
  const jy = h * 0.6;
  const js = h / 400;
  let stars = '';
  if (dark) {
    for (let i = 0; i < 70; i++) stars += `<circle cx="${(r() * w).toFixed(0)}" cy="${(r() * h * 0.7).toFixed(0)}" r="${(r() * 1.3 + 0.3).toFixed(1)}" fill="#fff1c4" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`;
  }
  const path = [[tx, h * 0.9], [w * 0.36, h * 0.98], [w * 0.55, h * 0.62], [lx - 50 * js, jy + 4 * js]];
  let spores = '';
  for (let i = 0; i < 11; i++) {
    const t = 0.08 + i * 0.082;
    const [x, y] = bez(path, t);
    const rr = (3 + t * 4) * js;
    spores += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(rr * 3).toFixed(1)}" fill="url(#sp)"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${c.spore}"/>`;
  }
  let hill = `M0 ${h}V${(h * 0.88).toFixed(0)}`;
  for (let x = 0; x < w; x += w / 16) hill += `Q${(x + w / 32).toFixed(0)} ${(h * (0.8 + r() * 0.06)).toFixed(0)} ${(x + w / 16).toFixed(0)} ${(h * (0.87 + r() * 0.04)).toFixed(0)}`;
  hill += `V${h}Z`;
  const jar = `<g transform="translate(${lx.toFixed(1)} ${jy.toFixed(1)}) scale(${js.toFixed(3)})">
  <circle cy="40" r="70" fill="url(#sp)"/>
  <path d="M-24 0H24V10Q38 18 38 40V72Q38 86 24 86H-24Q-38 86 -38 72V40Q-38 18 -24 10Z" fill="${c.spore}" fill-opacity=".08" stroke="${c.glass}" stroke-opacity=".5" stroke-width="2.5"/>
  <path d="M-28 -8H28V2H-28Z" fill="${c.shade}"/>
  <circle cx="-14" cy="70" r="7" fill="${c.spore}"/><circle cx="6" cy="72" r="7" fill="${c.spore}"/><circle cx="22" cy="64" r="6" fill="${c.spore}"/><circle cx="-4" cy="56" r="6" fill="${c.spore}"/><circle cx="-20" cy="52" r="5" fill="${c.spore}"/>
</g>`;
  const lampG = `<g transform="translate(${lx.toFixed(1)} ${ly.toFixed(1)}) scale(${js.toFixed(3)})">
  <path d="M0 ${(-ly / js).toFixed(0)}V-22" stroke="${c.cord}" stroke-width="2"/>
  <path d="M-34 14Q-32 -20 0 -22Q32 -20 34 14Z" fill="${c.shade}"/>
  <circle cy="22" r="14" fill="${c.core}"/>
</g>`;
  const mx = lx - 120 * js;
  const my = ly - 10 * js;
  const ms = 0.95 * js;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="t">
<title id="t">itermoth: Iterator helpers today, exactly as the spec defines them.</title>
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.sky1}"/><stop offset="1" stop-color="${c.sky2}"/></linearGradient>
  <radialGradient id="lg"><stop offset="0" stop-color="${c.lamp}" stop-opacity="${dark ? 0.55 : 0.6}"/><stop offset=".4" stop-color="${c.lamp}" stop-opacity="${dark ? 0.2 : 0.25}"/><stop offset="1" stop-color="${c.lamp}" stop-opacity="0"/></radialGradient>
  <radialGradient id="sp"><stop offset="0" stop-color="${c.spore}" stop-opacity=".5"/><stop offset="1" stop-color="${c.spore}" stop-opacity="0"/></radialGradient>
  <radialGradient id="mg"><stop offset="0" stop-color="${c.moth}" stop-opacity=".45"/><stop offset="1" stop-color="${c.moth}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${w}" height="${h}" fill="url(#bg)"/>
${stars}
<circle cx="${lx.toFixed(1)}" cy="${(ly + 30 * js).toFixed(1)}" r="${(h * 0.5).toFixed(1)}" fill="url(#lg)"/>
<path d="${hill}" fill="${c.leaf}"/>
<path d="M${path[0][0]} ${path[0][1]}C${path.slice(1).map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' ')}" fill="none" stroke="${c.moth}" stroke-opacity=".55" stroke-width="${(1.6 * js).toFixed(1)}" stroke-dasharray="${(2 * js).toFixed(1)} ${(8 * js).toFixed(1)}" stroke-linecap="round"/>
${spores}
${lampG}
${jar}
<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="${(46 * js).toFixed(1)}" fill="url(#mg)"/>
<g transform="translate(${(mx - 32 * ms).toFixed(1)} ${(my - 32 * ms).toFixed(1)}) scale(${ms.toFixed(3)}) rotate(-14 32 32)">${moth()}</g>
<text x="${tx}" y="${ty}" ${SERIF} font-size="${big}" font-style="italic" font-weight="400" fill="${c.text}">itermoth</text>
<text x="${tx + 2}" y="${(ty + small * 1.8).toFixed(1)}" ${FONT} font-size="${small}" font-weight="500" fill="${c.sub}">Iterator helpers today, exactly as the spec defines them.</text>
<g transform="translate(${tx + 2} ${(ty + small * 3.1).toFixed(1)})">
  <rect width="${small * 8.4}" height="${small * 1.75}" rx="${small * 0.875}" fill="${c.pill}" fill-opacity="${dark ? 0.07 : 0.05}" stroke="${c.lamp}" stroke-opacity=".6"/>
  <text x="${small * 0.75}" y="${small * 1.17}" ${MONO} font-size="${small * 0.82}" fill="${c.text}"><tspan fill="${c.spore}">$</tspan> npm i itermoth</text>
</g>
</svg>
`;
}

mkdirSync(root + 'assets', { recursive: true });
mkdirSync(root + 'docs', { recursive: true });
writeFileSync(root + 'assets/logo.svg', logo);
writeFileSync(root + 'docs/favicon.svg', favicon);
writeFileSync(root + 'assets/banner-light.svg', card('light', 1280, 400));
writeFileSync(root + 'assets/banner-dark.svg', card('dark', 1280, 400));
writeFileSync(root + 'docs/og.svg', card('dark', 1200, 630));
console.log('assets written');
