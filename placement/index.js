// Placement planner (policy: placement/POLICY.md). Pure and deterministic: no DOM, storage,
// network, randomness or learner data. State is JSON-safe; every function returns a new state.
export const PLACEMENT_VERSION = 'placement-2';

// First-pass budgets. Proposed values; they end a first pass, they do not establish conclusions.
export const LIMITS = Object.freeze({ firstPassItemsPerStrand: 12, itemsPerNode: 4, invalidPerNode: 2 });

const PASS = new Set(['correct']);
const FAIL = new Set(['incorrect', 'dont_know_how', 'started_cant_finish']);
const INTERP = new Set(['dont_understand_question', 'dont_recognise_notation']);
const PENDING = new Set(['pending_review']);
const MATH = new Set([...PASS, ...FAIL, ...INTERP, ...PENDING]);
const INDEPENDENT_MODALITIES = new Set(['unaided', 'paper']);
export const CLASSIFICATIONS = ['demonstrated', 'inconsistent', 'not_acquired', 'not_understood', 'unverified', 'not_assessed'];

// Notation node probed when a strand's item gets an interpretation response (evidence only, not teaching).
export const NOTATION_FOLLOWUP = {
  algebra: 'NOT-VARIABLE', functions: 'NOT-FUNC', calculus: 'NOT-CALC', 'differential-equations': 'NOT-CALC',
  discrete: 'NOT-SET', reasoning: 'NOT-SET', statistics: 'NOT-SIGMA', 'advanced-hs': 'NOT-SIGMA',
  powers: 'NOT-FRAC-POW', rational: 'NOT-FRAC-POW', 'linear-algebra': 'NOT-VARIABLE', trigonometry: 'NOT-FUNC',
  geometry: 'NOT-ARITH-SYM', arithmetic: 'NOT-ARITH-SYM', integers: 'NOT-ARITH-SYM', number: 'NOT-INEQ',
};

const clone = (x) => JSON.parse(JSON.stringify(x));
const canon = (v) => (v && typeof v === 'object' ? (Array.isArray(v) ? v.map(canon)
  : Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])]))) : v);
export const fingerprint = (generatorId, family, parameters) => `${generatorId}|${family}|${JSON.stringify(canon(parameters ?? null))}`;

export function createPlacement({ nodes, registry }) {
  const state = { version: PLACEMENT_VERSION, registry: clone(registry), strands: {}, nodes: {}, attempts: {}, turn: 0,
    allNodes: nodes.map((n) => n.node_id), strandOf: {} };
  for (const n of [...nodes].sort((a, b) => a.strand.localeCompare(b.strand) || a.level - b.level)) {
    state.nodes[n.node_id] = { evidence: [], invalid: 0, followups: [] };
    state.strandOf[n.node_id] = n.strand;
    if (!registry[n.node_id] || !registry[n.node_id].length) continue;
    (state.strands[n.strand] ||= { ladder: [], items: 0, done: false, stopReason: null }).ladder.push(n.node_id);
  }
  return state;
}

// ---- evidence ---------------------------------------------------------------------------------
// Eligible = mathematical response, independent modality (no outside assistance), first occurrence of
// that exact item (fingerprint). Ineligible evidence is retained and reported, never classified.
function eligible(evidence) {
  const seen = new Set(); const out = [];
  for (const e of evidence) {
    if (!MATH.has(e.result) || !INDEPENDENT_MODALITIES.has(e.modality)) continue;
    if (seen.has(e.fingerprint)) continue;
    seen.add(e.fingerprint); out.push(e);
  }
  return out;
}
export function classifyNode(evidence, registryEntry) {
  const ev = eligible(evidence);
  if (!ev.length) return 'not_assessed';
  const n = (set) => ev.filter((e) => set.has(e.result)).length;
  const corr = n(PASS), fail = n(FAIL), interp = n(INTERP);
  const families = new Set((registryEntry || []).flatMap((g) => g.families));
  const corrFamilies = new Set(ev.filter((e) => PASS.has(e.result)).map((e) => e.family)).size;
  const formsOk = families.size > 1 ? corrFamilies >= 2 : true;
  if (corr >= 2 && fail === 0 && interp === 0 && formsOk) return 'demonstrated';
  if (corr >= 1 && fail + interp >= 1) return 'inconsistent';
  if (corr === 0 && interp >= 1 && interp + fail >= 2) return interp >= fail ? 'not_understood' : 'not_acquired';
  if (corr === 0 && fail >= 2) return 'not_acquired';
  return 'unverified'; // includes single items and anything awaiting review
}
// Search signal: classification when decisive, else the latest eligible non-pending, non-interpretation response.
function signal(state, id) {
  const c = classifyNode(state.nodes[id].evidence, state.registry[id]);
  if (c === 'demonstrated') return 'pass';
  if (c === 'not_acquired' || c === 'not_understood') return 'fail';
  if (c === 'inconsistent') return 'mixed';
  const ev = eligible(state.nodes[id].evidence).filter((e) => PASS.has(e.result) || FAIL.has(e.result));
  if (!ev.length) return 'unknown';
  return PASS.has(ev[ev.length - 1].result) ? 'pass' : 'fail';
}
const attemptsOn = (state, id) => state.nodes[id].evidence.length;
const unavailable = (state, id) => state.nodes[id].invalid >= LIMITS.invalidPerNode;
const canProbe = (state, id) => !unavailable(state, id) && attemptsOn(state, id) < LIMITS.itemsPerNode;
const awaitingReview = (state, id) => state.nodes[id].evidence.some((e) => PENDING.has(e.result))
  && !eligible(state.nodes[id].evidence).some((e) => PASS.has(e.result) || FAIL.has(e.result));

