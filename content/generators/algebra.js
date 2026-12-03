import { Rational } from '../lib/rational.js';
import { readAnswer, nonOkGrade, FINAL_FORMS } from '../lib/answer.js';
import { mixRng, int, nonZeroInt, pick, paren } from '../lib/random.js';

// ALG-LIN-1STEP — solve a one-step linear equation with an integer solution.
// Value-equivalent over FINAL forms: "5", "x=5", "\frac{10}{2}" accepted; "x=9-4" is an unevaluated
// calculation (incorrect, tagged). A different variable name is a form error, not an input error.
export const oneStepLinear = {
  id: 'gen.alg.lin-1step',
  version: '1.3.0',
  nodeId: 'ALG-LIN-1STEP',
  families: ['lin-1step-add', 'lin-1step-sub', 'lin-1step-mul'],
  acceptanceRules: { 'lin-1step-add': 'value-equivalent', 'lin-1step-sub': 'value-equivalent', 'lin-1step-mul': 'value-equivalent' },
  requiredFamilies: [],
  gradingRuleVersion: 'value-equivalent-final-var-2',
  acceptanceRule: 'value-equivalent',
  generate(rng0, opts = {}) {
    const rng = mixRng(rng0);
    const x = int(rng, -12, 12);
    const kind = opts.family && /^lin-1step-(add|sub|mul)$/.test(opts.family) ? opts.family.slice(10) : pick(rng, ['add', 'sub', 'mul']);
    let latex, a;
    if (kind === 'add') { a = nonZeroInt(rng, -12, 12); latex = a > 0 ? `x+${a}=${x + a}` : `x-${-a}=${x + a}`; }
    else if (kind === 'sub') { a = int(rng, 1, 12); latex = `x-${a}=${x - a}`; }
    else { a = pick(rng, [-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9]); latex = `${a}x=${a * x}`; }
    return {
      family: `lin-1step-${kind}`,
      parameters: { kind, a, x },
      prompt: 'Solve for x. Give the value of x.',
      latex,
      expected: { n: String(x), d: '1', answer: `x=${x}` },
      responseKind: 'math', visual: null,
    };
  },
  grade(item, answer) {
    const r = readAnswer(answer, { allowVariablePrefix: true });
    const bad = nonOkGrade(r); if (bad) return bad;
    const want = Rational.fromJSON(item.expected);
    if (r.variable && r.variable !== 'x') {
      return { result: 'incorrect', errorTags: r.value.eq(want) ? ['wrong_variable'] : ['wrong_variable', 'wrong_value'] };
    }
    if (!FINAL_FORMS.has(r.form)) {
      return { result: 'incorrect', errorTags: r.value.eq(want) ? ['unevaluated_expression'] : [] };
    }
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
