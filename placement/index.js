// Placement planner (policy: placement/POLICY.md). Pure and deterministic: no DOM, storage,
// network, randomness or learner data. State is JSON-safe; every function returns a new state.
export const PLACEMENT_VERSION = 'placement-1';

export const LIMITS = Object.freeze({ maxItemsPerStrand: 12, maxItemsPerNode: 4 });
const PASS = new Set(['correct']);
const FAIL = new Set(['incorrect', 'dont_know_how', 'started_cant_finish']);
const INTERP = new Set(['dont_understand_question', 'dont_recognise_notation']);
const PENDING = new Set(['pending_review']);
const VALID = new Set([...PASS, ...FAIL, ...INTERP, ...PENDING]);
export const CLASSIFICATIONS = ['demonstrated', 'inconsistent', 'not_acquired', 'not_understood', 'unverified', 'not_assessed'];

const clone = (x) => JSON.parse(JSON.stringify(x));

// nodes: [{node_id, strand, level}] from curriculum/skills.csv
// registry: { nodeId: [{ generatorId, families: [string] }] } — only nodes with a generator are probed.
export function createPlacement({ nodes, registry }) {
  const strands = {};
  for (const n of [...nodes].sort((a, b) => a.strand.localeCompare(b.strand) || a.level - b.level)) {
    if (!registry[n.node_id] || !registry[n.node_id].length) continue;
    (strands[n.strand] ||= { ladder: [], phase: 'search', items: 0, checked: [] }).ladder.push(n.node_id);
  }
  const state = { version: PLACEMENT_VERSION, registry: clone(registry), strands: {}, nodes: {}, seen: [], turn: 0,
    allNodes: nodes.map((n) => n.node_id) };
  for (const [name, s] of Object.entries(strands)) state.strands[name] = { ...s, lo: -1, hi: s.ladder.length };
  for (const id of state.allNodes) state.nodes[id] = { evidence: [] };
  return state;
}

// ---- evidence → classification -------------------------------------------------------------
export function classifyNode(evidence, registryEntry) {
  const ev = evidence.filter((e) => VALID.has(e.result));
  if (!ev.length) return 'not_assessed';
  const c = (set) => ev.filter((e) => set.has(e.result)).length;
  const corr = c(PASS), fail = c(FAIL), interp = c(INTERP), pend = c(PENDING);
  const familiesAvailable = new Set((registryEntry || []).flatMap((g) => g.families)).size;
  const corrFamilies = new Set(ev.filter((e) => PASS.has(e.result)).map((e) => e.family)).size;
  const formsOk = familiesAvailable > 1 ? corrFamilies >= 2 : true; // distinct items always differ in parameters
  if (corr >= 2 && fail === 0 && interp === 0 && formsOk) return 'demonstrated';
  if (corr >= 1 && fail + interp >= 1) return 'inconsistent';
  if (corr === 0 && interp >= 1 && interp + fail >= 2) return interp >= fail ? 'not_understood' : 'not_acquired';
  if (corr === 0 && fail >= 2) return 'not_acquired';
  void pend;
  return 'unverified';
}

// Direction signal for the search, from the most recent valid evidence: 'pass' | 'fail' | 'unknown'
function signal(node) {
  const ev = node.evidence.filter((e) => VALID.has(e.result));
  if (!ev.length) return 'unknown';
  const last = ev[ev.length - 1].result;
  return PASS.has(last) ? 'pass' : FAIL.has(last) || INTERP.has(last) ? 'fail' : 'unknown';
}
const usedFamilies = (node) => new Set(node.evidence.map((e) => e.family));
function pickGenerator(state, nodeId) {
  const gens = state.registry[nodeId];
  const used = usedFamilies(state.nodes[nodeId]);
  for (const g of gens) { const f = g.families.find((x) => !used.has(x)); if (f) return { generatorId: g.generatorId, family: f }; }
  const n = state.nodes[nodeId].evidence.length; // all families used: rotate deterministically
  const g = gens[n % gens.length];
  return { generatorId: g.generatorId, family: g.families[n % g.families.length] };
}

