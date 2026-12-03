// Content entry point (contract: docs/HANDOFF.md, M3 integration contract).
// Pure modules: no DOM, storage, network, credentials or engine state.
import { addSingleDigit } from './generators/arithmetic.js';
import { addUnlikeFractions, simplifyFraction } from './generators/fractions.js';
import { oneStepLinear } from './generators/algebra.js';
import { batchA } from './generators/batch-a.js';
import { batchB } from './generators/batch-b.js';
import { batchC } from './generators/batch-c.js';
import { batchD } from './generators/batch-d.js';
export { familiarization } from './familiarization.js';
export const CONTENT_VERSION = 'content-m4-3';
// The M3 engineering preview walks only its four original generators (it does not page through the map).
export const previewGenerators = [addSingleDigit, addUnlikeFractions, simplifyFraction, oneStepLinear];
export const generators = [addSingleDigit, addUnlikeFractions, simplifyFraction, oneStepLinear, ...batchA, ...batchB, ...batchC, ...batchD];
