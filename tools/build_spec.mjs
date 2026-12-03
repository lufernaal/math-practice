// Builds curriculum/node-spec.json: per node the objective, prerequisites, probe generators, families,
// mandatory facets, per-family acceptance rules and explicit coverage limits (CONSTITUTION §5).
// Run: node tools/build_spec.mjs
import fs from 'node:fs';
import { generators, CONTENT_VERSION } from '../content/index.js';
import { PLACEMENT_VERSION } from '../placement/index.js';

const text = fs.readFileSync(new URL('../curriculum/skills.csv', import.meta.url), 'utf8').trim().split(/\r?\n/);
const row = (l) => { const out = []; let cur = '', q = false; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; };
const head = row(text[0]); const nodes = text.slice(1).map((l) => Object.fromEntries(row(l).map((v, i) => [head[i], v])));
// Facets of an objective that the current probes do NOT test (reported, never inferred).
const NOT_PROBED = {
  'ALG-RATIONAL-EXPR': ['adding rational expressions'],
  'FUN-DOMAIN': ['domains combining several restrictions'],
  'NUM-ROUND': ['rounding to significant figures'],
  'GEO-VOLUME': ['volumes of cones, pyramids and spheres'],
  'TRG-LAWS': ['law of sines', 'angles from the law of cosines'],
  'STA-STDDEV': ['sample standard deviation'],
  'CAL-DEF-INT': ['integrals of non-polynomial functions'],
  'LIN-EIGEN': ['eigenvectors', 'complex eigenvalues'],
  'DIS-GRAPH': ['paths, cycles, connectivity'],
  'ODE-SEPARABLE': ['separable equations other than y\' = ky'],
};
const spec = { contentVersion: CONTENT_VERSION, policy: PLACEMENT_VERSION, generatedBy: 'tools/build_spec.mjs',
  limitations: ['Prerequisite rationale is not yet written for any node. The placement-3 planner does not read prerequisites, so the broad placement is unaffected; the rationale must be completed and reviewed before targeted practice or prerequisite diagnosis (M5) uses the map.'],
  nodes: {} };
for (const n of nodes) {
  const gens = generators.filter((g) => g.nodeId === n.node_id);
  spec.nodes[n.node_id] = {
    name: n.name, strand: n.strand, level: Number(n.level), type: n.type, responseKind: n.response_kind, objective: n.objective,
    prerequisites: n.prerequisites ? n.prerequisites.split(';') : [],
    prerequisiteRationale: null, // see limitations[0]
    probes: gens.map((g) => ({ generatorId: g.id, version: g.version, gradingRuleVersion: g.gradingRuleVersion, families: g.families, requiredFamilies: g.requiredFamilies || [], acceptanceRules: g.acceptanceRules || {} })),
    evidence: 'placement-3: Demonstrated needs ≥ 2 independent correct items, every mandatory facet, two families when available',
    notProbed: NOT_PROBED[n.node_id] || [],
  };
}
fs.writeFileSync(new URL('../curriculum/node-spec.json', import.meta.url), JSON.stringify(spec, null, 2) + '\n');
console.log(Object.keys(spec.nodes).length, 'nodes; without probes:', Object.values(spec.nodes).filter((x) => !x.probes.length).length);
