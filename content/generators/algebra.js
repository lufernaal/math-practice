import { Rational } from '../lib/rational.js';
import { readAnswer } from '../lib/answer.js';
import { int, nonZeroInt, pick, paren } from '../lib/random.js';

// ALG-LIN-1STEP — solve a one-step linear equation with an integer solution.
// Value-equivalent: "5", "x=5", "10/2" all accepted.
export const oneStepLinear = {
  id: 'gen.alg.lin-1step',
  version: '1.0.0',
  nodeId: 'ALG-LIN-1STEP',
  gradingRuleVersion: 'value-equivalent-var-1',
  acceptanceRule: 'value-equivalent',
  generate(rng) {
    const x = int(rng, -12, 12);
    const kind = pick(rng, ['add', 'sub', 'mul']);
    let latex, a;
    if (kind === 'add') { a = nonZeroInt(rng, -12, 12); latex = a > 0 ? `x+${a}=${x + a}` : `x-${-a}=${x + a}`; }
    else if (kind === 'sub') { a = int(rng, 1, 12); latex = `x-${a}=${x - a}`; }
    else { a = pick(rng, [-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9]); latex = `${a}x=${a * x}`; }
    return {
      family: `lin-1step-${kind}`,
      parameters: { kind, a, x },
      prompt: 'Solve for x.',
      latex,
      expected: { n: String(x), d: '1' },
    };
  },
  grade(item, answer) {
    const r = readAnswer(answer, { allowVariablePrefix: true });
    if (!r) return { result: 'invalid_input', errorTags: [] };
    if (r.variable && r.variable !== 'x') return { result: 'invalid_input', errorTags: [] };
    const want = Rational.fromJSON(item.expected);
    if (r.value.eq(want)) return { result: 'correct', errorTags: [] };
    const { kind, a, x } = item.parameters;
    const got = r.value, tags = [];
    const rhs = kind === 'add' ? x + a : kind === 'sub' ? x - a : a * x;
    if (got.eq(want.neg()) && x !== 0) tags.push('sign_error');
    if (kind === 'add' && got.eq(Rational.of(BigInt(rhs + a)))) tags.push('inverse_operation_wrong');
    if (kind === 'sub' && got.eq(Rational.of(BigInt(rhs - a)))) tags.push('inverse_operation_wrong');
    if (kind === 'mul' && got.eq(Rational.of(BigInt(rhs * a)))) tags.push('inverse_operation_wrong');
    if (kind === 'mul' && got.eq(Rational.of(BigInt(rhs - a)))) tags.push('subtracted_coefficient');
    return { result: 'incorrect', errorTags: tags };
  },
};
