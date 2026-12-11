/** @OnlyCurrentDoc */
/**
 * MyDavaOnline — v11 Easy · 11 Dec 2026
 * Paste this in a Google Sheet: Extensions → Apps Script.
 * Needs one more file: + → HTML → name it  Page  → paste Page.html
 * Independent free helper tool, not a government service.
 */
var COLS = ['id','brandName','genericName','manufacturer','packSize','quantity','status','ptrPrice','ptcPrice'];

function doGet(e) {
  // Everyone sees the public page. The builder opens only with ?edit AND only for the owner's Google account.
  var wantsEdit = !!(e && e.parameter && e.parameter.edit !== undefined);
  var view = wantsEdit && isOwner_() ? '' : 'public';
  var boot = {
    __DATA__: readAll_(),
    __VIEW__: view,
    __IS_OWNER__: isOwner_(),
    __OWNER_KEY__: isOwner_() ? ownerKey_() : '',
    __APP_URL__: ScriptApp.getService().getUrl(),
  };
  var js = Object.keys(boot).map(function (k) {
    return 'window.' + k + '=' + JSON.stringify(boot[k]).replace(/</g, '\\u003c') + ';';
  }).join('');
  var html = HtmlService.createHtmlOutputFromFile('Page').getContent();
  var name = (boot.__DATA__.profile && boot.__DATA__.profile.storeName) || 'MyDavaOnline';
  return HtmlService.createHtmlOutput('<script>' + js + '</script>' + html)
    .setTitle(name)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** Called by the web page when the owner edits anything. */
function saveAll(profile, medicines) {
  if (!isOwner_()) throw new Error('Only the store owner can edit / केवल स्टोर मालिक एडिट कर सकते हैं');
  try { ensureReminder_(); } catch (err) { /* reminder needs one-time permission; saving still works */ }

  var ss = SpreadsheetApp.getActive();
  var photo = String((profile && profile.pharmacistPhotoUrl) || '');
  if (photo.length > 49000) throw new Error('Photo too large, please upload again / फोटो दोबारा अपलोड करें');
  var rest = JSON.parse(JSON.stringify(profile || {}));
  rest.pharmacistPhotoUrl = '';
  sheet_(ss, 'Store').getRange('A1:B2').setValues([
    ['Store details (saved by website, do not edit)', JSON.stringify(rest)],
    ['Pharmacist photo', photo]
  ]);
  var st = sheet_(ss, 'Stock');
  st.clearContents();
  var rows = [COLS].concat((medicines || []).map(function (m) {
    return COLS.map(function (c) { return m[c] === undefined ? '' : m[c]; });
  }));
  st.getRange(1, 1, rows.length, COLS.length).setValues(rows);
  return true;
}

function readAll_() {
  var ss = SpreadsheetApp.getActive();
  var out = { profile: null, medicines: [] };
  var store = ss.getSheetByName('Store');
  if (store) {
    try { out.profile = JSON.parse(store.getRange('B1').getValue()); } catch (err) {}
    var ph = String(store.getRange('B2').getValue() || '');
    if (out.profile && ph.indexOf('data:') === 0) out.profile.pharmacistPhotoUrl = ph;
  }
  var st = ss.getSheetByName('Stock');
  if (st && st.getLastRow() > 1) {
    out.medicines = st.getRange(2, 1, st.getLastRow() - 1, COLS.length).getValues().map(function (r) {
      var m = {};
      COLS.forEach(function (c, i) { m[c] = r[i]; });
      m.id = String(m.id); m.quantity = Number(m.quantity) || 0;
      m.ptrPrice = Number(m.ptrPrice) || 0; m.ptcPrice = Number(m.ptcPrice) || 0;
      return m;
    });
  }
  return out;
}

/** Private key that proves this store owns its short link. */
function ownerKey_() {
  var props = PropertiesService.getScriptProperties();
  var k = props.getProperty('OWNER_KEY');
  if (!k) { k = Utilities.getUuid(); props.setProperty('OWNER_KEY', k); }
  return k;
}

function isOwner_() {
  var me = Session.getActiveUser().getEmail();
  return !!me && me === Session.getEffectiveUser().getEmail();
}

/** Weekly Monday reminder email to the owner (set up automatically on first save). */
function ensureReminder_() {
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'weeklyReminder'; });
  if (!has) ScriptApp.newTrigger('weeklyReminder').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(10).create();
}
function weeklyReminder() {
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(),
    'Update your medicine stock this week / इस हफ्ते स्टॉक अपडेट करें',
    'Please update your weekly medicine stock:\n' + ScriptApp.getService().getUrl() + '\n(Open it signed in to this Google account and tap Edit your store.)\n\n— MyDavaOnline');
}

var REGISTRY_URL = 'https://script.google.com/macros/s/AKfycbxXhOvVV0aH_Q6tvjlafRamtlva46CBgAxprnEzeTvuz9QVeq-selkZyENRTII8V-ohSQ/exec';

/** Claims a short link like mydavaonline.github.io/pkmedical for this store. */
function claimShortLink(slug, name, city) {
  if (!isOwner_()) throw new Error('Only the store owner can do this');
  var q = {
    a: 'claim', s: String(slug || ''), u: ScriptApp.getService().getUrl(), k: ownerKey_(),
    n: String(name || ''), c: String(city || '')
  };
  var qs = Object.keys(q).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&');
  var res = UrlFetchApp.fetch(REGISTRY_URL + '?' + qs, { muteHttpExceptions: true, followRedirects: true });
  try { return JSON.parse(res.getContentText()); } catch (e) { return { ok: false, error: 'registry not reachable' }; }
}

function sheet_(ss, n) { return ss.getSheetByName(n) || ss.insertSheet(n); }
