/*
 * 四级 / 六级词库清洗与构建脚本
 * 数据来源：KyleBing/english-vocabulary（GitHub，MIT）中的 3 四级-乱序.txt / 4 六级-乱序.txt
 * 用法：node build_cet.js           仅统计并生成 cet4.txt / cet6.txt
 *       node build_cet.js --apply   同时把词库内嵌进 ../index.html
 */
const fs = require('fs');
const path = require('path');
const HERE = __dirname;
const INDEX = path.join(HERE, '..', 'index.html');

const POS = /^(?:interj|abbr|modal|prep|conj|pron|adj|adv|num|art|aux|det|pref|suf|vt|vi|pl|ad|n|v|a)\.\s*/i;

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
  const lines = fs.readFileSync(path.join(HERE, file), 'utf8').split(/\r?\n/).filter((l) => l.trim());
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

function build() {
  const raw4 = loadList('kb_cet4.txt');
  const raw6 = loadList('kb_cet6.txt');
  const stats = { 4: { raw: raw4.size, ok: 0, badWord: 0, badMeaning: 0, long: 0 }, 6: { raw: raw6.size, ok: 0, badWord: 0, badMeaning: 0, long: 0 } };
  const badSamples = [];
  function convert(map, key) {
    const out = [];
    for (const [w, raw] of map) {
      if (!/^[a-z]+$/.test(w)) { stats[key].badWord++; continue; }
      if (w.length < 2) { stats[key].badWord++; continue; }
      if (w.length > 12) { stats[key].long++; continue; }
      const m = cleanMeaning(raw);
      if (!m || m.length < 1) { stats[key].badMeaning++; if (badSamples.length < 8) badSamples.push(w + ' <= ' + raw); continue; }
      out.push([w, m]);
    }
    return out;
  }
  let cet4 = convert(raw4, '4');
  let cet6 = convert(raw6, '6');
  // 六级中与四级重复的词剔除（避免两库重复计数）
  const set4 = new Set(cet4.map((x) => x[0]));
  const before6 = cet6.length;
  cet6 = cet6.filter((x) => !set4.has(x[0]));
  stats.overlap = before6 - cet6.length;
  stats['4'].ok = cet4.length;
  stats['6'].ok = cet6.length;
  return { cet4, cet6, stats, badSamples };
}

const res = build();
console.log('stats', JSON.stringify(res.stats));
console.log('bad samples', res.badSamples);
const sample = (arr, n) => arr.slice(0, n).map(([w, m]) => w + ' ' + m).join('\n');
console.log('--- CET4 sample ---\n' + sample(res.cet4, 14));
console.log('--- CET6 sample ---\n' + sample(res.cet6, 10));
const longest = res.cet4.concat(res.cet6).filter((x) => x[1].length > 11).slice(0, 8).map(([w, m]) => w + ' => ' + m + ' (' + m.length + ')');
console.log('long meanings:', longest);

// 写出可导入的文本文件
fs.writeFileSync(path.join(HERE, 'cet4.txt'), res.cet4.map(([w, m]) => w + ' ' + m).join('\n') + '\n', 'utf8');
fs.writeFileSync(path.join(HERE, 'cet6.txt'), res.cet6.map(([w, m]) => w + ' ' + m).join('\n') + '\n', 'utf8');
fs.writeFileSync(path.join(HERE, 'summary.json'), JSON.stringify(res.stats, null, 2), 'utf8');
console.log('written cet4.txt / cet6.txt / summary.json');

if (process.argv.includes('--apply')) {
  let html = fs.readFileSync(INDEX, 'utf8');
  const data = '<script>\n  window.__CET4 = ' + JSON.stringify(res.cet4.map(([w, m]) => w + ' ' + m).join('|')) + ';\n  window.__CET6 = ' + JSON.stringify(res.cet6.map(([w, m]) => w + ' ' + m).join('|')) + ';\n</script>\n\n';
  if (html.indexOf('window.__CET4 =') >= 0) {
    html = html.replace(/<script>\n  window\.__CET4 = [\s\S]*?<\/script>\n\n/, data);
  } else {
    const anchor = '<script>\n(function () {';
    if (html.indexOf(anchor) < 0) throw new Error('anchor not found');
    html = html.replace(anchor, data + anchor);
  }
  // 替换起始词库数组
  const repl = `function parseEmbedded(str) {
    var out = [];
    if (!str) return out;
    var parts = String(str).split('|');
    for (var i = 0; i < parts.length; i++) {
      var s = parts[i], sp = s.indexOf(' ');
      if (sp > 0) out.push([s.slice(0, sp), s.slice(sp + 1)]);
    }
    return out;
  }
  var CET4_STARTER = parseEmbedded(window.__CET4);
  var CET6_STARTER = parseEmbedded(window.__CET6);
`;
  const a = html.indexOf('  var CET4_STARTER = [');
  const b = html.indexOf('  var BANKS = {');
  if (a < 0 || b < 0 || b < a) throw new Error('starter arrays not found');
  html = html.slice(0, a) + '  ' + repl + '\n' + html.slice(b);
  fs.writeFileSync(INDEX, html, 'utf8');
  console.log('index.html patched, size', html.length);
}
