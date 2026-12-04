# itermoth site: design note

Direction: a bioluminescent night garden. Values are glowing spores that drift
along iterator paths; each helper is a flower gate on the path; the moth is
drawn to the lamp at the end of the chain. Light mode is the same garden at
dawn.

## Type

- Display: Fraunces (soft, slightly wonky optical serif, italic for emphasis).
  Large, light weights (300 to 500), never heavy and tight.
- Text: Hanken Grotesk, 400 and 600.
- Code and numbers: Martian Mono, narrow width.

## Palette

Night (dark): sky `#07060f` to `#140c2b`, foliage `#0b2423`, lamp gold
`#ffc857`, lamp core `#fff1c4`, moth lilac `#b9a3ff`, spore green `#7cf5d0`,
pollen rose `#ff7ad9`, ink `#efeaff`.

Dawn (light): sky `#fff6ea` to `#f1e7ff`, foliage sage `#5e8a6c`, lamp amber
`#c77700`, moth violet `#6b4fd8`, spore teal `#0f8f74`, pollen rose `#c93d86`,
ink `#22163a`.

## Grid and layout

No card grids. One winding garden path (an SVG line) runs down the whole page
and lights up as you scroll; sections are stops along it, set alternately to
the left and right of the path on wide screens and stacked beside a straight
path on phones. Content width 1180px, generous vertical rhythm (sections are
roughly one screen tall), text columns kept to about 60 characters.

## Hero concept

A full height night garden scene. A hanging lamp glows top right; foliage
silhouettes frame the bottom. From a seed pod on the left, numbered spores
(an infinite generator) drift along a path through three flower gates: map
recolors and renames each spore, filter lets only some through (the rest fall
and fade), take(5) opens for five spores and then folds its petals shut (that
is the `return()` call). The survivors gather in a glass jar under the lamp:
`toArray`. The run is computed by the real library in the page, and a counter
shows pulled values and the return() call.

## Motion

Slow and calm: spores drift, fireflies wander, the lamp breathes, the moth
circles the lamp. Everything stops under prefers-reduced-motion and the hero
shows its final state.

## Three signature interactions

1. Tend the gates: each hero gate is a button that cycles its callback
   (x * x, x + 1, x * 3; odd, even, multiple of 3; take 3, 5, 8) and replays
   the garden with the new chain.
2. Your pointer is a lamp: fireflies in the hero drift toward the cursor and
   scatter when it leaves.
3. The garden path lights up with scroll progress, and the stop markers glow
   as their section enters the view.

## Pieces

- Features: lanterns hanging from a vine at different string lengths; they
  sway on hover. Icons sit in round glowing seed chips.
- How to: three stops along a small trail, code beside each stop.
- Benchmarks: bars are light trails with a bright head.
- Code: field note panes with a glowing vein on the left, line numbers in
  faint mono.
- Closing band: the lamp, the jar and resting moths.
