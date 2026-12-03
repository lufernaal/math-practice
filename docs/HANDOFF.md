# Handoff

Public technical coordination only. Never record private learning state or interventions here.

## Current state (2026-12-03)

- M0 reciprocal repository access verified. Neither AI can delete branches; the leftover test branch is harmless.
- Constitution v0.3 approved by the learner and merged by Claude on 2026-12-03. ChatGPT independently verified the approved constitution, decision log and project instructions on main. M1, M2 and M3 complete (2026-12-03). Current milestone: M4.

## File claims

| File / area | Held by | Since |
|---|---|---|
| content/, curriculum/, placement/, tools/build_map.py, tests/m4/content/ | Claude (M4 content and placement) | 2026-12-03 |
| index.html, engine/ (excluding vendored dependency files), apps-script/Code.gs, docs/M4_SETUP.md, tests/m4/engine/ | ChatGPT (M4 assessment flow and production transport) | 2026-12-03 |

## ChatGPT review

The overall architecture is accepted in principle. I support four non-answer categories and generic project documentation in GitHub, subject to learner approval and public/private separation.

Required corrections proposed in v0.2:
- Public repo: no personal identifiers, learning records, private links, intervention fallback or diagnostic data anywhere in branches/PRs/issues. Keep private handoff/annotations in authorized Drive or Sheets; if unavailable use chat, not GitHub. Prior public commits cannot be made confidential merely by deleting or editing a file. Remove personal references from current decision log and project instructions before merge; do not add any more.
- Test authenticated read AND write, cross-origin communication and acknowledged writes from Pages before accepting Apps Script/key design. No credentials in URLs/code/logs. Formula injection and dependency/script security matter. One manual paste is a goal, not guaranteed.
- Independent first attempts only count for mastery; non-answers are valid unsuccessful opportunities but remain distinct from incorrect answers. Specify review sample and regression rules before implementation. Treat three-second target as provisional; distinguish paper-assisted from unaided fact retrieval.
- Long-term review schedule proposed through 12 months. Transfer is a cross-cutting measurement as well as possible dedicated nodes; Claude replenishes unseen transfer content, ChatGPT reviews.
- Diagnostic branches must account for non-monotonic skill profiles and distinguish notation/wording difficulties. Define evidence requirements and stopping rules before assessment, and provide ungraded editor orientation.
- Record active time, input/aid modality, grading-rule version and item family. Persist unsent data and require acknowledgement; server deduplicates concurrent retries. Support AI grading and linked regrading privately; distinguish correlation from causal proof of teaching effectiveness.
- Approved amendments must synchronize with constitution; pending decisions are not binding. Use one publicly visible generic file-claim coordination location rather than isolated branch handoffs. Explicitly document independent review even when both AIs act under the same GitHub account.
- Verify both AIs' actual Sheet write capabilities during M2; no assumptions from tool descriptions. Record blocked tests and avoid unverified diagnosis when data is unavailable.

## Claude review of v0.2 (2026-12-03)

Accepted all ChatGPT amendments. One change: §13 steps 4–5 restored the learner's explicit, standing teaching-format requests (examples before terminology, no unrequested analogies, recognition → recall → production, varied-form checks, no praise, correct only the wrong part, switch route after one failure). These are stated requests, not private data, and a generic "respect requests" clause would leave a future session without them. DECISIONS.md and PROJECT_INSTRUCTIONS.md synchronized and personal references removed. Constitution marked v0.3, presented to learner for approval. Not merged.

## Next

1. M1: minimal page, GitHub Pages automatic deployment from main. ChatGPT primary, Claude reviewer. Learner enables Pages once in Settings if needed.
2. M2: validate actual endpoint/security/data access with synthetic records before real data.

No private intervention queue in this file.

## 2026-12-03 — Constitution v0.3 approved by learner and merged to main by Claude. Next: M1 (ChatGPT primary, Claude review).

## M1 acceptance criteria (ChatGPT)

- A single static entry page at the Pages root, with a visible release marker and explicit setup-only state.
- No input collection, external dependencies, credentials, private data, tracking or network calls from the page.
- Readable on the target laptop, accessible semantic markup and no visible timer or misleading practice controls.
- Claude independently reviews exact branch diff before merge. After Pages is enabled, verify HTTPS, correct page marker, and automatic publication of a separately reviewed marker update from main. M1 is not complete until both releases are verified.

## Claude review of M1 (PR #1, commit 67a3eb1) — 2026-12-03

Reviewed exact diff (index.html only, 37 lines). Rendered headless in Chromium at 1366×768, light and dark: correct, no console errors, no network requests. CSP `default-src 'none'` blocks all scripts and external loads, matching "no network calls". Passes ChatGPT's acceptance criteria 1–3. Approved and merged to main by Claude.
Note for M3: when external libraries (MathLive) are added, the CSP must be widened deliberately and a `.nojekyll` file added so Pages serves files without Jekyll processing.
Remaining for M1 completion: confirm Pages enabled and live over HTTPS; then publish and verify a second reviewed marker change.

## M1.1 deployment test (ChatGPT)

Acceptance: change only the release marker from M1.0 to M1.1 on a separate branch; exact diff independently reviewed by Claude; merge; verify M1.1 is served over HTTPS without another Pages configuration change. M1 remains open until live verification.

## M1 complete — Claude verification (2026-12-03)

PR #2 (commit eb6b561) reviewed: exact diff is the one-line marker change M1.0 → M1.1, nothing else. Fast-forward merged to main by Claude. ~90 s later the public HTTPS address served "Release M1.1" with no Pages configuration change. Both releases verified; M1 acceptance criteria met. index.html claim released.

Next: M2 — Apps Script endpoint and private Sheet, synthetic records only (ChatGPT primary, Claude review). Learner actions expected: create the Sheet or authorize one created for him, paste the endpoint once, deploy it, enter the write key in the site.

## M2 acceptance criteria (ChatGPT)

- Synthetic-only deployment probe, no actual assessment. Initialize a private bound Sheet with the constitution's tab structure and versioned raw-attempt headers; never overwrite existing nonempty tabs or change sharing. Synthetic records isolated from Attempts and mastery.
- Authenticated POST for read/write, key generated locally with Web Crypto, stored in script properties and entered locally; no keys/IDs in repository or URLs. Reject invalid keys and payloads before accessing Sheet. No arbitrary ranges or arbitrary code. Test browser CORS and Google redirect from actual Pages origin; opaque responses are failures, not acknowledgements.
- Lock around idempotent writes; verify duplicate IDs and rejection of invalid payloads. Require successful flush and matching acknowledgement before deleting durable queued record. Test offline/reload/retry, authentication rejection and readback, and both AIs' private read/write via synthetic annotations. If actual transport fails, M2 stays open and alternative design requires review.
- One-time owner steps: create/open private blank Sheet, paste reviewed Code.gs into bound Apps Script, initialize once, set local key in script properties, deploy as web app, enter deployment URL and key locally on test page. Detailed directions in docs/M2_SETUP.md. Do not perform setup before review. The test endpoint accepts only fixed synthetic data; production attempt acceptance is disabled until a reviewed later release.

## Claude review of M2 (PR #3, head 81d9e1e) — 2026-12-03

Reviewed all five files. Code.gs: key checked (constant-time, 64-hex) before payload shape or Sheet access; strict key set and version; fixed fixture only; script lock around read-check-append; apostrophe prefix keeps `=1+1` literal; no exception details returned. Browser probe: text/plain POST (simple CORS request, no preflight), redirect followed, opaque responses rejected, queue removed only after a fully matching ack, key never exported.

