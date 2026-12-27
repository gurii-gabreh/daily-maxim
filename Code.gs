/**
 * daily-maxim: 今日の格言を1日1件表示する自分専用サイト(Google Apps Script)
 *
 * 使い方: 格言データを入れたGoogleスプレッドシートから「拡張機能 → Apps Script」を開き、
 * このファイルの中身を貼り付けてWebアプリとして公開する(アクセスできるユーザー: 自分のみ)。
 * シート名「格言」、1行目は見出し(文言 / 発言者 / 解説)、2行目以降に1行1件。
 * 格言データ(動画の要約を含む)はスプレッドシートにだけ置き、このリポジトリには置かない。
 */

var SHEET_NAME = '格言';
var TIME_ZONE = 'Asia/Tokyo';

function doGet(e) {
  var page = (e && e.parameter && e.parameter.page) || 'today';
  var quotes = loadQuotes_();
  var baseUrl = ScriptApp.getService().getUrl();
  var body = page === 'list' ? renderList_(quotes, baseUrl) : renderToday_(quotes, baseUrl);
  return HtmlService.createHtmlOutput(STYLE_ + body)
    .setTitle(page === 'list' ? '格言一覧' : '今日の格言')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** シートから格言を読み込む(文言が空の行は飛ばす) */
function loadQuotes_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) return [];
  var values = sheet.getDataRange().getValues();
  var quotes = [];
  for (var i = 1; i < values.length; i++) {
    var text = String(values[i][0] || '').trim();
    if (!text) continue;
    quotes.push({ text: text, author: String(values[i][1] || '').trim(), note: String(values[i][2] || '').trim() });
  }
  return quotes;
}

/** 日付(日本時間)から今日の格言の番号を決める。同じ日は同じ番号になる */
function todayIndex_(count) {
  var dateKey = Utilities.formatDate(new Date(), TIME_ZONE, 'yyyy-MM-dd');
  var hash = 2166136261;
  for (var i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash % count;
}

function renderToday_(quotes, baseUrl) {
  if (!quotes.length) return '<main><h1>今日の格言</h1>' + emptyMessage_() + '</main>';
  var q = quotes[todayIndex_(quotes.length)];
  return '<main><h1>今日の格言</h1>' + quoteHtml_(q) +
    '<p class="nav"><a href="' + escape_(baseUrl) + '?page=list" target="_top">格言一覧を見る(' + quotes.length + '件)</a></p></main>';
}

function renderList_(quotes, baseUrl) {
  var items = quotes.map(quoteHtml_).join('');
  return '<main><h1>格言一覧(' + quotes.length + '件)</h1>' +
    '<p class="nav"><a href="' + escape_(baseUrl) + '" target="_top">今日の格言に戻る</a></p>' +
    (items || emptyMessage_()) + '</main>';
}

function quoteHtml_(q) {
  return '<article class="quote">' +
    '<p class="text">' + escape_(q.text) + '</p>' +
    '<p class="author">' + escape_(q.author || '発言者不明') + '</p>' +
    '<p class="note">' + escape_(q.note) + '</p>' +
    '</article>';
}

function emptyMessage_() {
  return '<p class="empty">まだ格言が登録されていません。シート「' + SHEET_NAME + '」に追加してください。</p>';
}

function escape_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

var STYLE_ = '<style>' +
  'body{margin:0;background:#f7f5f0;color:#222;font-family:-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif;line-height:1.7}' +
  'main{max-width:640px;margin:0 auto;padding:24px 16px}' +
  'h1{font-size:1.2rem;color:#555;margin:0 0 16px}' +
  '.quote{background:#fff;border-radius:12px;padding:20px;margin:0 0 16px;box-shadow:0 1px 3px rgba(0,0,0,.08)}' +
  '.text{font-size:1.25rem;font-weight:bold;margin:0 0 8px;overflow-wrap:anywhere}' +
  '.author{color:#666;margin:0 0 12px}.author:before{content:"— "}' +
  '.note{margin:0;font-size:.95rem;overflow-wrap:anywhere}.note:empty{display:none}' +
  '.nav a{display:inline-block;padding:10px 14px;background:#335;color:#fff;border-radius:8px;text-decoration:none}' +
  '</style>';