function pickGenerator(state, nodeId) {
  const gens = state.registry[nodeId];
  const used = new Set(state.nodes[nodeId].evidence.map((e) => e.family));
  for (const g of gens) { const f = g.families.find((x) => !used.has(x)); if (f) return { generatorId: g.generatorId, family: f }; }
  const k = attemptsOn(state, nodeId);
  const g = gens[k % gens.length];
  return { generatorId: g.generatorId, family: g.families[k % g.families.length] };
}

// ---- scheduling (per strand) ----------------------------------------------------------------
function strandStep(state, name) {
  const s = state.strands[name];
  if (s.done) return null;
  const L = s.ladder.length, id = (i) => s.ladder[i];
  const tested = (i) => attemptsOn(state, id(i)) > 0;
  const sig = (i) => signal(state, id(i));
  const cls = (i) => classifyNode(state.nodes[id(i)].evidence, state.registry[id(i)]);
  const open = (i) => ['unverified', 'inconsistent', 'not_assessed'].includes(cls(i))
    && !(cls(i) === 'inconsistent' && eligible(state.nodes[id(i)].evidence).length >= 3);

  if (s.items >= LIMITS.firstPassItemsPerStrand) return { stop: 'first-pass budget reached' };

  // 1. Interpretation follow-ups: notation probe, then an alternative form of the same item.
  for (let i = 0; i < L; i++) {
    for (const f of state.nodes[id(i)].followups) {
      if (f.status !== 'open') continue;
      f.status = 'closed';
      if (f.kind === 'notation') {
        const nid = f.target;
        if (state.registry[nid] && canProbe(state, nid)) return { nodeId: nid, purpose: 'interpretation-followup', followupOf: id(i) };
      } else if (canProbe(state, id(i))) return { index: i, purpose: 'alternative-form' };
    }
  }
  // 2. Survey: middle first, then the top of the strand (hidden strengths at the top are always looked for).
  const mid = Math.floor((L - 1) / 2);
  if (!tested(mid) && canProbe(state, id(mid))) return { index: mid, purpose: 'survey-middle' };
  if (!tested(L - 1) && canProbe(state, id(L - 1))) return { index: L - 1, purpose: 'survey-top' };
  // 3. Bisect every gap whose two nearest known signals differ (irregular profiles included).
  const known = [];
  for (let i = 0; i < L; i++) { const g = sig(i); if (g === 'pass' || g === 'fail') known.push([i, g]); }
  for (let k = 0; k + 1 < known.length; k++) {
    const [a, ga] = known[k], [b, gb] = known[k + 1];
    if (ga === gb || b - a < 2) continue;
    const cands = []; for (let i = a + 1; i < b; i++) if (!tested(i) && canProbe(state, id(i))) cands.push(i);
    if (cands.length) { const m = (a + b) / 2; cands.sort((x, y) => Math.abs(x - m) - Math.abs(y - m) || x - y); return { index: cands[0], purpose: 'search' }; }
  }
  // 4. Below the lowest known signal: if it is a fail, keep stepping down until a pass or the bottom;
  //    if it is a pass, one floor check for holes below it.
  if (known.length && known[0][0] >= 1) {
    const [lo, g] = known[0];
    const f = Math.floor((lo - 1) / 2);
    if ((g === 'fail' || lo >= 2) && !tested(f) && canProbe(state, id(f))) return { index: f, purpose: g === 'fail' ? 'search-down' : 'floor-check' };
  }
  // 5. One gap probe inside any run of equal signals with ≥ 2 untested nodes between them
  //    (strengths between two failures, holes between two successes). A surprise opens a new search.
  for (let k = 0; k + 1 < known.length; k++) {
    const [a, ga] = known[k], [b, gb] = known[k + 1];
    if (ga !== gb || b - a < 3) continue;
    const m = Math.floor((a + b) / 2);
    if (!tested(m) && canProbe(state, id(m))) return { index: m, purpose: ga === 'fail' ? 'gap-strength-check' : 'gap-hole-check' };
  }
  // 6. Confirm: every success and every node next to a change of signal must reach a classification.
  const boundary = new Set();
  for (let k = 0; k < known.length; k++) {
    const [i, g] = known[k], prev = known[k - 1], next = known[k + 1];
    if (g === 'pass') boundary.add(i);
    if ((prev && prev[1] !== g) || (next && next[1] !== g)) boundary.add(i);
  }
  for (let i = 0; i < L; i++) if (sig(i) === 'mixed') boundary.add(i);
  for (const i of [...boundary].sort((x, y) => y - x)) {
    if (open(i) && canProbe(state, id(i)) && !awaitingReview(state, id(i))) return { index: i, purpose: 'confirm', confidence: true };
  }
  // 7. Nodes with only interpretation evidence: another form (pending-review nodes wait for review).
  for (let i = L - 1; i >= 0; i--) {
    if (tested(i) && sig(i) === 'unknown' && !awaitingReview(state, id(i)) && open(i) && canProbe(state, id(i))) return { index: i, purpose: 'alternative-form' };
  }
  return { stop: 'no informative probe left' };
}