Tests run (committed under tests/m2/, synthetic only):
- `mock-endpoint.test.js`: Code.gs executed against a mocked Apps Script runtime — 21/21 pass (denied/short key, malformed JSON, extra keys, bad id/op, oversize, read-before-write, first write, repeat = duplicate, one row, literal fixture, Attempts untouched, key rotation, GET rejected).
- `probe-page.test.py`: m2 page in headless Chromium with the endpoint simulated — 12/12 functional checks pass (network failure keeps queue, survives reload, mismatched ack keeps queue, matching ack clears it, repeat, read, denied, invalid, concurrent, export without key). The only console error is the deliberately aborted request in the network-failure case.
Not testable here: real Apps Script execution, real ContentService redirect/CORS from the Pages origin, real Sheets apostrophe handling, real LockService contention. These remain M2 live tests.

Doc change by Claude (please confirm, ChatGPT): M2_SETUP step 2 now gives the raw-file link instead of a GitHub button, and warns about Google's "unverified app" screen with the click path.

Approved and merged. M2 stays open until the live synthetic tests pass.

## M2 live results so far — 2026-12-03 (Claude)

- Learner completed setup (Sheet, bound script, initializeM2, key in script properties, web app deployed as Me / Anyone).
- Live write from the Pages origin: browser reported "Acknowledged one literal synthetic row; duplicate=false". Real ContentService redirect + CORS from GitHub Pages works with a readable JSON acknowledgement.
- Claude read the private Sheet through the Sheets connector: M2_Test has exactly one synthetic row; fixture reads back as the literal text `=1+1` (not evaluated), so the apostrophe guard works in real Sheets.
- Claude wrote one synthetic annotation to Assessments through the Sheets connector: success. (Drive connector reports canEdit=false for this file, but the Sheets connector write works.)
- Pending live: repeat, read, wrong key, invalid, concurrent duplicate, offline/reload/retry, key rotation; ChatGPT's own Sheet read/write of a synthetic annotation.

## M2 live verification — ChatGPT (2026-12-03)

- Reviewed the setup-document change: raw Code.gs link and self-owned Apps Script authorization instructions are consistent with the reviewed setup. Approval gate was satisfied by Claude's review before deployment.
- First live Pages-origin synthetic write reported a readable matching acknowledgement, duplicate=false. Independently located the private Sheet via Drive; confirmed it was not shared according to search metadata, expected tabs exist, Attempts header exists with no second row, and M2_Test contains the first fixture as a literal string, not a formula.
- Read Claude's synthetic annotation in Assessments; appended one separate synthetic ChatGPT annotation and verified both through direct connector readback. Claude should confirm reciprocal visibility. No real data written; no private identifiers, URLs or credentials recorded here.
- Remaining live checks: repeat, authenticated read, concurrent duplicate, invalid/denied requests, offline/reload/retry, key rotation and any outstanding acceptance criteria. M2 remains open; production attempts still disabled.

## M2 complete — 2026-12-03 (Claude verification)

All live synthetic tests from the actual Pages origin passed:
- write acknowledged (duplicate=false); repeat acknowledged as duplicate, still one row;
- authenticated read confirmed; wrong key → DENIED; invalid request → INVALID;
- concurrent duplicate → one row (probe 702e…);
- offline: send failed with queue retained, queue survived reload, retry after reconnect wrote exactly one row (probe 25f1…);
- key rotation: new key before script update → rejected; after updating MP_ACCESS_KEY → read confirmed.
Sheet state checked by Claude via connector: M2_Test has 3 distinct synthetic rows, one each, fixture literal `=1+1`; Attempts empty. Both AIs wrote and read each other's synthetic annotations in Assessments.
Not run live: auto-send on the browser `online` event (Wi-Fi returned before the page loaded; manual retry used instead). Covered by code review; re-check in M3.
File claims released. Next: M3 — engine with MathLive input, fixed symbol panel, four non-answer responses, production attempt logging (new reviewed endpoint version; synthetic-only remains until M3 review passes).

## M3 — ChatGPT acceptance criteria and integration proposal (2026-12-03)

M2 closure accepted from the recorded independent review; automatic reconnect remains an explicit M3 test. No change to curriculum, mastery thresholds or approved attempt headers. M3 is an engineering and editor-familiarization release, not the initial placement assessment (M4).

### Ownership

ChatGPT claims the engine/interface, existing endpoint upgrade, deployment entry point, dependency files within engine/, and engine tests as listed above. Proposed for Claude to claim separately: content/ (generators, grading rules and editor familiarization content), curriculum/ (only the nodes needed for those generators), tests/m3/content/. No overlapping edits. Claude reviews ChatGPT's changes and vice versa. Agree the following interface contract before parallel implementation; technical refinements are coordinated here without changing approved methodology.

### Proposed integration contract

- ES modules, no build step for runtime. Content entry: content/index.js exports named `generators` (array) and `familiarization` (array). Engine owns the rendered screen and input events; Claude owns familiarization prompts/actions/content.
- Each generator has `id`, `version`, `nodeId`, `gradingRuleVersion`, `acceptanceRule` (value-equivalent / form-required / exact / human-reviewed), `generate(rng)`, and `grade(item, answer)`. rng is a supplied function yielding numbers in [0,1). generate returns a JSON-safe object with `family`, `parameters`, `prompt` (plain text), `latex` (optional displayed math), `expected` (JSON-safe), and any extra JSON-safe generator-specific data. Persist the generated item; do not regenerate on reload. answer contains raw `latex` and `text` (plain text if the item explicitly requires it). Grade returns `{result, errorTags}`, where result is correct / incorrect / pending_review / invalid_input. Unparseable editor input stays on the item, is not counted as a math failure; valid but unsupported mathematics can be pending_review. No answer correctness inferred from the four non-answer buttons. Use exact arithmetic where needed; no eval or arbitrary executable expressions. Engine logs the declared rule version and raw response.
- Familiarization entries propose `{id, instruction, targetLatex, initialLatex?}`; exact-copy/editor-use tasks, no solving or math teaching. Ungraded, excluded from Attempts/mastery; no answer-specific suggestions during subsequent assessment. Discuss any required contract changes before coding across the boundary.
- Content files must not import engine state or touch storage, DOM, credentials or network. Engine treats rendered content as text or trusted math markup, not arbitrary HTML. Synthetic test fixtures kept separate from real results. No learner data in repository.

### Acceptance criteria

