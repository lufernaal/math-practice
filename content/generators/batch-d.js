// Batch D: advanced high school, reasoning, calculus, linear algebra, discrete, differential equations.
import { make, Q, fracTex } from '../lib/make.js';
import { int, pick, nonZeroInt } from '../lib/random.js';

const sgn = (v) => (v < 0 ? `-${-v}` : `+${v}`);
const term = (c, p, v = 'x', first = false) => { if (c === 0) return ''; const s = c < 0 ? '-' : first ? '' : '+'; const a = Math.abs(c); const coef = a === 1 && p > 0 ? '' : `${a}`; return `${s}${coef}${p === 0 ? '' : p === 1 ? v : `${v}^{${p}}`}`; };
const poly = (cs, v = 'x') => { const n = cs.length - 1; let out = '', first = true; cs.forEach((c, k) => { const t = term(c, n - k, v, first); if (t) { out += t; first = false; } }); return out || '0'; };
const rat = (n, d, extra = {}) => ({ kind: 'rational', value: Q(n, d), answer: fracTex(n, d), ...extra });
const det2 = (m) => m[0][0] * m[1][1] - m[0][1] * m[1][0];
const mtex = (m) => `\\begin{pmatrix}${m.map((r) => r.join('&')).join('\\\\')}\\end{pmatrix}`;
const randMat = (r, lo = -5, hi = 5) => [[int(r, lo, hi), int(r, lo, hi)], [int(r, lo, hi), int(r, lo, hi)]];
const text = (prompt, latex, parameters, answer, topic) => ({ prompt, latex, parameters, kind: 'text', value: { topic }, answer });

