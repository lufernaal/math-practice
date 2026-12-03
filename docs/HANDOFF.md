# Handoff

Public technical coordination only. Never record private learning state or interventions here.

## Current state (2026-12-03)

- M0 reciprocal repository access verified. Neither AI can delete branches; the leftover test branch is harmless.
- Constitution v0.3 approved by the learner and merged by Claude on 2026-12-03. ChatGPT independently verified the approved constitution, decision log and project instructions on main. M1 complete (2026-12-03). Next milestone: M2.

## File claims

| File / area | Held by | Since |
|---|---|---|
| (none) | — | — |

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