export function selectNext(state0) {
  const state = clone(state0);
  const names = Object.keys(state.strands);
  for (let k = 0; k < names.length; k++) {
    const name = names[(state.turn + k) % names.length];
    const step = strandStep(state, name);
    if (!step) continue;
    if (step.stop) { state.strands[name].done = true; state.strands[name].stopReason = step.stop; continue; }
    const nodeId = step.nodeId || state.strands[name].ladder[step.index];
    const { generatorId, family } = pickGenerator(state, nodeId);
    return { state, next: { kind: 'item', nodeId, generatorId, family, strand: name, followupOf: step.followupOf || null,
      selectionReason: `${name}:${step.purpose}`, confidenceRequested: !!step.confidence } };
  }
  return { state, next: { kind: 'complete', classifications: classifications(state) } };
}

// evidence: { attemptId, nodeId, generatorId, family, parameters, result, modality, confidence?, strand, followupOf? }
// `strand` is the strand whose budget the item was scheduled under (a notation follow-up counts for the strand that triggered it).
const EVIDENCE_KEYS = ['attemptId', 'nodeId', 'generatorId', 'family', 'parameters', 'result', 'modality', 'confidence', 'strand', 'followupOf'];
export function recordEvidence(state0, ev) {
  if (!ev || typeof ev.attemptId !== 'string' || !ev.attemptId) throw new Error('evidence needs attemptId');
  const state = clone(state0);
  const norm = Object.fromEntries(EVIDENCE_KEYS.map((k) => [k, ev[k] ?? null]));
  const prior = state.attempts[ev.attemptId];
  if (prior) { if (JSON.stringify(prior) === JSON.stringify(norm)) return state; throw new Error('conflicting evidence for attempt'); }
  if (!state.nodes[ev.nodeId]) throw new Error('unknown node');
  if (!state.strands[ev.strand]) throw new Error('unknown strand');
  state.attempts[ev.attemptId] = norm;
  const node = state.nodes[ev.nodeId];
  if (ev.result === 'invalid') node.invalid++;
  node.evidence.push({ attemptId: ev.attemptId, result: ev.result, family: norm.family, modality: norm.modality,
    confidence: norm.confidence, generatorId: norm.generatorId, followupOf: norm.followupOf,
    fingerprint: fingerprint(norm.generatorId, norm.family, norm.parameters) });
  if (INTERP.has(ev.result) && !ev.followupOf) {
    const target = NOTATION_FOLLOWUP[state.strandOf[ev.nodeId]];
    if (target && target !== ev.nodeId && state.nodes[target]) node.followups.push({ kind: 'notation', target, status: 'open' });
    node.followups.push({ kind: 'alternative', status: 'open' });
  }
  state.strands[ev.strand].items++; // every recorded item counts, so the first pass always terminates
  state.turn++;
  return state;
}

export function classifications(state) {
  const nodes = {};
  for (const id of state.allNodes) {
    const ev = state.nodes[id].evidence;
    nodes[id] = { classification: classifyNode(ev, state.registry[id]),
      evidenceCount: ev.length, eligibleCount: eligible(ev).length,
      aidedCount: ev.filter((e) => MATH.has(e.result) && !INDEPENDENT_MODALITIES.has(e.modality)).length,
      pendingReview: ev.filter((e) => PENDING.has(e.result)).length,
      invalidCount: state.nodes[id].invalid, itemUnavailable: unavailable(state, id),
      probeAvailable: !!(state.registry[id] && state.registry[id].length) };
  }
  const strands = {};
  for (const [name, s] of Object.entries(state.strands)) {
    const by = (c) => s.ladder.filter((id) => nodes[id].classification === c);
    const touched = s.ladder.filter((id) => nodes[id].evidenceCount > 0);
    strands[name] = { items: s.items, stopReason: s.stopReason,
      demonstrated: by('demonstrated'), notAcquired: by('not_acquired'), notUnderstood: by('not_understood'),
      inconsistent: by('inconsistent'),
      unresolved: touched.filter((id) => ['unverified', 'not_assessed'].includes(nodes[id].classification)),
      untested: s.ladder.filter((id) => nodes[id].evidenceCount === 0),
      reassessmentSuggested: s.stopReason === 'first-pass budget reached'
        || touched.some((id) => ['unverified', 'inconsistent'].includes(nodes[id].classification)) };
  }
  return { version: PLACEMENT_VERSION, nodes, strands };
}
