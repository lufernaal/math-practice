// Restricted reader for answers typed in MathLive (LaTeX output). No eval. Pure module.
//
// readAnswer(answer, opts) returns one of:
//   { status: 'incomplete' }   empty, placeholder, unbalanced, dangling operator → engine keeps item open
//   { status: 'unsupported' }  structurally complete but outside this grammar → pending_review
//   { status: 'undefined' }    well-formed but undefined (e.g. division by zero)
//   { status: 'ok', value, form, rawN, rawD, variable }
// form: 'integer' | 'decimal' | 'fraction' (single a/b, sign allowed) | 'mixed' (e.g. 1 3/4) | 'expression'
//
// Grammar: integers, decimals (incl. ".5"), unary ±, \frac, + − · × ÷ /, parentheses,
// implicit multiplication (2(3+1), (1)(2)), integer powers (|exponent| ≤ 12), mixed numbers,
// optional single-letter "v=" prefix.
import { Rational } from './rational.js';

const MAX_LEN = 300, MAX_DEPTH = 24, MAX_DIGITS = 18, MAX_EXP = 12;
// Arithmetic budget: no numerator or denominator, intermediate or final, may exceed this many bits.
// Checked BEFORE each multiplication-like step, so no oversized integer is ever created.
export const MAX_BITS = 256;
const bits = (x) => (x === 0n ? 0 : (x < 0n ? -x : x).toString(2).length);
const INCOMPLETE = { status: 'incomplete' }, UNSUPPORTED = { status: 'unsupported' }, UNDEFINED = { status: 'undefined' };

// Only markup-level rewrites that cannot change meaning. Returns null when the input is
// ambiguous (e.g. spacing between digits that is not a thousands separator).
export function normalizeLatex(latex) {
  if (typeof latex !== 'string') return '';
  let s = latex;
  s = s.replace(/\\left|\\right|\\mleft|\\mright/g, '');
  s = s.replace(/\\[dt]frac/g, '\\frac');
  s = s.replace(/\\cdot|\\times|×/g, '*').replace(/\\div|÷/g, '/');
  s = s.replace(/[−–]/g, '-');
  s = s.replace(/\{,\}/g, '.'); // MathLive decimal-comma markup {,} only when explicitly braced
  // Thousands separators in LaTeX spacing form only: 1\,000 or 1\ 000 → 1000 (groups of exactly three digits).
  // A plain ASCII space between digits ("1 000") is ambiguous → unsupported (pending_review).
  for (let prev; prev !== s;) { prev = s; s = s.replace(/(\d)(?:\\,|\\ |\\;|\\:)(\d{3})(?!\d)/g, '$1$2'); }
  // Any other spacing between two digits is ambiguous.
  if (/\d(?:\s|\\,|\\;|\\:|\\!|\\ |\\quad|\\qquad)+\d/.test(s)) return null;
  s = s.replace(/\\(?:,|;|:|!|quad|qquad| )/g, '');
  s = s.replace(/\s+/g, '');
  // Brace single-token fraction arguments: \frac34 → \frac{3}{4}, \frac3{12}, \frac{12}5
  s = s.replace(/\\frac([0-9a-zA-Z])/g, '\\frac{$1}');
  s = s.replace(/(\\frac\{[^{}]*\})([0-9a-zA-Z])/g, '$1{$2}');
  s = s.replace(/\^([0-9])/g, '^{$1}');
  return s;
}

function structurallyComplete(s) {
  if (!s || /\\placeholder/.test(s)) return false;
  let brace = 0, paren = 0;
  for (const c of s) {
    if (c === '{') brace++; else if (c === '}') brace--;
    else if (c === '(') paren++; else if (c === ')') paren--;
    if (brace < 0 || paren < 0) return false;
  }
  if (brace || paren) return false;
  if (/[+\-*/=^]$/.test(s) || /^[*/=^]/.test(s)) return false;
  if (/\{\}/.test(s) || /\(\)/.test(s)) return false;
  if (/[+\-*/=]{2,}/.test(s.replace(/[*/+=]-/g, 'X'))) return false; // "3+*4" etc. ("3*-4" allowed)
  return true;
}

class Undefined extends Error {}
class Unsupported extends Error {}

