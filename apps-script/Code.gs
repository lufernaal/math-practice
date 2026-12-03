// M2 synthetic-only transport probe. Never enable real attempts in this version.
const MP_VERSION = 'm2-probe-1';
const MP_FIXTURE = '=1+1'; // deliberately formula-like; must remain literal
const MP_TABS = {
  Attempts: 'attempt_id,timestamp,session_id,mode,node_id,generator_id,generator_version,generated_parameters,displayed_item,expected_answer,submitted_answer,work_area,result,response_ms,hints_used,attempt_number,error_tags,engine_version,grading_rule_version,presented_at,submitted_at,active_ms,interruptions,response_modality,item_family',
  Events: 'event_id,timestamp,session_id,event_type,attempt_id,details',
  Sessions: 'session_id,mode,started_at,ended_at,status',
  Skills: 'node_id,name,domain,prerequisites,type,mastery_rule',
  Mastery: 'node_id,stage,eligible_attempts,accuracy',
  Reviews: 'node_id,due_at,interval_days,status',
  Interventions: 'intervention_id,timestamp,node_ids,method,targeted_difficulty,private_reference,followup_ids',
  Errors: 'node_id,error_tag,count',
  Dashboard: 'metric,value',
  System: 'setting,value',
  Assessments: 'annotation_id,timestamp,attempt_id,reviewer,result,reason',
  M2_Test: 'probe_id,received_at,fixture'
};

// Run manually in the editor of a script bound to a NEW private spreadsheet.
// Idempotent: refuses mismatched headers; never deletes a tab or writes real attempts.
function initializeM2() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Open Apps Script from the target spreadsheet.');
  const props = PropertiesService.getScriptProperties();
  const prior = props.getProperty('MP_SHEET_ID');
  if (prior && prior !== ss.getId()) throw new Error('Different spreadsheet already configured.');
  for (const [name, columns] of Object.entries(MP_TABS)) {
    const sh = ss.getSheetByName(name);
    const headers = columns.split(',');
    if (sh && sh.getLastRow() && (sh.getLastColumn() !== headers.length ||
      JSON.stringify(sh.getRange(1,1,1,headers.length).getValues()[0]) !== JSON.stringify(headers))) {
      throw new Error('Unexpected existing headers: ' + name);
    }
  }
  for (const [name, columns] of Object.entries(MP_TABS)) {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    const headers = columns.split(',');
    if (sh.getMaxColumns() < headers.length) sh.insertColumnsAfter(sh.getMaxColumns(), headers.length-sh.getMaxColumns());
    if (!sh.getLastRow()) {
      sh.getRange(1,1,1,headers.length).setValues([headers]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
  }
  SpreadsheetApp.flush();
  props.setProperty('MP_SHEET_ID', ss.getId());
}
function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
function equalKey_(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !/^[a-f0-9]{64}$/.test(a) || !/^[a-f0-9]{64}$/.test(b)) return false;
  let mismatch = 0;
  for (let i=0;i<64;i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}
function doGet() { return json_({ok:false, code:'POST_REQUIRED'}); }
function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents;
    if (typeof raw !== 'string' || raw.length > 2048) return json_({ok:false,code:'INVALID'});
    let req;
    try { req = JSON.parse(raw); } catch (_) { return json_({ok:false,code:'INVALID'}); }
    if (!req || typeof req !== 'object' || Array.isArray(req)) return json_({ok:false,code:'INVALID'});
    const props = PropertiesService.getScriptProperties();
    if (!equalKey_(req.key, props.getProperty('MP_ACCESS_KEY'))) return json_({ok:false,code:'DENIED'});
    if (Object.keys(req).sort().join(',') !== 'id,key,op,version' ||
        req.version !== MP_VERSION || !['write','read'].includes(req.op) ||
        typeof req.id !== 'string' || !/^probe-[a-f0-9]{32}$/.test(req.id)) {
      return json_({ok:false,code:'INVALID'});
    }
    const sid = props.getProperty('MP_SHEET_ID');
    if (!sid) return json_({ok:false,code:'NOT_CONFIGURED'});
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) return json_({ok:false,code:'BUSY'});
    try {
      const sh = SpreadsheetApp.openById(sid).getSheetByName('M2_Test');
      if (!sh || JSON.stringify(sh.getRange(1,1,1,3).getValues()[0]) !== JSON.stringify(MP_TABS.M2_Test.split(',')))
        return json_({ok:false,code:'SCHEMA_MISMATCH'});
      const countRows = () => sh.getLastRow() < 2 ? [] :
        sh.getRange(2,1,sh.getLastRow()-1,1).createTextFinder(req.id).matchEntireCell(true).matchCase(true).findAll();
      let rows = countRows();
      if (rows.length > 1) return json_({ok:false,code:'DUPLICATE_CONFLICT'});
      let duplicate = rows.length === 1;
      if (req.op === 'write' && !duplicate) {
        // Prefix the formula-like test value with an apostrophe, forcing literal text.
        sh.appendRow([req.id, new Date().toISOString(), "'" + MP_FIXTURE]);
        SpreadsheetApp.flush();
        rows = countRows();
      }
      if (rows.length !== 1) return json_({ok:false,code:'NOT_FOUND'});
      const cell = sh.getRange(rows[0].getRow(),3);
      if (cell.getFormula() || cell.getValue() !== MP_FIXTURE) return json_({ok:false,code:'FIXTURE_MISMATCH'});
      return json_({ok:true,version:MP_VERSION,id:req.id,op:req.op,count:1,duplicate:duplicate,literal:true});
    } finally { lock.releaseLock(); }
  } catch (_) {
    // Never expose exception details, credentials or spreadsheet IDs.
    return json_({ok:false,code:'SERVER_ERROR'});
  }
}
