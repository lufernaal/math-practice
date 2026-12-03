// Restricted parser for answers typed in MathLive (LaTeX output).
// Supports: integers, decimals, unary minus, \frac / \dfrac / \tfrac, + − · × ÷ /, parentheses,
// and an optional leading "x=" (or any single letter =) for equation answers.
// Anything else → null (the engine treats null as unparseable input, never as a wrong answer).
// No eval. Pure: no DOM, storage or network.
import { Rational } from './rational.js';

export function normalizeLatex(latex) {
  if (typeof latex !== 'string') return '';
  let s = latex;
  s = s.replace(/\\left|\\right/g, '');
  s = s.replace(/\\[dt]frac/g, '\\frac');
  // Brace single-token fraction arguments: \frac34 → \frac{3}{4}, \frac3{12} → \frac{3}{12}, \frac{12}5 → \frac{12}{5}
  s = s.replace(/\\frac\s*([0-9a-zA-Z])/g, '\\frac{$1}');
  s = s.replace(/(\\frac\{[^{}]*\})\s*([0-9a-zA-Z])/g, '$1{$2}');
  s = s.replace(/\\(,|;|:|!|quad|qquad| )/g, '');          // spacing commands
  s = s.replace(/\\cdot|\\times/g, '*').replace(/\\div/g, '/');
  s = s.replace(/[−–]/g, '-');
  s = s.replace(/\\placeholder\{\}/g, '');
  s = s.replace(/\s+/g, '');
  return s;
}

// Tokenizer + recursive descent. Fractions are parsed structurally so that the
// raw numerator/denominator of a single typed fraction can be inspected.
function parse(src) {
  let i = 0;
  const peek = () => src[i];
  const eat = (c) => { if (src[i] === c) { i++; return true; } return false; };
  function number() {
    const m = /^(\d+)(\.\d+)?/.exec(src.slice(i));
    if (!m) return null;
    i += m[0].length;
    if (m[2]) {
      const digits = m[2].length - 1;
      return { kind: 'num', value: new Rational(BigInt(m[1] + m[2].slice(1)), 10n ** BigInt(digits)), decimal: true };
    }
    return { kind: 'num', value: new Rational(BigInt(m[1])), decimal: false };
  }
  function group() { // {expr}
    if (!eat('{')) return null;
    const e = expr(); if (!e || !eat('}')) return null; return e;
  }
  function primary() {
    if (src.startsWith('\\frac', i)) {
      i += 5;
      const a = group(); const b = group();
      if (!a || !b) return null;
      if (b.value.n === 0n) return null;
      return { kind: 'frac', num: a, den: b, value: a.value.div(b.value) };
    }
    if (eat('(')) { const e = expr(); if (!e || !eat(')')) return null; return { kind: 'paren', inner: e, value: e.value }; }
    if (peek() === '{') { const g = group(); return g; }
    return number();
  }
  function unary() {
    if (eat('-')) { const u = unary(); return u && { kind: 'neg', inner: u, value: u.value.neg() }; }
    if (eat('+')) return unary();
    return primary();
  }
  function term() {
    let left = unary(); if (!left) return null;
    for (;;) {
      if (eat('*')) { const r = unary(); if (!r) return null; left = { kind: 'op', value: left.value.mul(r.value) }; }
      else if (eat('/')) { const r = unary(); if (!r || r.value.n === 0n) return null; left = { kind: 'slash', num: left, den: r, value: left.value.div(r.value) }; }
      else return left;
    }
  }
  function expr() {
    let left = term(); if (!left) return null;
    for (;;) {
      if (eat('+')) { const r = term(); if (!r) return null; left = { kind: 'op', value: left.value.add(r.value) }; }
      else if (peek() === '-' ) { i++; const r = term(); if (!r) return null; left = { kind: 'op', value: left.value.sub(r.value) }; }
      else return left;
    }
  }
  try {
    const tree = expr();
    if (!tree || i !== src.length) return null;
    return tree;
  } catch { return null; }
}

// Returns null if unparseable, else { value: Rational, form } where form describes
// what was typed: 'integer' | 'decimal' | 'fraction' (single a/b, optionally negated) | 'expression'.
export function readAnswer(answer, { allowVariablePrefix = false } = {}) {
  let s = normalizeLatex(answer && answer.latex);
  if (!s) return null;
  let variable = null;
  const m = /^([a-zA-Z])=(.+)$/.exec(s);
  if (m) { if (!allowVariablePrefix) return null; variable = m[1]; s = m[2]; }
  const tree = parse(s);
  if (!tree) return null;
  let t = tree, negated = false;
  while (t.kind === 'neg' || t.kind === 'paren') { if (t.kind === 'neg') negated = !negated; t = t.inner; }
  let form = 'expression', rawN = null, rawD = null;
  if (t.kind === 'num') form = t.decimal ? 'decimal' : 'integer';
  else if ((t.kind === 'frac' || t.kind === 'slash') && t.num.kind === 'num' && t.den.kind === 'num' && !t.num.decimal && !t.den.decimal) {
    form = 'fraction'; rawN = t.num.value.n; rawD = t.den.value.n;
  }
  return { value: tree.value, form, rawN, rawD, negated, variable };
}
