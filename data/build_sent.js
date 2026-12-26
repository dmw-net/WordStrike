/*
 * 从 Tatoeba 英中句对（CC-BY 2.0 FR）离线匹配词书，生成单词例句数据
 * 用法：node build_sent.js [--apply]
 *   输出 src/sent.js：window.__SENT = { word: [[en, zh], ...] }
 * 数据源：data/kb/tatoeba/ 下三个解压文件（可从 downloads.tatoeba.org 下载）
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const TD = path.join(__dirname, 'kb', 'tatoeba');
const OUT = path.join(ROOT, 'src', 'sent.js');

const books = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'books.js'), 'utf8')
  .replace(/^window\.__BOOKS = /, '').replace(/;\s*$/, ''));
const want = new Set();
for (const key of Object.keys(books)) {
  for (const line of books[key].split('|')) want.add(line.slice(0, line.indexOf(' ')));
}
console.log('词库唯一词数', want.size);

const links = new Map();
for (const line of fs.readFileSync(path.join(TD, 'eng-cmn_links.tsv'), 'utf8').split('\n')) {
  const p = line.split('\t');
  if (p.length >= 2) links.set(p[0], p[1]);
}
const cmn = new Map();
for (const line of fs.readFileSync(path.join(TD, 'cmn_sentences.tsv'), 'utf8').split('\n')) {
  const p = line.split('\t');
  if (p.length >= 3) cmn.set(p[0], p[2].trim());
}
console.log('英中链接', links.size, '中文句', cmn.size);

const GOOD_EN = /^[A-Za-z0-9\s.,'?!;:"()\-]+$/;
const GOOD_ZH = /[\u4e00-\u9fa5]/;
const hits = new Map();
let scanned = 0;
for (const line of fs.readFileSync(path.join(TD, 'eng_sentences.tsv'), 'utf8').split('\n')) {
  const p = line.split('\t');
  if (p.length < 3) continue;
  const zhId = links.get(p[0]);
  if (!zhId) continue;
  const zh = cmn.get(zhId);
  if (!zh || zh.length < 2 || zh.length > 60 || !GOOD_ZH.test(zh)) continue;
  const en = p[2].trim();
  if (en.length < 10 || en.length > 110 || !GOOD_EN.test(en)) continue;
  if (/https?:\/\/|@/.test(en)) continue;
  scanned++;
  const toks = en.toLowerCase().match(/[a-z]{2,12}/g);
  if (!toks || toks.length < 2 || toks.length > 18) continue;
  const uniq = new Set(toks);
  for (const w of uniq) {
    if (!want.has(w)) continue;
    let arr = hits.get(w);
    if (!arr) { arr = []; hits.set(w, arr); }
    if (arr.length >= 2) continue;
    // 句子质量分：越短、词数越少越好
    const score = en.length + Math.abs(toks.length - 7) * 6;
    arr.push({ en, zh, score });
    arr.sort((a, b) => a.score - b.score);
    if (arr.length > 2) arr.pop();
  }
}
let pairs = 0, chars = 0;
const out = {};
for (const [w, arr] of hits) {
  out[w] = arr.map((x) => [x.en, x.zh]);
  pairs += out[w].length;
  chars += JSON.stringify(out[w]).length;
}
console.log('有英中例句的词', hits.size, '(' + (hits.size / want.size * 100).toFixed(1) + '%)', '句对', pairs, '原始体积', (chars / 1048576).toFixed(2) + 'MB');

if (process.argv.includes('--apply')) {
  const code = 'window.__SENT = ' + JSON.stringify(out) + ';\n';
  fs.writeFileSync(OUT, code, 'utf8');
  console.log('src/sent.js written', (code.length / 1048576).toFixed(2) + 'MB');
}