// ---- next step --------------------------------------------------------------------------------
function strandNext(state, name) {
  const s = state.strands[name];
  if (s.phase === 'done') return null;
  if (s.items >= LIMITS.maxItemsPerStrand) return { done: 'item limit reached' };
  const node = (i) => state.nodes[s.ladder[i]];
  const cls = (i) => classifyNode(node(i).evidence, state.registry[s.ladder[i]]);
  const needsMore = (i) => node(i).evidence.length < LIMITS.maxItemsPerNode && ['unverified', 'inconsistent'].includes(cls(i))
    && !(cls(i) === 'inconsistent' && node(i).evidence.length >= 3);
  if (s.phase === 'search') {
    if (s.hi - s.lo > 1) return { index: Math.floor((s.lo + s.hi + 1) / 2), purpose: 'search' };
    s.phase = 'confirm';
  }
  if (s.phase === 'confirm') {
    for (const i of [s.lo, s.hi]) if (i >= 0 && i < s.ladder.length && needsMore(i)) return { index: i, purpose: 'confirm', confidence: true };
    s.phase = 'ceiling';
  }
  if (s.phase === 'ceiling') {
    const i = s.hi + 1;
    if (i < s.ladder.length && !s.checked.includes(i)) return { index: i, purpose: 'ceiling-check' };
    s.phase = 'floor';
  }
  if (s.phase === 'floor') {
    // One probe well below the boundary (midpoint of the passed range) to detect holes; if it fails,
    // gather enough evidence to classify it. Holes elsewhere remain unprobed and are reported as such.
    if (s.floor === undefined) s.floor = s.lo >= 2 ? Math.floor(s.lo / 2) : null;
    const f = s.floor;
    if (f !== null) {
      const n = node(f);
      if (!n.evidence.length) return { index: f, purpose: 'floor-check' };
      if (signal(n) !== 'pass' && needsMore(f)) return { index: f, purpose: 'floor-check', confidence: true };
    }
    return { done: 'boundary confirmed' };
  }
  return null;
}

export function selectNext(state0) {
  const state = clone(state0);
  const names = Object.keys(state.strands);
  for (let k = 0; k < names.length; k++) {
    const name = names[(state.turn + k) % names.length];
    const step = strandNext(state, name);
    if (!step) continue;
    if (step.done) { state.strands[name].phase = 'done'; state.strands[name].stopReason = step.done; continue; }
    const nodeId = state.strands[name].ladder[step.index];
    const { generatorId, family } = pickGenerator(state, nodeId);
    return { state, next: { kind: 'item', nodeId, generatorId, family, strand: name,
      selectionReason: `${name}:${step.purpose}`, confidenceRequested: !!step.confidence } };
  }
  return { state, next: { kind: 'complete', classifications: classifications(state) } };
}

// evidence: { attemptId, nodeId, generatorId, family, result, modality, confidence?, strand }
export function recordEvidence(state0, ev) {
  const state = clone(state0);
  if (!ev || typeof ev.attemptId !== 'string') throw new Error('evidence needs attemptId');
  if (state.seen.includes(ev.attemptId)) return state; // each attempt used once (idempotent replay)
  if (!state.nodes[ev.nodeId]) throw new Error('unknown node');
  state.seen.push(ev.attemptId);
  state.nodes[ev.nodeId].evidence.push({ attemptId: ev.attemptId, result: ev.result, family: ev.family ?? null,
    modality: ev.modality ?? null, confidence: ev.confidence ?? null, generatorId: ev.generatorId ?? null });
  const s = state.strands[ev.strand];
  if (s && VALID.has(ev.result)) {
    s.items++;
    const i = s.ladder.indexOf(ev.nodeId);
    const sig = signal(state.nodes[ev.nodeId]);
    if (s.phase === 'ceiling' && i === s.hi + 1) {
      s.checked.push(i);
      if (sig === 'pass') { s.lo = i; s.hi = s.ladder.length; s.phase = 'search'; } // non-monotonic: reopen above
    } else if (s.phase === 'search' && i > s.lo && i < s.hi) {
      if (sig === 'pass') s.lo = i; else if (sig === 'fail') s.hi = i; else s.hi = i; // unknown: conservative
    } else if (s.phase === 'confirm') {
      const c = classifyNode(state.nodes[ev.nodeId].evidence, state.registry[ev.nodeId]);
      // A confirmed contradiction moves the boundary and resumes search between the remaining bounds.
      if (i === s.lo && ['not_acquired', 'not_understood'].includes(c)) { s.hi = i; s.lo = -1; s.phase = 'search'; }
      else if (i === s.hi && c === 'demonstrated') { s.lo = i; s.hi = s.ladder.length; s.phase = 'search'; }
    }
  }
  state.turn++;
  return state;
}

export function classifications(state) {
  const out = {};
  for (const id of state.allNodes) {
    const probe = !!(state.registry[id] && state.registry[id].length);
    out[id] = { classification: classifyNode(state.nodes[id].evidence, state.registry[id]),
      evidenceCount: state.nodes[id].evidence.length, probeAvailable: probe };
  }
  const strands = {};
  for (const [name, s] of Object.entries(state.strands)) {
    strands[name] = { highestPassed: s.lo >= 0 ? s.ladder[s.lo] : null, lowestFailed: s.hi < s.ladder.length ? s.ladder[s.hi] : null,
      items: s.items, stopReason: s.stopReason || null };
  }
  return { nodes: out, strands };
}
