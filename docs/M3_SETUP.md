# M3 engineering preview — setup and test gate

Do not merge or deploy until the dependency files have been supplied, reviewed and integrated tests pass. Do not authorize real assessment collection. This release has two deliberately separate data paths: local demo attempts (including typed answers) stay in browser storage, while the connection test sends a single fixed, production-shaped synthetic fixture. Server rejects any changed fixture and never writes Attempts. The M4 production endpoint/assessment release will need separate review. No schema or mastery policy change.

## Dependency and test gate

- Vendor MathLive 0.107.1 exactly, with license, relative font files and a provenance/hash manifest, per engine/vendor/README.md. No runtime CDN. Verify load and CSP in actual Chromium, keyboard and symbol insertion, including all 15 familiarization tasks. If asset acquisition fails, do not merge.
- Run node --test tests/m3/content/content.test.mjs tests/m3/engine/model.test.mjs and node tests/m3/engine/mock-endpoint.test.cjs apps-script/Code.gs.
- Reviewer integration: serve repository on localhost; use real Chromium, local storage, mock Apps Script CORS responses. Exercise all 15 warm-ups, each non-answer with work preserved, valid and incomplete input, pending review, silent assessment and post-save practice feedback, pause/resume/reload, double click and Enter repeat, second tab rejection, storage failure, export, and no sending of typed demo data. Assert IDs stable, active duration excludes hidden/paused time, queue survives reload and failed/mismatched acknowledgement; online event and startup drain with config. Verify existing M2 page still works and no unapproved external network requests. Record any unrun checks, not just passing unit tests.

## Owner actions AFTER independent review and merge

1. Open the existing private Sheet, Extensions > Apps Script. Open the reviewed raw Code.gs on main at https://raw.githubusercontent.com/lufernaal/math-practice/main/apps-script/Code.gs. Replace the entire existing Code.gs (Ctrl+A, paste, Ctrl+S). No initializer needed; M3_Test is created automatically on the first accepted synthetic write.
2. Deploy > Manage deployments > select existing web app > Edit (pencil) > Version: New version > Deploy. Keep Execute as Me / Anyone and the existing deployment URL. Do not make a new deployment, change the spreadsheet permissions or rotate the current key.
3. Open the Math Practice home page. In Connection test, enter the same URL and key locally (if not already present) and Remember in this tab. Never send the key or URL in chat.
4. Click Queue fixed test record, then Send / retry. Expect Synthetic queue synchronized. Then Verify last synthetic record; expect confirmed readback, repeat, conflict, denied read/write and invalid request. Both AIs inspect the private test tab for exactly one row with correct fields and the literal formula-like string, plus empty Attempts.
5. Test live automatic reconnect: while the page is loaded, disconnect the network, queue a fixed test record and click Send / retry. Confirm queue retained; restore connectivity WITHOUT reloading. Verify the online event sends automatically. If not, report failure and use manual retry; do not mark test passed. Reload when online with a queued record to test startup drain.

Key/URL remain local to the tab, and typed demo records are kept locally for inspection. Export contains local demo records as well as synthetic queue, not credentials; keep it private. Clearing browser storage can remove local demo work; export beforehand. Timing is best-effort with checkpoints and hidden/focus/paused handling, so abrupt crashes can lose up to the last checkpoint and no speed conclusions should be drawn. This is not placement assessment. No automatic mastery scheduling.

M3 remains open until browser integration, security review, actual upgraded endpoint and reconnect tests pass. Production assessment is separately gated at M4.
