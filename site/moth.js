// The itermoth mascot: a moth on a 64 x 64 grid, drawn as flat SVG. Shared by
// scripts/build-assets.mjs (logo, banners) and scripts/build-site.mjs (page).

export const COLORS = {
  wing: '#7c5cff',
  wingDeep: '#5b3fe0',
  gold: '#ffc145',
  ink: '#1c1838',
};

/**
 * The moth on a 64 x 64 grid: four wings, each carrying a looping ring
 * pattern (the "loops" of iteration), a segmented body and curled antennae.
 * @param {{ wing?: string, wingDeep?: string, gold?: string, ink?: string }} [c]
 */
export function moth(c = COLORS) {
  const { wing, wingDeep, gold, ink } = { ...COLORS, ...c };
  // Antenna: a curved shaft with comb barbs, the feathered look of a moth.
  const barbs = [
    [26.6, 14.6, 23.6, 15.6],
    [25, 12, 21.6, 12.4],
    [23, 9.9, 19.8, 9.4],
    [20.8, 8.3, 18.4, 6.7],
    [26.6, 14.6, 26.2, 11.4],
    [25, 12, 24.8, 8.9],
    [23, 9.9, 23.4, 7],
  ]
    .map(([x1, y1, x2, y2]) => `M${x1} ${y1}L${x2} ${y2}`)
    .join('');
  const half = `
    <path d="M30.5 27.5C25 17 14 8.5 5.5 6.5 2.5 6 1.2 8.5 2.2 12 4.5 21.5 13 31 30.5 32.5Z" fill="${wing}"/>
    <path d="M30.5 35.5C20 35 9.5 39 9 47.5 8.7 55 17 57.5 23 53 27 50 29.5 44 30.5 39Z" fill="${wingDeep}"/>
    <circle cx="14.5" cy="17.5" r="7" fill="${ink}"/>
    <circle cx="14.5" cy="17.5" r="4.6" fill="none" stroke="${gold}" stroke-width="2.2"/>
    <circle cx="14.5" cy="17.5" r="1.7" fill="${gold}"/>
    <circle cx="18.5" cy="46.5" r="4" fill="none" stroke="${gold}" stroke-width="2"/>
    <circle cx="18.5" cy="46.5" r="1.3" fill="${gold}"/>
    <path d="M30.2 18C28.5 13 24 8.5 19 6" fill="none" stroke="${gold}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="${barbs}" stroke="${gold}" stroke-width="1.1" stroke-linecap="round"/>`;
  return `<g>
  <g class="wing-l">${half}</g>
  <g class="wing-r" transform="translate(64 0) scale(-1 1)">${half}</g>
  <ellipse cx="32" cy="35" rx="4" ry="13.5" fill="${ink}"/>
  <path d="M28.6 31h6.8M28.3 36h7.4M28.8 41h6.4" stroke="${gold}" stroke-width="1.4" stroke-linecap="round"/>
  <circle cx="32" cy="20.5" r="4" fill="${ink}"/>
  <circle cx="30.4" cy="19.8" r="0.9" fill="${gold}"/>
  <circle cx="33.6" cy="19.8" r="0.9" fill="${gold}"/>
</g>`;
}
