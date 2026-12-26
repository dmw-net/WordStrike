/*
 * 从 ECDICT（MIT）抽取词频排名，生成词书战役的排序依据
 * 用法：node build_rank.js [--apply]
 *   输出 src/order.js：window.__RANK = { bookKey: [排名, ...] }（与 window.__BOOKS 平行）
 *   排名取 bnc（BNC 语料库排名）优先，缺失时用 frq（COCA 排名）补位，均无则 999999
 *   数字越小越常用；战役按此升序排列，即「高频先学」
 */
const fs = require('fs');
const path = require('path');
const HERE = __dirname;
const ROOT = path.join(HERE, '..');
const CSV = path.join(HERE, 'kb', '_ecdict.csv');
const ORDER_JS = path.join(ROOT, 'src', 'order.js');

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQ) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false;
      } else field += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field); field = ''; rows.push(row); row = []; }
    else if (ch !== '\r') field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const rows = parseCsv(fs.readFileSync(CSV, 'utf8'));
const head = rows[0];
const wi = head.indexOf('word'), bi = head.indexOf('bnc'), fi = head.indexOf('frq');
const rank = new Map();
for (let i = 1; i < rows.length; i++) {
  const p = rows[i];
  if (p.length <= fi) continue;
  const b = parseInt(p[bi] || '0', 10) || 0;
  const f = parseInt(p[fi] || '0', 10) || 0;
  const r = b || f || 0;
  if (r) rank.set(p[wi], r);
}

const books = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'books.js'), 'utf8')
  .replace(/^window\.__BOOKS = /, '').replace(/;\s*$/, ''));
const out = {};
for (const key of Object.keys(books)) {
  const words = books[key].split('|').map((s) => s.slice(0, s.indexOf(' ')));
  let has = 0;
  out[key] = words.map((w) => {
    const r = rank.get(w) || 999999;
    if (r < 999999) has++;
    return r;
  });
  console.log(key.padEnd(7), words.length, '有词频', has, '(' + (has / words.length * 100).toFixed(1) + '%)');
}

if (process.argv.includes('--apply')) {
  const code = 'window.__RANK = ' + JSON.stringify(out) + ';\n';
  fs.writeFileSync(ORDER_JS, code, 'utf8');
  console.log('src/order.js written, size', code.length);
}
