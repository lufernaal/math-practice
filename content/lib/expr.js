// General expression reader for answers beyond plain rationals (radicals, π, variables, functions,
// lists, inequalities, tuples, matrices). No eval: a bounded recursive-descent parser producing an AST
// evaluated in floating point. Pure module.
import { normalizeLatex } from './answer.js';

const MAX_LEN = 400, MAX_DEPTH = 30;
export class Incomplete extends Error {}
export class Unsupported extends Error {}

export function prepare(latex, opts = {}) {
  if (typeof latex !== 'string' || !latex.trim()) throw new Incomplete();
  if (latex.length > MAX_LEN) throw new Unsupported();
  if (/\\placeholder/.test(latex)) throw new Incomplete();
  if (/\\text|\\mathrm\{[^}]*[^a-z}]|\\begin\{(?!pmatrix|bmatrix|matrix)/.test(latex)) throw new Unsupported();
  // Matrix row separators: keep '\\\\' intact before spacing commands are stripped ('\\\\ 3' must not become '\\3').
  let s = latex.replace(/\\\\\s+/g, '\\\\')
    .replace(/\\operatorname\{([a-z]+)\}/g, '\\$1').replace(/\\mathrm\{([a-z]+)\}/g, '\\$1')
    .replace(/\\lt(?![a-z])/g, '<').replace(/\\gt(?![a-z])/g, '>')
    .replace(/\\leqslant|\\leq|\\le(?![a-z])/g, '≤').replace(/\\geqslant|\\geq|\\ge(?![a-z])/g, '≥')
    .replace(/\\neq|\\ne(?![a-z])/g, '≠')
    .replace(/\\lvert|\\rvert|\\vert|\\mid/g, '|')
    .replace(/\\exponentialE/g, 'e')
    .replace(/\\sqrt\s*([0-9a-zA-Z])/g, '\\sqrt{$1}');
  // Degree marks only where the item asks for degrees; elsewhere they would change the meaning.
  if (/\\circ|\\degree|°/.test(s)) { if (!opts.degrees) throw new Unsupported(); s = s.replace(/\^\{?\\circ\}?|\\circ|\\degree|°/g, ''); }
  s = normalizeLatex(s);
  if (s === null) throw new Unsupported();
  return s;
}

