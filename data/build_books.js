/*
 * 词书清洗与构建脚本
 * 数据来源：KyleBing/english-vocabulary（GitHub，BSD-3-Clause）
 *   data/kb/1_junior.txt 初中 / 2_senior.txt 高中 / 3_cet4.txt 四级 / 4_cet6.txt 六级
 *   data/kb/5_kaoyan.txt 考研 / 6_toefl.txt 托福 / 7_sat.txt SAT
 * 用法：
 *   node build_books.js            清洗并写出 data/books/*.txt 与 summary.json
 *   node build_books.js --apply    同时把 7 本词书内嵌进 ../index.html（window.__BOOKS）
 */
const fs = require('fs');
const path = require('path');
const HERE = __dirname;
const INDEX = path.join(HERE, '..', 'index.html');

const BOOKS = [
  { key: 'junior', file: '1_junior.txt', name: '初中词汇' },
  { key: 'senior', file: '2_senior.txt', name: '高中词汇' },
  { key: 'cet4', file: '3_cet4.txt', name: '四级词汇' },
  { key: 'cet6', file: '4_cet6.txt', name: '六级词汇' },
  { key: 'kaoyan', file: '5_kaoyan.txt', name: '考研词汇' },
  { key: 'toefl', file: '6_toefl.txt', name: '托福词汇' },
  { key: 'sat', file: '7_sat.txt', name: 'SAT 词汇' }
];

function cleanMeaning(raw) {
  let s = String(raw || '');
  // 词性标记（n. v. vt. adj. modalverb. 等任意小写词+.）→ 分隔符（若前面已有内容），保证多个词性组之间不断句
  s = s.replace(/\b[a-z]{1,12}\.\s*/gi, (m, off, str) => {
    const prev = str.slice(0, off).replace(/\s+$/, '');
    return prev && !/[；;，,、]$/.test(prev) ? '；' : ' ';
  });
  // 数据里混入的说明性文字
  s = s.replace(/中文释义[:：]?/g, '').replace(/[:：]/g, '；');
  // 去掉括号及其中内容（用法注释、英文补充）
  s = s.replace(/[〔（(【\[〈][^〕）)】\]〉]*[〕）)】\]〉]/g, '');
  s = s.replace(/[〔（()）【】\[\]〈〉]/g, '');
  // 统一标点
  s = s.replace(/[;；]/g, '；').replace(/[,，]/g, '，').replace(/[&]/g, '；');
  s = s.replace(/\s+/g, '');
  s = s.replace(/^[.·]+/, '');
  s = s.replace(/([；，、])\./g, '$1');
  s = s.replace(/\.(?=[；，、]|$)/g, '');
  s = s.replace(/[，；、]{2,}/g, (m) => m.charAt(0));
  s = s.replace(/^[，；、]+|[，；、]+$/g, '');
  s = s.replace(/[|"'\\<>~`^*]/g, '');
  // 取前两个义项
  const parts = s.split('；').filter((x) => x.length > 0);
  let out = parts.slice(0, 2).join('；');
  // 超长截断，优先在标点处断句
  if (out.length > 12) {
    const cut = out.slice(0, 12);
    const p = Math.max(cut.lastIndexOf('，'), cut.lastIndexOf('；'), cut.lastIndexOf('、'));
    out = p >= 6 ? cut.slice(0, p) : cut.replace(/[，；、]$/, '');
  }
  return out;
}

function loadList(file) {
  const lines = fs.readFileSync(path.join(HERE, 'kb', file), 'utf8').split(/\r?\n/).filter((l) => l.trim());
  const map = new Map();
  for (const line of lines) {
    const i = line.indexOf('\t');
    const w = (i < 0 ? line : line.slice(0, i)).trim().toLowerCase();
    const raw = i < 0 ? '' : line.slice(i + 1).trim();
    if (!w) continue;
    if (!map.has(w)) map.set(w, raw);
  }
  return map;
}

function convert(map) {
  const st = { raw: map.size, ok: 0, badWord: 0, badMeaning: 0, long: 0 };
  const out = [];
  const badSamples = [];
  for (const [w, raw] of map) {
    if (!/^[a-z]+$/.test(w) || w.length < 2) { st.badWord++; continue; }
    if (w.length > 12) { st.long++; continue; }
    const m = cleanMeaning(raw);
    if (!m) { st.badMeaning++; if (badSamples.length < 5) badSamples.push(w + ' <= ' + raw); continue; }
    out.push([w, m]);
  }
  st.ok = out.length;
  return { out, st, badSamples };
}

const result = {};
const summary = {};
for (const b of BOOKS) {
  const r = convert(loadList(b.file));
  result[b.key] = r.out;
  summary[b.key] = r.st;
  console.log(b.name, JSON.stringify(r.st), r.badSamples.slice(0, 3));
}

const outDir = path.join(HERE, 'books');
fs.mkdirSync(outDir, { recursive: true });
for (const b of BOOKS) {
  fs.writeFileSync(path.join(outDir, b.key + '.txt'), result[b.key].map(([w, m]) => w + ' ' + m).join('\n') + '\n', 'utf8');
}
fs.writeFileSync(path.join(HERE, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8');
console.log('written data/books/*.txt + summary.json');

if (process.argv.includes('--apply')) {
  let html = fs.readFileSync(INDEX, 'utf8');
  const obj = {};
  for (const b of BOOKS) obj[b.key] = result[b.key].map(([w, m]) => w + ' ' + m).join('|');
  const data = '<script>\n  window.__BOOKS = ' + JSON.stringify(obj) + ';\n</script>\n\n';
  if (/<script>\n  window\.__(?:BOOKS|CET4) = [\s\S]*?<\/script>\n\n/.test(html)) {
    html = html.replace(/<script>\n  window\.__(?:BOOKS|CET4) = [\s\S]*?<\/script>\n\n/, data);
  } else {
    const anchor = '<script>\n(function () {';
    if (html.indexOf(anchor) < 0) throw new Error('anchor not found');
    html = html.replace(anchor, data + anchor);
  }
  fs.writeFileSync(INDEX, html, 'utf8');
  console.log('index.html patched, size', html.length);
}
