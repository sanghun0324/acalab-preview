/**
 * ACA Lab 멤버 프로필 제출 받기 (구글 시트에 붙여 쓰는 Apps Script)
 *
 * 처음 한 번:
 *  1. 새 구글 시트 > 확장 프로그램 > Apps Script 에 이 파일 내용을 붙여넣고 저장
 *  2. 시트를 새로고침 > 위쪽 메뉴 "홈페이지" > "처음 설정" (연구실 코드를 정한다)
 *  3. Apps Script > 배포 > 새 배포 > 웹 앱 (실행: 나 / 액세스: 모든 사용자)
 *  4. 나온 주소(https://script.google.com/macros/s/.../exec)를 data/member-edit.json 의 endpoint 에 넣는다
 *
 * 그 뒤: "제출" 시트에서 내용을 보고 "승인"에 체크하면 홈페이지에 자동 반영된다.
 */
const SHEET = '제출';
const LINKS = ['homepage', 'github', 'linkedin', 'scholar', 'email'];
const HEAD = ['승인', '제출 시각', '이름', '연구 분야 (* = 목록에 표시)', '소개', '학력 (한 줄에 하나, 내용 | 기간)'].concat(LINKS, ['id']);

function onOpen() {
  SpreadsheetApp.getUi().createMenu('홈페이지').addItem('처음 설정', 'setup').addItem('연구실 코드 바꾸기', 'changeCode').addToUi();
}

function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty('BOOK', book.getId());
  let sheet = book.getSheetByName(SHEET);
  if (!sheet) {
    sheet = book.insertSheet(SHEET, 0);
    sheet.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(5, 360).setColumnWidth(6, 360);
  }
  changeCode();
}

function changeCode() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('연구실 코드', '멤버들이 제출할 때 입력할 코드를 정해 주세요 (6자 이상).', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const code = r.getResponseText().trim();
  if (code.length < 6) { ui.alert('6자 이상으로 정해 주세요. 메뉴에서 다시 할 수 있습니다.'); return; }
  PropertiesService.getScriptProperties().setProperty('CODE', code);
  ui.alert('저장했습니다.');
}

// 편집 페이지에서 제출
function doPost(e) {
  const props = PropertiesService.getScriptProperties();
  const code = props.getProperty('CODE');
  const bookId = props.getProperty('BOOK');
  if (!code || !bookId) return reply({ ok: false, error: 'setup' });

  // 코드를 계속 틀리면 10분 동안 막는다
  const cache = CacheService.getScriptCache();
  const misses = Number(cache.get('misses') || 0);
  if (misses >= 30) return reply({ ok: false, error: 'busy' });

  let data;
  try { data = JSON.parse(e.postData.contents); } catch (err) { return reply({ ok: false, error: 'format' }); }
  if (!data || String(data.code || '') !== code) {
    cache.put('misses', String(misses + 1), 600);
    return reply({ ok: false, error: 'code' });
  }
  const id = String(data.id || '');
  if (!/^[a-z0-9-]{1,60}$/.test(id) || !data.profile) return reply({ ok: false, error: 'format' });

  const p = data.profile;
  const education = (Array.isArray(p.education) ? p.education : []).slice(0, 10)
    .map(function (r) { return line(r.desc, 200) + ' | ' + line(r.period, 60); }).join('\n');
  const cells = [new Date().toISOString(), line(data.name, 80), line(p.interests, 200), String(p.about || '').slice(0, 3000), education]
    .concat(LINKS.map(function (k) { return line(p[k], 300); }), [id]);

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return reply({ ok: false, error: 'busy' });
  try {
    const sheet = SpreadsheetApp.openById(bookId).getSheetByName(SHEET);
    const row = sheet.getLastRow() + 1;
    // 앞의 ' 는 시트가 내용을 수식이나 숫자로 바꾸지 않게 한다 (읽을 때는 빠진다)
    sheet.getRange(row, 2, 1, cells.length).setValues([cells.map(function (c) { return c ? "'" + c : ''; })]);
    sheet.getRange(row, 1).insertCheckboxes();
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  return reply({ ok: true });
}

// 승인된 것만, 사람마다 가장 최근 것 하나씩 (홈페이지 자동 반영이 읽어 간다)
function doGet() {
  const bookId = PropertiesService.getScriptProperties().getProperty('BOOK');
  if (!bookId) return reply({ profiles: [] });
  const rows = SpreadsheetApp.openById(bookId).getSheetByName(SHEET).getDataRange().getValues().slice(1);
  const latest = {};
  rows.forEach(function (r) {
    if (r[0] !== true) return;
    const at = String(r[1]);
    const id = String(r[HEAD.length - 1]);
    if (latest[id] && latest[id].at > at) return;
    const profile = {
      interests: String(r[3]), about: String(r[4]),
      education: String(r[5]).split('\n').filter(function (x) { return x.replace('|', '').trim(); }).map(function (x) {
        const cut = x.lastIndexOf('|');
        return cut < 0 ? { desc: x.trim(), period: '' } : { desc: x.slice(0, cut).trim(), period: x.slice(cut + 1).trim() };
      })
    };
    LINKS.forEach(function (k, i) { profile[k] = String(r[6 + i]); });
    latest[id] = { id: id, at: at, profile: profile };
  });
  return reply({ profiles: Object.keys(latest).map(function (k) { return latest[k]; }) });
}

// 한 줄짜리 칸: 줄바꿈과 구분 기호(|)를 없앤다
function line(v, max) { return String(v || '').replace(/[\r\n|]+/g, ' ').trim().slice(0, max); }
function reply(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
