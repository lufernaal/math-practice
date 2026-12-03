// Batch C: functions, geometry, trigonometry, statistics.
import { make, Q, fracTex } from '../lib/make.js';
import { int, pick, nonZeroInt } from '../lib/random.js';

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const shuffle = (r, xs) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sgn = (v) => (v < 0 ? `-${-v}` : `+${v}`);
const lin = (a, b, v = 'x') => `${a === 1 ? '' : a === -1 ? '-' : a}${v}${b === 0 ? '' : sgn(b)}`;
const rat = (n, d, extra = {}) => ({ kind: 'rational', value: Q(n, d), answer: fracTex(n, d), ...extra });
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15]];
const PI = Math.PI;

export const batchC = [
  // ---------------- functions ----------------
  make({ id: 'gen.fun.eval', nodeId: 'FUN-EVAL', families: {
    'quadratic': (r) => { const a = nonZeroInt(r, -3, 3), b = int(r, -6, 6), c = int(r, -9, 9), k = nonZeroInt(r, -4, 4); return { prompt: `Given f(x) = ${a === 1 ? '' : a === -1 ? '−' : a}x² ${b < 0 ? '−' : '+'} ${Math.abs(b)}x ${c < 0 ? '−' : '+'} ${Math.abs(c)}, find:`, latex: `f(${k})`, parameters: { a, b, c, k }, kind: 'integer', value: Q(a * k * k + b * k + c), answer: `${a * k * k + b * k + c}` }; },
    'cubic': (r) => { const c = int(r, -9, 9), k = nonZeroInt(r, -3, 3); return { prompt: `Given f(x) = x³ − 2x ${c < 0 ? '−' : '+'} ${Math.abs(c)}, find:`, latex: `f(${k})`, parameters: { c, k }, kind: 'integer', value: Q(k ** 3 - 2 * k + c), answer: `${k ** 3 - 2 * k + c}` }; },
  } }),
  make({ id: 'gen.fun.table-rule', nodeId: 'FUN-TABLE-RULE', families: {
    'increasing': (r) => { const m = int(r, 2, 6), b = int(r, -5, 9), xs = [1, 2, 3, 4]; return { prompt: `The table follows a linear rule. Write y in terms of x.  x: ${xs.join(', ')}   y: ${xs.map((x) => m * x + b).join(', ')}`, latex: '', parameters: { m, b }, kind: 'expression', value: { latex: lin(m, b) }, opts: { lhs: 'y', vars: ['x'] }, answer: `y=${lin(m, b)}` }; },
    'decreasing': (r) => { const m = -int(r, 2, 6), b = int(r, 10, 30), xs = [0, 1, 2, 3]; return { prompt: `The table follows a linear rule. Write y in terms of x.  x: ${xs.join(', ')}   y: ${xs.map((x) => m * x + b).join(', ')}`, latex: '', parameters: { m, b }, kind: 'expression', value: { latex: lin(m, b) }, opts: { lhs: 'y', vars: ['x'] }, answer: `y=${lin(m, b)}` }; },
  } }),
  make({ id: 'gen.fun.slope', nodeId: 'FUN-SLOPE', families: {
    'integer-slope': (r) => { const x1 = int(r, -5, 5), y1 = int(r, -5, 5), dx = nonZeroInt(r, -4, 4), m = nonZeroInt(r, -5, 5); return { prompt: 'Find the slope of the line through the two points.', latex: `(${x1},${y1})\\text{ and }(${x1 + dx},${y1 + m * dx})`, parameters: { x1, y1, dx, m }, ...rat(m, 1, { opts: { wrong: { run_over_rise: Q(1, m) } } }) }; },
    'fraction-slope': (r) => { let dx, dy; do { dx = nonZeroInt(r, -6, 6); dy = nonZeroInt(r, -6, 6); } while (dy % dx === 0); const x1 = int(r, -5, 5), y1 = int(r, -5, 5); return { prompt: 'Find the slope of the line through the two points.', latex: `(${x1},${y1})\\text{ and }(${x1 + dx},${y1 + dy})`, parameters: { x1, y1, dx, dy }, ...rat(dy, dx, { opts: { wrong: { run_over_rise: Q(dx, dy) } } }) }; },
  } }),
  make({ id: 'gen.fun.line-eq', nodeId: 'FUN-LINE-EQ', families: {
    'two-points': (r) => { const m = nonZeroInt(r, -4, 4), b = int(r, -8, 8), x1 = int(r, -3, 0), x2 = int(r, 1, 4); return { prompt: 'Write the equation of the line through the two points as y = mx + b.', latex: `(${x1},${m * x1 + b})\\text{ and }(${x2},${m * x2 + b})`, parameters: { m, b, x1, x2 }, kind: 'expression', value: { latex: lin(m, b) }, opts: { lhs: 'y', vars: ['x'] }, answer: `y=${lin(m, b)}` }; },
    'point-and-slope': (r) => { const m = nonZeroInt(r, -5, 5), x1 = int(r, -4, 4), y1 = int(r, -6, 6); const b = y1 - m * x1; return { prompt: `Write the equation of the line with slope ${m} through the point below, as y = mx + b.`, latex: `(${x1},${y1})`, parameters: { m, x1, y1 }, kind: 'expression', value: { latex: lin(m, b) }, opts: { lhs: 'y', vars: ['x'] }, answer: `y=${lin(m, b)}` }; },
  } }),
  make({ id: 'gen.fun.compose', nodeId: 'FUN-COMPOSE', requiredFamilies: ['value', 'formula'], families: {
    'value': (r) => { const a = int(r, 2, 4), b = int(r, -5, 5), c = int(r, -4, 4), k = int(r, -3, 3); return { prompt: `f(x) = ${lin(a, b)} and g(x) = x² ${c < 0 ? '−' : '+'} ${Math.abs(c)}. Find:`, latex: `f(g(${k}))`, parameters: { a, b, c, k }, kind: 'integer', value: Q(a * (k * k + c) + b), answer: `${a * (k * k + c) + b}`, opts: { wrong: { reversed_order: Q((a * k + b) ** 2 + c) } } }; },
    'formula': (r) => { const a = int(r, 2, 5), b = int(r, -5, 5), c = int(r, -5, 5); return { prompt: `f(x) = ${lin(a, b)} and g(x) = ${lin(1, c)}. Write f(g(x)) in simplest form.`, latex: '', parameters: { a, b, c }, kind: 'expression', value: { latex: lin(a, a * c + b) }, opts: { lhsAny: true, vars: ['x'] }, answer: lin(a, a * c + b) }; },
  } }),
  make({ id: 'gen.fun.inverse', nodeId: 'FUN-INVERSE', families: {
    'linear': (r) => { const a = nonZeroInt(r, -6, 6), b = int(r, -9, 9); return { prompt: 'Find the inverse function.', latex: `f(x)=${lin(a, b)}`, parameters: { a, b }, kind: 'expression', value: { latex: `\\frac{x${sgn(-b)}}{${a}}` }, opts: { lhsAny: true, vars: ['x'] }, answer: `f^{-1}(x)=\\frac{x${b === 0 ? '' : sgn(-b)}}{${a}}` }; },
    'fraction-coefficient': (r) => { const d = int(r, 2, 5), b = int(r, -6, 6); return { prompt: 'Find the inverse function.', latex: `f(x)=\\frac{x}{${d}}${b === 0 ? '' : sgn(b)}`, parameters: { d, b }, kind: 'expression', value: { latex: `${d}(x${sgn(-b)})` }, opts: { lhsAny: true, vars: ['x'] }, answer: `f^{-1}(x)=${d}x${b === 0 ? '' : sgn(-d * b)}` }; },
  } }),
  make({ id: 'gen.fun.domain', nodeId: 'FUN-DOMAIN', families: {
    'square-root': (r) => { const a = int(r, -9, 9); return { prompt: 'State the domain as an inequality in x.', latex: `f(x)=\\sqrt{x${a === 0 ? '' : sgn(-a)}}`, parameters: { a }, kind: 'inequality', value: { variable: 'x', op: '≥', value: a }, answer: `x\\geq${a}` }; },
    'reciprocal': (r) => { const a = int(r, -9, 9); return { prompt: 'State the domain: which x are allowed? Answer as x ≠ (number).', latex: `f(x)=\\frac{1}{x${a === 0 ? '' : sgn(-a)}}`, parameters: { a }, kind: 'inequality', value: { variable: 'x', op: '≠', value: a }, answer: `x\\neq${a}` }; },
  } }),
  make({ id: 'gen.fun.transform', nodeId: 'FUN-TRANSFORM', families: {
    'shift': (r) => { const h = nonZeroInt(r, -5, 5), k = nonZeroInt(r, -5, 5); return { prompt: `The graph of f(x) = x² is moved ${Math.abs(h)} units ${h > 0 ? 'right' : 'left'} and ${Math.abs(k)} units ${k > 0 ? 'up' : 'down'}. Write the new function g(x).`, latex: '', parameters: { h, k }, kind: 'expression', value: { latex: `(x${sgn(-h)})^{2}${sgn(k)}` }, opts: { lhsAny: true, vars: ['x'] }, answer: `(x${sgn(-h)})^{2}${sgn(k)}` }; },
    'stretch-reflect': (r) => { const a = pick(r, [-3, -2, 2, 3]), k = int(r, -5, 5); return { prompt: `The graph of f(x) = |x| is ${a < 0 ? 'reflected in the x-axis and ' : ''}stretched vertically by a factor of ${Math.abs(a)}, then moved ${Math.abs(k)} units ${k >= 0 ? 'up' : 'down'}. Write g(x).`, latex: '', parameters: { a, k }, kind: 'expression', value: { latex: `${a}\\left|x\\right|${k === 0 ? '' : sgn(k)}` }, opts: { lhsAny: true, vars: ['x'] }, answer: `${a}|x|${k === 0 ? '' : sgn(k)}` }; },
  } }),
  make({ id: 'gen.fun.exp', nodeId: 'FUN-EXP', families: {
    'evaluate': (r) => { const a = int(r, 2, 5), b = int(r, 2, 4), x = int(r, -2, 3); return { prompt: `Given f(x) = ${a}·${b}^x, find:`, latex: `f(${x})`, parameters: { a, b, x }, ...rat(x >= 0 ? a * b ** x : a, x >= 0 ? 1 : b ** -x) }; },
    'growth': (r) => { const p = pick(r, [10, 20, 50]), n = pick(r, [2, 3]), P0 = pick(r, [100, 200, 1000]); const v = P0 * ((100 + p) / 100) ** n; return { prompt: `A quantity of ${P0} grows by ${p}% each year. What is it after ${n} years?`, latex: '', parameters: { p, n, P0 }, kind: 'rational', value: Q(Math.round(v * 1000), 1000), answer: `${Math.round(v * 1000) / 1000}`, opts: { wrong: { simple_growth: Q(P0 * (100 + p * n), 100) } } }; },
  } }),
  make({ id: 'gen.fun.log-eval', nodeId: 'FUN-LOG-EVAL', families: {
    'positive': (r) => { const b = int(r, 2, 5), k = int(r, 1, 4); return { prompt: 'Calculate.', latex: `\\log_{${b}}${b ** k}`, parameters: { b, k }, kind: 'integer', value: Q(k), answer: `${k}` }; },
    'reciprocal': (r) => { const b = int(r, 2, 5), k = int(r, 1, 3); return { prompt: 'Calculate.', latex: `\\log_{${b}}\\frac{1}{${b ** k}}`, parameters: { b, k }, kind: 'integer', value: Q(-k), answer: `${-k}`, opts: { wrong: { sign_error: Q(k) } } }; },
  } }),
  make({ id: 'gen.fun.log-rules', nodeId: 'FUN-LOG-RULES', requiredFamilies: ['sum', 'difference'], families: {
    'sum': (r) => { const b = pick(r, [2, 3, 6, 10]), k = int(r, 2, 3), x = pick(r, [2, 3, 4, 5].filter((d) => (b ** k) % d === 0 && d < b ** k)); return { prompt: 'Calculate.', latex: `\\log_{${b}}${x}+\\log_{${b}}${b ** k / x}`, parameters: { b, k, x }, kind: 'integer', value: Q(k), answer: `${k}` }; },
    'difference': (r) => { const b = pick(r, [2, 3, 5]), k = int(r, 1, 3), m = int(r, 2, 7); return { prompt: 'Calculate.', latex: `\\log_{${b}}${m * b ** k}-\\log_{${b}}${m}`, parameters: { b, k, m }, kind: 'integer', value: Q(k), answer: `${k}` }; },
  } }),
  make({ id: 'gen.fun.exp-eq', nodeId: 'FUN-EXP-EQ', families: {
    'same-base': (r) => { const b = int(r, 2, 3), k = int(r, 2, 5), c = int(r, -2, 2); return { prompt: 'Solve for x.', latex: `${b}^{x${c === 0 ? '' : sgn(c)}}=${b ** k}`, parameters: { b, k, c }, kind: 'rational', value: Q(k - c), answer: `x=${k - c}` }; },
    'related-bases': (r) => { const [B, p, q] = pick(r, [[2, 2, 3], [2, 3, 2], [3, 2, 3], [2, 2, 5]]); return { prompt: 'Solve for x.', latex: `${B ** p}^{x}=${B ** q}`, parameters: { B, p, q }, ...rat(q, p) }; },
  } }),
  // ---------------- geometry ----------------
  make({ id: 'gen.geo.rect', nodeId: 'GEO-RECT', requiredFamilies: ['area', 'perimeter'], families: {
    'area': (r) => { const a = int(r, 3, 15), b = int(r, 3, 15); return { prompt: `A rectangle is ${a} cm by ${b} cm. What is its area in cm²?`, latex: '', parameters: { a, b }, kind: 'integer', value: Q(a * b), answer: `${a * b}`, opts: { wrong: { gave_perimeter: Q(2 * (a + b)) } } }; },
    'perimeter': (r) => { const a = int(r, 3, 15), b = int(r, 3, 15); return { prompt: `A rectangle is ${a} m by ${b} m. What is its perimeter in m?`, latex: '', parameters: { a, b }, kind: 'integer', value: Q(2 * (a + b)), answer: `${2 * (a + b)}`, opts: { wrong: { gave_area: Q(a * b), added_two_sides: Q(a + b) } } }; },
  } }),
  make({ id: 'gen.geo.angles', nodeId: 'GEO-ANGLES', families: {
    'straight-line': (r) => { const a = int(r, 20, 160); return { prompt: `Two angles lie on a straight line. One is ${a}°. What is the other in degrees?`, latex: '', parameters: { a }, kind: 'integer', value: Q(180 - a), answer: `${180 - a}`, opts: { degrees: true, wrong: { used_90: Q(90 - a), used_360: Q(360 - a) } } }; },
    'triangle': (r) => { const a = int(r, 20, 80), b = int(r, 20, 160 - a); return { prompt: `Two angles of a triangle are ${a}° and ${b}°. What is the third angle in degrees?`, latex: '', parameters: { a, b }, kind: 'integer', value: Q(180 - a - b), answer: `${180 - a - b}`, opts: { degrees: true, wrong: { used_360: Q(360 - a - b) } } }; },
    'around-a-point': (r) => { const a = int(r, 60, 150), b = int(r, 40, 150); return { prompt: `Three angles meet at a point. Two are ${a}° and ${b}°. What is the third in degrees?`, latex: '', parameters: { a, b }, kind: 'integer', value: Q(360 - a - b), answer: `${360 - a - b}`, opts: { degrees: true, wrong: { used_180: Q(180 - a - b) } } }; },
  } }),
  make({ id: 'gen.geo.tri-area', nodeId: 'GEO-TRI-AREA', families: {
    'base-height': (r) => { const b = int(r, 3, 20), h = int(r, 3, 20); return { prompt: `A triangle has base ${b} and height ${h}. What is its area?`, latex: '', parameters: { b, h }, ...rat(b * h, 2, { opts: { wrong: { forgot_half: Q(b * h) } } }) }; },
    'right-triangle-legs': (r) => { const [a, b] = pick(r, TRIPLES); return { prompt: `A right triangle has legs ${a} and ${b} and hypotenuse ${Math.hypot(a, b)}. What is its area?`, latex: '', parameters: { a, b }, ...rat(a * b, 2, { opts: { wrong: { used_hypotenuse: Q(a * Math.hypot(a, b), 2) } } }) }; },
  } }),
  make({ id: 'gen.geo.circle', nodeId: 'GEO-CIRCLE', requiredFamilies: ['circumference', 'area'], families: {
    'circumference': (r) => { const rad = int(r, 2, 12); return { prompt: `A circle has radius ${rad}. Find its circumference in terms of π.`, latex: '', parameters: { rad }, kind: 'exact', value: { value: 2 * PI * rad }, opts: { wrong: { gave_area: PI * rad * rad } }, answer: `${2 * rad}\\pi` }; },
    'area': (r) => { const d = 2 * int(r, 2, 10); return { prompt: `A circle has diameter ${d}. Find its area in terms of π.`, latex: '', parameters: { d }, kind: 'exact', value: { value: PI * (d / 2) ** 2 }, opts: { wrong: { used_diameter_as_radius: PI * d * d } }, answer: `${(d / 2) ** 2}\\pi` }; },
  } }),
  make({ id: 'gen.geo.pythag', nodeId: 'GEO-PYTHAG', families: {
    'hypotenuse': (r) => { const [a, b, c] = pick(r, TRIPLES), k = pick(r, [1, 2]); return { prompt: `A right triangle has legs ${a * k} and ${b * k}. How long is the hypotenuse?`, latex: '', parameters: { a, b, k }, kind: 'integer', value: Q(c * k), answer: `${c * k}`, opts: { wrong: { added_legs: Q((a + b) * k) } } }; },
    'leg': (r) => { const [a, b, c] = pick(r, TRIPLES); return { prompt: `A right triangle has hypotenuse ${c} and one leg ${a}. How long is the other leg?`, latex: '', parameters: { a, b, c }, kind: 'integer', value: Q(b), answer: `${b}` }; },
  } }),
  make({ id: 'gen.geo.volume', nodeId: 'GEO-VOLUME', families: {
    'box': (r) => { const a = int(r, 2, 9), b = int(r, 2, 9), c = int(r, 2, 9); return { prompt: `A box measures ${a} × ${b} × ${c}. What is its volume?`, latex: '', parameters: { a, b, c }, kind: 'integer', value: Q(a * b * c), answer: `${a * b * c}` }; },
    'cylinder': (r) => { const rad = int(r, 2, 6), h = int(r, 2, 10); return { prompt: `A cylinder has radius ${rad} and height ${h}. Find its volume in terms of π.`, latex: '', parameters: { rad, h }, kind: 'exact', value: { value: PI * rad * rad * h }, answer: `${rad * rad * h}\\pi` }; },
  } }),
  make({ id: 'gen.geo.similar', nodeId: 'GEO-SIMILAR', families: {
    'scale-up': (r) => { const a = int(r, 2, 9), k = int(r, 2, 4), b = int(r, 2, 12); return { prompt: `Two triangles are similar. A side of ${a} in the small triangle matches a side of ${a * k} in the large one. Another side of the small triangle is ${b}. How long is the matching side in the large triangle?`, latex: '', parameters: { a, k, b }, ...rat(b * k, 1, { opts: { wrong: { added_difference: Q(b + a * k - a) } } }) }; },
    'scale-down': (r) => { const a = int(r, 2, 6), k = int(r, 2, 4), b = int(r, 3, 15); return { prompt: `Two triangles are similar. A side of ${a * k} in the large triangle matches a side of ${a} in the small one. Another side of the large triangle is ${b}. How long is the matching side in the small triangle?`, latex: '', parameters: { a, k, b }, ...rat(b, k) }; },
  } }),
  make({ id: 'gen.geo.dist', nodeId: 'GEO-DIST', families: {
    'whole-number': (r) => { const [a, b, c] = pick(r, TRIPLES), x = int(r, -5, 5), y = int(r, -5, 5); return { prompt: 'Find the distance between the points.', latex: `(${x},${y})\\text{ and }(${x + a},${y - b})`, parameters: { x, y, a, b }, kind: 'integer', value: Q(c), answer: `${c}` }; },
    'exact-root': (r) => { const dx = int(r, 1, 4), dy = int(r, 1, 4), x = int(r, -4, 4), y = int(r, -4, 4); const s = dx * dx + dy * dy; let k = 1; for (let j = 2; j * j <= s; j++) if (s % (j * j) === 0) k = j; const m = s / (k * k); return { prompt: 'Find the exact distance between the points.', latex: `(${x},${y})\\text{ and }(${x + dx},${y + dy})`, parameters: { x, y, dx, dy }, kind: 'exact', value: { value: Math.sqrt(s) }, opts: { radicalSimplified: m !== 1 }, answer: m === 1 ? `${k}` : `${k === 1 ? '' : k}\\sqrt{${m}}` }; },
  } }),
  make({ id: 'gen.geo.midpoint', nodeId: 'GEO-MIDPOINT', families: {
    'integer': (r) => { const x1 = int(r, -9, 9), y1 = int(r, -9, 9), dx = 2 * int(r, -5, 5), dy = 2 * int(r, -5, 5); return { prompt: 'Find the midpoint. Answer as (x, y).', latex: `(${x1},${y1})\\text{ and }(${x1 + dx},${y1 + dy})`, parameters: { x1, y1, dx, dy }, kind: 'tuple', value: { values: [x1 + dx / 2, y1 + dy / 2] }, answer: `(${x1 + dx / 2},${y1 + dy / 2})` }; },
    'half-values': (r) => { const x1 = int(r, -9, 9), y1 = int(r, -9, 9), dx = 2 * int(r, -4, 4) + 1, dy = 2 * int(r, -4, 4); return { prompt: 'Find the midpoint. Answer as (x, y).', latex: `(${x1},${y1})\\text{ and }(${x1 + dx},${y1 + dy})`, parameters: { x1, y1, dx, dy }, kind: 'tuple', value: { values: [x1 + dx / 2, y1 + dy / 2] }, answer: `(${fracTex(2 * x1 + dx, 2)},${y1 + dy / 2})` }; },
  } }),
  make({ id: 'gen.geo.circle-eq', nodeId: 'GEO-CIRCLE-EQ', requiredFamilies: ['centre', 'radius'], families: {
    'centre': (r) => { const h = int(r, -6, 6), k = int(r, -6, 6), rad = int(r, 2, 9); return { prompt: 'Give the centre of the circle as (x, y).', latex: `(x${h === 0 ? '' : sgn(-h)})^{2}+(y${k === 0 ? '' : sgn(-k)})^{2}=${rad * rad}`, parameters: { h, k, rad }, kind: 'tuple', value: { values: [h, k] }, answer: `(${h},${k})` }; },
    'radius': (r) => { const h = int(r, -6, 6), k = int(r, -6, 6), rad = int(r, 2, 9); return { prompt: 'What is the radius of the circle?', latex: `(x${h === 0 ? '' : sgn(-h)})^{2}+(y${k === 0 ? '' : sgn(-k)})^{2}=${rad * rad}`, parameters: { h, k, rad }, kind: 'integer', value: Q(rad), answer: `${rad}`, opts: { wrong: { gave_r_squared: Q(rad * rad) } } }; },
  } }),
  // ---------------- trigonometry ----------------
  make({ id: 'gen.trg.ratios', nodeId: 'TRG-RATIOS', families: {
    'sine': (r) => { const [a, b, c] = pick(r, TRIPLES); return { prompt: `In a right triangle, the side opposite angle A is ${a}, the adjacent side is ${b} and the hypotenuse is ${c}. Find sin A.`, latex: '', parameters: { a, b, c }, ...rat(a, c, { opts: { wrong: { used_cos: Q(b, c), used_tan: Q(a, b) } } }) }; },
    'tangent': (r) => { const [a, b, c] = pick(r, TRIPLES); return { prompt: `In a right triangle, the side opposite angle A is ${a}, the adjacent side is ${b} and the hypotenuse is ${c}. Find tan A.`, latex: '', parameters: { a, b, c }, ...rat(a, b, { opts: { wrong: { inverted: Q(b, a) } } }) }; },
  } }),
  make({ id: 'gen.trg.special', nodeId: 'TRG-SPECIAL', families: {
    'sin-cos': (r) => { const [f, d] = pick(r, [['sin', 30], ['sin', 45], ['sin', 60], ['cos', 30], ['cos', 45], ['cos', 60]]); const v = f === 'sin' ? Math.sin(d * PI / 180) : Math.cos(d * PI / 180); const ans = { 30: f === 'sin' ? '\\frac{1}{2}' : '\\frac{\\sqrt{3}}{2}', 45: '\\frac{\\sqrt{2}}{2}', 60: f === 'sin' ? '\\frac{\\sqrt{3}}{2}' : '\\frac{1}{2}' }[d]; return { prompt: 'Give the exact value.', latex: `\\${f}${d}^{\\circ}`, parameters: { f, d }, kind: 'exact', value: { value: v }, answer: ans }; },
    'tangent': (r) => { const d = pick(r, [30, 45, 60]); return { prompt: 'Give the exact value.', latex: `\\tan${d}^{\\circ}`, parameters: { d }, kind: 'exact', value: { value: Math.tan(d * PI / 180) }, answer: { 30: '\\frac{\\sqrt{3}}{3}', 45: '1', 60: '\\sqrt{3}' }[d] }; },
  } }),
  make({ id: 'gen.trg.radian', nodeId: 'TRG-RADIAN', requiredFamilies: ['to-radians', 'to-degrees'], families: {
    'to-radians': (r) => { const d = pick(r, [30, 45, 60, 90, 120, 135, 150, 180, 270]); const g = gcd(d, 180); return { prompt: `Convert ${d}° to radians, in terms of π.`, latex: '', parameters: { d }, kind: 'exact', value: { value: d * PI / 180 }, answer: 180 / g === 1 ? `${d / g}\\pi` : `\\frac{${d / g === 1 ? '' : d / g}\\pi}{${180 / g}}` }; },
    'to-degrees': (r) => { const [p, q] = pick(r, [[1, 6], [1, 4], [1, 3], [2, 3], [3, 4], [5, 6], [3, 2]]); return { prompt: 'Convert to degrees.', latex: `\\frac{${p === 1 ? '' : p}\\pi}{${q}}`, parameters: { p, q }, kind: 'integer', value: Q(180 * p / q), answer: `${180 * p / q}`, opts: { degrees: true } }; },
  } }),
  make({ id: 'gen.trg.unit-circle', nodeId: 'TRG-UNIT-CIRCLE', families: {
    'cosine': (r) => { const [p, q] = pick(r, [[2, 3], [3, 4], [5, 6], [7, 6], [5, 4], [4, 3], [5, 3], [7, 4], [11, 6]]); const v = Math.cos(p * PI / q); return { prompt: 'Give the exact value.', latex: `\\cos\\frac{${p}\\pi}{${q}}`, parameters: { p, q }, kind: 'exact', value: { value: v }, answer: exactTrig(v) }; },
    'sine': (r) => { const [p, q] = pick(r, [[2, 3], [3, 4], [5, 6], [7, 6], [5, 4], [4, 3], [5, 3], [7, 4], [11, 6]]); const v = Math.sin(p * PI / q); return { prompt: 'Give the exact value.', latex: `\\sin\\frac{${p}\\pi}{${q}}`, parameters: { p, q }, kind: 'exact', value: { value: v }, answer: exactTrig(v) }; },
  } }),
  make({ id: 'gen.trg.identity', nodeId: 'TRG-IDENTITY', families: {
    'acute': (r) => { const [a, b, c] = pick(r, TRIPLES); return { prompt: `θ is an acute angle and sin θ = ${a}/${c}. Find cos θ.`, latex: '', parameters: { a, b, c }, ...rat(b, c, { opts: { wrong: { complement_subtracted: Q(c - a, c) } } }) }; },
    'second-quadrant': (r) => { const [a, b, c] = pick(r, TRIPLES); return { prompt: `θ is in the second quadrant (90° < θ < 180°) and sin θ = ${a}/${c}. Find cos θ.`, latex: '', parameters: { a, b, c }, ...rat(-b, c, { opts: { wrong: { sign_error: Q(b, c) } } }) }; },
  } }),
  make({ id: 'gen.trg.solve', nodeId: 'TRG-SOLVE', families: {
    'sine': (r) => { const [v, s1, s2, t] = pick(r, [['\\frac{1}{2}', 1 / 6, 5 / 6, ['\\frac{\\pi}{6}', '\\frac{5\\pi}{6}']], ['\\frac{\\sqrt{2}}{2}', 1 / 4, 3 / 4, ['\\frac{\\pi}{4}', '\\frac{3\\pi}{4}']], ['-\\frac{1}{2}', 7 / 6, 11 / 6, ['\\frac{7\\pi}{6}', '\\frac{11\\pi}{6}']]]); return { prompt: 'Solve for 0 ≤ x < 2π. Give all solutions in radians, separated by a comma.', latex: `\\sin x=${v}`, parameters: { v }, kind: 'list', value: { values: [s1 * PI, s2 * PI] }, answer: t.join(',') }; },
    'cosine': (r) => { const [v, s1, s2, t] = pick(r, [['\\frac{1}{2}', 1 / 3, 5 / 3, ['\\frac{\\pi}{3}', '\\frac{5\\pi}{3}']], ['\\frac{\\sqrt{3}}{2}', 1 / 6, 11 / 6, ['\\frac{\\pi}{6}', '\\frac{11\\pi}{6}']], ['-\\frac{\\sqrt{2}}{2}', 3 / 4, 5 / 4, ['\\frac{3\\pi}{4}', '\\frac{5\\pi}{4}']]]); return { prompt: 'Solve for 0 ≤ x < 2π. Give all solutions in radians, separated by a comma.', latex: `\\cos x=${v}`, parameters: { v }, kind: 'list', value: { values: [s1 * PI, s2 * PI] }, answer: t.join(',') }; },
  } }),
  make({ id: 'gen.trg.laws', nodeId: 'TRG-LAWS', families: {
    'cosine-60': (r) => { const [a, b, c] = pick(r, [[5, 8, 7], [3, 8, 7], [8, 15, 13], [5, 21, 19], [7, 15, 13], [16, 21, 19]]); return { prompt: `In triangle ABC, a = ${a}, b = ${b} and angle C = 60°. Find c.`, latex: '', parameters: { a, b }, kind: 'exact', value: { value: c }, answer: `${c}` }; },
    'cosine-120': (r) => { const [a, b, c] = pick(r, [[3, 5, 7], [5, 3, 7], [7, 8, 13], [5, 16, 19], [6, 10, 14]]); return { prompt: `In triangle ABC, a = ${a}, b = ${b} and angle C = 120°. Find c.`, latex: '', parameters: { a, b }, kind: 'exact', value: { value: c }, answer: `${c}` }; },
  } }),
  // ---------------- statistics ----------------
  make({ id: 'gen.sta.mean-median', nodeId: 'STA-MEAN-MEDIAN', requiredFamilies: ['mean', 'median', 'mode'], families: {
    'mode': (r) => { const m = int(r, 1, 20); const others = shuffle(r, [...new Set(Array.from({ length: 6 }, () => int(r, 21, 40)))].slice(0, 4)); const xs = shuffle(r, [m, m, m, ...others]); return { prompt: `Find the mode of: ${xs.join(', ')}`, latex: '', parameters: { xs }, kind: 'integer', value: Q(m), answer: `${m}` }; },
    'mean': (r) => { const n = int(r, 4, 7), xs = Array.from({ length: n }, () => int(r, 1, 20)); const s = xs.reduce((a, b) => a + b, 0); return { prompt: `Find the mean of: ${xs.join(', ')}`, latex: '', parameters: { xs }, ...rat(s, n) }; },
    'median': (r) => { const n = pick(r, [5, 6, 7, 8]), xs = Array.from({ length: n }, () => int(r, 1, 30)); const t = [...xs].sort((a, b) => a - b); const md = n % 2 ? [t[(n - 1) / 2], 1] : [t[n / 2 - 1] + t[n / 2], 2]; return { prompt: `Find the median of: ${xs.join(', ')}`, latex: '', parameters: { xs }, ...rat(md[0], md[1], { opts: { wrong: { unsorted_middle: n % 2 ? Q(xs[(n - 1) / 2]) : Q(xs[n / 2 - 1] + xs[n / 2], 2) } } }) }; },
  } }),
  make({ id: 'gen.sta.range', nodeId: 'STA-RANGE', requiredFamilies: ['range', 'interquartile-range'], families: {
    'range': (r) => { const xs = Array.from({ length: int(r, 5, 8) }, () => int(r, -10, 40)); return { prompt: `Find the range of: ${xs.join(', ')}`, latex: '', parameters: { xs }, kind: 'integer', value: Q(Math.max(...xs) - Math.min(...xs)), answer: `${Math.max(...xs) - Math.min(...xs)}` }; },
    'interquartile-range': (r) => { const base = Array.from({ length: 8 }, () => int(r, 1, 50)).sort((a, b) => a - b); const q1 = (base[1] + base[2]) / 2, q3 = (base[5] + base[6]) / 2; return { prompt: `Find the interquartile range of these 8 values (lower quartile = median of the lowest four, upper quartile = median of the highest four): ${base.join(', ')}`, latex: '', parameters: { xs: base }, ...rat(base[5] + base[6] - base[1] - base[2], 2) }; },
  } }),
  make({ id: 'gen.sta.prob', nodeId: 'STA-PROB', families: {
    'bag': (r) => { const red = int(r, 1, 9), blue = int(r, 1, 9), green = int(r, 1, 9); return { prompt: `A bag has ${red} red, ${blue} blue and ${green} green marbles. One is picked at random. What is the probability it is blue?`, latex: '', parameters: { red, blue, green }, ...rat(blue, red + blue + green, { opts: { wrong: { odds_instead: Q(blue, red + green) } } }) }; },
    'die': (r) => { const [desc, k] = pick(r, [['an even number', 3], ['a number greater than 4', 2], ['a multiple of 3', 2], ['a prime number', 3], ['a number less than 3', 2]]); return { prompt: `A fair six-sided die is rolled. What is the probability of rolling ${desc}?`, latex: '', parameters: { desc }, ...rat(k, 6) }; },
  } }),
  make({ id: 'gen.sta.prob-comp', nodeId: 'STA-PROB-COMP', requiredFamilies: ['independent-and', 'exclusive-or'], families: {
    'independent-and': (r) => { const k = int(r, 1, 5); return { prompt: `A coin is flipped and a fair die is rolled. What is the probability of heads and a number less than or equal to ${k}?`, latex: '', parameters: { k }, ...rat(k, 12, { opts: { wrong: { added_instead: Q(3 + k, 6) } } }) }; },
    'exclusive-or': (r) => { const a = int(r, 1, 4), b = int(r, 1, 4), c = int(r, 1, 6); return { prompt: `A spinner has ${a} red, ${b} yellow and ${c} blue equal sections. What is the probability of red or yellow?`, latex: '', parameters: { a, b, c }, ...rat(a + b, a + b + c, { opts: { wrong: { multiplied_instead: Q(a * b, (a + b + c) ** 2) } } }) }; },
  } }),
  make({ id: 'gen.sta.count', nodeId: 'STA-COUNT', families: {
    'outfits': (r) => { const s = int(r, 2, 6), p = int(r, 2, 6), h = int(r, 2, 4); return { prompt: `You have ${s} shirts, ${p} pairs of trousers and ${h} hats. How many different outfits of one of each are possible?`, latex: '', parameters: { s, p, h }, kind: 'integer', value: Q(s * p * h), answer: `${s * p * h}`, opts: { wrong: { added_instead: Q(s + p + h) } } }; },
    'codes': (r) => { const L = int(r, 2, 4), D = int(r, 2, 3); return { prompt: `A code is ${L} letters from A–E (repetition allowed) followed by ${D} digits 0–9 (repetition allowed). How many codes are possible?`, latex: '', parameters: { L, D }, kind: 'integer', value: Q(5 ** L * 10 ** D), answer: `${5 ** L * 10 ** D}` }; },
  } }),
  make({ id: 'gen.sta.perm-comb', nodeId: 'STA-PERM-COMB', requiredFamilies: ['permutation', 'combination'], families: {
    'permutation': (r) => { const n = int(r, 5, 9), k = int(r, 2, 3); let v = 1; for (let j = 0; j < k; j++) v *= n - j; return { prompt: `In how many ways can 1st, 2nd${k === 3 ? ' and 3rd' : ''} place be awarded among ${n} runners?`, latex: '', parameters: { n, k }, kind: 'integer', value: Q(v), answer: `${v}` }; },
    'combination': (r) => { const n = int(r, 5, 10), k = int(r, 2, 3); let v = 1; for (let j = 0; j < k; j++) v = v * (n - j) / (j + 1); return { prompt: `How many different groups of ${k} people can be chosen from ${n} people?`, latex: '', parameters: { n, k }, kind: 'integer', value: Q(v), answer: `${v}`, opts: { wrong: { counted_order: Q(v * (k === 2 ? 2 : 6)) } } }; },
  } }),
  make({ id: 'gen.sta.expect', nodeId: 'STA-EXPECT', families: {
    'game': (r) => { const w = int(r, 2, 10), l = int(r, 1, 5), pw = pick(r, [[1, 4], [1, 3], [2, 5]]); const [pn, pd] = pw; return { prompt: `In a game you win ${w} with probability ${pn}/${pd} and lose ${l} otherwise. What is the expected value of one game?`, latex: '', parameters: { w, l, pn, pd }, ...rat(w * pn - l * (pd - pn), pd) }; },
    'distribution': (r) => { const xs = [0, 1, 2, 3], ps = pick(r, [[1, 2, 3, 4], [4, 3, 2, 1], [1, 1, 4, 4], [2, 3, 3, 2]]); const s = ps.reduce((a, b) => a + b, 0); const num = xs.reduce((a, x, k) => a + x * ps[k], 0); return { prompt: `X takes values 0, 1, 2, 3 with probabilities ${ps.map((p) => `${p}/${s}`).join(', ')}. Find E(X).`, latex: '', parameters: { ps }, ...rat(num, s) }; },
  } }),
  make({ id: 'gen.sta.stddev', nodeId: 'STA-STDDEV', families: {
    'classic': (r) => { const shift = int(r, 0, 10), k = pick(r, [1, 2]); const xs = [2, 4, 4, 4, 5, 5, 7, 9].map((x) => x * k + shift); return { prompt: `Find the population standard deviation of: ${xs.join(', ')}`, latex: '', parameters: { shift, k }, kind: 'exact', value: { value: 2 * k }, answer: `${2 * k}`, opts: { wrong: { gave_variance: 4 * k * k } } }; },
    'symmetric': (r) => { const m = int(r, 5, 20), d = int(r, 1, 4); const xs = [m - d, m - d, m + d, m + d]; return { prompt: `Find the population standard deviation of: ${xs.join(', ')}`, latex: '', parameters: { m, d }, kind: 'exact', value: { value: d }, answer: `${d}` }; },
  } }),
  make({ id: 'gen.sta.cond', nodeId: 'STA-COND', families: {
    'two-way-table': (r) => { const a = int(r, 5, 30), b = int(r, 5, 30), c = int(r, 5, 30), d = int(r, 5, 30); return { prompt: `In a survey: ${a} adults like tea, ${b} adults do not; ${c} children like tea, ${d} children do not. A person who likes tea is chosen at random. What is the probability that it is a child?`, latex: '', parameters: { a, b, c, d }, ...rat(c, a + c, { opts: { wrong: { reversed_condition: Q(c, c + d), joint_instead: Q(c, a + b + c + d) } } }) }; },
    'cards': (r) => { const [q, k, n] = pick(r, [['a king', 'it is a face card (J, Q, K)', [4, 12]], ['a heart', 'it is red', [13, 26]], ['an ace', 'it is not a face card', [4, 40]]]); return { prompt: `A card is drawn from a standard 52-card deck. Given that ${k}, what is the probability that it is ${q}?`, latex: '', parameters: { q }, ...rat(n[0], n[1]) }; },
  } }),
];

function exactTrig(v) {
  const table = [[0.5, '\\frac{1}{2}'], [Math.SQRT2 / 2, '\\frac{\\sqrt{2}}{2}'], [Math.sqrt(3) / 2, '\\frac{\\sqrt{3}}{2}'], [1, '1'], [0, '0']];
  for (const [x, t] of table) { if (Math.abs(Math.abs(v) - x) < 1e-9) return v < 0 && x ? `-${t}` : t; }
  return String(v);
}
