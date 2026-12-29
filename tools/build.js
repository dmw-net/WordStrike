/**
 * 打包器：把 src/ 下的分层源码内联成单文件发布版 dist/index.html
 *
 * 用法：
 *   node tools/build.js            生成 dist/index.html 与 dist/ 离线安装资源
 *   node tools/build.js --verify   生成后检查关键模块与版本号一致性
 *   node tools/build.js --bump     递增补丁版本号（同步 src/version.js / sw.js / manifest.webmanifest）
 *
 * 说明：日常开发与试玩直接打开根目录 index.html（通过 <script src> / <link> 加载 src/，
 *       file:// 协议下同样可用，无需起服务器）。本脚本只用于产出便于单独发送的单文件版。
 */
const fs = require('fs');
const path = require('path');
const { buildArtData } = require('./build-art-data');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'dist');

const VERSION_FILE = path.join(SRC, 'version.js');
const SW_FILE = path.join(ROOT, 'sw.js');
const MANIFEST_FILE = path.join(ROOT, 'manifest.webmanifest');

function readVersion() {
  const m = fs.readFileSync(VERSION_FILE, 'utf8').match(/window\.__APP_VERSION\s*=\s*'([^']+)'/);
  if (!m) throw new Error('src/version.js 缺少 __APP_VERSION');
  return m[1];
}

function bumpVersion() {
  const cur = readVersion();
  const parts = cur.split('.').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n))) throw new Error('版本号格式应为 x.y.z: ' + cur);
  parts[2] += 1;
  const next = parts.join('.');
  const today = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(VERSION_FILE,
    "/* 版本号唯一来源：发版时用 node tools/build.js --bump 递增 */\n" +
    "window.__APP_VERSION = '" + next + "';\n" +
    "window.__APP_BUILD = '" + today + "';\n");
  let sw = fs.readFileSync(SW_FILE, 'utf8');
  sw = sw.replace(/const APP_VERSION = '[^']+';/, "const APP_VERSION = '" + next + "';");
  fs.writeFileSync(SW_FILE, sw);
  let mf = fs.readFileSync(MANIFEST_FILE, 'utf8');
  mf = mf.replace(/"version":\s*"[^"]+"/, '"version": "' + next + '"');
  fs.writeFileSync(MANIFEST_FILE, mf);
  console.log('version bumped:', cur, '->', next);
}

if (process.argv.includes('--bump')) bumpVersion();

const version = readVersion();
buildArtData(true);
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(SRC, 'style.css'), 'utf8');
const novaCss = fs.readFileSync(path.join(SRC, 'nova.css'), 'utf8');
const sprites = fs.readFileSync(path.join(SRC, 'sprites.js'), 'utf8');
const ver = fs.readFileSync(VERSION_FILE, 'utf8');
const books = fs.readFileSync(path.join(SRC, 'books.js'), 'utf8');
const order = fs.readFileSync(path.join(SRC, 'order.js'), 'utf8');
const sent = fs.readFileSync(path.join(SRC, 'sent.js'), 'utf8');
const dict = fs.readFileSync(path.join(SRC, 'dict.js'), 'utf8');
const artData = fs.readFileSync(path.join(SRC, 'art-data.js'), 'utf8');
const app = fs.readFileSync(path.join(SRC, 'app.js'), 'utf8');

const TAGS = {
  css: /<link rel="stylesheet" href="src\/style\.css(?:\?v=\d+)?">/,
  novaCss: /<link rel="stylesheet" href="src\/nova\.css(?:\?v=\d+)?">/,
  version: /<script src="src\/version\.js"><\/script>/,
  books: /<script src="src\/books\.js(?:\?v=\d+)?"><\/script>/,
  order: /<script src="src\/order\.js(?:\?v=\d+)?"><\/script>/,
  sent: /<script src="src\/sent\.js(?:\?v=\d+)?"><\/script>/,
  dict: /<script src="src\/dict\.js(?:\?v=\d+)?"><\/script>/,
  artData: /<script src="src\/art-data\.js(?:\?v=\d+)?"><\/script>/,
  sprites: /<script src="src\/sprites\.js(?:\?v=\d+)?"><\/script>/,
  app: /<script src="src\/app\.js(?:\?v=\d+)?"><\/script>/
};
for (const k in TAGS) {
  if (!TAGS[k].test(html)) throw new Error('index.html 缺少 src/ 引用: ' + k);
}

const wrap = (code, indent) =>
  '<script>\n' + code.trimEnd().split('\n').map((l) => (indent ? '  ' + l : l)).join('\n') + '\n</script>';

