/*
 * 从 ECDICT（MIT，skywind3000/ECDICT）抽取音标 / 考试标签 / 词形变化，内嵌为 window.__DICT
 * 数据：data/kb/_ecdict.csv（约 58MB，需先下载，不纳入 git）
 * 用法：node build_dict.js          只统计并写出 data/dict_summary.json
 *       node build_dict.js --apply  同时写回 ../index.html（window.__DICT）
 * 输出结构与 window.__BOOKS 平行：每本书一个等长数组，值为 "音标|标签|词形"（缺省为 ""）
 */
const fs = require('fs');
const path = require('path');
const HERE = __dirname;
const INDEX = path.join(HERE, '..', 'index.html');
const CSV = path.join(HERE, 'kb', '_ecdict.csv');

const BOOKS = ['junior', 'senior', 'cet4', 'cet6', 'kaoyan', 'toefl', 'sat'];
const TAG_MAP = { zk: 'z', gk: 'g', cet4: '4', cet6: '6', ky: 'k', toefl: 't', ielts: 'i', gre: 'e' };
const TAG_ORDER = ['z', 'g', '4', '6', 'k', 't', 'i', 'e'];
const EX_KEYS = ['s', 'p', 'd', 'i', '3', 'r', 't'];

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

function compactExchange(raw) {
  if (!raw) return '';
  const map = {};
  raw.split('/').forEach((part) => {
    const i = part.indexOf(':');
    if (i > 0) map[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  });
  const items = [];
  let len = 0;
  for (const k of EX_KEYS) {
    if (!map[k]) continue;
    const seg = k + ':' + map[k];
    if (len + seg.length + 1 > 40) break;
    items.push(seg); len += seg.length + 1;
    if (items.length >= 4) break;
  }
  return items.join('/');
}

// 1) 读入 7 本词书，保持顺序
const lists = {};
const wanted = new Set();
for (const k of BOOKS) {
  const words = fs.readFileSync(path.join(HERE, 'books', k + '.txt'), 'utf8').trim().split('\n').map((l) => l.slice(0, l.indexOf(' ')));
  lists[k] = words;
  words.forEach((w) => wanted.add(w));
}
console.log('books total', [...wanted].length);

// 2) 扫描 ECDICT
const text = fs.readFileSync(CSV, 'utf8');
const rows = parseCsv(text);
const head = rows[0];
const col = {};
head.forEach((h, i) => { col[h] = i; });
const found = {};
let scanned = 0;
for (let r = 1; r < rows.length; r++) {
  const row = rows[r];
  if (!row || row.length < 4) continue;
  const w = String(row[col.word] || '').trim().toLowerCase();
  if (!w || !wanted.has(w) || found[w]) continue;
  scanned++;
  const phon = String(row[col.phonetic] || '').trim().slice(0, 24);
  const tags = String(row[col.tag] || '').trim().split(/\s+/).map((t) => TAG_MAP[t]).filter(Boolean);
  const tagStr = TAG_ORDER.filter((t) => tags.indexOf(t) >= 0).join('');
  const ex = compactExchange(String(row[col.exchange] || ''));
  found[w] = [phon, tagStr, ex].join('|').replace(/\|+$/, '');
}

// 3) 组装平行数组
const out = {};
let total = 0, withPhon = 0, withTag = 0, withEx = 0;
for (const k of BOOKS) {
  out[k] = lists[k].map((w) => {
    const v = found[w] || '';
    if (v) {
      total++;
      const p = v.split('|');
      if (p[0]) withPhon++;
      if (p[1]) withTag++;
      if (p[2]) withEx++;
    }
    return v;
  });
}
console.log(JSON.stringify({ total, withPhon, withTag, withEx, books: Object.fromEntries(BOOKS.map((k) => [k, out[k].length])) }));
fs.writeFileSync(path.join(HERE, 'dict_summary.json'), JSON.stringify({ total, withPhon, withTag, withEx }, null, 2), 'utf8');

if (process.argv.includes('--apply')) {
  let html = fs.readFileSync(INDEX, 'utf8');
  const data = '<script>\n  window.__DICT = ' + JSON.stringify(out) + ';\n</script>\n\n';
  if (/<script>\n  window\.__DICT = [\s\S]*?<\/script>\n\n/.test(html)) {
    html = html.replace(/<script>\n  window\.__DICT = [\s\S]*?<\/script>\n\n/, data);
  } else {
    const anchor = /(<script>\n  window\.__BOOKS = [\s\S]*?<\/script>\n\n)/;
    if (!anchor.test(html)) throw new Error('BOOKS anchor not found');
    html = html.replace(anchor, '$1' + data);
  }
  fs.writeFileSync(INDEX, html, 'utf8');
  console.log('index.html patched, size', html.length);
}
