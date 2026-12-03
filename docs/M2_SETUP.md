# M2 setup and verification (synthetic only)

Status: proposed for independent review. Do not authorize the endpoint until Claude reviews this exact change. This is a connectivity proof, not the production logger. Real attempts are rejected by design.

## Owner steps, after review and merge

1. Open a new private Google spreadsheet (sheets.new) and name it Math Practice Log. Keep General access Restricted. If a private project spreadsheet already exists, stop and verify it rather than creating a duplicate. In that Sheet choose Extensions > Apps Script.
2. Replace the default Code.gs with the reviewed apps-script/Code.gs from main (open https://raw.githubusercontent.com/lufernaal/math-practice/main/apps-script/Code.gs, Ctrl+A, Ctrl+C, then paste). Save. Select initializeM2 in the function dropdown and Run. Authorize the Google Sheets access requested for the bound script. Google will warn "Google hasn't verified this app": this is expected for a private script you own. Click Advanced → Go to (project name) (unsafe) → Allow. The initializer creates tabs and refuses incompatible existing headers; it does not delete the default blank tab.
3. Open the published /math-practice/m2/ test page. Click Generate key and Show / hide key. In the Apps Script editor open Project Settings > Script properties > Add script property. Name: MP_ACCESS_KEY. Value: paste the 64-character generated key. Save. Keep it private; do not post it to chat, GitHub or a URL. Hide the key again. The key can be rotated in script properties if needed.
4. In Apps Script choose Deploy > New deployment > Web app. Execute as Me; Who has access: Anyone (not merely anyone with a Google account). This makes the endpoint address public, not the Sheet. The reviewed code rejects requests without the private key before accessing the spreadsheet. If this option is unavailable, stop; don't relax Sheet permissions. Authorize if asked. Copy the /exec URL, paste it into the local test page, then Remember in this tab. Do not share the key. No real learner data is collected by this endpoint.
5. Click Queue new synthetic record, then Send / retry queued record. Report only the displayed status, not the key. The test page offers authenticated read, repeat, concurrent duplicate, wrong-key and invalid-request probes. The AIs verify the private test rows and annotation access through their connectors.

## Required tests

- Live HTTPS Pages origin: readable JSON response through Apps Script ContentService redirect (script.googleusercontent.com). No opaque/no-cors workaround. Confirm authorized write and readback.
- Repeat and concurrent duplicate: one row per probe ID; exactly one literal formula-like string, not a formula. Wrong key and invalid payload rejected. GET rejected. No real Attempts rows.
- Offline: queue a record, go offline, send (failure), reload, confirm queue retained, reconnect and retry; only remove after matching ack. Reload with same tab config, verify saved state; export contains no key. Simulated loss of ack is retry-safe because duplicate receives matching ack.
- Verify private Sheet headers and synthetic rows. Both AIs write/read a synthetic annotation in Assessments and confirm each other's result. No raw attempts edited by AIs.
- Test denied read and denied write (browser button covers read; use reviewer test harness for write), malformed JSON, invalid id and unexpected extra keys; verify no rows added. Rotate key and verify old key denied and new key works.
- Browser local storage and CORS limitations must be recorded. If any actual required test fails, M2 remains open. The API version is synthetic-only and cannot be used for real sessions until separately reviewed and tested.

The proposed headers are an initial technical mapping of constitution §12, not final mastery calculations. Derived tabs are placeholders until their respective milestones. The test endpoint deliberately restricts read/write to a fixed synthetic fixture. Real attempt validation, full review-state API and production queue/import are deferred until the synthetic transport is proven. Session-storage key is for the probe only, not a decision on long-term key storage.

References: https://developers.google.com/apps-script/guides/web ; https://developers.google.com/apps-script/guides/content ; https://developers.google.com/apps-script/reference/lock/lock ; https://developers.google.com/apps-script/reference/spreadsheet/range .