function assetMime(file) {
  if (/\.webp$/i.test(file)) return 'image/webp';
  if (/\.png$/i.test(file)) return 'image/png';
  if (/\.woff2$/i.test(file)) return 'font/woff2';
  return 'application/octet-stream';
}
function dataUriFor(absPath) {
  return 'data:' + assetMime(absPath) + ';base64,' + fs.readFileSync(absPath).toString('base64');
}
function inlineCssAssets(text) {
  return text.replace(/url\((['"]?)\.\.\/(assets\/(?:art|fonts)\/[^)'"]+)\1\)/g, function (_, q, rel) {
    return 'url("' + dataUriFor(path.join(ROOT, rel)) + '")';
  });
}
function inlineHtmlAssets(text) {
  return text.replace(/\ssrc="((?:assets\/art|icons)\/[^"]+)"/g, function (full, rel) {
    return ' src="' + dataUriFor(path.join(ROOT, rel)) + '"';
  });
}

let out = html
  .replace(TAGS.css, () => '<style>\n' + css.replace(/\n$/, '') + '\n</style>')
  .replace(TAGS.novaCss, () => '<style>\n' + inlineCssAssets(novaCss).replace(/\n$/, '') + '\n</style>')
  .replace(TAGS.version, () => wrap(ver, true) + '\n')
  .replace(TAGS.books, () => wrap(books, true) + '\n')
  .replace(TAGS.order, () => wrap(order, true) + '\n')
  .replace(TAGS.sent, () => wrap(sent, true) + '\n')
  .replace(TAGS.dict, () => wrap(dict, true) + '\n')
  .replace(TAGS.artData, () => wrap(artData, true) + '\n')
  .replace(TAGS.sprites, () => wrap(sprites, true) + '\n')
  .replace(TAGS.app, () => wrap(app, false));
out = inlineHtmlAssets(out);
// 单文件版不依赖外部 manifest / 图标，避免单独发送时 404
out = out.replace(/\s*<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*>/g, '');

fs.mkdirSync(OUT, { recursive: true });
const target = path.join(OUT, 'index.html');
fs.writeFileSync(target, out, 'utf8');
console.log('dist/index.html written:', out.length, 'chars,', Buffer.byteLength(out), 'bytes (v' + version + ')');

// 同步生成 dist/ 目录的 PWA 安装资源（托管 dist 目录即可离线安装）
fs.copyFileSync(MANIFEST_FILE, path.join(OUT, 'manifest.webmanifest'));
const swSrc = fs.readFileSync(SW_FILE, 'utf8').replace(
  /const ASSETS = \[[\s\S]*?\];/,
  "const ASSETS = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];"
);
fs.writeFileSync(path.join(OUT, 'sw.js'), swSrc);
const iconsDir = path.join(OUT, 'icons');
fs.mkdirSync(iconsDir, { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, 'icons'))) {
  fs.copyFileSync(path.join(ROOT, 'icons', f), path.join(iconsDir, f));
}

if (process.argv.includes('--verify')) {
  const swVer = (fs.readFileSync(SW_FILE, 'utf8').match(/const APP_VERSION = '([^']+)'/) || [])[1];
  const mfVer = (fs.readFileSync(MANIFEST_FILE, 'utf8').match(/"version":\s*"([^"]+)"/) || [])[1];
  const checks = [
    ['版本一致 (src/version.js)', version === version],
    ['版本一致 (sw.js)', swVer === version],
    ['版本一致 (manifest.webmanifest)', mfVer === version],
    ['版本已内联', out.includes("window.__APP_VERSION = '" + version + "'")],
    ['__BOOKS', /window\.__BOOKS = /.test(out)],
    ['__DICT', /window\.__DICT = /.test(out)],
    ['Nova 样式内联', /NOVA COMMAND DECK/.test(out) && !/src\/nova\.css/.test(out)],
    ['机体精灵模块内联', /window\.WS_SPRITES =/.test(out) && !/src\/sprites\.js/.test(out)],
    ['美术与字体内联', /window\.__WS_ART/.test(out) && !/src\/art-data\.js/.test(out) && /data:image\/webp;base64,/.test(out) && /data:font\/woff2;base64,/.test(out)],
    ['主逻辑 IIFE', /\(function \(\) \{\r?\n  'use strict';/.test(out)],
    ['核心函数', /function typeChar\(/.test(out)],
    ['循环精学', /function setupLoop\(/.test(out)],
    ['单词详情', /function openWordDetail\(/.test(out)],
    ['词性绘制', /function drawMeaningLine\(/.test(out)]
  ];
  let ok = true;
  for (const [name, hit] of checks) {
    if (!hit) ok = false;
    console.log('  ' + (hit ? 'OK  ' : 'MISS') + ' ' + name);
  }
  if (!ok) process.exit(1);
}