export const batchD = [
  // ---------------- advanced high school ----------------
  make({ id: 'gen.seq.arith', nodeId: 'SEQ-ARITH', families: {
    'nth-term-value': (r) => { const a = int(r, -10, 20), d = nonZeroInt(r, -6, 8), n = int(r, 10, 40); return { prompt: `An arithmetic sequence begins ${a}, ${a + d}, ${a + 2 * d}, ${a + 3 * d}, … Find term number ${n}.`, latex: '', parameters: { a, d, n }, kind: 'integer', value: Q(a + (n - 1) * d), answer: `${a + (n - 1) * d}`, opts: { wrong: { used_n_not_n_minus_1: Q(a + n * d) } } }; },
    'nth-term-formula': (r) => { const a = int(r, -10, 20), d = nonZeroInt(r, -6, 8); return { prompt: `An arithmetic sequence begins ${a}, ${a + d}, ${a + 2 * d}, … Write a formula for the n-th term.`, latex: '', parameters: { a, d }, kind: 'expression', value: { latex: `${a}+(n-1)(${d})` }, opts: { lhsAny: true, vars: ['n'] }, answer: `${d}n${a - d === 0 ? '' : sgn(a - d)}` }; },
  } }),
  make({ id: 'gen.seq.geom', nodeId: 'SEQ-GEOM', families: {
    'nth-term-value': (r) => { const a = int(r, 1, 5), q = pick(r, [2, 3, -2]), n = int(r, 4, 7); return { prompt: `A geometric sequence begins ${a}, ${a * q}, ${a * q * q}, … Find term number ${n}.`, latex: '', parameters: { a, q, n }, kind: 'integer', value: Q(a * q ** (n - 1)), answer: `${a * q ** (n - 1)}`, opts: { wrong: { used_n_not_n_minus_1: Q(a * q ** n) } } }; },
    'fractional-ratio': (r) => { const q = pick(r, [2, 3]), n = int(r, 4, 6), a = q ** (n - 1) * int(r, 1, 3); return { prompt: `A geometric sequence begins ${a}, ${a / q}, ${a / q / q}, … Find term number ${n}.`, latex: '', parameters: { a, q, n }, ...rat(a, q ** (n - 1)) }; },
  } }),
  make({ id: 'gen.seq.sum', nodeId: 'SEQ-SUM', requiredFamilies: ['arithmetic', 'geometric'], families: {
    'arithmetic': (r) => { const a = int(r, 1, 10), d = int(r, 1, 5), n = int(r, 10, 30); return { prompt: `Find the sum of the first ${n} terms of the arithmetic sequence ${a}, ${a + d}, ${a + 2 * d}, …`, latex: '', parameters: { a, d, n }, kind: 'integer', value: Q(n * (2 * a + (n - 1) * d) / 2), answer: `${n * (2 * a + (n - 1) * d) / 2}` }; },
    'geometric': (r) => { const a = int(r, 1, 4), q = pick(r, [2, 3]), n = int(r, 4, 7); return { prompt: `Find the sum of the first ${n} terms of the geometric sequence ${a}, ${a * q}, ${a * q * q}, …`, latex: '', parameters: { a, q, n }, kind: 'integer', value: Q(a * (q ** n - 1) / (q - 1)), answer: `${a * (q ** n - 1) / (q - 1)}` }; },
  } }),
  make({ id: 'gen.cpx.arith', nodeId: 'CPX-ARITH', requiredFamilies: ['real-part', 'imaginary-part'], families: {
    'real-part': (r) => { const a = int(r, -6, 6), b = nonZeroInt(r, -6, 6), c = int(r, -6, 6), d = nonZeroInt(r, -6, 6); return { prompt: 'Multiply, using i² = −1. What is the real part of the result?', latex: `(${a}${sgn(b)}i)(${c}${sgn(d)}i)`, parameters: { a, b, c, d }, kind: 'integer', value: Q(a * c - b * d), answer: `${a * c - b * d}`, opts: { wrong: { i_squared_plus_one: Q(a * c + b * d) } } }; },
    'imaginary-part': (r) => { const a = int(r, -6, 6), b = nonZeroInt(r, -6, 6), c = int(r, -6, 6), d = nonZeroInt(r, -6, 6); return { prompt: 'Multiply, using i² = −1. What is the imaginary part of the result (the number multiplying i)?', latex: `(${a}${sgn(b)}i)(${c}${sgn(d)}i)`, parameters: { a, b, c, d }, kind: 'integer', value: Q(a * d + b * c), answer: `${a * d + b * c}` }; },
  } }),
  // ---------------- reasoning ----------------
  make({ id: 'gen.rsn.pattern', nodeId: 'RSN-PATTERN', families: {
    'linear-pattern': (r) => { const d = int(r, 2, 6), a = int(r, 1, 8); return { prompt: `Figure 1 has ${a} dots, figure 2 has ${a + d}, figure 3 has ${a + 2 * d}, and the pattern continues the same way. Write a formula for the number of dots in figure n.`, latex: '', parameters: { a, d }, kind: 'expression', value: { latex: `${d}n${a - d === 0 ? '' : sgn(a - d)}` }, opts: { lhsAny: true, vars: ['n'] }, answer: `${d}n${a - d === 0 ? '' : sgn(a - d)}` }; },
    'square-pattern': (r) => { const c = int(r, 0, 4); return { prompt: `Figure 1 has ${1 + c} tiles, figure 2 has ${4 + c}, figure 3 has ${9 + c}, figure 4 has ${16 + c}. From one figure to the next, the number of tiles always increases by the next odd number (3, 5, 7, 9, …). Write a formula for the number of tiles in figure n.`, latex: '', parameters: { c }, kind: 'expression', value: { latex: `n^{2}${c === 0 ? '' : '+' + c}` }, opts: { lhsAny: true, vars: ['n'] }, answer: `n^{2}${c === 0 ? '' : '+' + c}` }; },
  } }),
  make({ id: 'gen.rsn.logic', nodeId: 'RSN-LOGIC', families: {
    'universal-claim': (r) => { const [claim, ans] = pick(r, [['For every whole number n, n² + n is even.', 'True: n² + n = n(n + 1), a product of two consecutive whole numbers, one of which is even.'], ['For every whole number n, n² + 1 is odd.', 'False: n = 1 gives 2, which is even.'], ['Every multiple of 6 is a multiple of 3.', 'True: 6k = 3(2k).'], ['Every multiple of 3 is a multiple of 6.', 'False: 3 is a multiple of 3 but not of 6.']]); return text(`Is the statement true or false? Explain briefly; if false, give a counterexample.\n${claim}`, '', { claim }, ans, 'logic'); },
    'existential-claim': (r) => { const [claim, ans] = pick(r, [['There is a real number x with x² < 0.', 'False: a square of a real number is never negative.'], ['There is a prime number that is even.', 'True: 2.'], ['There is a whole number n with 3n = 10.', 'False: 10/3 is not a whole number.']]); return text(`Is the statement true or false? Explain briefly.\n${claim}`, '', { claim }, ans, 'logic'); },
  } }),
  make({ id: 'gen.rsn.counterex', nodeId: 'RSN-COUNTEREX', families: {
    'number-claim': (r) => { const [claim, ans] = pick(r, [['If a² = b², then a = b.', 'a = 2, b = −2.'], ['The sum of two primes is always even.', '2 + 3 = 5.'], ['Multiplying a number by a fraction always makes it smaller.', '−4 × 1/2 = −2, which is larger than −4 (or 0 × 1/2 = 0).'], ['√(a + b) = √a + √b for all positive a, b.', 'a = b = 1: √2 ≠ 2.']]); return text(`The claim below is false. Give one counterexample and show why it fails.\n${claim}`, '', { claim }, ans, 'counterexample'); },
    'algebra-claim': (r) => { const [claim, ans] = pick(r, [['(a + b)² = a² + b² for all numbers a, b.', 'a = b = 1: 4 ≠ 2.'], ['If x > y, then x² > y².', 'x = 1, y = −2.'], ['1/(a + b) = 1/a + 1/b for all nonzero a, b with a + b ≠ 0.', 'a = b = 1: 1/2 ≠ 2.']]); return text(`The claim below is false. Give one counterexample and show why it fails.\n${claim}`, '', { claim }, ans, 'counterexample'); },
  } }),
  make({ id: 'gen.rsn.proof-read', nodeId: 'RSN-PROOF-READ', families: {
    'division-by-zero': () => text('Find the invalid step and say why it is invalid.\nLet a = b.  (1) a² = ab  (2) a² − b² = ab − b²  (3) (a + b)(a − b) = b(a − b)  (4) a + b = b  (5) 2b = b  (6) 2 = 1', '', { argument: 'a=b to 2=1' }, 'Step (4): dividing both sides by a − b, which is 0 because a = b.', 'proof-flaw'),
    'square-root-sign': () => text('Find the invalid step and say why it is invalid.\n(1) (−3)² = 3²  (2) √((−3)²) = √(3²)  (3) −3 = 3', '', { argument: 'root of square' }, 'Step (3): √((−3)²) = |−3| = 3, not −3; the square root gives the non-negative value.', 'proof-flaw'),
    'inequality-flip': () => text('Find the invalid step and say why it is invalid.\nSolve −2x < 6.  (1) Divide by −2: x < −3', '', { argument: 'inequality flip' }, 'Dividing by a negative number reverses the inequality: x > −3.', 'proof-flaw'),
  } }),
  // ---------------- calculus ----------------
  make({ id: 'gen.cal.limit', nodeId: 'CAL-LIMIT', families: {
    'difference-of-squares': (r) => { const a = nonZeroInt(r, -6, 6); return { prompt: 'Find the limit.', latex: `\\lim_{x\\to ${a}}\\frac{x^{2}-${a * a}}{x${sgn(-a)}}`, parameters: { a }, kind: 'integer', value: Q(2 * a), answer: `${2 * a}` }; },
    'trinomial': (r) => { const p = nonZeroInt(r, -5, 5), q = nonZeroInt(r, -5, 5); return { prompt: 'Find the limit.', latex: `\\lim_{x\\to ${-p}}\\frac{x^{2}${p + q === 0 ? '' : sgn(p + q) + 'x'}${sgn(p * q)}}{x${sgn(p)}}`, parameters: { p, q }, kind: 'integer', value: Q(q - p), answer: `${q - p}` }; },
  } }),
  make({ id: 'gen.cal.deriv-power', nodeId: 'CAL-DERIV-POWER', families: {
    'polynomial': (r) => { const cs = [nonZeroInt(r, -5, 5), int(r, -6, 6), int(r, -9, 9), int(r, -9, 9)]; const d = [3 * cs[0], 2 * cs[1], cs[2]]; return { prompt: 'Differentiate with respect to x.', latex: poly(cs), parameters: { cs }, kind: 'expression', value: { latex: poly(d) }, opts: { lhsAny: true, vars: ['x'] }, answer: poly(d) }; },
    'negative-and-root-powers': (r) => { const a = int(r, 1, 6), b = int(r, 1, 6); return { prompt: 'Differentiate with respect to x (x > 0).', latex: `${a}x^{-1}+${2 * b}\\sqrt{x}`, parameters: { a, b }, kind: 'expression', value: { latex: `-${a}x^{-2}+${b}x^{-\\frac{1}{2}}` }, opts: { lhsAny: true, vars: ['x'], domain: { positive: ['x'] } }, answer: `-\\frac{${a}}{x^{2}}+\\frac{${b}}{\\sqrt{x}}` }; },
  } }),
  make({ id: 'gen.cal.deriv-rules', nodeId: 'CAL-DERIV-RULES', requiredFamilies: ['product', 'chain'], families: {
    'product': (r) => { const a = nonZeroInt(r, -5, 5), b = nonZeroInt(r, -5, 5); return { prompt: 'Differentiate with respect to x.', latex: `(x^{2}${sgn(a)})(x${sgn(b)})`, parameters: { a, b }, kind: 'expression', value: { latex: `2x(x${sgn(b)})+(x^{2}${sgn(a)})` }, opts: { lhsAny: true, vars: ['x'] }, answer: `3x^{2}${sgn(2 * b)}x${sgn(a)}` }; },
    'chain': (r) => { const a = int(r, 2, 5), b = nonZeroInt(r, -6, 6), n = int(r, 2, 5); return { prompt: 'Differentiate with respect to x.', latex: `(${a}x${sgn(b)})^{${n}}`, parameters: { a, b, n }, kind: 'expression', value: { latex: `${n * a}(${a}x${sgn(b)})^{${n - 1}}` }, opts: { lhsAny: true, vars: ['x'] }, answer: `${n * a}(${a}x${sgn(b)})^{${n - 1}}` }; },
  } }),
  make({ id: 'gen.cal.tangent', nodeId: 'CAL-TANGENT', families: {
    'slope': (r) => { const a = nonZeroInt(r, -3, 3), b = int(r, -5, 5), x0 = int(r, -3, 3); return { prompt: `Find the slope of the tangent to y = ${poly([a, b, 1])} at x = ${x0}.`, latex: '', parameters: { a, b, x0 }, kind: 'integer', value: Q(2 * a * x0 + b), answer: `${2 * a * x0 + b}`, opts: { wrong: { gave_y_value: Q(a * x0 * x0 + b * x0 + 1) } } }; },
    'tangent-line': (r) => { const x0 = int(r, -3, 3), c = int(r, -5, 5); const m = 2 * x0, y0 = x0 * x0 + c; return { prompt: `Write the equation of the tangent to y = x² ${c < 0 ? '−' : '+'} ${Math.abs(c)} at x = ${x0}, as y = mx + b.`, latex: '', parameters: { x0, c }, kind: 'expression', value: { latex: `${m}x${sgn(y0 - m * x0)}` }, opts: { lhs: 'y', vars: ['x'] }, answer: `y=${m === 0 ? '' : m + 'x'}${m === 0 ? y0 - m * x0 : sgn(y0 - m * x0)}` }; },
  } }),
  make({ id: 'gen.cal.antideriv', nodeId: 'CAL-ANTIDERIV', families: {
    'polynomial': (r) => { const a = int(r, 1, 4), b = nonZeroInt(r, -6, 6), c = int(r, -9, 9); return { prompt: 'Find an antiderivative (you may add + C).', latex: `\\int(${3 * a}x^{2}${sgn(2 * b)}x${c === 0 ? '' : sgn(c)})\\,dx`, parameters: { a, b, c }, kind: 'expression', value: { latex: poly([a, b, c, 0]) }, opts: { upToConstant: true, vars: ['x'], lhsAny: true }, answer: `${poly([a, b, c, 0])}+C` }; },
    'negative-power': (r) => { const a = int(r, 1, 6); return { prompt: 'Find an antiderivative for x ≠ 0 (you may add + C).', latex: `\\int\\frac{${a}}{x^{2}}\\,dx`, parameters: { a }, kind: 'expression', value: { latex: `-\\frac{${a}}{x}` }, opts: { upToConstant: true, vars: ['x'], lhsAny: true, domain: { excluded: { x: [0] } } }, answer: `-\\frac{${a}}{x}+C` }; },
  } }),
  make({ id: 'gen.cal.def-int', nodeId: 'CAL-DEF-INT', families: {
    'linear': (r) => { const a = int(r, 1, 5), b = int(r, -4, 4), lo = int(r, -2, 1), hi = lo + int(r, 1, 3); const F = (x) => a * x * x + 2 * b * x; return { prompt: 'Evaluate.', latex: `\\int_{${lo}}^{${hi}}(${2 * a}x${b === 0 ? '' : sgn(2 * b)})\\,dx`, parameters: { a, b, lo, hi }, ...rat(F(hi) - F(lo), 1) }; },
    'quadratic': (r) => { const lo = 0, hi = int(r, 1, 3), c = int(r, 1, 4); return { prompt: 'Evaluate.', latex: `\\int_{${lo}}^{${hi}}(x^{2}+${c})\\,dx`, parameters: { hi, c }, ...rat(hi ** 3 + 3 * c * hi, 3) }; },
  } }),
  make({ id: 'gen.cal.geom-series', nodeId: 'CAL-GEOM-SERIES', families: {
    'positive-ratio': (r) => { const a = int(r, 1, 9), q = pick(r, [2, 3, 4, 5]); return { prompt: 'Find the sum of the infinite series.', latex: `${a}+\\frac{${a}}{${q}}+\\frac{${a}}{${q * q}}+\\cdots`, parameters: { a, q }, ...rat(a * q, q - 1) }; },
    'negative-ratio': (r) => { const a = int(r, 1, 9), q = pick(r, [2, 3, 4]); return { prompt: 'Find the sum of the infinite series.', latex: `${a}-\\frac{${a}}{${q}}+\\frac{${a}}{${q * q}}-\\cdots`, parameters: { a, q }, ...rat(a * q, q + 1) }; },
  } }),
  make({ id: 'gen.cal.partial', nodeId: 'CAL-PARTIAL', families: {
    'with-respect-to-x': (r) => { const a = nonZeroInt(r, -5, 5), b = nonZeroInt(r, -5, 5), c = int(r, -5, 5); return { prompt: 'Find the partial derivative with respect to x.', latex: `f(x,y)=${a}x^{2}y${sgn(b)}xy^{3}${c === 0 ? '' : sgn(c) + 'y'}`, parameters: { a, b, c }, kind: 'expression', value: { latex: `${2 * a}xy${sgn(b)}y^{3}` }, opts: { lhsAny: true, vars: ['x', 'y'] }, answer: `${2 * a}xy${sgn(b)}y^{3}` }; },
    'with-respect-to-y': (r) => { const a = nonZeroInt(r, -5, 5), b = nonZeroInt(r, -5, 5), c = int(r, -5, 5); return { prompt: 'Find the partial derivative with respect to y.', latex: `f(x,y)=${a}x^{2}y${sgn(b)}xy^{3}${c === 0 ? '' : sgn(c) + 'x'}`, parameters: { a, b, c }, kind: 'expression', value: { latex: `${a}x^{2}${sgn(3 * b)}xy^{2}` }, opts: { lhsAny: true, vars: ['x', 'y'] }, answer: `${a}x^{2}${sgn(3 * b)}xy^{2}` }; },
  } }),
  // ---------------- linear algebra ----------------
  make({ id: 'gen.lin.vector', nodeId: 'LIN-VECTOR', families: {
    'combination': (r) => { const u = [int(r, -5, 5), int(r, -5, 5)], v = [int(r, -5, 5), int(r, -5, 5)], a = nonZeroInt(r, -3, 3), b = nonZeroInt(r, -3, 3); const w = [a * u[0] + b * v[0], a * u[1] + b * v[1]]; return { prompt: `u = (${u}) and v = (${v}). Compute the vector below. Answer as (x, y).`, latex: `${a}\\mathbf{u}${b < 0 ? '-' : '+'}${Math.abs(b) === 1 ? '' : Math.abs(b)}\\mathbf{v}`, parameters: { u, v, a, b }, kind: 'tuple', value: { values: w }, answer: `(${w[0]},${w[1]})` }; },
    'three-d': (r) => { const u = [int(r, -5, 5), int(r, -5, 5), int(r, -5, 5)], v = [int(r, -5, 5), int(r, -5, 5), int(r, -5, 5)]; const w = u.map((x, k) => x - v[k]); return { prompt: `u = (${u}) and v = (${v}). Compute u − v. Answer as (x, y, z).`, latex: '', parameters: { u, v }, kind: 'tuple', value: { values: w }, answer: `(${w.join(',')})` }; },
  } }),
  make({ id: 'gen.lin.dot', nodeId: 'LIN-DOT', families: {
    'two-d': (r) => { const u = [int(r, -6, 6), int(r, -6, 6)], v = [int(r, -6, 6), int(r, -6, 6)]; return { prompt: `Find the dot product of (${u}) and (${v}).`, latex: '', parameters: { u, v }, kind: 'integer', value: Q(u[0] * v[0] + u[1] * v[1]), answer: `${u[0] * v[0] + u[1] * v[1]}` }; },
    'three-d': (r) => { const u = [int(r, -5, 5), int(r, -5, 5), int(r, -5, 5)], v = [int(r, -5, 5), int(r, -5, 5), int(r, -5, 5)]; const d = u.reduce((s, x, k) => s + x * v[k], 0); return { prompt: `Find the dot product of (${u}) and (${v}).`, latex: '', parameters: { u, v }, kind: 'integer', value: Q(d), answer: `${d}` }; },
  } }),
  make({ id: 'gen.lin.mat-mul', nodeId: 'LIN-MAT-MUL', families: {
    'two-by-two': (r) => { const A = randMat(r, -4, 4), B = randMat(r, -4, 4); const C = [[0, 0], [0, 0]].map((row, i) => row.map((_, j) => A[i][0] * B[0][j] + A[i][1] * B[1][j])); return { prompt: 'Multiply the matrices (use the matrix button in the symbol panel).', latex: `${mtex(A)}${mtex(B)}`, parameters: { A, B }, kind: 'matrix', value: { rows: C }, answer: mtex(C) }; },
    'matrix-vector': (r) => { const A = randMat(r, -4, 4), v = [int(r, -5, 5), int(r, -5, 5)]; const w = [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]]; return { prompt: 'Multiply. Answer as a column (matrix button) or as (x, y).', latex: `${mtex(A)}${mtex(v.map((x) => [x]))}`, parameters: { A, v }, kind: 'tuple', value: { values: w }, answer: `(${w[0]},${w[1]})` }; },
  } }),
  make({ id: 'gen.lin.det', nodeId: 'LIN-DET', families: {
    'integer-entries': (r) => { const A = randMat(r, -6, 6); return { prompt: 'Find the determinant.', latex: mtex(A).replace(/pmatrix/g, 'vmatrix'), parameters: { A }, kind: 'integer', value: Q(det2(A)), answer: `${det2(A)}`, opts: { wrong: { added_products: Q(A[0][0] * A[1][1] + A[0][1] * A[1][0]) } } }; },
    'notation-det': (r) => { const A = randMat(r, -6, 6); return { prompt: 'Calculate.', latex: `\\det${mtex(A)}`, parameters: { A }, kind: 'integer', value: Q(det2(A)), answer: `${det2(A)}` }; },
  } }),
  make({ id: 'gen.lin.inverse', nodeId: 'LIN-INVERSE', families: {
    'unimodular': (r) => { let A; do A = randMat(r, -4, 4); while (Math.abs(det2(A)) !== 1); const d = det2(A); const I = [[A[1][1] / d, -A[0][1] / d], [-A[1][0] / d, A[0][0] / d]]; return { prompt: 'Find the inverse matrix.', latex: mtex(A), parameters: { A }, kind: 'matrix', value: { rows: I }, answer: mtex(I) }; },
    'determinant-two': (r) => { let A; do A = randMat(r, -4, 4); while (Math.abs(det2(A)) !== 2); const d = det2(A); const I = [[A[1][1], -A[0][1]], [-A[1][0], A[0][0]]].map((row) => row.map((x) => x / d)); return { prompt: 'Find the inverse matrix.', latex: mtex(A), parameters: { A }, kind: 'matrix', value: { rows: I }, answer: `\\begin{pmatrix}${[[A[1][1], -A[0][1]], [-A[1][0], A[0][0]]].map((row) => row.map((x) => fracTex(x, d)).join('&')).join('\\\\')}\\end{pmatrix}` }; },
  } }),
  make({ id: 'gen.lin.eigen', nodeId: 'LIN-EIGEN', families: {
    'triangular': (r) => { const a = int(r, -5, 5), d = int(r, -5, 5), b = nonZeroInt(r, -5, 5); return { prompt: 'Find the eigenvalues. List each different eigenvalue once, separated by commas.', latex: mtex([[a, b], [0, d]]), parameters: { a, b, d }, kind: 'list', value: { values: a === d ? [a] : [a, d] }, answer: a === d ? `${a}` : `${a},${d}` }; },
    'symmetric': (r) => { const p = int(r, -4, 4), q = int(r, 1, 4); return { prompt: 'Find the eigenvalues. List each different eigenvalue once, separated by commas.', latex: mtex([[p, q], [q, p]]), parameters: { p, q }, kind: 'list', value: { values: [p + q, p - q] }, answer: `${p + q},${p - q}` }; },
  } }),
  // ---------------- discrete ----------------
  make({ id: 'gen.dis.sets', nodeId: 'DIS-SETS', families: {
    'inclusion-exclusion': (r) => { const ab = int(r, 2, 10), a = ab + int(r, 1, 15), b = ab + int(r, 1, 15); return { prompt: `|A| = ${a}, |B| = ${b} and |A ∩ B| = ${ab}. Find |A ∪ B|.`, latex: '', parameters: { a, b, ab }, kind: 'integer', value: Q(a + b - ab), answer: `${a + b - ab}`, opts: { wrong: { forgot_overlap: Q(a + b) } } }; },
    'complement': (r) => { const u = int(r, 30, 60), a = int(r, 5, 25), b = int(r, 5, 25), ab = int(r, 1, Math.min(a, b) - 1); return { prompt: `In a universe of ${u} elements, |A| = ${a}, |B| = ${b} and |A ∩ B| = ${ab}. How many elements are in neither A nor B?`, latex: '', parameters: { u, a, b, ab }, kind: 'integer', value: Q(u - (a + b - ab)), answer: `${u - (a + b - ab)}` }; },
  } }),
  make({ id: 'gen.dis.mod', nodeId: 'DIS-MOD', requiredFamilies: ['remainder', 'congruence'], families: {
    'remainder': (r) => { const n = int(r, 3, 12), a = int(r, 20, 500); return { prompt: 'Calculate.', latex: `${a}\\bmod ${n}`, parameters: { a, n }, kind: 'integer', value: Q(a % n), answer: `${a % n}` }; },
    'congruence': (r) => { const n = pick(r, [5, 7, 11]), a = int(r, 2, n - 1), x = int(r, 0, n - 1), b = (a * x) % n; return { prompt: `Find the whole number x with 0 ≤ x < ${n} such that ${a}x ≡ ${b} (mod ${n}).`, latex: '', parameters: { n, a, b }, kind: 'integer', value: Q(x), answer: `${x}` }; },
  } }),
  make({ id: 'gen.dis.induction', nodeId: 'DIS-INDUCTION', families: {
    'sum-formula': (r) => { const [claim, base] = pick(r, [['1 + 2 + … + n = n(n + 1)/2', 'n = 1: 1 = 1·2/2'], ['1 + 3 + 5 + … + (2n − 1) = n²', 'n = 1: 1 = 1²'], ['2 + 4 + … + 2n = n(n + 1)', 'n = 1: 2 = 1·2']]); return text(`For a proof by induction of the claim below, state (a) the base case and (b) what must be shown in the inductive step.\n${claim}`, '', { claim }, `(a) ${base}. (b) Assuming the formula for n = k, show it holds for n = k + 1 by adding the next term.`, 'induction'); },
    'divisibility': (r) => { const [claim] = pick(r, [['3 divides n³ − n for every whole number n ≥ 1'], ['4ⁿ − 1 is divisible by 3 for every whole number n ≥ 1']]); return text(`For a proof by induction of the claim below, state (a) the base case and (b) what must be shown in the inductive step.\n${claim}`, '', { claim }, '(a) Check n = 1. (b) Assuming it for n = k, show it for n = k + 1.', 'induction'); },
  } }),
  make({ id: 'gen.dis.graph', nodeId: 'DIS-GRAPH', families: {
    'handshake': (r) => { const n = int(r, 4, 6); const ds = new Array(n).fill(0); let m = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (r() < 0.5) { ds[i]++; ds[j]++; m++; } if (m === 0) { ds[0]++; ds[1]++; } /* degrees of an actual graph */ return { prompt: `A graph has vertices with degrees ${ds.join(', ')}. How many edges does it have?`, latex: '', parameters: { ds }, kind: 'integer', value: Q(ds.reduce((a, b) => a + b, 0) / 2), answer: `${ds.reduce((a, b) => a + b, 0) / 2}`, opts: { wrong: { forgot_to_halve: Q(ds.reduce((a, b) => a + b, 0)) } } }; },
    'complete-graph': (r) => { const n = int(r, 4, 12); return { prompt: `How many edges does the complete graph on ${n} vertices have?`, latex: '', parameters: { n }, kind: 'integer', value: Q(n * (n - 1) / 2), answer: `${n * (n - 1) / 2}`, opts: { wrong: { counted_twice: Q(n * (n - 1)) } } }; },
  } }),
  // ---------------- differential equations ----------------
  make({ id: 'gen.ode.separable', nodeId: 'ODE-SEPARABLE', families: {
    'growth': (r) => { const k = int(r, 1, 4), A = int(r, 1, 9); return { prompt: `Solve y' = ${k === 1 ? '' : k}y with y(0) = ${A}. Write y in terms of x.`, latex: '', parameters: { k, A }, kind: 'expression', value: { latex: `${A}e^{${k}x}` }, opts: { lhs: 'y', vars: ['x'] }, answer: `y=${A === 1 ? '' : A}e^{${k === 1 ? '' : k}x}` }; },
    'decay': (r) => { const k = int(r, 1, 4), A = int(r, 1, 9); return { prompt: `Solve y' = −${k === 1 ? '' : k}y with y(0) = ${A}. Write y in terms of x.`, latex: '', parameters: { k, A }, kind: 'expression', value: { latex: `${A}e^{-${k}x}` }, opts: { lhs: 'y', vars: ['x'] }, answer: `y=${A === 1 ? '' : A}e^{-${k === 1 ? '' : k}x}` }; },
  } }),
];