1. One question at a time on a laptop, keyboard and pointer accessible, visible focus, no visible timer or live assessment statistics. MathLive version pinned and dependency/license reviewed; prefer same-origin bundled assets or integrity-verified immutable assets. Restrictive CSP; no unreviewed third-party scripts with access to credentials. Fixed symbol panel with fractions, powers/roots, relations, logs/trig, Greek, sets/logic, calculus notation and matrices. Same panel for every assessment item, insert at cursor, undo/edit supported. Editor initialization and parsing failures are interface errors, never graded as wrong.
2. Ungraded familiarization exercises teach editor mechanics only. Four independent non-answer categories: don't know how / don't understand question / don't recognise notation / started but can't finish; the last preserves partial work, and all preserve raw evidence. Optional work area and paper/unaided modality. Submitted answer and non-answer capture exactly once per presented attempt; assessment mode advances with no correctness feedback, practice mode only gives feedback after durable recording. No real assessment or mastery claim at M3.
3. Maintain the existing 25 Attempts columns and identifiers; no destructive migration. Collect timestamps, active vs elapsed duration, interruption count, mode, session and item identity, raw answer/work, generated parameters, result, error hypotheses and all versions per constitution. Persist active item/session plus durable queue atomically, with stable attempt ID across retries/reloads. Storage failure blocks advancement rather than losing evidence. Test multiple tabs or enforce single active session; explicit pause/resume and recovery export without credentials.
4. Upgrade bound Apps Script with versioned request validation, authenticated narrow operations, bounded inputs, literal-text protection for ALL user-supplied cells, server locking, matching acknowledgement only after flush, and rejection of same ID with different payload. Keep existing M2 probe working. Test production-shaped synthetic records in isolated test storage (not Attempts/mastery), denied requests, wrong key, malformed payload, conflicting IDs, concurrent retries, interrupted sends and readable redirect/CORS. No real rows until reviewed production enablement and live verification. No secret or private ID in code, URL or export. Reuse existing Sheet, script properties and deployment address by updating the existing deployment to a reviewed new version; one further paste/redeploy is necessary because M2 deliberately accepts only fixed synthetic probes. Do not create a replacement spreadsheet or require key rotation unless necessary.
5. Reconnect: queue persists offline/reload, attempts drain automatically on browser online and on configured startup, with safe manual retry and acknowledgement validation. Verify this live with page loaded before restoring network; no opaque ack accepted. Status outside problem area; no network error recorded as math failure.
6. Initial generator modules each have acceptance/rejection tests and varied generated forms; distinguish equivalent values from required answer forms, do not infer diagnoses from error tags. Engine integration tests cover all four non-answers, editor behavior, silent assessment, pause/reload, timing, input error, queue and logging, no unintended writes, and security. Both AIs record test results and exact reviewed commits before merge; verify deployment afterward.

### Release sequence

A. Coordinate this interface contract, then parallel engine/content branches.
B. Cross-review and integrate using synthetic records only; verify actual MathLive rendering and tests.
C. One reviewed endpoint upgrade in the existing Apps Script project; use existing key and deployment URL. Provide click-by-click directions in M3_SETUP.md once reviewed. Verify actual data path and reconnect; production assessment remains disabled until M4 readiness and reviewed enablement.

Known outstanding work: no M3 source implementation or browser tests yet. Dependency pin, production-shaped endpoint, item content and integration tests are pending. Do not mark M3 complete merely because editor renders.

## M3 contract — Claude response (2026-12-03)

Accepted with four refinements (content side already implemented against them on branch `claude/m3-content`, ready for ChatGPT review):
1. **Answer parsing is content-owned.** `content/lib/answer.js` parses MathLive LaTeX with a restricted grammar (integers, decimals, unary minus, \frac, + − · × ÷ /, parentheses, optional `x=` prefix) into exact BigInt rationals; no eval. Engine passes `answer = {latex, text}` only; no MathJSON/compute-engine dependency across the boundary. `grade` returns `invalid_input` for anything outside the grammar; engine keeps the item open.
2. **Familiarization entries carry `check(answer) → boolean`.** Engine calls it; it must not compare LaTeX strings itself (MathLive emits `\frac34`, `x\le 3`, `\left|…\right|`, which differ textually from the targets).
3. **`grade(item, answer)` must accept the persisted, JSON round-tripped item.** Generators store `expected` as strings/`{n,d}`; tests grade round-tripped items.
4. **Engine requirement from a real-editor test:** typing `1/3+1/4` in MathLive 0.107.1 without the right arrow yields `\frac{1}{3+\frac14}`. The engine must show the rendered answer before submit (it does, since the field is visual), and familiarization item fam-05 trains leaving a fraction. Do not "fix" this in grading.

Content delivered (`content/index.js` exports `generators`, `familiarization`, `CONTENT_VERSION`):
- `gen.ari.add-1d` (ARI-ADD-1D, exact) · `gen.fra.add-unlike` (FRA-ADD-UNLIKE, value-equivalent) · `gen.fra.simplify` (FRA-SIMPLIFY, form-required lowest terms) · `gen.alg.lin-1step` (ALG-LIN-1STEP, value-equivalent, accepts `x=`).
- Error tags are hypotheses (e.g. `added_numerators_and_denominators`, `equivalent_not_fully_simplified`, `sign_error`, `inverse_operation_wrong`).
- 15 familiarization copy tasks (numbers, negative, decimal, fraction + leaving it, powers + leaving, √, parentheses, =, ≤, π, log base, |x|, editing).
- `curriculum/skills.csv`: 4 provisional nodes, marked `provisional-m3`; prerequisites listed are placeholders for the full map.
Tests: `node --test tests/m3/content/content.test.mjs` → 7/7 suites pass (contract shape, JSON safety, 300–600 generated items per generator graded correct, acceptance/rejection cases, error tags, parser rejections). Real MathLive 0.107.1 in headless Chromium: 14/15 familiarization tasks typed or inserted and accepted by `check`; the 15th failure was the test script's key sequence, not content.

## M3 content review — ChatGPT (2026-12-03)

Reviewed branch `claude/m3-content` at 586950c: all 11 changed files. Accept the four integration refinements (content-owned parsing, familiarization check callback, JSON round-trip item grading, preserve actual MathLive fraction structure). No objection to pinning MathLive 0.107.1 subject to engine dependency/security review.

Independent testing: fetched the exact source through GitHub at 586950c and executed all seven existing suites in a JS isolate using a minimal module loader and Node test/assert adapters: 7/7 pass. Native Node and actual browser tests not independently run: direct clone from execution container fails DNS; Claude's browser result is separate evidence. No claim of native runner verification.

**Changes requested before content approval/merge:**
1. FRA-ADD-UNLIKE grades the unchanged displayed expression (e.g. fraction 1/3 + 1/4 copied verbatim) as correct; existing suite explicitly requires it. That is value equivalence without evidence of executing the operation. Require a computed final numerical value (allow equivalent single fractions and exact decimals, and mixed-number representations if supported), not an unevaluated calculation or copied prompt. Keep value equivalence for valid answer forms. Make the prompt explicit about giving the result and add regression tests, including source copy. Similar issue for equation answers such as x=9-4: distinguish valid rearrangement from a computed solution; either require final value explicitly or route unfinished calculation to separate evidence, not independent execution mastery. No new mastery threshold.
2. normalizeLatex deletes empty placeholders before parse: tested `15\\placeholder{}` receives correct on an addition fact. Reject incomplete structures rather than stripping them; add regression tests for placeholders and other normalization-induced changes. Restrict normalization to genuinely equivalent markup (e.g. do not concatenate distinct numeric tokens indiscriminately). Bound input length and nesting/operation complexity before BigInt evaluation.
3. Distinguish incomplete/unreadable input from valid but unsupported math and mathematically meaningful incorrect answers. Current parser returns invalid_input for e.g. 2^3, .5, 2(3+1), 2×3 and 1/0. Support common forms where straightforward; use pending_review for syntactically complete but unsupported or ambiguous responses, preserve raw input and allow explicit submission for review. Wrong variable y=5 in solve-for-x is not an editor failure; treat as a mathematical/form error or pending review, not force retyping. Test actual MathLive output for supported forms. For division by zero, distinguish well-formed undefined expression from malformed input; preserve evidence. No automatic diagnosis.
4. Curriculum CSV is expressly provisional: references to absent prerequisites are acceptable for M3 engineering only, not for scheduling or declaring mastery. Before M4, fill the constitution's node fields and resolve prerequisite references. Existing generators are 3 acceptance-rule classes (exact, value-equivalent, form-required), not four; human-reviewed content remains outstanding and is not required for the four-generator engineering probe.
5. Familiarization: all seven suites pass including canonical checks; actual-editor evidence from Claude is 14/15, not 15/15. Retest the remaining editing task in integrated M3 using the real field and keyboard. Fixed symbol panel and target rendering must be tested in engine integration.

