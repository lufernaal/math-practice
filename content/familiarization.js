// Ungraded editor familiarization: copy exactly what is shown. Editor mechanics only — no solving,
// no math teaching. Results are never logged to Attempts or used for mastery.
// Each entry: { id, instruction, targetLatex, check(answer) → boolean }.
import { normalizeLatex } from './lib/answer.js';

// Canonical form for copy tasks: normalized LaTeX with redundant braces around single tokens removed.
function canon(latex) {
  const n = normalizeLatex(latex);
  if (n === null) return null;
  return n
    .replace(/\^\{([^{}])\}/g, '^$1')
    .replace(/_\{([^{}])\}/g, '_$1')
    .replace(/\\sqrt\{([^{}])\}/g, '\\sqrt$1')
    .replace(/\\operatorname\{(log|ln|sin|cos|tan)\}/g, '\\$1')
    .replace(/\\mathrm\{(log|ln|sin|cos|tan)\}/g, '\\$1')
    .replace(/\\le(?![a-z])/g, '\\leq').replace(/\\ge(?![a-z])/g, '\\geq')
    .replace(/\\lvert|\\rvert|\\vert/g, '|')
    .replace(/\\mleft|\\mright/g, '');
}
const copy = (id, instruction, targetLatex) => ({
  id, instruction, targetLatex,
  check: (answer) => { const a = canon(answer && answer.latex); return a !== null && a === canon(targetLatex); },
});

export const familiarization = [
  copy('fam-01-number', 'Type the number shown, then press Enter.', '47'),
  copy('fam-02-negative', 'Type a minus sign, then the number.', '-12'),
  copy('fam-03-decimal', 'Use the period key for the decimal point.', '3.25'),
  copy('fam-04-fraction', 'Type 3, then the / key, then 4. The / key builds a fraction.', '\\frac{3}{4}'),
  copy('fam-05-fraction-exit', 'Build the fraction, then press the right arrow to leave it before typing + 1.', '\\frac{2}{5}+1'),
  copy('fam-06-power', 'Type x, then ^, then 2. Press the right arrow to leave the exponent.', 'x^2'),
  copy('fam-07-power-exit', 'Same as before, then leave the exponent and type + 1.', 'x^2+1'),
  copy('fam-08-sqrt', 'Use the √ button in the symbol panel, then type 2.', '\\sqrt{2}'),
  copy('fam-09-parentheses', 'Type an opening parenthesis; the closing one appears by itself.', '3(x+2)'),
  copy('fam-10-equation', 'Type the whole equation, including =.', 'x=5'),
  copy('fam-11-inequality', 'Use ≤ from the symbol panel.', 'x\\leq3'),
  copy('fam-12-pi', 'Use π from the symbol panel.', '2\\pi'),
  copy('fam-13-log', 'Use log with a base from the symbol panel: base 2, then 8.', '\\log_{2}8'),
  copy('fam-14-abs', 'Use the absolute-value bars from the symbol panel.', '|x-3|'),
  copy('fam-15-edit', 'Type 5+3, then go back with the left arrow and change 5 to 6.', '6+3'),
];
