/**
 * 生成 Canvas 专用的同源内嵌美术与字体数据，避免 file:// 直开时跨域污染画布。
 * 运行：node tools/build-art-data.js（node tools/build.js 也会自动同步）
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

function dataUri(rel, mime) {
  return 'data:' + mime + ';base64,' + fs.readFileSync(path.join(ROOT, rel)).toString('base64');
}

function buildArtData(quiet) {
  const art = {
    battle: dataUri('assets/art/battle-sector.webp', 'image/webp'),
    player: dataUri('assets/art/ship-player.webp', 'image/webp'),
    enemy: dataUri('assets/art/ship-enemy.webp', 'image/webp'),
    boss: dataUri('assets/art/ship-boss.webp', 'image/webp')
  };
  const fonts = [
    ['Barlow Condensed', 600, 'BarlowCondensed-600.woff2'],
    ['Barlow Condensed', 700, 'BarlowCondensed-700.woff2'],
    ['Barlow Condensed', 800, 'BarlowCondensed-800.woff2'],
    ['Chakra Petch', 600, 'ChakraPetch-600.woff2'],
    ['Chakra Petch', 700, 'ChakraPetch-700.woff2']
  ].map(([family, weight, file]) =>
    '@font-face{font-family:"' + family + '";font-style:normal;font-weight:' + weight + ';font-display:swap;src:url("' +
    dataUri('assets/fonts/' + file, 'font/woff2') + '") format("woff2");}'
  ).join('');

  const js = '/* 由 tools/build-art-data.js 自动生成；同源 data URI 确保 file:// 下 Canvas 不被污染 */\n' +
    '(function () {\n' +
    '  window.__WS_ART = ' + JSON.stringify(art) + ';\n' +
    '  var st = document.createElement("style");\n' +
    '  st.setAttribute("data-nova-fonts", "embedded");\n' +
    '  st.textContent = ' + JSON.stringify(fonts) + ';\n' +
    '  (document.head || document.documentElement).appendChild(st);\n' +
    '})();\n';
  const target = path.join(ROOT, 'src', 'art-data.js');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, js, 'utf8');
  if (!quiet) console.log('src/art-data.js written:', Buffer.byteLength(js), 'bytes');
  return js;
}

if (require.main === module) buildArtData(false);
module.exports = { buildArtData };
