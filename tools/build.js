/**
 * 打包器：把 src/ 下的分层源码内联成单文件发布版 dist/index.html
 *
 * 用法：
 *   node tools/build.js            生成 dist/index.html
 *   node tools/build.js --verify   生成后检查关键模块是否齐全
 *
 * 说明：日常开发与试玩直接打开根目录 index.html（通过 <script src> / <link> 加载 src/，
 *       file:// 协议下同样可用，无需起服务器）。本脚本只用于产出便于单独发送的单文件版。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'dist');

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(SRC, 'style.css'), 'utf8');
const books = fs.readFileSync(path.join(SRC, 'books.js'), 'utf8');
const order = fs.readFileSync(path.join(SRC, 'order.js'), 'utf8');
const sent = fs.readFileSync(path.join(SRC, 'sent.js'), 'utf8');
const dict = fs.readFileSync(path.join(SRC, 'dict.js'), 'utf8');
const app = fs.readFileSync(path.join(SRC, 'app.js'), 'utf8');

const TAGS = {
  css: /<link rel="stylesheet" href="src\/style\.css">/,
  books: /<script src="src\/books\.js"><\/script>/,
  order: /<script src="src\/order\.js"><\/script>/,
  sent: /<script src="src\/sent\.js"><\/script>/,
  dict: /<script src="src\/dict\.js"><\/script>/,
  app: /<script src="src\/app\.js"><\/script>/
};
for (const k in TAGS) {
  if (!TAGS[k].test(html)) throw new Error('index.html 缺少 src/ 引用: ' + k);
}

const wrap = (code, indent) =>
  '<script>\n' + code.trimEnd().split('\n').map((l) => (indent ? '  ' + l : l)).join('\n') + '\n</script>';

let out = html
  .replace(TAGS.css, () => '<style>\n' + css.replace(/\n$/, '') + '\n</style>')
  .replace(TAGS.books, () => wrap(books, true) + '\n')
  .replace(TAGS.order, () => wrap(order, true) + '\n')
  .replace(TAGS.sent, () => wrap(sent, true) + '\n')
  .replace(TAGS.dict, () => wrap(dict, true) + '\n')
  .replace(TAGS.app, () => wrap(app, false));

fs.mkdirSync(OUT, { recursive: true });
const target = path.join(OUT, 'index.html');
fs.writeFileSync(target, out, 'utf8');
console.log('dist/index.html written:', out.length, 'chars,', Buffer.byteLength(out), 'bytes');

if (process.argv.includes('--verify')) {
  const checks = [
    ['__BOOKS', /window\.__BOOKS = /],
    ['__DICT', /window\.__DICT = /],
    ['主逻辑 IIFE', /\(function \(\) \{\r?\n  'use strict';/],
    ['核心函数', /function typeChar\(/],
    ['循环精学', /function setupLoop\(/],
    ['单词详情', /function openWordDetail\(/],
    ['词性绘制', /function drawMeaningLine\(/]
  ];
  let ok = true;
  for (const [name, re] of checks) {
    const hit = re.test(out);
    if (!hit) ok = false;
    console.log('  ' + (hit ? 'OK  ' : 'MISS') + ' ' + name);
  }
  if (!ok) process.exit(1);
}
