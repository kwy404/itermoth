// Page effects: condensing header, scroll reveal, counters, remembered
// language links and the garden path that lights up as the page scrolls.
// Everything that moves is skipped when the reader prefers reduced motion.

/**
 * @param {string} locale for number formatting
 */
export function setupEffects(locale) {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header condenses once the page scrolls.
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = window.scrollY;
      root.toggleAttribute('data-scrolled', y > 8);
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Number counters, run once when they come into view.
  /** @param {HTMLElement} el */
  const count = (el) => {
    const end = Number(el.dataset.count);
    const dec = Number(el.dataset.dec || 0);
    const fmt = new Intl.NumberFormat(locale, { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (still || !end) {
      el.textContent = fmt.format(end);
      return;
    }
    const t0 = performance.now();
    const tick = (/** @type {number} */ now) => {
      const p = Math.min(1, (now - t0) / 1400);
      el.textContent = fmt.format(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  // Scroll reveal with stagger (the delay comes from --i in the markup).
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('in');
        for (const c of e.target.querySelectorAll('[data-count]')) count(/** @type {HTMLElement} */ (c));
        io?.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -8% 0px' })
    : null;
  for (const el of document.querySelectorAll('.reveal')) {
    if (io) io.observe(el);
    else el.classList.add('in');
  }

  // Footer language links remember the choice, like the header listbox.
  for (const a of document.querySelectorAll('a[data-lang]')) {
    a.addEventListener('click', () => {
      try {
        localStorage.setItem('itermoth:lang', /** @type {HTMLElement} */ (a).dataset.lang ?? 'en');
      } catch {}
    });
  }

  // The garden path: one line that winds down the page through every
  // section marker and lights up with scroll progress.
  const main = document.getElementById('main');
  const vine = main && /** @type {SVGSVGElement | null} */ (document.querySelector('svg.vine-path'));
  if (!main || !vine) return;
  const NS = 'http://www.w3.org/2000/svg';
  /** @type {SVGPathElement} */
  let base;
  /** @type {SVGPathElement} */
  let lit;
  /** @type {{ el: SVGCircleElement, y: number }[]} */
  let nodes = [];
  let len = 0;
  let lastY = -1;
  const layout = () => {
    const mr = main.getBoundingClientRect();
    const marks = [...document.querySelectorAll('.zone .eyebrow')];
    const shell = document.querySelector('.zone .shell');
    if (!marks.length || !shell) return;
    const sr = shell.getBoundingClientRect();
    const wide = innerWidth >= 1300;
    const left = sr.left - mr.left;
    /** @type {number[][]} */
    const pts = marks.map((m, i) => {
      const r = m.getBoundingClientRect();
      const sec = /** @type {HTMLElement} */ (m.closest('section'));
      const y = r.top - mr.top + r.height / 2;
      const x = wide ? (i % 2 ? sr.right - mr.left + 56 : left - 56) : left - 26;
      return [x, y, sec.getBoundingClientRect().top - mr.top];
    });
    const W = mr.width;
    const H = main.scrollHeight;
    const start = /** @type {HTMLElement} */ (document.querySelector('.landing'))?.offsetHeight ?? 0;
    // The path ends at the jar under the lamp in the closing band.
    const jar = document.querySelector('.dusk .jarbox');
    const dusk = document.querySelector('.dusk');
    if (jar && dusk) {
      const jr = jar.getBoundingClientRect();
      pts.push([jr.left + jr.width / 2 - mr.left, jr.top - mr.top + jr.height * 0.62, dusk.getBoundingClientRect().top - mr.top + 40]);
    }
    // Straight down each gutter; the path only crosses the page in the
    // padding at the top of a section, never over content.
    let d = `M${pts[0][0]} ${start - 40}`;
    let prev = [pts[0][0], start - 40];
    for (const p of pts) {
      if (p[0] !== prev[0]) {
        const top = Math.max(prev[1], p[2] + 6);
        d += `L${prev[0]} ${top}C${prev[0]} ${top + 50} ${p[0]} ${top + 30} ${p[0]} ${top + 80}`;
      }
      d += `L${p[0]} ${p[1]}`;
      prev = p;
    }
    vine.setAttribute('width', String(W));
    vine.setAttribute('height', String(H));
    vine.setAttribute('viewBox', `0 0 ${W} ${H}`);
    vine.replaceChildren();
    base = /** @type {SVGPathElement} */ (document.createElementNS(NS, 'path'));
    base.setAttribute('class', 'base');
    base.setAttribute('d', d);
    lit = /** @type {SVGPathElement} */ (document.createElementNS(NS, 'path'));
    lit.setAttribute('class', 'lit');
    lit.setAttribute('d', d);
    vine.append(base, lit);
    len = base.getTotalLength();
    lit.style.strokeDasharray = `${len} ${len}`;
    nodes = pts.slice(0, marks.length).map(([x, y]) => {
      const c = /** @type {SVGCircleElement} */ (document.createElementNS(NS, 'circle'));
      c.setAttribute('class', 'node');
      c.setAttribute('cx', String(x));
      c.setAttribute('cy', String(y));
      c.setAttribute('r', '6');
      vine.append(c);
      return { el: c, y };
    });
    lastY = -1;
    light();
  };
  const light = () => {
    if (!len) return;
    const y = scrollY + innerHeight * 0.62 - (main.getBoundingClientRect().top + scrollY);
    if (Math.abs(y - lastY) < 2) return;
    lastY = y;
    // The path only moves down, so a binary search on length finds the lit end.
    let lo = 0;
    let hi = len;
    for (let k = 0; k < 16; k++) {
      const mid = (lo + hi) / 2;
      if (base.getPointAtLength(mid).y < y) lo = mid;
      else hi = mid;
    }
    lit.style.strokeDashoffset = String(len - lo);
    for (const n of nodes) n.el.classList.toggle('on', n.y < y);
  };
  let pending = 0;
  const relayout = () => {
    clearTimeout(pending);
    pending = setTimeout(layout, 120);
  };
  addEventListener('scroll', () => requestAnimationFrame(light), { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(relayout).observe(main);
  else addEventListener('resize', relayout);
  addEventListener('load', layout);
  layout();
}
