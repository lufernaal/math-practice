// Batch B: rational numbers, powers, algebra.
import { make, Q, fracTex } from '../lib/make.js';
import { int, pick, nonZeroInt } from '../lib/random.js';

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const P = (v) => (v < 0 ? `(${v})` : `${v}`);
const dec = (n, places) => { const neg = n < 0; let s = String(Math.abs(n)).padStart(places + 1, '0'); s = places ? `${s.slice(0, -places)}.${s.slice(-places)}` : s; s = s.replace(/\.?0+$/, (m) => (m.startsWith('.') ? '' : m)); if (s.includes('.')) s = s.replace(/0+$/, ''); return (neg ? '-' : '') + s; };
const rat = (n, d, extra = {}) => ({ kind: 'rational', value: Q(n, d), answer: fracTex(n, d), ...extra });
const coprime = (r, lo, hi) => { let p, q; do { q = int(r, lo, hi); p = int(r, 1, q - 1); } while (gcd(p, q) !== 1); return [p, q]; };
const sgn = (v) => (v < 0 ? `-${-v}` : `+${v}`);
const lin = (a, b, v = 'x') => `${a === 1 ? '' : a === -1 ? '-' : a}${v}${b === 0 ? '' : sgn(b)}`;

export const batchB = [
  // ---------------- rational ----------------
  make({ id: 'gen.fra.meaning', nodeId: 'FRA-MEANING', families: {
    'fraction-of-quantity': (r) => { const [p, q] = coprime(r, 3, 9), k = int(r, 2, 9); return { prompt: 'Calculate.', latex: `\\frac{${p}}{${q}}\\text{ of }${q * k}`, parameters: { p, q, k }, ...rat(p * k, 1, { opts: { wrong: { divided_only: Q(k) } } }) }; },
    'unit-fraction-of': (r) => { const q = int(r, 2, 9), k = int(r, 2, 12); return { prompt: `What is one ${['', '', 'half', 'third', 'quarter', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'][q]} of ${q * k}?`, latex: '', parameters: { q, k }, ...rat(k, 1) }; },
  } }),
  make({ id: 'gen.fra.equiv', nodeId: 'FRA-EQUIV', families: {
    'missing-numerator': (r) => { const [p, q] = coprime(r, 2, 9), k = int(r, 2, 8); return { prompt: 'Find the missing number.', latex: `\\frac{${p}}{${q}}=\\frac{\\square}{${q * k}}`, parameters: { p, q, k }, kind: 'integer', value: Q(p * k), answer: `${p * k}`, opts: { wrong: { added_instead: Q(p + q * k - q) } } }; },
    'missing-denominator': (r) => { const [p, q] = coprime(r, 2, 9), k = int(r, 2, 8); return { prompt: 'Find the missing number.', latex: `\\frac{${p}}{${q}}=\\frac{${p * k}}{\\square}`, parameters: { p, q, k }, kind: 'integer', value: Q(q * k), answer: `${q * k}` }; },
  } }),
  make({ id: 'gen.fra.compare', nodeId: 'FRA-COMPARE', families: {
    'unlike-denominators': (r) => { let a, b, c, d; do { [a, b] = coprime(r, 3, 9); [c, d] = coprime(r, 3, 9); } while (a * d === b * c || b === d); const big = a * d > b * c ? [a, b] : [c, d]; return { prompt: 'Which fraction is larger? Type it.', latex: `\\frac{${a}}{${b}}\\quad\\text{or}\\quad\\frac{${c}}{${d}}`, parameters: { a, b, c, d }, ...rat(big[0], big[1]) }; },
    'same-numerator': (r) => { const n = int(r, 1, 5), b = int(r, n + 1, 9), d = int(r, b + 1, 12); return { prompt: 'Which fraction is larger? Type it.', latex: `\\frac{${n}}{${b}}\\quad\\text{or}\\quad\\frac{${n}}{${d}}`, parameters: { n, b, d }, ...rat(n, b, { opts: { wrong: { larger_denominator_bigger: Q(n, d) } } }) }; },
  } }),
  make({ id: 'gen.fra.add-like', nodeId: 'FRA-ADD-LIKE', families: {
    'add': (r) => { const q = int(r, 5, 12), a = int(r, 1, q - 2), b = int(r, 1, q - a - 1); return { prompt: 'Calculate.', latex: `\\frac{${a}}{${q}}+\\frac{${b}}{${q}}`, parameters: { a, b, q }, ...rat(a + b, q, { opts: { wrong: { added_denominators: Q(a + b, 2 * q) } } }) }; },
    'subtract': (r) => { const q = int(r, 5, 12), a = int(r, 2, q - 1), b = int(r, 1, a - 1); return { prompt: 'Calculate.', latex: `\\frac{${a}}{${q}}-\\frac{${b}}{${q}}`, parameters: { a, b, q }, ...rat(a - b, q) }; },
  } }),
  make({ id: 'gen.fra.mul', nodeId: 'FRA-MUL', families: {
    'fraction-times-fraction': (r) => { const [a, b] = coprime(r, 2, 9), [c, d] = coprime(r, 2, 9); return { prompt: 'Calculate.', latex: `\\frac{${a}}{${b}}\\times\\frac{${c}}{${d}}`, parameters: { a, b, c, d }, ...rat(a * c, b * d, { opts: { wrong: { cross_multiplied: Q(a * d, b * c) } } }) }; },
    'whole-times-fraction': (r) => { const [a, b] = coprime(r, 3, 9), n = int(r, 2, 9); return { prompt: 'Calculate.', latex: `${n}\\times\\frac{${a}}{${b}}`, parameters: { a, b, n }, ...rat(n * a, b, { opts: { wrong: { multiplied_both_parts: Q(n * a, n * b) } } }) }; },
  } }),
  make({ id: 'gen.fra.div', nodeId: 'FRA-DIV', families: {
    'fraction-by-fraction': (r) => { const [a, b] = coprime(r, 2, 9), [c, d] = coprime(r, 2, 9); return { prompt: 'Calculate.', latex: `\\frac{${a}}{${b}}\\div\\frac{${c}}{${d}}`, parameters: { a, b, c, d }, ...rat(a * d, b * c, { opts: { wrong: { multiplied_instead: Q(a * c, b * d), inverted_first: Q(b * c, a * d) } } }) }; },
    'fraction-by-whole': (r) => { const [a, b] = coprime(r, 2, 9), n = int(r, 2, 6); return { prompt: 'Calculate.', latex: `\\frac{${a}}{${b}}\\div${n}`, parameters: { a, b, n }, ...rat(a, b * n, { opts: { wrong: { multiplied_instead: Q(a * n, b) } } }) }; },
  } }),
  make({ id: 'gen.fra.mixed', nodeId: 'FRA-MIXED', requiredFamilies: ['mixed-to-improper', 'add-mixed'], families: {
    'mixed-to-improper': (r) => { const w = int(r, 1, 5), [p, q] = coprime(r, 2, 9); return { prompt: 'Write as an improper fraction.', latex: `${w}\\frac{${p}}{${q}}`, parameters: { w, p, q }, kind: 'lowest', value: Q(w * q + p, q), answer: `\\frac{${w * q + p}}{${q}}`, opts: { wrong: { added_whole_to_numerator: Q(w + p, q) } } }; },
    'add-mixed': (r) => { const w1 = int(r, 1, 4), w2 = int(r, 1, 4), q = pick(r, [4, 6, 8]), p1 = int(r, 1, q - 1), p2 = int(r, 1, q - 1); return { prompt: 'Calculate.', latex: `${w1}\\frac{${p1}}{${q}}+${w2}\\frac{${p2}}{${q}}`, parameters: { w1, w2, p1, p2, q }, ...rat((w1 + w2) * q + p1 + p2, q) }; },
  } }),
  make({ id: 'gen.dec.add-sub', nodeId: 'DEC-ADD-SUB', families: {
    'add-different-lengths': (r) => { const a = int(r, 11, 99), b = int(r, 101, 999); return { prompt: 'Calculate.', latex: `${dec(a, 1)}+${dec(b, 2)}`, parameters: { a, b }, kind: 'rational', value: Q(a * 10 + b, 100), answer: dec(a * 10 + b, 2), opts: { wrong: { misaligned_places: Q(a + b, 100) } } }; },
    'subtract-from-whole': (r) => { const w = int(r, 2, 9), b = int(r, 11, w * 100 - 1); return { prompt: 'Calculate.', latex: `${w}-${dec(b, 2)}`, parameters: { w, b }, kind: 'rational', value: Q(w * 100 - b, 100), answer: dec(w * 100 - b, 2) }; },
  } }),
  make({ id: 'gen.dec.mul-div', nodeId: 'DEC-MUL-DIV', families: {
    'multiply-decimals': (r) => { const a = int(r, 2, 9), b = int(r, 11, 99); return { prompt: 'Calculate.', latex: `${dec(a, 1)}\\times${dec(b, 1)}`, parameters: { a, b }, kind: 'rational', value: Q(a * b, 100), answer: dec(a * b, 2), opts: { wrong: { decimal_places_lost: Q(a * b, 10) } } }; },
    'divide-by-power-of-ten': (r) => { const a = int(r, 101, 9999), k = pick(r, [10, 100, 1000]); return { prompt: 'Calculate.', latex: `${dec(a, 1)}\\div${k}`, parameters: { a, k }, kind: 'rational', value: Q(a, 10 * k), answer: dec(a, 1 + Math.log10(k)), opts: { wrong: { multiplied_instead: Q(a * k, 10) } } }; },
  } }),
  make({ id: 'gen.dec.frac-convert', nodeId: 'DEC-FRAC-CONVERT', requiredFamilies: ['decimal-to-fraction', 'fraction-to-decimal'], families: {
    'decimal-to-fraction': (r) => { const d = pick(r, [4, 5, 8, 20, 25]), n = int(r, 1, d - 1), v = (n * (1000 / d)); return { prompt: 'Write as a fraction in lowest terms.', latex: dec(v, 3), parameters: { n, d }, kind: 'lowest', value: Q(n, d), answer: fracTex(n, d) }; },
    'fraction-to-decimal': (r) => { const d = pick(r, [4, 5, 8, 20, 25]), n = int(r, 1, d - 1); return { prompt: 'Write as a decimal.', latex: `\\frac{${n}}{${d}}`, parameters: { n, d }, kind: 'decimal', value: Q(n, d), answer: dec(n * (1000 / d), 3) }; },
  } }),
  make({ id: 'gen.pct.of', nodeId: 'PCT-OF', families: {
    'percent-of-whole': (r) => { const p = pick(r, [10, 15, 20, 25, 30, 40, 75]), n = int(r, 2, 20) * 20; return { prompt: `What is ${p}% of ${n}?`, latex: '', parameters: { p, n }, kind: 'rational', value: Q(p * n, 100), answer: `${p * n / 100}` }; },
    'percent-with-decimal-result': (r) => { const p = pick(r, [5, 12, 35, 45]), n = int(r, 3, 30) * 2; return { prompt: `What is ${p}% of ${n}?`, latex: '', parameters: { p, n }, kind: 'rational', value: Q(p * n, 100), answer: dec(p * n, 2) }; },
  } }),
  make({ id: 'gen.pct.change', nodeId: 'PCT-CHANGE', requiredFamilies: ['value-after-change', 'percent-change'], families: {
    'value-after-change': (r) => { const up = r() < 0.5, p = pick(r, [10, 20, 25, 30, 40]), n = int(r, 2, 20) * 20; const v = up ? n * (100 + p) / 100 : n * (100 - p) / 100; return { prompt: `A price of ${n} is ${up ? 'increased' : 'decreased'} by ${p}%. What is the new price?`, latex: '', parameters: { up, p, n }, kind: 'rational', value: Q(up ? n * (100 + p) : n * (100 - p), 100), answer: `${v}`, opts: { wrong: { gave_change_only: Q(n * p, 100) } } }; },
    'percent-change': (r) => { const n = int(r, 2, 10) * 20, p = pick(r, [10, 20, 25, 50]), up = r() < 0.5; const m = up ? n * (100 + p) / 100 : n * (100 - p) / 100; return { prompt: `A value changes from ${n} to ${m}. By what percent did it ${up ? 'increase' : 'decrease'}? (Give the number of percent.)`, latex: '', parameters: { n, p, up }, kind: 'rational', value: Q(p), answer: `${p}`, opts: { percent: true, wrong: { divided_by_new_value: Q(Math.abs(m - n) * 100, m) } } }; },
  } }),
  make({ id: 'gen.rat.ratio', nodeId: 'RAT-RATIO', families: {
    'larger-share': (r) => { let a, b; do { a = int(r, 1, 6); b = int(r, a + 1, 9); } while (gcd(a, b) !== 1); const k = int(r, 2, 12); return { prompt: `Share ${(a + b) * k} in the ratio ${a} : ${b}. What is the larger share?`, latex: '', parameters: { a, b, k }, kind: 'integer', value: Q(b * k), answer: `${b * k}`, opts: { wrong: { divided_by_part: Q((a + b) * k, b) } } }; },
    'smaller-share': (r) => { let a, b; do { a = int(r, 1, 6); b = int(r, a + 1, 9); } while (gcd(a, b) !== 1); const k = int(r, 2, 12); return { prompt: `Share ${(a + b) * k} in the ratio ${a} : ${b}. What is the smaller share?`, latex: '', parameters: { a, b, k }, kind: 'integer', value: Q(a * k), answer: `${a * k}` }; },
  } }),
  make({ id: 'gen.rat.proportion', nodeId: 'RAT-PROPORTION', families: {
    'unknown-numerator': (r) => { const a = int(r, 2, 9), b = int(r, 2, 9), d = b * int(r, 2, 6); return { prompt: 'Solve for x.', latex: `\\frac{${a}}{${b}}=\\frac{x}{${d}}`, parameters: { a, b, d }, ...rat(a * d, b) }; },
    'unknown-denominator': (r) => { const a = int(r, 2, 9), b = int(r, 2, 9), c = a * int(r, 2, 6); return { prompt: 'Solve for x.', latex: `\\frac{${a}}{${b}}=\\frac{${c}}{x}`, parameters: { a, b, c }, ...rat(b * c, a, { opts: { wrong: { inverted: Q(a * b, c) } } }) }; },
  } }),
  // ---------------- powers ----------------
  make({ id: 'gen.pow.int-exp', nodeId: 'POW-INT-EXP', families: {
    'positive-base': (r) => { const a = int(r, 2, 9), n = a > 5 ? 2 : int(r, 2, 4); return { prompt: 'Calculate.', latex: `${a}^{${n}}`, parameters: { a, n }, kind: 'integer', value: Q(a ** n), answer: `${a ** n}`, opts: { wrong: { multiplied_base_by_exponent: Q(a * n) } } }; },
    'negative-base': (r) => { const a = int(r, 2, 5), n = int(r, 2, 3); return { prompt: 'Calculate.', latex: `(-${a})^{${n}}`, parameters: { a, n }, kind: 'integer', value: Q((-a) ** n), answer: `${(-a) ** n}`, opts: { wrong: { sign_error: Q(-((-a) ** n)) } } }; },
  } }),
  make({ id: 'gen.pow.rules', nodeId: 'POW-RULES', requiredFamilies: ['product', 'quotient', 'power-of-power'], families: {
    'product': (r) => { const m = int(r, 2, 9), n = int(r, 2, 9); return { prompt: 'Write as a single power of x.', latex: `x^{${m}}\\cdot x^{${n}}`, parameters: { m, n }, kind: 'expression', value: { latex: `x^{${m + n}}` }, opts: { form: 'power' }, answer: `x^{${m + n}}` }; },
    'quotient': (r) => { const n = int(r, 2, 6), m = n + int(r, 1, 6); return { prompt: 'Write as a single power of x (x ≠ 0).', latex: `\\frac{x^{${m}}}{x^{${n}}}`, parameters: { m, n }, kind: 'expression', value: { latex: `x^{${m - n}}` }, opts: { form: 'power', domain: { excluded: { x: [0] } } }, answer: `x^{${m - n}}` }; },
    'power-of-power': (r) => { const m = int(r, 2, 5), n = int(r, 2, 5); return { prompt: 'Write as a single power of x.', latex: `\\left(x^{${m}}\\right)^{${n}}`, parameters: { m, n }, kind: 'expression', value: { latex: `x^{${m * n}}` }, opts: { form: 'power' }, answer: `x^{${m * n}}` }; },
  } }),
  make({ id: 'gen.pow.zero-neg', nodeId: 'POW-ZERO-NEG', requiredFamilies: ['zero-exponent', 'negative-exponent'], families: {
    'zero-exponent': (r) => { const a = int(r, 2, 99), b = int(r, 2, 9); return { prompt: 'Calculate.', latex: `${b}\\cdot${a}^{0}`, parameters: { a, b }, kind: 'integer', value: Q(b), answer: `${b}`, opts: { wrong: { zero_power_is_zero: Q(0) } } }; },
    'negative-exponent': (r) => { const a = int(r, 2, 5), n = int(r, 1, 3); return { prompt: 'Calculate. Give an exact answer.', latex: `${a}^{-${n}}`, parameters: { a, n }, ...rat(1, a ** n, { opts: { wrong: { negative_result: Q(-(a ** n)) } } }) }; },
  } }),
  make({ id: 'gen.pow.sqrt', nodeId: 'POW-SQRT', families: {
    'perfect-square': (r) => { const a = int(r, 4, 25); return { prompt: 'Calculate.', latex: `\\sqrt{${a * a}}`, parameters: { a }, kind: 'integer', value: Q(a), answer: `${a}`, opts: { wrong: { halved: Q(a * a, 2) } } }; },
    'square-fraction': (r) => { const [p, q] = coprime(r, 2, 12); return { prompt: 'Calculate.', latex: `\\sqrt{\\frac{${p * p}}{${q * q}}}`, parameters: { p, q }, ...rat(p, q) }; },
  } }),
  make({ id: 'gen.pow.radical', nodeId: 'POW-RADICAL', families: {
    'simplify-root': (r) => { const k = int(r, 2, 6), m = pick(r, [2, 3, 5, 6, 7]); return { prompt: 'Simplify. Write it as a√b with b as small as possible.', latex: `\\sqrt{${k * k * m}}`, parameters: { k, m }, kind: 'exact', value: { value: k * Math.sqrt(m) }, opts: { radicalSimplified: true }, answer: `${k}\\sqrt{${m}}` }; },
    'product-of-roots': (r) => { const m = pick(r, [2, 3, 5]), a = m * int(r, 1, 3) ** 2, b = m * pick(r, [1, 4, 9]); const v = Math.sqrt(a * b); return { prompt: 'Simplify.', latex: `\\sqrt{${a}}\\cdot\\sqrt{${b}}`, parameters: { a, b }, kind: 'exact', value: { value: v }, opts: { radicalSimplified: true }, answer: `${Math.round(v)}` }; },
  } }),
  make({ id: 'gen.pow.rational-exp', nodeId: 'POW-RATIONAL-EXP', families: {
    'unit-fraction': (r) => { const n = pick(r, [2, 3]), b = int(r, 2, n === 2 ? 12 : 5); return { prompt: 'Calculate.', latex: `${b ** n}^{\\frac{1}{${n}}}`, parameters: { n, b }, kind: 'integer', value: Q(b), answer: `${b}`, opts: { wrong: { divided_by_root_index: Q(b ** n, n) } } }; },
    'general-fraction': (r) => { const q = pick(r, [2, 3]), p = pick(r, [2, 3]), b = int(r, 2, 4); return { prompt: 'Calculate.', latex: `${b ** q}^{\\frac{${p}}{${q}}}`, parameters: { p, q, b }, kind: 'integer', value: Q(b ** p), answer: `${b ** p}` }; },
  } }),
  // ---------------- algebra (ALG-LIN-1STEP in algebra.js) ----------------
  make({ id: 'gen.alg.eval', nodeId: 'ALG-EVAL', families: {
    'linear': (r) => { const a = nonZeroInt(r, -6, 6), b = int(r, -9, 9), x = nonZeroInt(r, -6, 6); return { prompt: `Evaluate when x = ${x}.`, latex: lin(a, b), parameters: { a, b, x }, kind: 'integer', value: Q(a * x + b), answer: `${a * x + b}` }; },
    'quadratic': (r) => { const b = int(r, 1, 6), x = -int(r, 1, 5); return { prompt: `Evaluate when x = ${x}.`, latex: `x^{2}-${b}x`, parameters: { b, x }, kind: 'integer', value: Q(x * x - b * x), answer: `${x * x - b * x}`, opts: { wrong: { squared_without_sign: Q(-(x * x) - b * x) } } }; },
  } }),
  make({ id: 'gen.alg.like-terms', nodeId: 'ALG-LIKE-TERMS', families: {
    'one-variable': (r) => { const a = int(r, 2, 9), b = int(r, 1, 9), c = int(r, 1, a - 1), d = int(r, 1, 9); return { prompt: 'Simplify.', latex: `${a}x+${b}-${c}x+${d}`, parameters: { a, b, c, d }, kind: 'expression', value: { latex: lin(a - c, b + d) }, opts: { form: 'simplified', vars: ['x'] }, answer: lin(a - c, b + d) }; },
    'two-variables': (r) => { const a = int(r, 2, 9), b = int(r, 2, 9), c = int(r, 1, 9), d = int(r, 1, 9); return { prompt: 'Simplify.', latex: `${a}x+${b}y-${c}y+${d}x`, parameters: { a, b, c, d }, kind: 'expression', value: { latex: `${a + d}x${sgn(b - c)}y` }, opts: { form: 'simplified', vars: ['x', 'y'] }, answer: `${a + d}x${b - c === 0 ? '' : sgn(b - c) + 'y'}` }; },
  } }),
  make({ id: 'gen.alg.distrib', nodeId: 'ALG-DISTRIB', families: {
    'expand-and-collect': (r) => { const a = int(r, 2, 6), b = int(r, 1, 5), c = nonZeroInt(r, -9, 9), d = int(r, 1, 9); const A = a * b + d, B = a * c; return { prompt: 'Expand and simplify.', latex: `${a}(${lin(b, c)})+${d}x`, parameters: { a, b, c, d }, kind: 'expression', value: { latex: lin(A, B) }, opts: { form: 'expanded', vars: ['x'] }, answer: lin(A, B) }; },
    'negative-factor': (r) => { const a = int(r, 2, 6), b = int(r, 1, 5), c = int(r, 1, 9); return { prompt: 'Expand.', latex: `-${a}(${lin(b, -c)})`, parameters: { a, b, c }, kind: 'expression', value: { latex: lin(-a * b, a * c) }, opts: { form: 'expanded', vars: ['x'] }, answer: lin(-a * b, a * c) }; },
  } }),
  make({ id: 'gen.alg.lin-2step', nodeId: 'ALG-LIN-2STEP', families: {
    'ax-plus-b': (r) => { const a = nonZeroInt(r, -9, 9), x = int(r, -10, 10), b = nonZeroInt(r, -15, 15); return { prompt: 'Solve for x.', latex: `${lin(a, b)}=${a * x + b}`, parameters: { a, b, x }, kind: 'rational', value: Q(x), answer: `x=${x}` }; },
    'divided-variable': (r) => { const a = int(r, 2, 6), x = a * int(r, -6, 6), b = nonZeroInt(r, -9, 9); return { prompt: 'Solve for x.', latex: `\\frac{x}{${a}}${sgn(b)}=${x / a + b}`, parameters: { a, b, x }, kind: 'rational', value: Q(x), answer: `x=${x}` }; },
  } }),
  make({ id: 'gen.alg.lin-both', nodeId: 'ALG-LIN-BOTH', families: {
    'both-sides': (r) => { let a, c; do { a = int(r, 2, 9); c = int(r, 1, 9); } while (a === c); const x = int(r, -8, 8), b = int(r, -12, 12), d = (a - c) * x + b; return { prompt: 'Solve for x.', latex: `${lin(a, b)}=${lin(c, d)}`, parameters: { a, b, c, x }, kind: 'rational', value: Q(x), answer: `x=${x}` }; },
    'with-brackets': (r) => { const a = int(r, 2, 5), b = int(r, 1, 6), x = int(r, -6, 8); let c; do c = int(r, 1, a * 2); while (c === a); const rhs = a * (x + b) - c * x; return { prompt: 'Solve for x.', latex: `${a}(x+${b})-${c}x=${rhs}`, parameters: { a, b, c, x }, kind: 'rational', value: Q(x), answer: `x=${x}` }; },
  } }),
  make({ id: 'gen.alg.lin-ineq', nodeId: 'ALG-LIN-INEQ', requiredFamilies: ['negative-coefficient'], families: {
    'positive-coefficient': (r) => { const a = int(r, 2, 9), x = int(r, -9, 9), b = int(r, -9, 9); return { prompt: 'Solve for x.', latex: `${lin(a, b)}<${a * x + b}`, parameters: { a, b, x }, kind: 'inequality', value: { variable: 'x', op: '<', value: x }, answer: `x<${x}` }; },
    'negative-coefficient': (r) => { const a = -int(r, 2, 9), x = int(r, -9, 9), b = int(r, -9, 9); return { prompt: 'Solve for x.', latex: `${lin(a, b)}\\leq${a * x + b}`, parameters: { a, b, x }, kind: 'inequality', value: { variable: 'x', op: '≥', value: x }, answer: `x\\geq${x}` }; },
  } }),
  make({ id: 'gen.alg.literal', nodeId: 'ALG-LITERAL', families: {
    'sum-with-product': (r) => { const [P, U, A, T] = pick(r, [['v', 'u', 'a', 't'], ['p', 'q', 'k', 'm'], ['s', 'b', 'c', 'n'], ['w', 'g', 'h', 'z']]); return { prompt: `Make ${T} the subject of the formula (assume ${A} ≠ 0).`, latex: `${P}=${U}+${A}${T}`, parameters: { P, U, A, T }, kind: 'expression', value: { latex: `\\frac{${P}-${U}}{${A}}` }, opts: { lhs: T, vars: [P, U, A], domain: { excluded: { [A]: [0] } } }, answer: `${T}=\\frac{${P}-${U}}{${A}}` }; },
    'half-product': (r) => { const [A, B, H] = pick(r, [['A', 'b', 'h'], ['S', 'w', 'd'], ['V', 'r', 'k'], ['E', 'm', 'q']]); return { prompt: `Make ${H} the subject of the formula (assume ${B} ≠ 0).`, latex: `${A}=\\frac{1}{2}${B}${H}`, parameters: { A, B, H }, kind: 'expression', value: { latex: `\\frac{2${A}}{${B}}` }, opts: { lhs: H, vars: [A, B], domain: { excluded: { [B]: [0] } } }, answer: `${H}=\\frac{2${A}}{${B}}` }; },
    'linear-in-x': (r) => { const k = int(r, 2, 9); return { prompt: 'Make x the subject of the formula.', latex: `y=${k}x+c`, parameters: { k }, kind: 'expression', value: { latex: `\\frac{y-c}{${k}}` }, opts: { lhs: 'x', vars: ['y', 'c'] }, answer: `x=\\frac{y-c}{${k}}` }; },
  } }),
  make({ id: 'gen.alg.system-2', nodeId: 'ALG-SYSTEM-2', families: {
    'elimination': (r) => { const x = int(r, -6, 6), y = int(r, -6, 6), a = int(r, 1, 5), b = int(r, 1, 5), c = int(r, 1, 5), d = -int(r, 1, 5); return { prompt: 'Solve the system. Answer as (x, y).', latex: `\\begin{cases}${a}x+${b}y=${a * x + b * y}\\\\${c}x${sgn(d)}y=${c * x + d * y}\\end{cases}`, parameters: { a, b, c, d, x, y }, kind: 'tuple', value: { values: [x, y], names: ['x', 'y'] }, answer: `(${x},${y})` }; },
    'substitution': (r) => { const x = int(r, -6, 6), m = nonZeroInt(r, -4, 4), k = int(r, -5, 5), b = int(r, 1, 4); let a = int(r, 1, 4); if (a + b * m === 0) a += 1; /* unique solution: a + b·m ≠ 0 */ const y = m * x + k; return { prompt: 'Solve the system. Answer as (x, y).', latex: `\\begin{cases}y=${lin(m, k)}\\\\${a}x+${b}y=${a * x + b * y}\\end{cases}`, parameters: { a, b, m, k, x }, kind: 'tuple', value: { values: [x, y], names: ['x', 'y'] }, answer: `(${x},${y})` }; },
  } }),
  make({ id: 'gen.alg.poly-mul', nodeId: 'ALG-POLY-MUL', families: {
    'two-binomials': (r) => { const p = nonZeroInt(r, -9, 9), q = nonZeroInt(r, -9, 9); return { prompt: 'Expand.', latex: `(x${sgn(p)})(x${sgn(q)})`, parameters: { p, q }, kind: 'expression', value: { latex: `x^{2}${sgn(p + q)}x${sgn(p * q)}` }, opts: { form: 'expanded', vars: ['x'] }, answer: `x^{2}${p + q === 0 ? '' : sgn(p + q) + 'x'}${sgn(p * q)}` }; },
    'with-coefficients': (r) => { const a = int(r, 2, 5), p = nonZeroInt(r, -7, 7), c = int(r, 1, 4), q = nonZeroInt(r, -7, 7); return { prompt: 'Expand.', latex: `(${a}x${sgn(p)})(${c}x${sgn(q)})`, parameters: { a, p, c, q }, kind: 'expression', value: { latex: `${a * c}x^{2}${sgn(a * q + p * c)}x${sgn(p * q)}` }, opts: { form: 'expanded', vars: ['x'] }, answer: `${a * c}x^{2}${a * q + p * c === 0 ? '' : sgn(a * q + p * c) + 'x'}${sgn(p * q)}` }; },
  } }),
  make({ id: 'gen.alg.factor-gcf', nodeId: 'ALG-FACTOR-GCF', families: {
    'numeric-factor': (r) => { const g = int(r, 2, 9), a = int(r, 1, 7), b = nonZeroInt(r, -9, 9); let k = gcd(a, b); const A = a / k, B = b / k, G = g * k; return { prompt: 'Factor completely.', latex: lin(G * A, G * B), parameters: { g, a, b }, kind: 'expression', value: { latex: `${G}(${lin(A, B)})` }, opts: { form: 'factored', vars: ['x'] }, answer: `${G}(${lin(A, B)})` }; },
    'variable-factor': (r) => { const a = int(r, 2, 9), b = int(r, 2, 9); return { prompt: 'Factor completely.', latex: `${a}x^{2}+${a * b}x`, parameters: { a, b }, kind: 'expression', value: { latex: `${a}x(x+${b})` }, opts: { form: 'factored', vars: ['x'] }, answer: `${a}x(x+${b})` }; },
  } }),
  make({ id: 'gen.alg.factor-tri', nodeId: 'ALG-FACTOR-TRI', requiredFamilies: ['monic', 'leading-coefficient'], families: {
    'monic': (r) => { const p = nonZeroInt(r, -9, 9), q = nonZeroInt(r, -9, 9); return { prompt: 'Factor.', latex: `x^{2}${p + q === 0 ? '' : sgn(p + q) + 'x'}${sgn(p * q)}`, parameters: { p, q }, kind: 'expression', value: { latex: `(x${sgn(p)})(x${sgn(q)})` }, opts: { form: 'factored', vars: ['x'] }, answer: `(x${sgn(p)})(x${sgn(q)})` }; },
    'leading-coefficient': (r) => { const a = pick(r, [2, 3, 5]), q = nonZeroInt(r, -5, 5); let p = nonZeroInt(r, -5, 5); for (let k = 0; gcd(a, p) !== 1 && k < 50; k++) p = nonZeroInt(r, -5, 5); if (gcd(a, p) !== 1) p = 1; const B = a * q + p; return { prompt: 'Factor.', latex: `${a}x^{2}${B === 0 ? '' : sgn(B) + 'x'}${sgn(p * q)}`, parameters: { a, p, q }, kind: 'expression', value: { latex: `(${a}x${sgn(p)})(x${sgn(q)})` }, opts: { form: 'factored', vars: ['x'] }, answer: `(${a}x${sgn(p)})(x${sgn(q)})` }; },
  } }),
  make({ id: 'gen.alg.quad-solve', nodeId: 'ALG-QUAD-SOLVE', families: {
    'two-roots': (r) => { let p, q; do { p = int(r, -9, 9); q = int(r, -9, 9); } while (p === q); return { prompt: 'Solve. Give all solutions, separated by a comma.', latex: `x^{2}${-(p + q) === 0 ? '' : sgn(-(p + q)) + 'x'}${p * q === 0 ? '' : sgn(p * q)}=0`, parameters: { p, q }, kind: 'list', value: { values: [p, q] }, answer: `x=${p},x=${q}` }; },
    'common-factor-zero-root': (r) => { const a = int(r, 2, 6), b = nonZeroInt(r, -9, 9); return { prompt: 'Solve. Give all solutions, separated by a comma.', latex: `${a}x^{2}${sgn(-a * b)}x=0`, parameters: { a, b }, kind: 'list', value: { values: [0, b] }, answer: `x=0,x=${b}` }; },
  } }),
  make({ id: 'gen.alg.quad-formula', nodeId: 'ALG-QUAD-FORMULA', families: {
    'irrational-roots': (r) => { const h = nonZeroInt(r, -5, 5), m = pick(r, [2, 3, 5, 6, 7]); const b = -2 * h, c = h * h - m; return { prompt: 'Solve. Give exact solutions, separated by a comma.', latex: `x^{2}${sgn(b)}x${c === 0 ? '' : sgn(c)}=0`, parameters: { h, m }, kind: 'list', value: { values: [h + Math.sqrt(m), h - Math.sqrt(m)] }, answer: `${h}+\\sqrt{${m}},${h}-\\sqrt{${m}}` }; },
    'rational-coefficient-roots': (r) => { const m = pick(r, [5, 13, 17]), b = pick(r, [1, 3]); const c = (b * b - m) / 4; return { prompt: 'Solve. Give exact solutions, separated by a comma.', latex: `x^{2}+${b}x${sgn(c)}=0`, parameters: { m, b }, kind: 'list', value: { values: [(-b + Math.sqrt(m)) / 2, (-b - Math.sqrt(m)) / 2] }, answer: `\\frac{-${b}+\\sqrt{${m}}}{2},\\frac{-${b}-\\sqrt{${m}}}{2}` }; },
  } }),
  make({ id: 'gen.alg.rational-expr', nodeId: 'ALG-RATIONAL-EXPR', families: {
    'difference-of-squares': (r) => { const a = int(r, 2, 9); return { prompt: `Simplify, for x ≠ ${a}.`, latex: `\\frac{x^{2}-${a * a}}{x-${a}}`, parameters: { a }, kind: 'expression', value: { latex: `x+${a}` }, opts: { form: 'simplified', vars: ['x'], domain: { excluded: { x: [a] } } }, answer: `x+${a}` }; },
    'trinomial-cancel': (r) => { const p = nonZeroInt(r, -7, 7), q = nonZeroInt(r, -7, 7); return { prompt: `Simplify, for x ≠ ${-p}.`, latex: `\\frac{x^{2}${p + q === 0 ? '' : sgn(p + q) + 'x'}${sgn(p * q)}}{x${sgn(p)}}`, parameters: { p, q }, kind: 'expression', value: { latex: `x${sgn(q)}` }, opts: { form: 'simplified', vars: ['x'], domain: { excluded: { x: [-p] } } }, answer: `x${sgn(q)}` }; },
  } }),
  make({ id: 'gen.alg.abs-eq', nodeId: 'ALG-ABS-EQ', families: {
    'plain': (r) => { const b = int(r, -9, 9), c = int(r, 1, 9); return { prompt: 'Solve. Give all solutions, separated by a comma.', latex: `\\left|x${b === 0 ? '' : sgn(b)}\\right|=${c}`, parameters: { b, c }, kind: 'list', value: { values: [c - b, -c - b] }, answer: `x=${c - b},x=${-c - b}` }; },
    'with-coefficient': (r) => { const a = 2, b = pick(r, [-3, -1, 1, 3]), c = pick(r, [1, 3, 5, 7]); return { prompt: 'Solve. Give all solutions, separated by a comma.', latex: `\\left|${a}x${sgn(b)}\\right|=${c}`, parameters: { a, b, c }, kind: 'list', value: { values: [(c - b) / a, (-c - b) / a] }, answer: `${fracTex(c - b, a)},${fracTex(-c - b, a)}` }; },
  } }),
];
void dec;
