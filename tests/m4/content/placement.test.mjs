// Run: node --test tests/m4/content/placement.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlacement, selectNext, recordEvidence, classifyNode, CLASSIFICATIONS, LIMITS, NOTATION_FOLLOWUP } from '../../../placement/index.js';

const L = 8;
const nodes = [];
for (const strand of ['algebra', 'geometry']) for (let i = 0; i < L; i++) nodes.push({ node_id: `${strand}-${i}`, strand, level: i + 1 });
nodes.push({ node_id: NOTATION_FOLLOWUP.algebra, strand: 'notation', level: 1 });
nodes.push({ node_id: 'gamma-0', strand: 'gamma', level: 1 }); // no generator
const registry = Object.fromEntries(nodes.filter((n) => n.strand !== 'gamma').map((n) => [n.node_id, [{ generatorId: 'g.' + n.node_id, families: ['f1', 'f2'] }]]));
const idx = (id) => Number(id.split('-').pop());

// answer(next, n) → string result or {result, modality, parameters}
function run(answer, { max = 600 } = {}) {
  let st = createPlacement({ nodes, registry }); let k = 0; const asked = [];
  for (;;) {
    const { state, next } = selectNext(st); st = state;
    if (next.kind === 'complete') return { st, out: next.classifications, asked };
    assert.ok(++k < max, 'planner must terminate');
    asked.push(next);
    let a = answer(next, st.nodes[next.nodeId].evidence.length); if (typeof a === 'string') a = { result: a };
    st = recordEvidence(st, { attemptId: 'a' + k, nodeId: next.nodeId, generatorId: next.generatorId, family: next.family,
      parameters: a.parameters ?? { k }, result: a.result, modality: a.modality ?? 'unaided', strand: next.strand, followupOf: next.followupOf });
  }
}
const C = (out, id) => out.nodes[id].classification;
const only = (strand, f, other = 'correct') => (next, n) => (next.strand === strand && next.nodeId.startsWith(strand) ? f(idx(next.nodeId), n, next) : other);

test('classification: eligibility rules', () => {
  const reg = [{ families: ['f1', 'f2'] }];
  const e = (result, family, fp, modality = 'unaided') => ({ result, family, fingerprint: fp, modality });
  assert.equal(classifyNode([], reg), 'not_assessed');
  assert.equal(classifyNode([e('correct', 'f1', 'x1')], reg), 'unverified');
  assert.equal(classifyNode([e('correct', 'f1', 'x1'), e('correct', 'f2', 'x2')], reg), 'demonstrated');
  assert.equal(classifyNode([e('correct', 'f1', 'x1'), e('correct', 'f1', 'x2')], reg), 'unverified', 'two families required when available');
  assert.equal(classifyNode([e('correct', 'f1', 'x1'), e('correct', 'f1', 'x2')], [{ families: ['only'] }]), 'demonstrated');
  assert.equal(classifyNode([e('correct', 'only', 'same'), e('correct', 'only', 'same')], [{ families: ['only'] }]), 'unverified', 'identical item counts once');
  assert.equal(classifyNode([e('correct', 'f1', 'x1', 'other_assistance'), e('correct', 'f2', 'x2', 'other_assistance')], reg), 'not_assessed', 'aided answers never classify');
  assert.equal(classifyNode([e('correct', 'f1', 'x1', 'paper'), e('correct', 'f2', 'x2', 'paper')], reg), 'demonstrated', 'paper is independent');
  assert.equal(classifyNode([e('correct', 'f1', 'x1'), e('incorrect', 'f2', 'x2')], reg), 'inconsistent');
  assert.equal(classifyNode([e('incorrect', 'f1', 'x1'), e('dont_know_how', 'f2', 'x2')], reg), 'not_acquired');
  assert.equal(classifyNode([e('dont_recognise_notation', 'f1', 'x1'), e('dont_understand_question', 'f2', 'x2')], reg), 'not_understood');
  assert.equal(classifyNode([e('pending_review', 'f1', 'x1'), e('pending_review', 'f2', 'x2')], reg), 'unverified');
  assert.equal(classifyNode([e('invalid', 'f1', 'x1'), e('invalid', 'f2', 'x2')], reg), 'not_assessed');
});

test('threshold profile: both sides of the change classified', () => {
  const { out } = run((next) => (idx(next.nodeId) <= (next.strand === 'algebra' ? 4 : 1) ? 'correct' : 'incorrect'));
  assert.equal(C(out, 'algebra-4'), 'demonstrated'); assert.equal(C(out, 'algebra-5'), 'not_acquired');
  assert.equal(C(out, 'geometry-1'), 'demonstrated'); assert.equal(C(out, 'geometry-2'), 'not_acquired');
  assert.equal(C(out, 'algebra-0'), 'not_assessed', 'no inference below a strength');
  for (const id of Object.keys(out.nodes)) assert.ok(CLASSIFICATIONS.includes(C(out, id)));
});

test('isolated top-only strength is found and confirmed (review blocker 1)', () => {
  const { out, asked } = run(only('algebra', (i) => (i === L - 1 ? 'correct' : 'incorrect')));
  assert.ok(asked.some((a) => a.nodeId === `algebra-${L - 1}`), 'top node probed');
  assert.equal(C(out, `algebra-${L - 1}`), 'demonstrated');
  assert.equal(C(out, `algebra-${L - 2}`), 'not_acquired');
});

test('hole below a strength is found (floor check)', () => {
  const { out } = run(only('algebra', (i) => (i === 3 || i === 7 ? 'incorrect' : 'correct')));
  assert.equal(C(out, 'algebra-3'), 'not_acquired');
  assert.equal(C(out, 'algebra-6'), 'demonstrated');
});

