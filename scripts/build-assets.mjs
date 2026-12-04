// Writes the brand SVGs (logo, favicon, banners, social card) from one moth
// drawing, so every asset stays in sync. Run: node scripts/build-assets.mjs

import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { moth, COLORS } from '../site/moth.js';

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
const MONO = `font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"`;

/**
 * A row of dots: filled ones were pulled, outlined ones were never asked for.
 * @param {number} x @param {number} y @param {number} pulled @param {number} total
 * @param {string} on @param {string} off
 */
const lazyRow = (x, y, pulled, total, on, off) =>
  Array.from({ length: total }, (_, i) =>
    i < pulled
      ? `<circle cx="${x + i * 30}" cy="${y}" r="8" fill="${on}"/>`
      : `<circle cx="${x + i * 30}" cy="${y}" r="7" fill="none" stroke="${off}" stroke-width="2" opacity="${(1 - (i - pulled) / (total - pulled + 2)).toFixed(2)}"/>`,
  ).join('');

/** @param {'light' | 'dark'} mode @param {number} w @param {number} h */
function card(mode, w, h) {
  const dark = mode === 'dark';
  const bg1 = dark ? '#0d0a22' : '#fbf9ff';
  const bg2 = dark ? '#1d1546' : '#f1ecff';
  const glow = dark ? '#7c5cff' : '#c7b8ff';
  const glow2 = dark ? '#ffc145' : '#ffe2a6';
  const text = dark ? '#f4f1ff' : '#1c1838';
  const sub = dark ? '#c9c2f0' : '#4a4470';
  const grid = dark ? '#ffffff' : '#1c1838';
  const scale = h * 0.0072;
  const mothSize = 64 * scale;
  const mx = w * 0.07;
  const my = (h - mothSize) / 2;
  const tx = mx + mothSize + w * 0.045;
  const unit = Math.min(h, w / 3.2);
  const big = Math.round(unit * 0.24);
  const small = Math.round(unit * 0.058);
  const ty = h * 0.47;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="t">
<title id="t">itermoth: Iterator helpers today, exactly as the spec defines them.</title>
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${bg1}"/>
    <stop offset="1" stop-color="${bg2}"/>
  </linearGradient>
  <radialGradient id="g1" cx="0.18" cy="0.5" r="0.45">
    <stop offset="0" stop-color="${glow}" stop-opacity="${dark ? 0.45 : 0.6}"/>
    <stop offset="1" stop-color="${glow}" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="g2" cx="0.9" cy="0.1" r="0.5">
    <stop offset="0" stop-color="${glow2}" stop-opacity="${dark ? 0.22 : 0.5}"/>
    <stop offset="1" stop-color="${glow2}" stop-opacity="0"/>
  </radialGradient>
  <pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse">
    <circle cx="2" cy="2" r="1.2" fill="${grid}" opacity="${dark ? 0.09 : 0.08}"/>
  </pattern>
</defs>
<rect width="${w}" height="${h}" fill="url(#bg)"/>
<rect width="${w}" height="${h}" fill="url(#dots)"/>
<rect width="${w}" height="${h}" fill="url(#g1)"/>
<rect width="${w}" height="${h}" fill="url(#g2)"/>
<g fill="none" stroke="${glow}" stroke-opacity="${dark ? 0.35 : 0.5}" stroke-width="1.5">
  <circle cx="${mx + mothSize / 2}" cy="${h / 2}" r="${mothSize * 0.62}"/>
  <circle cx="${mx + mothSize / 2}" cy="${h / 2}" r="${mothSize * 0.78}" stroke-dasharray="4 10"/>
</g>
<g transform="translate(${mx} ${my}) scale(${scale})">${moth()}</g>
<text x="${tx}" y="${ty}" ${FONT} font-size="${big}" font-weight="800" letter-spacing="-2" fill="${text}">itermoth</text>
<text x="${tx + 4}" y="${ty + small * 1.7}" ${FONT} font-size="${small}" font-weight="500" fill="${sub}">Iterator helpers today, exactly as the spec defines them.</text>
<g transform="translate(${tx + 4} ${ty + small * 3.2})">
  <rect width="${small * 8.4}" height="${small * 1.7}" rx="${small * 0.85}" fill="${dark ? '#ffffff' : '#1c1838'}" fill-opacity="${dark ? 0.08 : 0.06}" stroke="${glow}" stroke-opacity="0.6"/>
  <text x="${small * 0.7}" y="${small * 1.15}" ${MONO} font-size="${small * 0.82}" fill="${text}"><tspan fill="${COLORS.wing}">$</tspan> npm i itermoth</text>
</g>
<g transform="translate(${tx + small * 10} ${ty + small * 4.05})">${lazyRow(0, 0, 3, 8, COLORS.gold, glow)}</g>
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