// ---- parser -----------------------------------------------------------------------------------
export function parseExpr(src) {
  let i = 0, depth = 0, absDepth = 0;
  const peek = (k = 0) => src[i + k];
  const starts = (t) => src.startsWith(t, i);
  const eat = (c) => (src[i] === c ? (i++, true) : false);
  const need = (c) => { if (!eat(c)) throw (i >= src.length ? new Incomplete() : new Unsupported()); };
  const enter = () => { if (++depth > MAX_DEPTH) throw new Unsupported(); };
  const leave = () => { depth--; };
  function group() { need('{'); enter(); const e = expr(); leave(); need('}'); return e; }
  function number() {
    const m = /^(\d+\.?\d*|\.\d+)/.exec(src.slice(i));
    if (!m) return null;
    i += m[0].length;
    return { t: 'num', v: parseFloat(m[0]), raw: m[0], decimal: m[0].includes('.') && !/\.$/.test(m[0]) || m[0].startsWith('.') };
  }
  const FUNCS = ['sin', 'cos', 'tan', 'ln', 'log', 'exp'];
  function atom() {
    const n = number(); if (n) return n;
    if (starts('\\frac')) { i += 5; const a = group(), b = group(); return { t: '/', a, b, frac: true }; }
    if (starts('\\sqrt')) {
      i += 5; let idx = null;
      if (eat('[')) { enter(); idx = expr(); leave(); need(']'); }
      return { t: 'root', idx, a: group() };
    }
    if (starts('\\pi')) { i += 3; return { t: 'const', name: 'pi' }; }
    if (starts('\\infty')) { i += 6; return { t: 'const', name: 'inf' }; }
    for (const f of FUNCS) {
      if (starts('\\' + f) && !/[a-zA-Z]/.test(src[i + 1 + f.length] || '')) {
        i += 1 + f.length; let base = null;
        if (f === 'log' && eat('_')) base = peek() === '{' ? group() : atom();
        let pow = null;
        if (eat('^')) pow = peek() === '{' ? group() : atom();
        const arg = peek() === '(' ? atom() : power();
        if (!arg) throw new Incomplete();
        return { t: 'fn', f, base, pow, a: arg };
      }
    }
    if (eat('(')) { enter(); const e = expr(); leave(); need(')'); return { t: 'paren', a: e }; }
    if (peek() === '{') return { t: 'paren', a: group() };
    if (eat('|')) { enter(); absDepth++; const e = expr(); absDepth--; leave(); need('|'); return { t: 'abs', a: e }; }
    if (/[a-zA-Z]/.test(peek() || '')) { const name = src[i++]; return { t: 'var', name }; }
    if (src[i] === '\\') throw new Unsupported();
    return null;
  }
  function postfix() { let a = atom(); if (!a) return null; while (eat('!')) a = { t: 'fact', a }; return a; }
  function power() {
    const base = postfix(); if (!base) return null;
    if (eat('^')) { const ex = peek() === '{' ? group() : unaryNoImplicit(); if (!ex) throw new Incomplete(); return { t: '^', a: base, b: ex }; }
    return base;
  }
  function unaryNoImplicit() { if (eat('-')) { const u = unaryNoImplicit(); if (!u) throw new Incomplete(); return { t: 'neg', a: u }; } return power(); }
  const implicitStart = () => { const c = peek(); return c !== undefined && (/[a-zA-Z0-9.({]/.test(c) || (c === '|' && absDepth === 0) || (c === '\\' && !starts('\\right'))); };
  function factor() {
    let a = power(); if (!a) return null;
    while (implicitStart()) { const save = i; const b = power(); if (!b) { i = save; break; } a = { t: '*', a, b, implicit: true }; }
    return a;
  }
  function unary() {
    if (eat('-')) { const u = unary(); if (!u) throw new Incomplete(); return { t: 'neg', a: u }; }
    if (eat('+')) return unary();
    return factor();
  }
  function term() {
    let a = unary(); if (!a) return null;
    for (;;) {
      if (eat('*')) { const b = unary(); if (!b) throw new Incomplete(); a = { t: '*', a, b }; }
      else if (eat('/')) { const b = unary(); if (!b) throw new Incomplete(); a = { t: '/', a, b }; }
      else return a;
    }
  }
  function expr() {
    let a = term(); if (!a) throw (i >= src.length ? new Incomplete() : new Unsupported());
    for (;;) {
      if (eat('+')) { const b = term(); if (!b) throw new Incomplete(); a = { t: '+', a, b }; }
      else if (eat('-')) { const b = term(); if (!b) throw new Incomplete(); a = { t: '-', a, b }; }
      else return a;
    }
  }
  const tree = expr();
  if (i !== src.length) throw new Unsupported();
  return tree;
}

const fact = (n) => { if (n < 0 || n > 170 || Math.round(n) !== n) return NaN; let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; };
export function evaluate(n, env = {}) {
  const ev = (x) => evaluate(x, env);
  switch (n.t) {
    case 'num': return n.v;
    case 'const': return n.name === 'pi' ? Math.PI : Infinity;
    case 'var': if (n.name === 'e' && !('e' in env)) return Math.E; if (!(n.name in env)) return NaN; return env[n.name];
    case 'paren': return ev(n.a);
    case 'neg': return -ev(n.a);
    case 'abs': return Math.abs(ev(n.a));
    case '+': return ev(n.a) + ev(n.b);
    case '-': return ev(n.a) - ev(n.b);
    case '*': return ev(n.a) * ev(n.b);
    case '/': { const d = ev(n.b); return d === 0 ? NaN : ev(n.a) / d; }
    case '^': { const b = ev(n.a), e = ev(n.b); if (Math.abs(e) > 64) return NaN; return Math.pow(b, e); }
    case 'root': { const x = ev(n.a), k = n.idx ? ev(n.idx) : 2; if (k === 2) return x < 0 ? NaN : Math.sqrt(x); return x < 0 && k % 2 === 1 ? -Math.pow(-x, 1 / k) : Math.pow(x, 1 / k); }
    case 'fact': return fact(ev(n.a));
    case 'fn': {
      let v = ev(n.a);
      const r = n.f === 'sin' ? Math.sin(v) : n.f === 'cos' ? Math.cos(v) : n.f === 'tan' ? Math.tan(v)
        : n.f === 'ln' ? Math.log(v) : n.f === 'exp' ? Math.exp(v)
        : Math.log(v) / Math.log(n.base ? ev(n.base) : 10);
      return n.pow ? Math.pow(r, ev(n.pow)) : r;
    }
    default: return NaN;
  }
}
export const walk = (n, f) => { if (!n || typeof n !== 'object') return; f(n); for (const k of ['a', 'b', 'idx', 'base', 'pow']) walk(n[k], f); };
export const variables = (n) => { const s = new Set(); walk(n, (x) => { if (x.t === 'var' && x.name !== 'e') s.add(x.name); }); return [...s].sort(); };
export const hasDecimal = (n) => { let d = false; walk(n, (x) => { if (x.t === 'num' && x.decimal) d = true; }); return d; };
export const close = (a, b, tol = 1e-9) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

// Top-level splits for answers that are lists, relations, tuples or matrices.
export function splitTop(s, seps) {
  const out = []; let depth = 0, cur = '', abs = 0;
  for (let k = 0; k < s.length; k++) {
    const c = s[k];
    if ('({['.includes(c)) depth++; else if (')}]'.includes(c)) depth--;
    if (depth === 0 && seps.includes(c)) { out.push(cur); cur = ''; continue; }
    cur += c; void abs;
  }
  out.push(cur);
  return out;
}
export function parseMatrix(s) {
  const m = /^\\begin\{(?:p|b)?matrix\}(.*)\\end\{(?:p|b)?matrix\}$/.exec(s);
  if (!m) return null;
  const rows = m[1].split('\\\\').map((r) => r.split('&').map((c) => parseExpr(c)));
  if (!rows.length || rows.some((r) => r.length !== rows[0].length)) throw new Unsupported();
  return rows;
}
