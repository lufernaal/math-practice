// Batch A: notation, number sense, arithmetic, integers.
import { make, Q, fracTex } from '../lib/make.js';
import { int, pick, nonZeroInt } from '../lib/random.js';

const N = (n) => `${n}`;
const P = (v) => (v < 0 ? `(${v})` : `${v}`);
const num = (kind, v, extra = {}) => ({ kind, value: Q(v), answer: N(v), ...extra });
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const shuffle = (r, xs) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const batchA = [
  // ---------------- notation ----------------
  make({ id: 'gen.not.arith-sym', nodeId: 'NOT-ARITH-SYM', families: {
    'division-as-fraction': (r) => { const a = int(r, 2, 40), b = int(r, 2, 12); return { prompt: 'Rewrite using a fraction bar instead of ÷. Do not calculate.', latex: `${a}\\div${b}`, parameters: { a, b }, kind: 'literal', value: { forms: [`\\frac{${a}}{${b}}`] }, answer: `\\frac{${a}}{${b}}` }; },
    'repeated-addition-as-product': (r) => { const a = int(r, 2, 9), n = int(r, 3, 6); return { prompt: 'Write as a multiplication of two numbers (use ×). Do not calculate.', latex: Array(n).fill(a).join('+'), parameters: { a, n }, kind: 'literal', value: { forms: [`${n}\\times${a}`, `${a}\\times${n}`, `${n}\\cdot${a}`, `${a}\\cdot${n}`] }, answer: `${n}\\times${a}` }; },
  } }),
  make({ id: 'gen.not.ineq', nodeId: 'NOT-INEQ', families: {
    'fraction-vs-decimal': (r) => { const q = pick(r, [4, 5, 8]), p = int(r, 1, q - 1), d = pick(r, [0.3, 0.4, 0.6, 0.7]); const v = p / q; const sym = Math.abs(v - d) < 1e-12 ? '=' : v < d ? '<' : '>';
      return { prompt: 'Type the symbol (<, > or =) that makes the statement true.', latex: `\\frac{${p}}{${q}}\\;\\square\\;${d}`, parameters: { p, q, d }, kind: 'symbol', value: { symbol: sym }, answer: sym }; },
    'negatives': (r) => { const a = int(r, 2, 20), b = int(r, 2, 20); const sym = a === b ? '=' : -a < -b ? '<' : '>';
      return { prompt: 'Type the symbol (<, > or =) that makes the statement true.', latex: `-${a}\\;\\square\\;-${b}`, parameters: { a, b }, kind: 'symbol', value: { symbol: sym }, answer: sym }; },
  } }),
  make({ id: 'gen.not.frac-pow', nodeId: 'NOT-FRAC-POW', families: {
    'product-as-power': (r) => { const a = int(r, 2, 9), n = int(r, 3, 6); return { prompt: 'Write as a power (use ^). Do not calculate.', latex: Array(n).fill(a).join('\\cdot'), parameters: { a, n }, kind: 'literal', value: { forms: [`${a}^{${n}}`] }, answer: `${a}^{${n}}` }; },
    'fraction-as-division': (r) => { const a = int(r, 2, 30), b = int(r, 2, 12); return { prompt: 'Rewrite using the ÷ sign instead of a fraction bar. Do not calculate.', latex: `\\frac{${a}}{${b}}`, parameters: { a, b }, kind: 'literal', value: { forms: [`${a}\\div${b}`] }, answer: `${a}\\div${b}` }; },
  } }),
  make({ id: 'gen.not.variable', nodeId: 'NOT-VARIABLE', families: {
    'implicit-multiplication': (r) => { const a = int(r, 2, 9), [u, v] = pick(r, [['x', 'y'], ['a', 'b'], ['m', 'n']]); return { prompt: 'Write without any multiplication signs, in the usual algebra style.', latex: `${a}\\cdot ${u}\\cdot ${v}`, parameters: { a, u, v }, kind: 'literal', value: { forms: [`${a}${u}${v}`, `${a}${v}${u}`] }, answer: `${a}${u}${v}` }; },
    'repeated-factor-as-power': (r) => { const a = int(r, 2, 9), n = int(r, 2, 4), v = pick(r, ['x', 'y', 't']); return { prompt: 'Write without multiplication signs, using an exponent.', latex: `${a}\\cdot ${Array(n).fill(v).join('\\cdot ')}`, parameters: { a, n, v }, kind: 'literal', value: { forms: [`${a}${v}^{${n}}`] }, answer: `${a}${v}^{${n}}` }; },
  } }),
  make({ id: 'gen.not.func', nodeId: 'NOT-FUNC', families: {
    'input': (r) => { const a = int(r, -9, 20), b = int(r, -9, 20), f = pick(r, ['f', 'g', 'h']); return { prompt: `In the statement below, which number is the input to the function ${f}?`, latex: `${f}(${a})=${b}`, parameters: { a, b, f }, kind: 'integer', value: Q(a), answer: `${a}`, opts: { wrong: { gave_output: Q(b) } } }; },
    'output': (r) => { const a = int(r, -9, 20), b = int(r, -9, 20), f = pick(r, ['f', 'g', 'h']); return { prompt: `In the statement below, which number is the output (value) of the function ${f}?`, latex: `${f}(${a})=${b}`, parameters: { a, b, f }, kind: 'integer', value: Q(b), answer: `${b}`, opts: { wrong: { gave_input: Q(a) } } }; },
  } }),
  make({ id: 'gen.not.set', nodeId: 'NOT-SET', requiredFamilies: ['union-count', 'intersection-list', 'interval-to-inequality'], families: {
    'union-count': (r) => { const A = [...new Set(Array.from({ length: 4 }, () => int(r, 1, 9)))], B = [...new Set(Array.from({ length: 4 }, () => int(r, 1, 9)))]; const u = new Set([...A, ...B]).size;
      return { prompt: 'How many elements are in the set below?', latex: `\\{${A.join(',')}\\}\\cup\\{${B.join(',')}\\}`, parameters: { A, B }, kind: 'integer', value: Q(u), answer: `${u}` }; },
    'intersection-list': (r) => { const common = [...new Set([int(r, 1, 9), int(r, 10, 19)])], A = [...new Set([...common, int(r, 20, 29)])], B = [...new Set([...common, int(r, 30, 39)])];
      return { prompt: 'List the elements of the set below, separated by commas.', latex: `\\{${A.join(',')}\\}\\cap\\{${B.join(',')}\\}`, parameters: { A, B }, kind: 'list', value: { values: common }, answer: common.join(',') }; },
    'interval-to-inequality': (r) => { const a = int(r, -9, 9); const closed = r() < 0.5; return { prompt: 'Write the interval as an inequality in x.', latex: closed ? `[${a},\\infty)` : `(${a},\\infty)`, parameters: { a, closed }, kind: 'inequality', value: { variable: 'x', op: closed ? '≥' : '>', value: a }, answer: `x${closed ? '\\geq' : '>'}${a}` }; },
  } }),
  make({ id: 'gen.not.sigma', nodeId: 'NOT-SIGMA', families: {
    'number-of-terms': (r) => { const a = int(r, 0, 5), b = a + int(r, 3, 12); return { prompt: 'How many terms does this sum have? (Do not add them.)', latex: `\\sum_{k=${a}}^{${b}}k^{2}`, parameters: { a, b }, kind: 'integer', value: Q(b - a + 1), answer: `${b - a + 1}`, opts: { wrong: { off_by_one: Q(b - a) } } }; },
    'first-term': (r) => { const a = int(r, 1, 4), m = int(r, 2, 5), c = int(r, -5, 5); return { prompt: 'What is the first term of this sum? (Do not add the terms.)', latex: `\\sum_{k=${a}}^{${a + 5}}(${m}k${c < 0 ? c : '+' + c})`, parameters: { a, m, c }, kind: 'integer', value: Q(m * a + c), answer: `${m * a + c}` }; },
  } }),
  make({ id: 'gen.not.calc', nodeId: 'NOT-CALC', requiredFamilies: ['limit-reading', 'derivative-reading', 'integral-reading'], families: {
    'limit-reading': (r) => { const a = int(r, 1, 5), c = int(r, 1, 9); return { prompt: 'In words: what quantity does this expression ask for? (Do not calculate it.)', latex: `\\lim_{x\\to ${a}}\\left(x^{2}+${c}\\right)`, parameters: { a, c }, kind: 'text', value: { topic: 'limit' }, answer: `The value that x^2+${c} approaches as x gets closer and closer to ${a}.` }; },
    'derivative-reading': (r) => { const n = int(r, 2, 5); return { prompt: 'In words: what quantity does this expression ask for? (Do not calculate it.)', latex: `\\frac{d}{dx}\\left(x^{${n}}\\right)`, parameters: { n }, kind: 'text', value: { topic: 'derivative' }, answer: `The derivative of x^${n} with respect to x: its instantaneous rate of change (slope function).` }; },
    'integral-reading': (r) => { const a = int(r, 0, 2), b = a + int(r, 1, 4); return { prompt: 'In words: what quantity does this expression ask for? (Do not calculate it.)', latex: `\\int_{${a}}^{${b}}x^{2}\\,dx`, parameters: { a, b }, kind: 'text', value: { topic: 'integral' }, answer: `The definite integral of x^2 from x=${a} to x=${b}: the (signed) area under y=x^2 between those x-values.` }; },
  } }),
  // ---------------- number ----------------
  make({ id: 'gen.num.place', nodeId: 'NUM-PLACE', families: {
    'digit-value': (r) => { let n; do n = int(r, 10000, 99999); while (new Set(String(n)).size < 5); const s = String(n), k = int(r, 0, 3), d = Number(s[k]); const v = d * 10 ** (4 - k); return { prompt: `What is the value of the digit ${d} in ${s.replace(/(\d)(?=(\d{3})+$)/g, '$1 ')}?`, latex: '', parameters: { n, k }, ...num('integer', v, { opts: { wrong: { gave_digit_only: Q(d) } } }) }; },
    'compose': (r) => { const th = int(r, 1, 9), te = int(r, 1, 9), on = int(r, 1, 9); return { prompt: `Write the number: ${th} thousands, ${te} tens and ${on} ones.`, latex: '', parameters: { th, te, on }, ...num('integer', th * 1000 + te * 10 + on, { opts: { wrong: { ignored_empty_place: Q(th * 100 + te * 10 + on) } } }) }; },
  } }),
  make({ id: 'gen.num.compare', nodeId: 'NUM-COMPARE', families: {
    'largest': (r) => { const b = int(r, 1000, 9000); const xs = shuffle(r, [b + int(r, 1, 9) * 100, b + int(r, 1, 9) * 10, b + int(r, 1, 9)]); const v = Math.max(...xs); return { prompt: `Which number is the largest? ${xs.join(',  ')}`, latex: '', parameters: { xs }, ...num('integer', v) }; },
    'smallest-mixed-length': (r) => { const a = int(r, 100, 999), b = int(r, 1000, 1200), c = int(r, 990, 999); const xs = shuffle(r, [b, a * 10, c]); const v = Math.min(...xs); return { prompt: `Which number is the smallest? ${xs.join(',  ')}`, latex: '', parameters: { xs }, ...num('integer', v) }; },
  } }),
  make({ id: 'gen.num.round', nodeId: 'NUM-ROUND', families: {
    'nearest-hundred': (r) => { const n = int(r, 1000, 9999); return { prompt: `Round ${n} to the nearest hundred.`, latex: '', parameters: { n }, ...num('integer', Math.round(n / 100) * 100, { opts: { wrong: { truncated: Q(Math.floor(n / 100) * 100) } } }) }; },
    'nearest-tenth': (r) => { const n = int(r, 1000, 9999) / 1000; const v = Math.round(n * 10) / 10; return { prompt: `Round ${n} to one decimal place.`, latex: '', parameters: { n }, kind: 'rational', value: Q(Math.round(n * 10), 10), answer: String(v) }; },
  } }),
  make({ id: 'gen.num.neg-order', nodeId: 'NUM-NEG-ORDER', families: {
    'smallest': (r) => { const xs = shuffle(r, [-int(r, 1, 4), -int(r, 10, 20), int(r, 1, 9), -int(r, 5, 9)]); return { prompt: `Which number is the smallest? ${xs.join(',  ')}`, latex: '', parameters: { xs }, ...num('integer', Math.min(...xs), { opts: { wrong: { ignored_sign: Q(xs.filter((x) => x < 0).reduce((a, b) => (Math.abs(a) < Math.abs(b) ? a : b))) } } }) }; },
    'largest-negatives': (r) => { const xs = shuffle(r, [-int(r, 1, 5), -int(r, 6, 12), -int(r, 13, 25)]); return { prompt: `Which number is the largest? ${xs.join(',  ')}`, latex: '', parameters: { xs }, ...num('integer', Math.max(...xs), { opts: { wrong: { ignored_sign: Q(Math.min(...xs)) } } }) }; },
  } }),
  make({ id: 'gen.num.dec-compare', nodeId: 'NUM-DEC-COMPARE', families: {
    'larger': (r) => { const a = int(r, 1, 9); let b = int(r, 10, 99); if (b === 10 * a) b += 1; const x = a / 10, y = b / 100; const v = Math.max(x, y); return { prompt: `Which is larger: ${x} or ${y}?`, latex: '', parameters: { a, b }, kind: 'rational', value: x >= y ? Q(a, 10) : Q(b, 100), answer: String(v) }; },
    'smallest-of-three': (r) => { const a = int(r, 1, 9); const xs = shuffle(r, [a / 10, (a * 10 + int(r, 1, 9)) / 100, a / 10 + int(r, 1, 9) / 1000]); const m = Math.min(...xs); return { prompt: `Which is the smallest? ${xs.join(',  ')}`, latex: '', parameters: { xs }, kind: 'rational', value: Q(Math.round(m * 1000), 1000), answer: String(m) }; },
  } }),
  make({ id: 'gen.num.estimate', nodeId: 'NUM-ESTIMATE', families: {
    'round-multiply': (r) => { const a = int(r, 2, 9) * 10 + pick(r, [-2, -1, 1, 2]), b = int(r, 2, 9) * 100 + pick(r, [-12, -8, 8, 12]); const ra = Math.round(a / 10) * 10, rb = Math.round(b / 100) * 100; return { prompt: `Round each number to one significant figure, then multiply: ${a} × ${b}`, latex: '', parameters: { a, b }, ...num('integer', ra * rb, { opts: { wrong: { exact_product: Q(a * b) } } }) }; },
    'round-divide': (r) => { const B = pick(r, [2, 3, 4]), q = pick(r, [1, 2]); const ra = B * q * 1000, rb = B * 10; const a = ra + pick(r, [-210, -140, 130, 220]), b = rb + pick(r, [-1, 1]); return { prompt: `Round each number to one significant figure, then divide: ${a} ÷ ${b}`, latex: '', parameters: { a, b }, ...num('integer', ra / rb) }; },
  } }),
  make({ id: 'gen.num.sci', nodeId: 'NUM-SCI', requiredFamilies: ['to-scientific', 'from-scientific'], families: {
    'to-scientific': (r) => { const m = int(r, 11, 99), e = int(r, 3, 7); const v = m * 10 ** (e - 1); return { prompt: `Write ${String(v).replace(/(\d)(?=(\d{3})+$)/g, '$1 ')} in scientific notation.`, latex: '', parameters: { m, e }, kind: 'exact', value: { value: v }, opts: { allowDecimal: true, sciForm: true }, answer: `${m / 10}\\times10^{${e}}` }; },
    'from-scientific': (r) => { const m = int(r, 11, 99), e = int(r, 2, 4); const dec = '0.' + '0'.repeat(e - 1) + String(m).replace(/0+$/, ''); return { prompt: 'Write as a decimal number.', latex: `${m / 10}\\times10^{-${e}}`, parameters: { m, e }, kind: 'decimal', value: Q(m, 10 * 10 ** e), answer: dec }; },
  } }),
  // ---------------- arithmetic (ARI-ADD-1D kept in arithmetic.js) ----------------
  make({ id: 'gen.ari.sub-1d', nodeId: 'ARI-SUB-1D', families: {
    'within-20': (r) => { const b = int(r, 2, 9), a = b + int(r, 2, 9); return { prompt: 'Calculate.', latex: `${a}-${b}`, parameters: { a, b }, ...num('integer', a - b, { opts: { wrong: { off_by_one: [Q(a - b + 1), Q(a - b - 1)] } } }) }; },
  } }),
  make({ id: 'gen.ari.mul-facts', nodeId: 'ARI-MUL-FACTS', families: {
    'times-table': (r) => { const a = int(r, 3, 9), b = int(r, 3, 9); return { prompt: 'Calculate.', latex: `${a}\\times${b}`, parameters: { a, b }, ...num('integer', a * b, { opts: { wrong: { added_instead: Q(a + b) } } }) }; },
  } }),
  make({ id: 'gen.ari.div-facts', nodeId: 'ARI-DIV-FACTS', families: {
    'exact-quotient': (r) => { const a = int(r, 3, 9), b = int(r, 3, 9); return { prompt: 'Calculate.', latex: `${a * b}\\div${b}`, parameters: { a, b }, ...num('integer', a) }; },
  } }),
  make({ id: 'gen.ari.add-multi', nodeId: 'ARI-ADD-MULTI', families: {
    'three-digit': (r) => { const a = int(r, 150, 899), b = int(r, 150, 899); return { prompt: 'Calculate.', latex: `${a}+${b}`, parameters: { a, b }, ...num('integer', a + b) }; },
    'four-digit': (r) => { const a = int(r, 1500, 7999), b = int(r, 1500, 1999); return { prompt: 'Calculate.', latex: `${a}+${b}`, parameters: { a, b }, ...num('integer', a + b) }; },
  } }),
  make({ id: 'gen.ari.sub-multi', nodeId: 'ARI-SUB-MULTI', families: {
    'borrow': (r) => { const a = int(r, 500, 999), b = int(r, 100, a - 50); return { prompt: 'Calculate.', latex: `${a}-${b}`, parameters: { a, b }, ...num('integer', a - b) }; },
    'across-zero': (r) => { const a = int(r, 2, 9) * 1000 + int(r, 1, 9), b = int(r, 1000, a - 1001); return { prompt: 'Calculate.', latex: `${a}-${b}`, parameters: { a, b }, ...num('integer', a - b) }; },
  } }),
  make({ id: 'gen.ari.mul-multi', nodeId: 'ARI-MUL-MULTI', families: {
    'three-by-one': (r) => { const a = int(r, 120, 899), b = int(r, 3, 9); return { prompt: 'Calculate.', latex: `${a}\\times${b}`, parameters: { a, b }, ...num('integer', a * b) }; },
    'two-by-two': (r) => { const a = int(r, 12, 89), b = int(r, 12, 89); return { prompt: 'Calculate.', latex: `${a}\\times${b}`, parameters: { a, b }, ...num('integer', a * b, { opts: { wrong: { multiplied_digitwise: Q(Math.floor(a / 10) * Math.floor(b / 10) * 100 + (a % 10) * (b % 10)) } } }) }; },
  } }),
  make({ id: 'gen.ari.div-long', nodeId: 'ARI-DIV-LONG', families: {
    'by-one-digit': (r) => { const b = int(r, 3, 9), q = int(r, 105, 999); return { prompt: 'Calculate.', latex: `${b * q}\\div${b}`, parameters: { b, q }, ...num('integer', q) }; },
    'by-two-digit': (r) => { const b = int(r, 12, 39), q = int(r, 21, 99); return { prompt: 'Calculate.', latex: `${b * q}\\div${b}`, parameters: { b, q }, ...num('integer', q) }; },
  } }),
  make({ id: 'gen.ari.order-ops', nodeId: 'ARI-ORDER-OPS', families: {
    'multiply-first': (r) => { const a = int(r, 2, 20), b = int(r, 2, 9), c = int(r, 2, 9); return { prompt: 'Calculate.', latex: `${a}+${b}\\times${c}`, parameters: { a, b, c }, ...num('integer', a + b * c, { opts: { wrong: { left_to_right: Q((a + b) * c) } } }) }; },
    'brackets-and-division': (r) => { const c = int(r, 2, 6), s = c * int(r, 2, 6), a = int(r, 1, s - 1), d = int(r, 2, 5); return { prompt: 'Calculate.', latex: `(${a}+${s - a})\\div${c}\\times${d}`, parameters: { a, s, c, d }, ...num('integer', s / c * d, { opts: { wrong: { multiplied_before_dividing: Q(s, c * d) } } }) }; },
  } }),
  make({ id: 'gen.ari.factors', nodeId: 'ARI-FACTORS', requiredFamilies: ['gcd', 'lcm'], families: {
    'gcd': (r) => { const g = int(r, 2, 9), a = g * int(r, 2, 7), b = g * int(r, 2, 7); return { prompt: `Find the greatest common divisor of ${a} and ${b}.`, latex: '', parameters: { a, b }, ...num('integer', gcd(a, b), { opts: { wrong: { gave_lcm: Q(a * b / gcd(a, b)) } } }) }; },
    'lcm': (r) => { const a = int(r, 4, 15), b = int(r, 4, 15); return { prompt: `Find the least common multiple of ${a} and ${b}.`, latex: '', parameters: { a, b }, ...num('integer', a * b / gcd(a, b), { opts: { wrong: { gave_gcd: Q(gcd(a, b)), gave_product: Q(a * b) } } }) }; },
  } }),
  // ---------------- integers ----------------
  make({ id: 'gen.int.add-sub', nodeId: 'INT-ADD-SUB', families: {
    'add-negative': (r) => { const a = int(r, -15, 15), b = int(r, 2, 15); return { prompt: 'Calculate.', latex: `${a}+(-${b})`, parameters: { a, b }, ...num('integer', a - b, { opts: { wrong: { sign_error: Q(a + b) } } }) }; },
    'subtract-negative': (r) => { const a = int(r, -15, 15), b = int(r, 2, 15); return { prompt: 'Calculate.', latex: `${a}-(-${b})`, parameters: { a, b }, ...num('integer', a + b, { opts: { wrong: { sign_error: Q(a - b) } } }) }; },
  } }),
  make({ id: 'gen.int.mul-div', nodeId: 'INT-MUL-DIV', families: {
    'multiply': (r) => { const a = nonZeroInt(r, -12, 12), b = nonZeroInt(r, -12, -2); return { prompt: 'Calculate.', latex: `${P(a)}\\times${P(b)}`, parameters: { a, b }, ...num('integer', a * b, { opts: { wrong: { sign_error: Q(-a * b) } } }) }; },
    'divide': (r) => { const q = nonZeroInt(r, -12, 12), b = nonZeroInt(r, -9, -2); return { prompt: 'Calculate.', latex: `${P(q * b)}\\div${P(b)}`, parameters: { q, b }, ...num('integer', q, { opts: { wrong: { sign_error: Q(-q) } } }) }; },
  } }),
  make({ id: 'gen.int.order-ops', nodeId: 'INT-ORDER-OPS', requiredFamilies: ['bracket-square', 'negative-square'], families: {
    'bracket-square': (r) => { const a = int(r, 2, 9), b = int(r, 1, 20); return { prompt: 'Calculate.', latex: `(-${a})^{2}-${b}`, parameters: { a, b }, ...num('integer', a * a - b, { opts: { wrong: { sign_of_square: Q(-a * a - b) } } }) }; },
    'negative-square': (r) => { const a = int(r, 2, 9), b = int(r, 1, 20); return { prompt: 'Calculate.', latex: `-${a}^{2}+${b}`, parameters: { a, b }, ...num('integer', -a * a + b, { opts: { wrong: { squared_the_sign: Q(a * a + b) } } }) }; },
  } }),
  make({ id: 'gen.int.abs', nodeId: 'INT-ABS', families: {
    'abs-of-difference': (r) => { const a = int(r, -9, 9), b = int(r, -9, 9); return { prompt: 'Calculate.', latex: `\\left|${a}-${P(b)}\\right|`, parameters: { a, b }, ...num('integer', Math.abs(a - b)) }; },
    'sum-of-abs': (r) => { const a = int(r, 2, 15), b = int(r, 2, 15); return { prompt: 'Calculate.', latex: `-\\left|-${a}\\right|+\\left|${b}\\right|`, parameters: { a, b }, ...num('integer', -a + b, { opts: { wrong: { sign_error: Q(a + b) } } }) }; },
  } }),
];
void fracTex;
