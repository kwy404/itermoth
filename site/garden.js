// The hero garden: an infinite generator (the seed pod) releases numbered
// spores that drift through three flower gates, map, filter and take, into a
// jar under the lamp. The run is computed by the real library first, then
// played back. Each gate is a button that cycles its callback.

/**
 * @param {any} lib the itermoth public API
 */
export function setupGarden(lib) {
  const stage = document.getElementById('garden');
  if (!stage) return;
  const svg = /** @type {SVGSVGElement} */ (stage.querySelector('svg.stage-svg'));
  const tallyPulled = /** @type {HTMLElement} */ (stage.querySelector('[data-pulled]'));
  const tallyJar = /** @type {HTMLElement} */ (stage.querySelector('[data-jar]'));
  const tallyClosed = /** @type {HTMLElement} */ (stage.querySelector('[data-closed]'));
  const codeEl = /** @type {HTMLElement} */ (stage.querySelector('[data-chain]'));
  const buttons = /** @type {HTMLButtonElement[]} */ ([...stage.querySelectorAll('button[data-gate]')]);
  const lampEl = /** @type {HTMLElement | null} */ (stage.querySelector('.stage .lamp-hang'));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';

  const VARIANTS = {
    map: [
      { label: 'x => x * x', fn: (/** @type {number} */ x) => x * x },
      { label: 'x => x + 1', fn: (/** @type {number} */ x) => x + 1 },
      { label: 'x => x * 3', fn: (/** @type {number} */ x) => x * 3 },
    ],
    filter: [
      { label: 'x => x % 2', fn: (/** @type {number} */ x) => x % 2 },
      { label: 'x => x % 2 === 0', fn: (/** @type {number} */ x) => x % 2 === 0 },
      { label: 'x => x % 3 === 0', fn: (/** @type {number} */ x) => x % 3 === 0 },
    ],
    take: [{ label: '5', n: 5 }, { label: '3', n: 3 }, { label: '8', n: 8 }],
  };
  /** @type {Record<string, number>} */
  const pick = { map: 0, filter: 0, take: 0 };

  const LAYOUTS = {
    wide: {
      box: [1200, 520],
      pod: [60, 440],
      path: 'M60 440C200 450 300 396 420 414S650 476 750 404S880 236 980 262S1080 250 1110 236',
      jar: [1110, 244],
      gates: { map: 0.27, filter: 0.53, take: 0.78 },
    },
    tall: {
      box: [400, 660],
      pod: [70, 46],
      path: 'M70 46C70 140 330 110 320 210S80 300 90 390S200 530 296 556',
      jar: [300, 552],
      gates: { map: 0.27, filter: 0.53, take: 0.78 },
    },
  };

  /** @type {keyof typeof LAYOUTS} */
  let mode = 'wide';
  /** @type {SVGPathElement} */
  let trail;
  let total = 0;
  /** @type {Record<string, SVGGElement>} */
  let gateEls = {};
  /** @type {SVGGElement} */
  let sporeLayer;
  /** @type {SVGGElement} */
  let jarLayer;
  /** @type {SVGGElement} */
  let podEl;
  let runId = 0;

  /** @param {string} tag @param {Record<string, string | number>} attrs @param {Element} [parent] */
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    if (parent) parent.append(n);
    return n;
  };

  function build() {
    mode = innerWidth < 760 ? 'tall' : 'wide';
    const L = LAYOUTS[mode];
    stage.dataset.mode = mode;
    svg.setAttribute('viewBox', `0 0 ${L.box[0]} ${L.box[1]}`);
    svg.replaceChildren();
    const defs = el('defs', {}, svg);
    defs.innerHTML = '<radialGradient id="st-halo"><stop offset="0" style="stop-color:currentColor;stop-opacity:.55"/><stop offset="1" style="stop-color:currentColor;stop-opacity:0"/></radialGradient>';
    el('path', { d: L.path, class: 'trail-glow' }, svg);
    trail = /** @type {SVGPathElement} */ (el('path', { d: L.path, class: 'trail' }, svg));
    total = trail.getTotalLength();
    // Seed pod.
    podEl = /** @type {SVGGElement} */ (el('g', { class: 'pod', transform: `translate(${L.pod[0]} ${L.pod[1]})` }, svg));
    el('circle', { r: 46, fill: 'url(#st-halo)', class: 'halo' }, podEl);
    el('path', { d: 'M0 -26C18 -26 26 -6 22 10 18 24 6 30 0 30 -6 30 -18 24 -22 10 -26 -6 -18 -26 0 -26Z', class: 'pod-body' }, podEl);
    el('path', { d: 'M0 -22V26M-12 -16Q-4 4 -10 24M12 -16Q4 4 10 24', class: 'pod-vein' }, podEl);
    const inf = el('text', { y: 50, 'text-anchor': 'middle', class: 'stage-label' }, podEl);
    inf.textContent = 'naturals()';
    // Gates.
    gateEls = {};
    for (const [name, t] of Object.entries(L.gates)) {
      const pt = trail.getPointAtLength(total * t);
      const g = /** @type {SVGGElement} */ (el('g', { class: `gate gate-${name}`, transform: `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})` }, svg));
      el('circle', { r: 54, fill: 'url(#st-halo)', class: 'halo' }, g);
      const petals = el('g', { class: 'petals' }, g);
      for (let i = 0; i < 6; i++) el('path', { d: 'M0 -6Q-12 -24 0 -40Q12 -24 0 -6Z', transform: `rotate(${i * 60})` }, petals);
      el('circle', { r: 7, class: 'heart' }, g);
      gateEls[name] = g;
      const b = buttons.find((x) => x.dataset.gate === name);
      if (b) {
        b.style.left = `${((pt.x / L.box[0]) * 100).toFixed(2)}%`;
        b.style.top = `${((pt.y / L.box[1]) * 100).toFixed(2)}%`;
      }
    }
    // Jar.
    const [jx, jy] = L.jar;
    const jar = el('g', { class: 'jar', transform: `translate(${jx} ${jy})` }, svg);
    el('circle', { cy: 50, r: 70, fill: 'url(#st-halo)', class: 'halo' }, jar);
    el('path', { d: 'M-26 0H26V12Q42 22 42 46V82Q42 96 28 96H-28Q-42 96 -42 82V46Q-42 22 -26 12Z', class: 'jar-glass' }, jar);
    el('path', { d: 'M-30 -8H30V2H-30Z', class: 'jar-lid' }, jar);
    jarLayer = /** @type {SVGGElement} */ (el('g', {}, jar));
    const lbl = el('text', { y: 118, 'text-anchor': 'middle', class: 'stage-label' }, jar);
    lbl.textContent = 'toArray()';
    sporeLayer = /** @type {SVGGElement} */ (el('g', { class: 'spores' }, svg));
  }

  /** Hangs the lamp right above the jar, in page pixels. */
  function placeLamp() {
    if (!lampEl) return;
    const L = LAYOUTS[mode];
    const k = svg.getBoundingClientRect().width / L.box[0];
    if (!k) return;
    const w = (mode === 'wide' ? 190 : 150) * k;
    lampEl.style.width = `${w.toFixed(1)}px`;
    lampEl.style.left = `${(L.jar[0] * k - w / 2).toFixed(1)}px`;
    lampEl.style.top = `${((L.jar[1] - 8) * k - 0.9 * w - 64 * k).toFixed(1)}px`;
  }

  function chainCode() {
    const m = VARIANTS.map[pick.map].label;
    const f = VARIANTS.filter[pick.filter].label;
    const n = VARIANTS.take[pick.take].label;
    return `toArray(take(filter(map(naturals(), ${m}), ${f}), ${n}))`;
  }

  /** Runs the chain with the real library and records what happened. */
  function trace() {
    /** @type {{ v: number, m?: number, pass?: boolean }[]} */
    const events = [];
    let returned = false;
    let ended = false;
    function* naturals() {
      try {
        for (let n = 0; n < 200; n++) {
          events.push({ v: n });
          yield n;
        }
        ended = true;
      } finally {
        if (!ended) returned = true;
      }
    }
    const mf = VARIANTS.map[pick.map].fn;
    const ff = VARIANTS.filter[pick.filter].fn;
    const it = lib.take(
      lib.filter(
        lib.map(naturals(), (/** @type {number} */ x) => {
          const m = mf(x);
          events[events.length - 1].m = m;
          return m;
        }),
        (/** @type {number} */ x) => {
          const ok = Boolean(ff(x));
          events[events.length - 1].pass = ok;
          return ok;
        },
      ),
      VARIANTS.take[pick.take].n,
    );
    const result = lib.toArray(it);
    return { events, returned, result };
  }

  function label() {
    for (const b of buttons) {
      const g = /** @type {'map' | 'filter' | 'take'} */ (b.dataset.gate);
      const code = /** @type {HTMLElement} */ (b.querySelector('code'));
      code.textContent = `${g}(${VARIANTS[g][pick[g]].label})`;
    }
    codeEl.textContent = chainCode();
  }

  /** @param {number} pulled @param {number} jar @param {boolean} closed */
  const tally = (pulled, jar, closed) => {
    tallyPulled.textContent = String(pulled);
    tallyJar.textContent = String(jar);
    tallyClosed.classList.toggle('on', closed);
    gateEls.take?.classList.toggle('shut', closed);
    podEl?.classList.toggle('dim', closed);
  };

  /** @param {number} i @param {string} text */
  const jarSpore = (i, text) => {
    // Three to a row, rows stacked from the bottom of the jar.
    const row = Math.floor(i / 3);
    const x = ((i % 3) - 1) * 21 + (row % 2 ? 6 : -4);
    const y = 82 - row * 19;
    const g = el('g', { transform: `translate(${x} ${y})`, class: 'jarred' }, jarLayer);
    el('circle', { r: 9.5 }, g);
    const t = el('text', { y: 3, 'text-anchor': 'middle', 'font-size': text.length > 2 ? 6.5 : 8 }, g);
    t.textContent = text;
  };

  /** Plays one run. */
  function play() {
    const id = ++runId;
    const { events, returned } = trace();
    label();
    sporeLayer.replaceChildren();
    jarLayer.replaceChildren();
    tally(0, 0, false);
    const L = LAYOUTS[mode];
    if (still) {
      let k = 0;
      for (const e of events) if (e.pass) jarSpore(k++, String(e.m));
      tally(events.length, k, returned);
      return;
    }
    const speed = mode === 'wide' ? 300 : 170;
    const gap = 520;
    let pulled = 0;
    let jarred = 0;
    let alive = events.length;
    const finish = () => {
      if (id !== runId) return;
      tally(pulled, jarred, returned);
      setTimeout(() => {
        if (id === runId) play();
      }, 4200);
    };
    events.forEach((e, i) => {
      setTimeout(() => {
        if (id !== runId) return;
        pulled++;
        tally(pulled, jarred, false);
        const g = /** @type {SVGGElement} */ (el('g', { class: 'spore raw' }, sporeLayer));
        el('circle', { r: 18, fill: 'url(#st-halo)', class: 'halo' }, g);
        el('circle', { r: 10, class: 'core' }, g);
        const t = el('text', { y: 3.5, 'text-anchor': 'middle' }, g);
        t.textContent = String(e.v);
        const stopAt = e.pass ? 1 : L.gates.filter;
        let mapped = false;
        const t0 = performance.now();
        const step = (/** @type {number} */ now) => {
          if (id !== runId) return;
          const d = Math.min(stopAt * total, ((now - t0) / 1000) * speed);
          const pt = trail.getPointAtLength(d);
          g.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
          if (!mapped && d >= L.gates.map * total) {
            mapped = true;
            g.setAttribute('class', 'spore mapped');
            t.textContent = String(e.m);
            gateEls.map.classList.add('pulse');
            setTimeout(() => gateEls.map.classList.remove('pulse'), 300);
          }
          if (d < stopAt * total) return void requestAnimationFrame(step);
          if (!e.pass) {
            // Rejected at the filter gate: the spore falls and fades.
            g.setAttribute('class', 'spore fall');
            gateEls.filter.classList.add('pulse');
            setTimeout(() => {
              g.remove();
              if (--alive === 0) finish();
            }, 1100);
            return;
          }
          g.remove();
          jarSpore(jarred, String(e.m));
          jarred++;
          tally(pulled, jarred, false);
          if (--alive === 0) finish();
        };
        requestAnimationFrame(step);
      }, i * gap);
    });
  }

  for (const b of buttons) {
    b.addEventListener('click', () => {
      const g = /** @type {'map' | 'filter' | 'take'} */ (b.dataset.gate);
      pick[g] = (pick[g] + 1) % VARIANTS[g].length;
      play();
    });
  }
  build();
  placeLamp();
  play();
  if ('ResizeObserver' in window) new ResizeObserver(placeLamp).observe(svg);
  let lastMode = mode;
  addEventListener('resize', () => {
    const next = innerWidth < 760 ? 'tall' : 'wide';
    if (next === lastMode) return;
    lastMode = next;
    build();
    placeLamp();
    play();
  });

  // Fireflies that drift toward the pointer.
  const hero = document.querySelector('.landing');
  const box = document.querySelector('.fireflies');
  if (!hero || !box || still) return;
  const flies = [...box.children].map((n, i) => ({
    n: /** @type {HTMLElement} */ (n),
    x: Math.random(),
    y: 0.3 + Math.random() * 0.65,
    vx: 0,
    vy: 0,
    p: i * 1.7,
  }));
  /** @type {{ x: number, y: number } | null} */
  let pointer = null;
  hero.addEventListener('pointermove', (ev) => {
    const e = /** @type {PointerEvent} */ (ev);
    const r = hero.getBoundingClientRect();
    pointer = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  });
  hero.addEventListener('pointerleave', () => {
    pointer = null;
  });
  let visible = true;
  new IntersectionObserver((en) => {
    visible = en[0].isIntersecting;
  }).observe(hero);
  const tick = (/** @type {number} */ now) => {
    if (visible) {
      const r = hero.getBoundingClientRect();
      for (const f of flies) {
        const wob = now / 1000 + f.p;
        f.vx += Math.cos(wob * 0.7) * 0.00004;
        f.vy += Math.sin(wob * 0.9) * 0.00004;
        if (pointer) {
          const dx = pointer.x - f.x;
          const dy = pointer.y - f.y;
          const dist = Math.hypot(dx, dy) + 0.02;
          if (dist < 0.4) {
            f.vx += (dx / dist) * 0.00012;
            f.vy += (dy / dist) * 0.00012;
          }
        }
        f.vx *= 0.97;
        f.vy *= 0.97;
        f.x = Math.min(1, Math.max(0, f.x + f.vx));
        f.y = Math.min(1, Math.max(0.05, f.y + f.vy));
        f.n.style.transform = `translate(${(f.x * r.width).toFixed(1)}px, ${(f.y * r.height).toFixed(1)}px)`;
        f.n.style.opacity = String(0.45 + 0.55 * Math.abs(Math.sin(wob * 1.3)));
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
