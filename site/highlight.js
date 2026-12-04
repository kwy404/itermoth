// A small JavaScript highlighter for the site. Used by scripts/build-site.mjs
// for the static examples and inlined into the page for the playground code.
// It is deliberately simple: one regular expression, one pass, HTML escaped.

const KEYWORDS = new Set(
  'import export from const let var function return if else for of in while new class extends yield async await typeof instanceof true false null undefined this try catch finally throw'.split(' '),
);

const TOKEN =
  /(\/\/[^\n]*)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)|(\b\d[\d_]*(?:\.\d+)?n?\b)|([A-Za-z_$][\w$]*)(\s*\()?|(=>|[{}()[\];,.]|[=!<>]=?=?|[+\-*/%&|?:]+)/g;

/** @param {string} s */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Returns HTML with <span class="tk-..."> around tokens.
 * @param {string} code
 */
export function highlight(code) {
  let out = '';
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    const at = /** @type {number} */ (m.index);
    out += esc(code.slice(last, at));
    last = at + m[0].length;
    const [all, comment, string, number, word, call, punct] = m;
    if (comment) out += `<span class="tk-c">${esc(comment)}</span>`;
    else if (string) out += `<span class="tk-s">${esc(string)}</span>`;
    else if (number) out += `<span class="tk-n">${number}</span>`;
    else if (word) {
      const cls = KEYWORDS.has(word) ? 'tk-k' : call ? 'tk-f' : /^[A-Z]/.test(word) ? 'tk-t' : 'tk-v';
      out += `<span class="${cls}">${word}</span>${call ? esc(call) : ''}`;
    } else if (punct) out += `<span class="tk-p">${esc(punct)}</span>`;
    else out += esc(all);
  }
  return out + esc(code.slice(last));
}
