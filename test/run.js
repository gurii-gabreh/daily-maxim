// Apps Scriptの部品をまねてCode.gsをNode上で動かす確認スクリプト
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });

function makeContext(rows, now) {
  const header = ['文言', '発言者', '解説'];
  const ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: (n) => n === '格言' ? { getDataRange: () => ({ getValues: () => [header, ...rows] }) } : null }) },
    HtmlService: { createHtmlOutput: (html) => { const o = { html, title: '', metas: {}, setTitle(t) { o.title = t; return o; }, addMetaTag(k, v) { o.metas[k] = v; return o; } }; return o; } },
    ScriptApp: { getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/TEST/exec' }) },
    Utilities: { formatDate: (d, tz, f) => new Intl.DateTimeFormat('sv-SE', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d) },
    Date: class extends Date { constructor(...a) { super(...(a.length ? a : [now])); } },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'Code.gs'), 'utf8'), ctx);
  return ctx;
}

const rows = Array.from({ length: 30 }, (_, i) => [`格言${i + 1}の文言 <script>`, `発言者${i + 1}`, `解説${i + 1}`]);
let fail = 0;
const check = (ok, msg) => { console.log((ok ? 'OK  ' : 'NG  ') + msg); if (!ok) fail++; };

// 条件1: 今日の格言は1件だけ、同じ日は同じ、日付が変わると変わり得る
const d1a = makeContext(rows, new Date('2026-12-27T00:30:00+09:00')).doGet({ parameter: {} });
const d1b = makeContext(rows, new Date('2026-12-27T23:30:00+09:00')).doGet({ parameter: {} });
const count = (h, cls) => (h.match(new RegExp(`class="${cls}"`, 'g')) || []).length;
check(count(d1a.html, 'quote') === 1, '今日の格言が1件だけ表示される');
check(d1a.html === d1b.html, '同じ日(JST)は何度開いても同じ格言');
const days = new Set();
for (let i = 0; i < 30; i++) days.add(makeContext(rows, new Date(Date.UTC(2027, 0, 1 + i, 3))).doGet({ parameter: {} }).html);
check(days.size >= 10, `30日間で日によって格言が変わる(異なる格言 ${days.size} 種)`);
check(/class="text"/.test(d1a.html) && /class="author"/.test(d1a.html) && /class="note"/.test(d1a.html), '文言・発言者・解説が表示される');
check(!d1a.html.includes('<script>'), '文言の記号がそのままHTMLとして動かない(エスケープ)');
check(d1a.html.includes('?page=list') && d1a.html.includes('target="_top"'), '一覧ページへのリンクがある');
check(d1a.metas.viewport && d1a.metas.viewport.includes('width=device-width'), 'スマホ表示用のviewportが設定される');

// 条件2: 一覧ページは全件表示
const list = makeContext(rows, new Date('2026-12-27T09:00:00+09:00')).doGet({ parameter: { page: 'list' } });
check(count(list.html, 'quote') === rows.length, `一覧ページに全件表示(${count(list.html, 'quote')}/${rows.length})`);
check(list.html.includes('target="_top"') && /href="https:\/\/script\.google\.com\/macros\/s\/TEST\/exec"/.test(list.html), '一覧から今日の格言へ戻れる');

// 空のシート
const empty = makeContext([], new Date()).doGet({ parameter: {} });
check(empty.html.includes('まだ格言が登録されていません'), 'シートが空でもエラーにならない');

fs.writeFileSync(path.join(OUT, 'today.html'), `<!DOCTYPE html><html><head><meta name="viewport" content="${d1a.metas.viewport}"></head><body>${d1a.html}</body></html>`);
fs.writeFileSync(path.join(OUT, 'list.html'), `<!DOCTYPE html><html><head><meta name="viewport" content="${list.metas.viewport}"></head><body>${list.html}</body></html>`);
console.log(fail ? `\n${fail}件 失敗` : '\nすべて成功');
process.exit(fail ? 1 : 0);
