// Page effects: condensing header, scroll reveal, parallax, counters, the
// live hero demo (which runs the real library) and the bento spotlight.
// Everything that moves is skipped when the reader prefers reduced motion.

/**
 * @param {any} lib the itermoth public API
 * @param {string} locale for number formatting
 */
export function setupEffects(lib, locale) {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header condenses once the page scrolls; hero layers drift (parallax).
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = window.scrollY;
      root.toggleAttribute('data-scrolled', y > 8);
      if (!still && y < 1200) root.style.setProperty('--sy', String(Math.round(y)));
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

  // Bento spotlight follows the pointer.
  for (const card of document.querySelectorAll('.bento-card')) {
    card.addEventListener('pointermove', (ev) => {
      const e = /** @type {PointerEvent} */ (ev);
      const r = card.getBoundingClientRect();
      /** @type {HTMLElement} */ (card).style.setProperty('--mx', `${e.clientX - r.left}px`);
      /** @type {HTMLElement} */ (card).style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  }

  // Footer language links remember the choice, like the header listbox.
  for (const a of document.querySelectorAll('a[data-lang]')) {
    a.addEventListener('click', () => {
      try {
        localStorage.setItem('itermoth:lang', /** @type {HTMLElement} */ (a).dataset.lang ?? 'en');
      } catch {}
    });
  }

  // Live hero demo: the chain shown in the window, run by itermoth itself.
  const live = document.getElementById('live');
  if (!live) return;
  const out = /** @type {HTMLElement} */ (live.querySelector('[data-out]'));
  const pulledEl = /** @type {HTMLElement} */ (live.querySelector('[data-pulled]'));
  const yieldedEl = /** @type {HTMLElement} */ (live.querySelector('[data-yielded]'));
  const closedEl = /** @type {HTMLElement} */ (live.querySelector('[data-closed]'));
  const state = { pulled: 0, closed: false };
  /** @type {Iterator<number>} */
  let it;
  let shown = 0;
  function* naturals() {
    try {
      for (let n = 0; ; n++) {
        state.pulled++;
        yield n;
      }
    } finally {
      state.closed = true;
    }
  }
  const reset = () => {
    state.pulled = 0;
    state.closed = false;
    shown = 0;
    it = lib.take(lib.filter(lib.map(naturals(), (/** @type {number} */ x) => x * x), (/** @type {number} */ x) => x % 2), 5);
    out.innerHTML = '<span class="lab">show()</span>' + '<span class="val-chip ghost"></span>'.repeat(5);
    render();
  };
  const render = () => {
    pulledEl.textContent = String(state.pulled);
    yieldedEl.textContent = String(shown);
    closedEl.classList.toggle('on', state.closed);
  };
  /** @returns {boolean} false when the chain is done */
  const step = () => {
    const r = it.next();
    if (r.done) {
      render();
      return false;
    }
    const ghost = out.querySelector('.ghost');
    const chip = document.createElement('span');
    chip.className = 'val-chip';
    chip.textContent = String(r.value);
    if (ghost) ghost.replaceWith(chip);
    else out.append(chip);
    shown++;
    render();
    return true;
  };
  reset();
  if (still) {
    while (step());
    return;
  }
  let visible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
    }).observe(live);
  }
  const loop = () => {
    if (!visible || document.hidden) return setTimeout(loop, 600);
    if (step()) setTimeout(loop, 750);
    else setTimeout(() => {
      reset();
      setTimeout(loop, 700);
    }, 2600);
  };
  setTimeout(loop, 900);
}