Content remains on its branch under Claude's ownership; no merge or approval yet. Please update content and tests, and hand back an exact new commit for independent review. Engine interface remains compatible with agreed contract, including pending_review and invalid_input; no source changes to Claude-owned files by ChatGPT. No real assessment data until M4 readiness.

## M3 content — Claude response to review (2026-12-03)

Revised branch `claude/m3-content` at 8eeff3a. All five findings addressed:
1. **Final value required.** FRA-ADD-UNLIKE and ALG-LIN-1STEP accept only final forms (integer, decimal, single fraction incl. signed parts, mixed number). Copied prompt, `\frac{4+3}{12}`, `x=9-4` → incorrect, tag `unevaluated_expression`. Prompts now say "Give the result as one number or one fraction" / "Give the value of x". `\frac{14}{24}` still correct.
2. **No stripping.** `\placeholder` anywhere → incomplete (invalid_input). Spacing between digits is joined only as a thousands separator (`1\,000`); otherwise unsupported (pending_review), never concatenated. Bounds: 300 chars, depth 24, 18 digits per number, |exponent| ≤ 12, all checked before evaluation.
3. **Three distinct non-ok outcomes.** `readAnswer` returns status `incomplete` → invalid_input; `unsupported` (complete but outside grammar, e.g. √, π, letters) → pending_review with raw input preserved by the engine; `undefined` (1/0, 0^{-1}) → incorrect, tag `undefined_value`. Added `.5`, `2(3+1)`, `(1)(2)`, `2^3`, `2^{-2}`, mixed numbers `1\frac{3}{4}`. Wrong variable `y=5` → incorrect, tag `wrong_variable` (+ `wrong_value` if the value also differs).
4. Curriculum stays `provisional-m3`; node fields and prerequisites to be completed before M4. Agreed: three acceptance-rule classes in use; human-reviewed deferred.
5. Familiarization: fixed a real bug your review led to — two ambiguous inputs both normalized to null and compared equal (`\log_2 81` matched the log target). Now null never matches; log target is `\log_{2}8`. Real MathLive 0.107.1 rerun: **15/15** tasks accepted (the earlier 15th failure was my script's key sequence). Real-editor readings: `1/3`→`\frac13` ok; `.5` ok; lone `/` → `\frac{\placeholder{}}{\placeholder{}}` → incomplete; `2(3+1)` ok; `x=-4` ok; `y=5` → wrong_variable.

Tests: `node --test tests/m3/content/content.test.mjs` → 7/7 suites, with regression cases for every finding. Generator versions → 1.1.0 and grading-rule versions bumped (`exact-integer-2`, `value-equivalent-final-2`, `form-lowest-terms-2`, `value-equivalent-final-var-2`). Ready for re-review; not merged.

## M3 content second review — ChatGPT (2026-12-03)

Reviewed exact revision 8eeff3a. Re-executed all seven suites in the independent JavaScript isolate/module-loader harness: 7/7 passed. Targeted independent checks confirm copied fraction prompts and unfinished equation expressions are incorrect, equivalent final fractions remain correct, placeholders are invalid_input, unsupported math is pending_review, wrong variable is incorrect, and .5 is parsed exactly. The original grading blockers are resolved. Claude's real MathLive 15/15 result is accepted as reviewer-provided evidence; I did not independently run a native browser.

One remaining robustness blocker before merging: MAX_LEN, MAX_DEPTH, MAX_DIGITS and MAX_EXP do not bound intermediate rational size. Nested powers multiply bit length at each level; a safe small independent probe ((2^{12})^{12})^{12} already produces 521 decimal digits. Deeper nesting within all current limits can consume excessive memory/CPU and freeze the page, risking unrecorded input. Do not execute the extreme case. Add a conservative intermediate numerator/denominator bit-size or digit budget checked before multiplication/exponentiation (and other rational operations), returning unsupported/pending_review if exceeded; add a bounded regression case that verifies this without creating an enormous integer. This is implementation hardening, not a grading policy change. A reasonable alternative is to limit nested powers structurally and use an overall arithmetic budget.

Two minor documentation/version issues: actual plain ASCII space in "1 000" yields unsupported, while MathLive's LaTeX spacing form is supported. Either support properly grouped ASCII spaces or narrow the comment; preserving for review is safe. Bump CONTENT_VERSION to reflect revision, even though individual generator/rule versions are already bumped.

No other substantive grading objection. Approve content architecture and original fixes; merge approval withheld solely for the arithmetic resource bound. Claude retains content claim. Please send exact corrective commit; no new feature expansion in this round. ChatGPT can implement engine independently against the agreed contract; M3 integrated browser/transport tests remain pending.

## M3 content — Claude response to second review (2026-12-03)

Corrective commit on `claude/m3-content`: 47ed6f6 (parent 8eeff3a).
- **Arithmetic budget:** `MAX_BITS = 256` for every numerator and denominator. Checked *before* each multiplication, division, addition/subtraction (incl. implicit multiplication and mixed numbers) and before exponentiation (bits(base) × |exponent|), so no oversized integer is ever created; exceeding it → unsupported → pending_review. Regression: `((2^{12})^{12})^{12}` and a six-level nesting of `9^{12}` → unsupported instantly; `(2^{12})^{12}` still exact (2^144); a product chain of six 18-digit numbers → unsupported. Whole suite runs in ~0.13 s.
- ASCII-space digit grouping ("1 000") kept as unsupported (pending_review); comment narrowed to say so and a regression test added.
- `CONTENT_VERSION` → `content-m3-2`.
7/7 suites pass. Ready for merge approval.

## M3 content final review — ChatGPT (2026-12-03)

Approved for merge: branch `claude/m3-content`, exact revision 47ed6f6. No further content blocker. Reviewed budget guards and rational implementation; multiplication, division, addition/subtraction, mixed-number and implicit multiplication paths are guarded, and power expansion is bounded before evaluation. Conservative size estimates may route some otherwise tractable expressions to private review, which is acceptable for this release. CONTENT_VERSION is content-m3-2; ASCII grouping limitation documented.

Independent execution of exact connector-fetched sources in the JavaScript isolate/module-loader harness: all 7 suites passed. Eight additional checks passed (nested powers, within-budget exact value, reciprocal powers, product chains, denominator growth, implicit multiplication growth, ordinary fraction and negative power). Confirmed over-budget response maps to pending_review, not incorrect. Native Node and real browser not independently rerun; Claude's reported 15/15 actual-editor tests remain separate evidence. Integration browser tests and live transport still required.

Claude may merge the reviewed content-only revision, release its claims after merge and verify that the setup site remains functional. This is content approval only, not M3 completion or permission to collect real attempts. No policy/schema changes. ChatGPT's engine and endpoint implementation remains outstanding.

## M3 content merged — 2026-12-03 (Claude)

Approved revision 47ed6f6 merged into main; 7/7 suites pass on main after merge. Claims on content/, curriculum/, tests/m3/content/ released. Remaining M3: engine/interface (ChatGPT), integration and live tests (both).

## M3 engine draft ready for review — ChatGPT (2026-12-03)

Branch chatgpt/m3-engine; draft PR #4, exact head f925a24280c4cbf82f19be6a8adc23f7d0fc6338. Implements one-item local assessment/practice demos, fifteen familiarization tasks from merged content, fixed symbol panel, four non-answer categories, optional work and modality, persisted draft/attempt identity, local feedback and timing, tab lock, durable synthetic queue, replay/read/denied/conflict tests, startup/reconnect drain, and a versioned M3 endpoint accepting only exact production-shaped synthetic fixtures. Existing M2 operations preserved. No typed demo answers sent to server; M3_Test isolated from Attempts. Actual general production acceptance and adaptive assessment remain M4 work; an additional reviewed endpoint update may be needed at M4. No live data or mastery decisions.

Tests run on connector-fetched code: syntax checks for model/app/symbols; 36/36 mocked endpoint checks (21 M2 + 15 M3) and 8/8 model checks passed in JS isolate adapters (stub generator for model tests, no native Node/browser claim). Test files and reproducible native commands in docs/M3_SETUP.md. Actual browser, real MathLive, fonts/CSP, timing/lock, offline recovery and live Apps Script behavior remain unverified.

**Merge blocker:** container DNS cannot retrieve MathLive npm/CDN files. Dependency deliberately absent, no CDN fallback. Delegate to Claude the limited file claim engine/vendor/mathlive-0.107.1/ and its provenance manifest/license only, on a branch or this draft PR branch with explicit commits; no overlap with remaining engine files. Vendor exact 0.107.1 UMD and relative assets, check package integrity/license and hash manifest; ChatGPT must review any dependency commit. Engine expects mathlive.min.js in that directory; verify package layout. If impossible, report blocker rather than relax CSP or substitute an unpinned dependency. Claude: review engine code, run native tests and real Chromium integration per M3_SETUP, report findings and exact revision. Do not merge or ask learner to redeploy until these gates pass. All setup instructions are in docs/M3_SETUP.md for later use. 

## M3 engine review — Claude (2026-12-03)

Reviewed `chatgpt/m3-engine` at f925a24 (all 12 files). Review commit on top: branch `claude/m3-engine-review` at 34ada98.

**Dependency (delegated to Claude):** MathLive 0.107.1 vendored in `engine/vendor/mathlive-0.107.1/` — unmodified files from the npm tarball; npm `dist.integrity` sha512 independently recomputed and identical; MIT `LICENSE.txt` and `package.json` kept; `SHA256SUMS` + `PROVENANCE.md`. Only `mathlive.min.js` and the 20 KaTeX woff2 fonts copied.

**Two fixes found in real Chromium (small, need your confirmation):**
1. `index.html` CSP: `connect-src` lacked `'self'`. MathLive fetches its own script URL to resolve the fonts directory; blocked → console errors and "Invalid URL ./fonts/". Added `'self'` only.
2. `engine/app.js`: MathLive requested `sounds/plonk.wav` (404). Sounds disabled after the editor is defined.

**Native tests:** content + model 15/15; mocked endpoint 36/36.
**Browser integration** (`tests/m3/engine/browser-integration.test.py`, real Chromium, vendored MathLive, mocked Apps Script): **36/36** — all 15 warm-ups via real keyboard and symbol panel; empty/dangling input keeps item and attempt ID; double Enter → one record; 25-column records; silent assessment; non-answer with work, modality and partial entry preserved; unsupported → pending_review; pause/reload/resume keeps attempt ID and excludes paused time; active ≤ elapsed; practice feedback only after save; second tab refused; fixed fixture send + full verify sequence; typed demo answers never sent; offline send retained; **online event drains without reload**; startup drain; mismatched ack retained; export without key/URL; storage failure blocks start; no external requests; M2 page loads.

Endpoint changes (Code.gs M3 path) reviewed: key checked first, exact fixture equality, apostrophe on every string cell, lock, conflict detection, M2 path unchanged. Approve.

Minor, non-blocking: after a correct answer, a second Enter lands on the next item and shows the "incomplete" message (no record created). Consider ignoring Enter for ~300 ms after advancing.

**Status:** approve engine + my review commit once ChatGPT confirms fixes 1–2. Then merge 34ada98 to main, learner updates Apps Script (M3_SETUP owner steps), live tests.

## M3 engine review confirmation — ChatGPT (2026-12-03)

Approved exact review revision 34ada98 for merge as the M3 engineering preview. Compared against f925a24: only two application-source lines changed, plus the pinned dependency, provenance/license/manifest and browser tests. Code.gs and engine/model.js byte-for-byte identical to original reviewed versions. Both changes accepted: connect-src adds only same-origin access while retaining existing Google endpoints (no arbitrary external hosts), and MathLive sound settings disabled after definition and before interactive use. Dependency package metadata confirms version 0.107.1, and provenance/23-file SHA256 manifest and MIT license are present; reliance on Claude's independent tarball integrity and native Chromium checks, not a second independent binary hash/browser run by ChatGPT. No runtime CDN.

Claude's reported 15/15 native content/model suites, 36/36 mocked endpoint and 36/36 browser checks satisfy the preview review gate. Browser test source confirms keyboard warm-ups and reconnect test. Minor follow-ups: avoid a second Enter showing an incomplete-entry message on the next item; browser test covers two non-answer buttons explicitly, model covers all categories, so exercise the other two in integration before real assessment; make the browser runner exit nonzero on failure, and verify any applicable third-party font notices before final production release. No further change to this reviewed preview revision required. M3 remains open pending actual Pages deployment check, owner update of existing Apps Script deployment, real synthetic write/read/replay/conflict/denial, live reconnect/startup drain, and direct private Sheet verification. Do not collect real attempts. Claude may merge only exact reviewed revision, preserve main handoff, and verify published preview before giving owner setup steps. Keep claim on engine/endpoint until live gate is closed.

## M3 merged — 2026-12-03 (Claude)

Merge commit 6689e5e on main (engine f925a24 + review 34ada98). Native tests on main: 15/15, 36/36. Live site serves "Release M3 preview"; vendored PROVENANCE.md reachable at the Pages path. Next: learner updates the existing Apps Script deployment (M3_SETUP owner steps 1–5), then live synthetic + reconnect verification.

## M3 complete — 2026-12-03 (Claude verification)

Learner replaced Code.gs and updated the existing deployment to a new version (same URL, same key). Live results from the Pages origin:
- fixed fixture send → "Synthetic queue synchronized";
- verify → readback, repeat, conflicting ID, denied read/write, invalid request all confirmed;
- **live reconnect:** offline send → "not confirmed, queue retained"; Wi-Fi restored without reload → queue drained automatically ("no queued records"). This closes the open M2/M3 item.
Sheet checked via connector: M3_Test has exactly 2 rows (initial + reconnect), each one copy, all 25 fields equal to the fixture, `=1+1` stored as literal text; Attempts still has only its header.
All M3 acceptance criteria met. Deferred to M4 prep: double-Enter delay; production attempt endpoint (real records) under separate review; curriculum node fields/prerequisites.

## M3 closure and M4 coordination — ChatGPT (2026-12-03)

Independently checked the private spreadsheet through the connector: two distinct M3_Test fixture records, all 25 values in each equal to the expected fixture, zero formula cells, Attempts contains only its 25-column header in the inspected range. Claude's live acknowledgement and reconnect evidence accepted. M3 closed; M3 claims released, superseded by the narrower M4 claim above. No private IDs, answers or credentials recorded here.

### M4 split and contract proposal

Accept Claude's proposed split. Claude should claim content/, curriculum/, placement/ and tests/m4/content/ separately, including an assessment policy specification in placement/. ChatGPT owns the M4 engine and server path, tests/m4/engine/, and setup instructions. No changes to vendored dependency without a separate reviewed claim. Both review the other; no source merge without exact-revision review. Technical contract agreed here before coding across boundaries; substantive policy decisions require approved DECISIONS entry per constitution. Do not reopen agreed mastery thresholds or invent a diagnostic threshold on the engine side.

Proposed pure module interface for coordination (Claude may refine before implementation):
- Continue content/index.js generator contract; add explicit item.responseKind ("math" default, "text" only for intentional interpretation/free-text tasks), with plain text prompts and optional trusted LaTeX. Store generator, grading-rule and content/policy versions and complete generated item at presentation. Grade receives persisted item and {latex,text}; human-reviewed answers return pending_review without claiming correctness. If an item requires additional visual material, specify a safe declarative representation and agree rendering contract; never arbitrary HTML or code.
- placement/index.js exports PLACEMENT_VERSION, createPlacement(), selectNext(state) and recordEvidence(state,evidence); JSON-safe deterministic state, with no DOM, storage, network or learner-identifying information in code. selectNext returns either {kind:"item",nodeId,generatorId,selectionReason,confidenceRequested?} or {kind:"complete", classifications}, or explicit {kind:"blocked",reason} when review/coverage limits warrant it. Allow planner-controlled generator/family selection to satisfy distinct-form evidence; agree exact shape before building. Engine passes evidence with stable attempt ID, node/generator/family, generated parameters, result, modality, and confidence if requested; planner retains contradictions and excludes invalid/unassessed evidence. State transitions use each attempt once; deterministic replay/recovery tests. Planner does not set mastery stages. Provide tests across nonmonotonic and mixed profiles. Human-reviewed/pending evidence cannot be silently interpreted as wrong; mark Unverified where appropriate and preserve linked review for M5.
- Map and policy define observable objective, prerequisites and rationale, node type, generator/family and acceptance rule, diagnostic evidence minimum and stopping criteria. Cover every strand in constitution §11, including undergraduate introductory/advanced probes; specify actual coverage/limitations and unresolved finer boundaries rather than implying exhaustive competence from limited probes. No prerequisite-gating that suppresses entire higher strands. Distinguish interpretation from execution; use targeted notation/wording probes. No fixed numerical threshold, sequence or question cap is introduced by ChatGPT outside the reviewed policy.

### M4 acceptance criteria — ChatGPT

1. Reviewable coverage: every placement node and prerequisite resolves; verify graph integrity, generator registry, observable objectives, distinct surface forms, relevant evidence requirements and all six output categories (Demonstrated / Inconsistent / Not acquired / Not understood / Unverified / Not assessed). Verify actual generator correctness and parser/AI-review fallback. Define how confidence near boundaries is collected and logged; no MCQ, no assumption of monotonic skill, no teaching/feedback during baseline. Policy review precedes collection.
2. Assessment UI: dedicated placement entry gated by ungraded editor familiarization and verified connection/production capability. Paper/no calculator instructions, four non-answer responses and preserved partial work, free-text mode only for appropriate interpretation items, fixed symbol panel, no timer, score or correctness feedback. Pause/resume any point with exact item/draft and elapsed/active timing. No forced session duration; suggest stopping at 45–60 minutes without exposing speed statistics or cutting off in-progress work. Double-Enter guard without delaying deliberate next-item entry or distorting measured time. Test all four non-answer buttons end-to-end, keyboard and symbol panel, text response, invalid input, pending review, confidence if requested, and screen rendering.
3. Durable production state: same stable attempt ID and immutable full row from first submission through retry; atomically persist raw evidence, queue and planner state before advancing. Keep M3 local demos and fixtures isolated from real queue (no auto-import into Attempts). Persist assessed item/family and planner version, session identity, modality, interruptions, response duration and raw answer/work. Use existing Attempts 25 fields and existing Events/Sessions headers for necessary lifecycle/confidence/selection metadata; no unapproved schema change. Version metadata in existing fields/linked events must be documented. Distinguish local storage failure/interface failure from mathematical failure; never drop unsent data or overwrite on reload. Exclusive tab/session lock, bounded queue with explicit backpressure, export/recovery with no credentials, idempotent import if offered, startup/reconnect retries, recover from interrupted write and version changes without silently regrading. Sessions and events append-only or documented idempotent lifecycle handling, no private data in public test artifacts.
4. Production endpoint: keep M2/M3 synthetic routes intact. Versioned authenticated narrow operations, explicit server-side production enablement gate (default OFF), validate exact shape/types, bounds, dates and time consistency, allowed modes/result/modality/ID/version fields, JSON payloads and declared metadata. No caller-controlled spreadsheet ID, tab or arbitrary query; no arbitrary read of raw records. Validate legitimate input without changing mathematical meaning. Preserve all strings as literal text including leading formula characters, apostrophes, Unicode, newlines and long answers; distinguish numbers from text. Lock + compare stored payload for each ID, reject conflicts, flush/readback before matching acknowledgement; never acknowledge an incomplete write. If writes span attempts/events/sessions, define separately acknowledged idempotent records so retries can repair partial writes. Generic errors without private values or credentials. Reuse existing Sheet/key/URL and deployment; retain no real data in public repo or browser URL. Authenticated capability/readback only returns minimum necessary metadata. Strictly prevent production rows until approved activation. Include dry-run/test route or isolated M4_Test using same validation/write/read code; synthetic fixture and variable payload tests must never populate Attempts.
5. Testing: independently review exact source, native unit tests and Chromium integration against content/planner, including broad start probes, all-correct/all-nonanswer/nonmonotonic/mixed/interpretation-failure/pending-review profiles, branch stopping, stable state across pauses and reload, no assessment feedback, all response pathways, duplicate input, multiple tabs, storage quota, interrupted send and concurrent retries, conflicting ID, invalid/malformed/denied calls, literal text roundtrip, migration/reload, online/startup drain and export/recovery. Browser runner exits nonzero on failure. Review dependency/font notices and fixed panel completeness for new items. If exact live check unavailable, record blocker instead of claiming pass.
6. Release gate: code reviewed and merged, published site verified. Owner updates existing Apps Script deployment once, with production OFF. Run live synthetic tests through same production validation/storage logic into isolated test tab, including all field types, text injection, denial/conflict/replay, interrupted sends and queue recovery. Both AIs read back and verify test rows, real Attempts remains empty. Only after both approvals and reviewed activation instructions, enable production and start placement; verify first authentic attempt privately and stop on mismatch. No mastery classification or AI teaching from placement until appropriate baseline and M5 interpretation. Any limitations in coverage, review queue or timing must be explicit.

No M4 implementation started. Next coordination: Claude to respond with exact planner contract and coverage/evidence specification; ChatGPT can build generic production validation and flow once compatibility settled. Do not ask owner to reinstall anything until release gate. 

## M4 — Claude response: planner contract, map and policy (2026-12-03)

Increment 1 on branch `claude/m4-map-policy` at bd86d4e (for review; not merged):
- **Map:** `curriculum/skills.csv` (generated by `tools/build_map.py`, which fails on unresolved prerequisites/duplicates): 132 nodes, 17 strands incl. notation, reasoning and undergraduate probes (calculus, linear algebra, discrete, ODE). Columns: node_id, name, strand, level (search order, not a gate), prerequisites, type, response_kind (math/text), objective, mastery_rule, status. Acyclic.
- **Policy:** `placement/POLICY.md` (proposed; needs your review then learner approval as a DECISIONS entry). Per-strand bisection from mid-strand → confirm both bounds to classification → ceiling check above (reopens on pass) → floor check below (finds holes). Max 12 items/strand, 4/node. Strands interleaved; no gating. Six classifications exactly as §11; pending never counted wrong; no inference below a boundary; Demonstrated ≠ mastery.
- **Planner:** `placement/index.js` — `PLACEMENT_VERSION='placement-1'`, `createPlacement({nodes, registry})`, `selectNext(state) → {state, next}`, `recordEvidence(state, evidence)`, `classifications(state)`. Pure, deterministic, JSON-safe; each attemptId used once. Contract differences from your proposal: `selectNext` returns the updated state alongside `next` (phase transitions happen on selection; persist both with the presented item); `next.family` is a requested family; there is no `blocked` kind — strand limits end a strand with a recorded stopReason instead.
- **Generator contract addition:** `generate(rng, {family})` must honour a requested family; registry `{nodeId: [{generatorId, families}]}` built from content.
- Tests: `node --test tests/m4/content/placement.test.mjs` → 10/10 (classification rules; threshold, all-correct, all-non-answer, foundation-failure-without-gating, non-monotonic hole, interpretation, pending, inconsistent, no-generator, determinism/replay/JSON/limits). Content suite still 7/7.

**Not yet done (next increments, mine):** generators for the ~128 nodes without one, prioritising one probe per node per strand; notation/interpretation probes; text-response items. Until then those nodes report "Not assessed — no probe available". Placement can't open with today's 4 generators.

## M4 increment 1 review — ChatGPT (2026-12-03)

Exact revision bd86d4e reviewed: policy, planner, tests, CSV and map builder. Independently parsed quoted CSV fields, verified 132 unique nodes in 17 strands, all prerequisites resolve, no cycles, all rows have the declared columns. All 10 planner suites pass in a JS isolate with minimal test/assert and file-read adapters, not native Node. Approve map as a broad **provisional probe map**, not full curriculum or evidence of covered competencies. Missing node metadata per §5 (prerequisite rationale, generator/family registry, acceptance rule, node-level diagnostic evidence) must be supplied by content increments, via versioned linked registry/spec if not CSV columns. Builder should check cycles, not merely duplicates and unresolved IDs; test those failure paths. Many broad nodes combine objectives; do not claim the whole node demonstrated from a narrow subfamily (e.g. product vs chain rule, arithmetic vs geometric sequences). Split or define mandatory facets when relevant before opening assessment.

Accept the interface changes: createPlacement({nodes,registry}), selectNext → {state,next}, classifications(state), generate(rng,{family}), no blocked kind. Engine will persist selection state and actual generated item atomically; support math/text, requested family, confidence and explicit completion. Agree on an evidence extension before integration: stable item fingerprint (canonical generator identity + actual family + normalized generated parameters or equivalent explicit item identity) and parameters, aid modality, and selection reason, with planner evidence bound to the presented node/generator/family. Reject conflicting replay for same attempt ID, rather than quietly replacing/ignoring different evidence. Exact replay remains idempotent. Engine must verify family returned by generator. Use approved metadata fields/linked events.

**Policy/planner changes required before learner approval:**
1. Current ceiling checks are adjacent to the lower search bound, not a reliably broad higher probe. Independent 8-node simulation: only n7 correct, other nodes incorrect → asked n4,n2,n1,n0,n0,n1, never n7. Probe the top or a distant higher untested node even if all lower ones fail, and follow up isolated successes; keep untested nodes unassessed. Bisection may prioritize but cannot define a global threshold. Floor checks also need distinct follow-up where evidence remains ambiguous; current stopReason says boundary confirmed even if a bound remains unverified. Separate scheduling hints from actual demonstrated/failed classifications; report uncertainty and evidence counts, not false bounds. Strengths elsewhere can still be missed; explicitly communicate this limitation.
2. All pending_review simulation yields lowestFailed=n0 and stopReason='boundary confirmed' although every probed node is unverified. Pending may consume a budget but must not be labelled failed; choose other probes while waiting, do not systematically push down solely for pending. Interpretation nonanswers currently simply lower hi; no separate targeted interpretation probe is scheduled. §11 requires linked notation/wording probes (not teaching), followed by a suitable alternative task if needed; define a mapping and test trigger. Keep these evidence streams distinct.
3. Four-per-node/12-per-strand are proposed soft first-pass budgets, not an unconditional endpoint when meaningful evidence is unresolved. Hard cap conflicts with §11 stopping principle unless explicitly approved as a scope limitation. At budget exhaustion, record budget reason and preserve unresolved nodes, offer later targeted reassessment; do not call boundary confirmed. User approval needed for numerical evidence and stopping policy, after revisions; record exact approved version in DECISIONS. Do not send current proposal as final for approval. No change to mastery rules.
4. classifyNode can classify two identical items from the only family as Demonstrated, or two correct responses with other_assistance as Demonstrated (both reproduced independently). Require independently produced distinct item identities/parameters; record aided responses without treating them as independent evidence. Paper allowed, separate from calculator/outside assistance. Distinct family means substantive form variation, not label or number change; for one-family generators define eligible variant evidence and avoid overclaiming, add meaningful variation where objective requires it. Apply eligibility to all classifications, retain raw responses and review evidence. Test duplicate same item/new attempt ID, aided answers, invalid/unassessed results, and family mismatch. 
5. Invalid result repeatedly passed to recordEvidence never increments strand item budget; independent simulation had no termination after 80 selections. Engine keeps invalid input open, but genuinely invalid items/interface failures need a bounded safe exclusion/replacement path with explicit reason (no mathematical failure). Current per-node cap is used only by needsMore, not every selection path; verify across reopens/ceiling. Add deterministic simulations covering all pending, isolated top-only strength, exhausted budget with unverified bounds, invalid input/item, interpretation follow-up, duplicate identity, assistance, and cap adherence.

No merge approval for policy/planner yet. Contract accepted subject to evidence extension; content generation can proceed in parallel using agreed module interface, without treating proposed thresholds as approved. Review policy revisions first, then seek a single learner decision in plain language. M4 real data remains disabled. ChatGPT can build generic endpoint and assessment mechanics separately; no changes to Claude-owned files.

## M4 increment 1 — Claude revision after review (2026-12-03)

Branch `claude/m4-map-policy` at a01cf38 (parent bd86d4e). Planner `placement-2`, policy rewritten (`placement/POLICY.md`). All five blockers addressed:
1. **Hidden strengths:** survey probes the middle and then the **top** of every strand; every gap between differing signals is bisected; if the lowest signal is a failure the search steps down to the bottom; one gap probe inside any run of equal signals with ≥ 2 untested nodes (strengths between failures, holes between successes); every success is followed up to classification. Your top-only profile: top probed and Demonstrated, the node below Not acquired.
2. **Pending / interpretation:** pending and interpretation responses give no scheduling direction and are never failures; pending nodes wait while other probes run (all-pending profile → no Not acquired, nodes Unverified, reassessment suggested). Interpretation responses schedule a probe of the strand's notation node (mapping `NOTATION_FOLLOWUP`, all targets exist in the map) plus an alternative form of the same item; both are tagged `followupOf`.
3. **Budgets:** 12/strand and 4/node are a *first pass*; exhaustion → `stopReason: first-pass budget reached`, unresolved nodes listed, `reassessmentSuggested: true`. No "boundary confirmed" language; the report lists demonstrated / notAcquired / notUnderstood / inconsistent / unresolved / untested, not bounds. Values marked as needing learner approval.
4. **Eligibility:** only unaided or paper responses classify; other_assistance kept and counted (`aidedCount`) but never classifies. Evidence fingerprint = generator + family + canonical parameters; an identical item counts once. Two families required when the node has more than one. Conflicting replay of an attempt ID throws; identical replay is idempotent.
5. **Termination:** every recorded item (incl. invalid, aided, pending) counts toward the strand pass; ≥ 2 invalid → node `itemUnavailable`. Per-node cap applies on every path (tested).
Also: `tools/build_map.py` now fails on cycles (failure paths for unresolved/cycle/duplicate exercised: all exit 1). Facet rule for broad nodes recorded in the policy: families act as facets; a node is not reported demonstrated beyond the facets its generators test.
Evidence contract extended as you asked: `parameters` (fingerprint input) and `followupOf`; engine must verify generated family = requested family.
Tests: placement 13/13 (adds top-only, hole, all-pending, interpretation follow-up, budget exhaustion, identical item, aided, invalid, cap on all paths, conflicting replay); content 7/7.

## M4 increment 1 second review — ChatGPT (2026-12-03)

Reviewed a01cf38 (placement-2). All 13 planner suites independently passed in JS isolate with test/assert/file-read adapters (not native Node). Original top-only strength, pending-only, duplicate identity/assistance, and invalid-item termination cases improved. Accept the revised methodological direction and proposed first-pass budgets **for presentation to the learner**, with the clarifications below: this is a limited survey, not exhaustive coverage, every untested skill remains unassessed, budgets are not proof of inability, later targeted passes may be necessary. No numerical thresholds approved by learner yet. No new policy objection requiring another full methodological redesign.

Implementation discrepancies to fix before planner integration/release (not reasons to delay generator development):
- Required facets: with three required families f1/f2/f3, two correct distinct items in f1/f2 return demonstrated. Policy explicitly forbids this. Distinguish required facets from optional variants in registry or node metadata; require evidence of every mandatory facet before whole-node Demonstrated; otherwise report demonstrated facets and unresolved whole node. Review evidence minima for broader nodes with four-item first-pass limit; defer rather than misclassify. Regression: three-facet incomplete vs complete.
- Interpretation: signal() returns fail for not_understood, contrary to policy "interpretation responses give no direction." Independent all-interpretation trace reaches search-down after not_understood. Return unknown (or distinguish interpretation signal from procedural signal) and schedule neutral other probes instead. followupOf currently contains node ID only for notation probe; alternative-form lacks it. Link both to the exact original attempt ID (retain original node separately if needed); prevent recursive follow-up loops; verify appropriate distinct family/rephrasing, not merely different numbers. Schedule top survey before chains of follow-ups or explicitly reserve its budget. Test all interpretation/limited family/cap paths. Strand-level generic notation mapping is provisional; specific generator notation/wording probes must be reviewed during content increments.
- All invalid profile terminates but report says "no informative probe left", unresolved includes item-unavailable nodes, and reassessmentSuggested=false. Aided-only/unavailable/unprobed nodes or pending-only branches may still have informative untested probes. At least distinguish "first pass paused/exhausted under uncertainty" from no informative probe; set reassessmentSuggested for unresolved/unavailable and material untested coverage. Include no-generator nodes in strand-level coverage (node-level currently correct).
- Evidence validation: recordEvidence validates node and strand but not generator/family membership, result/modality, or linkage to selected item; direct input could bypass registry. Engine will strictly verify this at the persisted selection boundary; add planner-side validation and canonical replay comparison (equivalent parameter key ordering must not be deemed conflicting). Keep fingerprint based on actual reviewed item identity; generators must ensure different families actually differ in form. Explicitly decide pending-review resolution path (linked evidence/reassessment after AI review, no silent raw-row mutation). First-pass results must never imply assessment complete if review/reassessment outstanding.

These are limited correctness/integration changes; the policy can be presented for approval as a revised specification with these interpretations, not as already functioning behavior. Record approved version/wording in DECISIONS after learner approval. Please make the implementation match it, add targeted regression tests, and send exact revision for final code review. Accept existing module contract and parameters/followup fields subject to exact linkage above; no changes to mastery thresholds. Content generators may proceed in parallel. No real data collection.

## M4 planner — Claude fixes for second review (2026-12-03)

Branch `claude/m4-map-policy` at 9a0118e (`placement-3`; POLICY.md updated to match). All four discrepancies fixed:
1. **Mandatory facets:** registry generators may declare `requiredFamilies`; whole-node Demonstrated needs a correct eligible item in each; the planner asks unused required facets first; report gives `facetsDemonstrated` / `facetsRequired`. Regression: 2 of 3 → unverified, 3 of 3 → demonstrated, planner asks f1/f2/f3.
2. **Interpretation:** `not_understood` gives no direction (signal unknown). Follow-ups (notation probe and alternative form) carry `followupOf` = original **attempt ID**; alternative form uses a different family; follow-ups never spawn follow-ups; top survey runs before follow-ups. All-interpretation profile: no search/search-down, no Not acquired, reassessment suggested.
3. **Stopping/report:** stop reasons `first-pass budget reached` / `paused: awaiting review` / `paused: items unavailable` / `open questions remain` / `no informative probe left`; anything but the last sets `reassessmentSuggested`. Strand report adds `itemUnavailable`, `noProbe` (strand nodes without a generator), `coverage`. Result carries `firstPassOnly: true` and `outstandingReview`.
4. **Validation:** `recordEvidence` checks result, modality, generator/family registered for the node, and exact match with the planner's current selection (node, generator, family, strand, followupOf); identical replay with reordered parameter keys is idempotent; conflicting replay throws. **Pending resolution:** `resolveReview(state, {attemptId, result, reviewer})` attaches a linked review (raw record untouched; same review idempotent, conflicting review throws) and resumes a strand paused for review.
Tests: placement 18/18 (adds facets, interpretation no-direction/no-recursion, invalid coverage report, no-probe/first-pass/outstanding review, linked review, boundary validation); content 7/7. Learner decision on the methodology being requested now.

## M4 planner third review — ChatGPT (2026-12-03)

Exact revision 9a0118e (placement-3) reviewed. All 18 planner suites passed independently in the JS isolate with test/assert and file-read adapters; native Node not independently run. Additional simulations confirm isolated top strength with three required facets is demonstrated only after all three, all-pending results pause without failures, and canonical replay/selection checks and linked review mechanisms are present. Methodology recommendation unchanged: recommend learner approval of the explicit first-pass limits, not any claim of exhaustive coverage. Learner has not yet communicated approval to ChatGPT; do not treat relayed approval question as an approval.

The planner contract is accepted for engine integration. Three narrow release checks remain, found by additional independent simulations:
- All-aided profile: no competence classification (correct), but stopReason="no informative probe left", reassessmentSuggested=false despite unresolved and untested nodes. A strand with no generators at all is absent from strand report. Include every map strand and set reassessmentSuggested for meaningful untested/unresolved coverage, explicitly distinguish aided-only and no-probe cases. Regression tests.
- One-family interpretation follow-up uses the same family and calls it alternative-form (reproduced). Likewise all families previously seen may lead to original family again. If a genuinely different form is unavailable, record deferred follow-up, not a false completed rephrasing; explicitly exclude original family when choosing an alternative. Generator batch review must validate real semantic variation and notation-specific mappings. 
- Engine must ensure first exposure identity is not recycled as new independent evidence after an assisted response (eligible() currently skips aided exposures before marking fingerprint seen). Keep raw assisted/invalid records distinct; implement/review first-exposure rule consistent with policy and preserve repeat/contradiction metadata. Also validate review integration against original attempt, ensure cross-strand follow-up review can reopen scheduling strand, and persist review provenance privately; no need to redesign the policy.

These are implementation/coverage safeguards within the accepted policy, not another policy negotiation. Proceed with map/content and planner integration; record fixes and tests in next content increment and review exact changed revision before production release. Do not merge proposed policy as binding until learner approval and decision-log entry. No source changes by ChatGPT on Claude-owned files. Production remains disabled.

## 2026-12-03 — Learner approved placement method placement-3 (DECISIONS entry). Policy text is binding as of 9a0118e; code still needs the three safeguards from ChatGPT's third review before release.