test('all pending review: nothing labelled failed (review blocker 2)', () => {
  const { out } = run(only('algebra', () => 'pending_review'));
  const s = out.strands.algebra;
  assert.deepEqual(s.notAcquired, []); assert.deepEqual(s.notUnderstood, []);
  assert.ok(s.unresolved.length >= 1 && s.reassessmentSuggested);
  for (const id of s.unresolved) assert.equal(C(out, id), 'unverified');
});

test('interpretation response triggers a notation probe and an alternative form (review blocker 2)', () => {
  const { out, asked } = run(only('algebra', (i, n) => (i === 3 && n === 0 ? 'dont_recognise_notation' : i <= 3 ? 'correct' : 'incorrect')));
  const f = asked.find((a) => a.selectionReason === 'algebra:interpretation-followup');
  assert.ok(f && f.nodeId === NOTATION_FOLLOWUP.algebra && f.followupOf === 'algebra-3', 'notation follow-up scheduled');
  assert.ok(asked.some((a) => a.nodeId === 'algebra-3' && a.selectionReason === 'algebra:alternative-form'));
  assert.equal(C(out, 'algebra-3'), 'inconsistent', 'interpretation evidence kept distinct, not silently dropped');
});

test('budget exhaustion is reported as such, with unresolved nodes (review blocker 3)', () => {
  const { out } = run(only('algebra', (i, n) => (n % 2 ? 'incorrect' : 'correct')));
  const s = out.strands.algebra;
  assert.equal(s.items, LIMITS.firstPassItemsPerStrand);
  assert.equal(s.stopReason, 'first-pass budget reached');
  assert.ok(s.reassessmentSuggested);
  assert.ok(s.inconsistent.length + s.unresolved.length > 0);
});

test('repeated identical item and outside assistance never demonstrate (review blocker 4)', () => {
  const dup = run(only('algebra', () => ({ result: 'correct', parameters: { fixed: 1 } })));
  // same family can still differ; with fixed parameters, each family counts once → two families → can demonstrate
  // so force a one-family registry for this check:
  const reg1 = { ...registry, 'algebra-3': [{ generatorId: 'g.algebra-3', families: ['only'] }] };
  let st = createPlacement({ nodes, registry: reg1 });
  for (let k = 1; k <= 3; k++) st = recordEvidence(st, { attemptId: 'd' + k, nodeId: 'algebra-3', generatorId: 'g.algebra-3', family: 'only', parameters: { a: 1 }, result: 'correct', modality: 'unaided', strand: 'algebra' });
  assert.equal(classifyNode(st.nodes['algebra-3'].evidence, reg1['algebra-3']), 'unverified');
  const aided = run(only('algebra', () => ({ result: 'correct', modality: 'other_assistance' })));
  assert.deepEqual(aided.out.strands.algebra.demonstrated, []);
  assert.ok(aided.out.nodes['algebra-3'].aidedCount >= 1 || Object.values(aided.out.nodes).some((n) => n.aidedCount > 0));
  void dup;
});

test('invalid items terminate and are excluded (review blocker 5)', () => {
  const { out } = run(only('algebra', () => 'invalid'));
  const s = out.strands.algebra;
  assert.ok(s.items <= LIMITS.firstPassItemsPerStrand);
  assert.deepEqual(s.notAcquired, []);
  assert.ok(Object.values(out.nodes).some((n) => n.itemUnavailable));
});

test('per-node cap holds on every path; foundation failure never blocks another strand', () => {
  const r = run((next, n) => (next.strand === 'algebra' ? (n % 2 ? 'incorrect' : 'correct') : 'incorrect'));
  for (const [id, n] of Object.entries(r.out.nodes)) assert.ok(n.evidenceCount <= LIMITS.itemsPerNode, id);
  const g = run((next) => (next.strand === 'algebra' ? 'incorrect' : 'correct'));
  assert.ok(g.out.strands.geometry.demonstrated.includes(`geometry-${L - 1}`));
});

test('replay: identical is idempotent, conflicting is rejected; deterministic; JSON-safe', () => {
  const f = (next) => (idx(next.nodeId) <= 3 ? 'correct' : 'incorrect');
  assert.deepEqual(run(f).asked, run(f).asked);
  const { state, next } = selectNext(createPlacement({ nodes, registry }));
  const ev = { attemptId: 'x1', nodeId: next.nodeId, generatorId: next.generatorId, family: next.family, parameters: { a: 1 }, result: 'correct', modality: 'paper', strand: next.strand };
  const once = recordEvidence(state, ev);
  assert.deepEqual(recordEvidence(once, ev), once);
  assert.throws(() => recordEvidence(once, { ...ev, result: 'incorrect' }), /conflicting/);
  assert.deepEqual(JSON.parse(JSON.stringify(once)), once);
});

test('no-generator nodes are not assessed and flagged', () => {
  const { out } = run(() => 'correct');
  assert.equal(C(out, 'gamma-0'), 'not_assessed'); assert.equal(out.nodes['gamma-0'].probeAvailable, false);
});

test('real map: every notation follow-up target exists', async () => {
  const fs = await import('node:fs');
  const rows = fs.readFileSync(new URL('../../../curriculum/skills.csv', import.meta.url), 'utf8').trim().split('\n').slice(1);
  const ids = new Set(rows.map((r) => r.split(',')[0]));
  for (const t of Object.values(NOTATION_FOLLOWUP)) assert.ok(ids.has(t), t);
  assert.ok(ids.size >= 120);
});
