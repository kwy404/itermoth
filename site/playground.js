// Interactive parts of the site, as Voodoo.js stores. Inlined into the page by
// scripts/build-site.mjs together with the itermoth source and the
// highlighter, so the page always runs the current library code.
//
// Every control here is custom (segmented radio groups, listboxes, sliders,
// tabs) and follows the WAI-ARIA authoring practices for its role.

/**
 * @param {any} V the Voodoo.js global
 * @param {Record<string, Function>} lib the itermoth exports
 * @param {Record<string, string>} T strings for the current language
 * @param {(code: string) => string} highlight
 */
export function setupSite(V, lib, T, highlight) {
  const CAP = 60;
  const GHOSTS = 8;
  const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NP = typeof Iterator === 'function' ? Iterator.prototype : undefined;
  const hasNative = !!NP && typeof NP.map === 'function';

  /** @type {Record<string, () => Generator<number>>} */
  const SOURCES = {
    naturals: function* () {
      for (let n = 0; ; n++) yield n;
    },
    fib: function* () {
      let a = 0;
      let b = 1;
      for (;;) {
        yield a;
        [a, b] = [b, a + b];
      }
    },
    primes: function* () {
      for (let n = 2; ; n++) {
        let prime = true;
        for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false;
        if (prime) yield n;
      }
    },
    random: function* () {
      let s = 7;
      for (;;) {
        s = (s * 48271) % 2147483647;
        yield s % 100;
      }
    },
  };
  const SOURCE_CODE = {
    naturals: 'function* naturals() {\n  for (let n = 0; ; n++) yield n;\n}',
    fib: 'function* fibonacci() {\n  let a = 0, b = 1;\n  for (;;) { yield a; [a, b] = [b, a + b]; }\n}',
    primes: 'function* primes() {\n  for (let n = 2; ; n++) {\n    let prime = true;\n    for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false;\n    if (prime) yield n;\n  }\n}',
    random: 'function* random() {\n  let s = 7;\n  for (;;) { s = (s * 48271) % 2147483647; yield s % 100; }\n}',
  };
  const SOURCE_CALL = { naturals: 'naturals()', fib: 'fibonacci()', primes: 'primes()', random: 'random()' };

  /** Callback presets per operation: [source text, function]. */
  const PRESETS = {
    map: [
      ['x => x * x', (/** @type {number} */ x) => x * x],
      ['x => x * 3', (/** @type {number} */ x) => x * 3],
      ['x => x + 1', (/** @type {number} */ x) => x + 1],
      ['x => -x', (/** @type {number} */ x) => -x],
    ],
    filter: [
      ['x => x % 2 === 0', (/** @type {number} */ x) => x % 2 === 0],
      ['x => x % 2 === 1', (/** @type {number} */ x) => Math.abs(x % 2) === 1],
      ['x => x % 3 === 0', (/** @type {number} */ x) => x % 3 === 0],
      ['x => x > 10', (/** @type {number} */ x) => x > 10],
    ],
    flatMap: [
      ['x => [x, x]', (/** @type {number} */ x) => [x, x]],
      ['x => [x, -x]', (/** @type {number} */ x) => [x, -x]],
      ['x => x % 2 ? [x] : []', (/** @type {number} */ x) => (x % 2 ? [x] : [])],
    ],
  };
  const LIMITS = { take: [0, 12, 5], drop: [0, 10, 2] };
  const OPS = ['map', 'filter', 'take', 'drop', 'flatMap'];
  const TERMINALS = {
    toArray: ['toArray(it)', null],
    reduce: ['reduce(it, (a, x) => a + x, 0)', null],
    find: ['find(it, x => x > 20)', (/** @type {number} */ x) => x > 20],
    some: ['some(it, x => x > 50)', (/** @type {number} */ x) => x > 50],
  };

  class Capped extends Error {}

  const fmt = (/** @type {unknown} */ v) => (typeof v === 'number' ? String(v) : JSON.stringify(v) ?? 'undefined');

  /**
   * Runs the chain with one set of helpers and records every pull and every
   * return() as ordered events.
   * @param {any} H helpers with the itermoth call shape
   * @param {any} state
   */
  function run(H, state) {
    /** @type {Array<{ lane: number, col: number, text?: string, kind: string }>} */
    const events = [];
    let col = -1;
    let pulls = 0;
    let closes = 0;
    const gen = SOURCES[state.source]();
    /** @type {any} */
    const source = {
      next() {
        if (pulls >= CAP) throw new Capped();
        const r = gen.next();
        col = pulls++;
        events.push({ lane: 0, col, text: fmt(r.value), kind: 'pull' });
        return r;
      },
      return() {
        closes++;
        events.push({ lane: 0, col, kind: 'close' });
        gen.return(undefined);
        return { value: undefined, done: true };
      },
    };
    if (NP) Object.setPrototypeOf(source, NP);
    /** Records what leaves a step. @param {any} it @param {number} lane */
    const tap = (it, lane) => {
      /** @type {any} */
      const t = {
        next() {
          const r = it.next();
          if (!r.done) events.push({ lane, col, text: fmt(r.value), kind: 'pass' });
          return r;
        },
        return() {
          events.push({ lane, col, kind: 'close' });
          return it.return();
        },
      };
      if (NP) Object.setPrototypeOf(t, NP);
      return t;
    };
    let it = source;
    state.steps.forEach((/** @type {any} */ s, /** @type {number} */ k) => {
      const arg = s.op === 'take' || s.op === 'drop' ? s.n : PRESETS[s.op][s.variant][1];
      it = tap(H[s.op](it, arg), k + 1);
    });
    let result;
    let capped = false;
    try {
      if (state.terminal === 'toArray') result = H.toArray(it);
      else if (state.terminal === 'reduce') result = H.reduce(it, (/** @type {number} */ a, /** @type {number} */ x) => a + x, 0);
      else result = H[state.terminal](it, TERMINALS[state.terminal][1]);
    } catch (error) {
      if (!(error instanceof Capped)) throw error;
      capped = true;
    }
    return { events, pulls, closes, capped, result: capped ? '...' : fmt(result) };
  }

  const nativeHelpers = hasNative
    ? Object.fromEntries(
        ['map', 'filter', 'take', 'drop', 'flatMap', 'reduce', 'toArray', 'find', 'some'].map((name) => [
          name,
          (/** @type {any} */ it, /** @type {unknown[]} */ ...args) => NP[name].apply(it, args),
        ]),
      )
    : null;

  /** Builds the code shown under the playground. @param {any} state */
  function codeFor(state) {
    const used = new Set(state.steps.map((/** @type {any} */ s) => s.op));
    used.add(state.terminal);
    const order = [...OPS, 'toArray', 'reduce', 'find', 'some'].filter((n) => used.has(n));
    const lines = [`import { ${order.join(', ')} } from 'itermoth';`, '', SOURCE_CODE[state.source], ''];
    lines.push(`let it = ${SOURCE_CALL[state.source]};`);
    for (const s of state.steps) {
      const arg = s.op === 'take' || s.op === 'drop' ? String(s.n) : PRESETS[s.op][s.variant][0];
      lines.push(`it = ${s.op}(it, ${arg});`);
    }
    lines.push(`const result = ${TERMINALS[state.terminal][0]};`);
    return lines.join('\n');
  }

  let uid = 0;
  /** @param {string} op */
  const makeStep = (op) => ({
    id: `s${++uid}`,
    op,
    variant: 0,
    n: op === 'take' || op === 'drop' ? LIMITS[op][2] : 0,
    min: op === 'take' || op === 'drop' ? LIMITS[op][0] : 0,
    max: op === 'take' || op === 'drop' ? LIMITS[op][1] : 0,
    hasLimit: op === 'take' || op === 'drop',
    label: op === 'take' || op === 'drop' ? '' : PRESETS[op][0][0],
    options: op === 'take' || op === 'drop' ? [] : PRESETS[op].map((p, i) => ({ i, label: p[0], id: '' })),
  });

  /** @type {any} */
  let timer = null;

  const pg = V.store('pg', {
    source: 'naturals',
    sources: ['naturals', 'fib', 'primes', 'random'].map((id) => ({ id, label: T[`pg.src.${id}`] })),
    terminals: Object.keys(TERMINALS).map((id) => ({ id, label: `${id}()` })),
    ops: OPS,
    steps: [makeStep('map'), makeStep('filter'), makeStep('take')],
    terminal: 'toArray',
    lanes: /** @type {any[]} */ ([]),
    cols: /** @type {any[]} */ ([]),
    total: 0,
    frame: 0,
    playing: false,
    result: '',
    nativeResult: '',
    match: true,
    hasNative,
    pulls: 0,
    closes: 0,
    capped: false,
    code: '',
    openMenu: '',
    active: 0,

    /** Recomputes the traces and restarts the animation. */
    compute() {
      const state = { source: this.source, steps: this.steps, terminal: this.terminal };
      const mine = run(lib, state);
      let theirs = null;
      if (nativeHelpers) theirs = run(nativeHelpers, state);
      this.result = mine.result;
      this.pulls = mine.pulls;
      this.closes = mine.closes;
      this.capped = mine.capped;
      this.nativeResult = theirs ? theirs.result : '';
      this.match = theirs ? JSON.stringify(theirs.events) === JSON.stringify(mine.events) && theirs.result === mine.result : true;
      this.code = highlight(codeFor(state)).split('\n').map((l) => '<span class="ln">' + l + '</span>').join('\n');

      // Lay the events out as a grid: one column per source pull, one row per step.
      const laneCount = this.steps.length + 1;
      const cols = mine.pulls + GHOSTS;
      /** @type {any[][]} */
      const grid = Array.from({ length: laneCount }, () =>
        Array.from({ length: cols }, (_, c) => ({ key: c, texts: /** @type {string[]} */ ([]), order: 0, kind: c < mine.pulls ? 'idle' : 'ghost', closed: false })),
      );
      mine.events.forEach((e, order) => {
        const cell = grid[e.lane][Math.max(e.col, 0)];
        if (e.kind === 'close') {
          cell.closed = true;
          if (!cell.order) cell.order = order + 1;
          return;
        }
        if (!cell.texts.length) cell.order = order + 1;
        cell.texts.push(/** @type {string} */ (e.text));
        cell.kind = 'hit';
      });
      // A value that reached step k but not step k + 1 stopped there.
      for (let c = 0; c < mine.pulls; c++) {
        for (let lane = 1; lane < laneCount; lane++) {
          const prev = grid[lane - 1][c];
          const cell = grid[lane][c];
          if (prev.kind === 'hit' && cell.kind !== 'hit') {
            cell.kind = 'stop';
            cell.order = prev.order;
          }
        }
      }
      this.total = mine.events.length;
      this.lanes = grid.map((cells, lane) => ({
        key: `${lane}-${this.steps[lane - 1]?.id ?? 'src'}`,
        label: lane === 0 ? T['pg.lane.source'] : this.steps[lane - 1].hasLimit ? `${this.steps[lane - 1].op}(${this.steps[lane - 1].n})` : this.steps[lane - 1].op,
        cells: cells.map((cell) => ({
          ...cell,
          text: cell.kind === 'ghost' ? '' : cell.kind === 'stop' ? '' : cell.texts.join(' '),
          title: cell.kind === 'ghost' ? T['pg.never'] : cell.kind === 'stop' ? T['pg.skipped'] : cell.closed ? T['pg.closed'] : cell.texts.join(', '),
          cls: `cell cell-${cell.kind}${cell.closed ? ' cell-closed' : ''}${cell.texts.length > 1 ? ' cell-multi' : ''}`,
          style: `--o:${cell.order}`,
        })),
      }));
      this.cols = Array.from({ length: cols }, (_, c) => ({ key: c, label: c < mine.pulls ? String(c + 1) : '' }));
      this.restart();
    },

    restart() {
      this.stop();
      if (reduceMotion()) {
        this.frame = this.total + 1;
        return;
      }
      this.frame = 0;
      this.play();
    },
    play() {
      if (this.frame > this.total) this.frame = 0;
      this.playing = true;
      clearInterval(timer);
      timer = setInterval(() => {
        if (this.frame > this.total) this.stop();
        else this.frame++;
      }, 110);
    },
    stop() {
      this.playing = false;
      clearInterval(timer);
    },
    toggle() {
      if (this.playing) this.stop();
      else this.play();
    },
    stepOnce() {
      this.stop();
      if (this.frame <= this.total) this.frame++;
    },
    rewind() {
      this.stop();
      this.frame = 0;
    },

    /** @param {string} id */
    setSource(id) {
      this.source = id;
      this.compute();
    },
    /** @param {string} id */
    setTerminal(id) {
      this.terminal = id;
      this.compute();
    },
    /** @param {string} op */
    add(op) {
      if (this.steps.length >= 5) return;
      this.steps.push(makeStep(op));
      this.compute();
    },
    /** @param {string} id */
    remove(id) {
      this.steps = this.steps.filter((/** @type {any} */ s) => s.id !== id);
      this.compute();
    },
    /** @param {string} id */
    step(id) {
      return this.steps.find((/** @type {any} */ s) => s.id === id);
    },

    // Listbox (button + popup listbox, WAI-ARIA "select-only combobox" style).
    /** @param {string} id */
    openList(id) {
      const s = this.step(id);
      this.openMenu = id;
      this.active = s.variant;
      focusSoon(`#lb-${id}`);
    },
    closeList(refocus = true) {
      const id = this.openMenu;
      this.openMenu = '';
      if (refocus && id) focusSoon(`#btn-${id}`);
    },
    /** @param {string} id @param {number} i */
    choose(id, i) {
      const s = this.step(id);
      s.variant = i;
      s.label = PRESETS[s.op][i][0];
      this.closeList();
      this.compute();
    },
    /** @param {KeyboardEvent} e @param {string} id */
    buttonKey(e, id) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        this.openList(id);
      }
    },
    /** @param {KeyboardEvent} e @param {string} id */
    listKey(e, id) {
      const s = this.step(id);
      const last = s.options.length - 1;
      const keys = {
        ArrowDown: () => (this.active = Math.min(last, this.active + 1)),
        ArrowUp: () => (this.active = Math.max(0, this.active - 1)),
        Home: () => (this.active = 0),
        End: () => (this.active = last),
        Enter: () => this.choose(id, this.active),
        ' ': () => this.choose(id, this.active),
        Escape: () => this.closeList(),
        Tab: () => this.closeList(false),
      };
      const fn = keys[/** @type {keyof typeof keys} */ (e.key)];
      if (!fn) return;
      if (e.key !== 'Tab') e.preventDefault();
      fn();
    },

    // Slider (WAI-ARIA slider pattern).
    /** @param {string} id @param {number} n */
    setLimit(id, n) {
      const s = this.step(id);
      const v = Math.min(s.max, Math.max(s.min, Math.round(n)));
      if (v === s.n) return;
      s.n = v;
      this.compute();
    },
    /** @param {KeyboardEvent} e @param {string} id */
    sliderKey(e, id) {
      const s = this.step(id);
      const delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 3, PageDown: -3 }[e.key];
      if (delta !== undefined) this.setLimit(id, s.n + delta);
      else if (e.key === 'Home') this.setLimit(id, s.min);
      else if (e.key === 'End') this.setLimit(id, s.max);
      else return;
      e.preventDefault();
    },
    /** @param {PointerEvent} e @param {string} id */
    sliderDown(e, id) {
      const track = /** @type {HTMLElement} */ (e.currentTarget);
      track.setPointerCapture(e.pointerId);
      track.focus();
      const s = this.step(id);
      const update = (/** @type {PointerEvent} */ ev) => {
        const r = track.getBoundingClientRect();
        this.setLimit(id, s.min + ((ev.clientX - r.left) / r.width) * (s.max - s.min));
      };
      update(e);
      const move = (/** @type {PointerEvent} */ ev) => update(ev);
      const up = () => {
        track.removeEventListener('pointermove', move);
        track.removeEventListener('pointerup', up);
        track.removeEventListener('pointercancel', up);
      };
      track.addEventListener('pointermove', move);
      track.addEventListener('pointerup', up);
      track.addEventListener('pointercancel', up);
    },
  });

  // Segmented controls (WAI-ARIA radio group with roving tabindex).
  V.store('seg', {
    /**
     * @param {KeyboardEvent} e @param {Array<{ id: string }>} items @param {string} current
     * @param {(id: string) => void} set
     */
    key(e, items, current, set) {
      const i = items.findIndex((x) => x.id === current);
      const last = items.length - 1;
      const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: last }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      const target = items[(next + items.length) % items.length];
      set(target.id);
      focusSoon(`[data-radio="${target.id}"]`, /** @type {HTMLElement} */ (e.currentTarget));
    },
  });

  // Header: language listbox and copy buttons.
  const langs = JSON.parse(document.getElementById('lang-data')?.textContent || '[]');
  V.store('ui', {
    langOpen: false,
    langActive: Math.max(0, langs.findIndex((/** @type {any} */ l) => l.current)),
    langs,
    copied: '',
    openLang() {
      this.langOpen = true;
      this.langActive = Math.max(0, langs.findIndex((/** @type {any} */ l) => l.current));
      focusSoon('#lang-list');
    },
    closeLang(refocus = true) {
      this.langOpen = false;
      if (refocus) focusSoon('#lang-btn');
    },
    /** @param {number} i */
    goLang(i) {
      const l = langs[i];
      try {
        localStorage.setItem('itermoth:lang', l.code);
      } catch {
        // storage can be blocked
      }
      location.href = l.href;
    },
    /** @param {KeyboardEvent} e */
    langButtonKey(e) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        this.openLang();
      }
    },
    /** @param {KeyboardEvent} e */
    langKey(e) {
      const last = langs.length - 1;
      if (e.key === 'ArrowDown') this.langActive = Math.min(last, this.langActive + 1);
      else if (e.key === 'ArrowUp') this.langActive = Math.max(0, this.langActive - 1);
      else if (e.key === 'Home') this.langActive = 0;
      else if (e.key === 'End') this.langActive = last;
      else if (e.key === 'Enter' || e.key === ' ') this.goLang(this.langActive);
      else if (e.key === 'Escape') this.closeLang();
      else if (e.key === 'Tab') {
        this.closeLang(false);
        return;
      } else return;
      e.preventDefault();
    },
    /** @param {string} id @param {string} key */
    copyFrom(id, key) {
      return this.copy(document.getElementById(id)?.textContent ?? '', key);
    },
    /** @param {string} text @param {string} key */
    async copy(text, key) {
      try {
        await navigator.clipboard.writeText(text);
        this.copied = key;
        setTimeout(() => {
          if (this.copied === key) this.copied = '';
        }, 1600);
      } catch {
        this.copied = '';
      }
    },
  });

  // Tabs for the code examples (WAI-ARIA tabs, automatic activation).
  V.store('tabs', {
    current: 'basic',
    /** @param {KeyboardEvent} e @param {string[]} ids */
    key(e, ids) {
      const i = ids.indexOf(this.current);
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ids.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      this.current = ids[(next + ids.length) % ids.length];
      focusSoon(`#tab-${this.current}`);
    },
  });

  /** Focuses an element after the DOM has updated. @param {string} sel @param {ParentNode} [within] */
  function focusSoon(sel, within) {
    requestAnimationFrame(() => {
      const el = /** @type {HTMLElement | null} */ ((within ?? document).querySelector(sel));
      el?.focus();
    });
  }

  // Close popups on outside clicks.
  document.addEventListener('pointerdown', (e) => {
    const t = /** @type {HTMLElement} */ (e.target);
    if (pg.openMenu && !t.closest('.listbox-wrap')) pg.closeList(false);
    const ui = V.store('ui');
    if (ui.langOpen && !t.closest('.lang-wrap')) ui.closeLang(false);
  });

  pg.compute();
}