function parse(src) {
  let i = 0, depth = 0;
  const peek = () => src[i];
  const eat = (c) => (src[i] === c ? (i++, true) : false);
  const enter = () => { if (++depth > MAX_DEPTH) throw new Unsupported(); };
  const budget = (...n) => { if (n.reduce((t, k) => t + k, 0) > MAX_BITS) throw new Unsupported(); };
  // Pre-checks bound the size of each result before it is computed.
  const mul = (a, b) => { budget(bits(a.n), bits(b.n)); budget(bits(a.d), bits(b.d)); return a.mul(b); };
  const div = (a, b) => { if (b.n === 0n) throw new Undefined(); budget(bits(a.n), bits(b.d)); budget(bits(a.d), bits(b.n)); return a.div(b); };
  const addsub = (a, b, op) => { budget(bits(a.n), bits(b.d), 1); budget(bits(b.n), bits(a.d), 1); budget(bits(a.d), bits(b.d)); return op === '+' ? a.add(b) : a.sub(b); };
  function number() {
    const m = /^(\d*)(\.\d+)?/.exec(src.slice(i));
    if (!m || (!m[1] && !m[2]) || (m[1] === '' && !m[2])) return null;
    if ((m[1] + (m[2] || '')).length > MAX_DIGITS) throw new Unsupported();
    i += m[0].length;
    if (m[2]) {
      const k = m[2].length - 1;
      return { kind: 'num', value: new Rational(BigInt((m[1] || '0') + m[2].slice(1)), 10n ** BigInt(k)), decimal: true };
    }
    return { kind: 'num', value: new Rational(BigInt(m[1])), decimal: false };
  }
  function group() { if (!eat('{')) return null; enter(); const e = expr(); depth--; if (!e || !eat('}')) return null; return e; }
  function atom() {
    if (src.startsWith('\\frac', i)) {
      i += 5; const a = group(); const b = group(); if (!a || !b) return null;
      return { kind: 'frac', num: a, den: b, value: div(a.value, b.value) };
    }
    if (eat('(')) { enter(); const e = expr(); depth--; if (!e || !eat(')')) return null; return { kind: 'paren', inner: e, value: e.value }; }
    if (peek() === '{') return group();
    return number();
  }
  function power() {
    const base = atom(); if (!base) return null;
    if (!eat('^')) return base;
    const ex = group(); if (!ex) return null;
    if (!ex.value.isInteger() || ex.value.n > BigInt(MAX_EXP) || ex.value.n < -BigInt(MAX_EXP)) throw new Unsupported();
    const e = Number(ex.value.n);
    if (base.value.n === 0n && e <= 0) throw new Undefined();
    budget(bits(base.value.n) * Math.abs(e)); budget(bits(base.value.d) * Math.abs(e));
    let v = Rational.of(1n);
    for (let k = 0; k < Math.abs(e); k++) v = v.mul(base.value);
    if (e < 0) v = Rational.of(1n).div(v);
    return { kind: 'pow', value: v };
  }
  function implicit() { // juxtaposition: 2(3+1), (1)(2), 2\frac{1}{2} as mixed number
    let left = power(); if (!left) return null;
    while (peek() === '(' || peek() === '{' || src.startsWith('\\frac', i)) {
      const isMixed = left.kind === 'num' && !left.decimal && src.startsWith('\\frac', i);
      const right = power(); if (!right) return null;
      if (isMixed && right.kind === 'frac' && right.num.kind === 'num' && right.den.kind === 'num' && !right.num.decimal && !right.den.decimal) {
        left = { kind: 'mixed', whole: left.value.n, num: right.num.value.n, den: right.den.value.n, value: addsub(left.value, right.value, '+') };
      } else {
        left = { kind: 'op', value: mul(left.value, right.value) };
      }
    }
    return left;
  }
  function unary() {
    if (eat('-')) { const u = unary(); return u && { kind: 'neg', inner: u, value: u.value.neg() }; }
    if (eat('+')) return unary();
    return implicit();
  }
  function term() {
    let left = unary(); if (!left) return null;
    for (;;) {
      if (eat('*')) { const r = unary(); if (!r) return null; left = { kind: 'op', value: mul(left.value, r.value) }; }
      else if (eat('/')) { const r = unary(); if (!r) return null; left = { kind: 'slash', num: left, den: r, value: div(left.value, r.value) }; }
      else return left;
    }
  }
  function expr() {
    let left = term(); if (!left) return null;
    for (;;) {
      if (eat('+')) { const r = term(); if (!r) return null; left = { kind: 'op', value: addsub(left.value, r.value, '+') }; }
      else if (eat('-')) { const r = term(); if (!r) return null; left = { kind: 'op', value: addsub(left.value, r.value, '-') }; }
      else return left;
    }
  }
  const tree = expr();
  if (!tree || i !== src.length) throw new Unsupported();
  return tree;
}

export function readAnswer(answer, { allowVariablePrefix = false } = {}) {
  const raw = answer && answer.latex;
  if (typeof raw !== 'string' || !raw.trim()) return INCOMPLETE;
  if (raw.length > MAX_LEN) return UNSUPPORTED;
  if (/\\placeholder/.test(raw)) return INCOMPLETE;
  let s = normalizeLatex(raw);
  if (s === null) return UNSUPPORTED;
  if (!structurallyComplete(s)) return INCOMPLETE;
  let variable = null;
  const m = /^([a-zA-Z])=(.+)$/.exec(s);
  if (m) { variable = m[1]; s = m[2]; if (!allowVariablePrefix) return UNSUPPORTED; }
  let tree;
  try { tree = parse(s); }
  catch (e) { return e instanceof Undefined ? UNDEFINED : UNSUPPORTED; }
  let t = tree;
  while (t.kind === 'neg' || t.kind === 'paren') t = t.inner;
  // Integer literal, optionally signed: 7, -7, (-7)
  const intLit = (x) => {
    let neg = false;
    while (x.kind === 'neg' || x.kind === 'paren') { if (x.kind === 'neg') neg = !neg; x = x.inner; }
    return x.kind === 'num' && !x.decimal ? (neg ? -x.value.n : x.value.n) : null;
  };
  let form = 'expression', rawN = null, rawD = null;
  if (t.kind === 'num') form = t.decimal ? 'decimal' : 'integer';
  else if ((t.kind === 'frac' || t.kind === 'slash') && intLit(t.num) !== null && intLit(t.den) !== null) {
    form = 'fraction'; rawN = intLit(t.num); rawD = intLit(t.den);
  } else if (t.kind === 'mixed') form = 'mixed';
  // A sign applied around a whole expression keeps the inner form; anything else stays 'expression'.
  return { status: 'ok', value: tree.value, form, rawN, rawD, variable };
}

// A "final value" is a computed result rather than an unevaluated calculation.
export const FINAL_FORMS = new Set(['integer', 'decimal', 'fraction', 'mixed']);

// Shared status → grade mapping for non-ok readings.
export function nonOkGrade(r) {
  if (r.status === 'incomplete') return { result: 'invalid_input', errorTags: [] };
  if (r.status === 'unsupported') return { result: 'pending_review', errorTags: [] };
  if (r.status === 'undefined') return { result: 'incorrect', errorTags: ['undefined_value'] };
  return null;
}
