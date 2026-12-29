/**
 * 零依赖局域网静态服务：让同 Wi-Fi 下的手机 / 平板 / 电脑直接打开游戏
 *
 * 用法：
 *   node tools/serve.js          # 默认 37621 端口（避开常见服务端口）
 *   node tools/serve.js 9000     # 指定端口
 *   PORT=9000 node tools/serve.js
 *
 * 注意：每台设备各自保存 localStorage 进度，不会自动共享；
 *       可用游戏「设置 → 导出存档 / 导入存档」在设备间搬运进度。
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.argv[2] || process.env.PORT) || 37621;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon'
};

function lanIPs() {
  const out = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const n of nets[name] || []) {
      if (n.family === 'IPv4' && !n.internal) out.push(n.address);
    }
  }
  return out;
}

http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch (e) { res.writeHead(400); res.end('Bad Request'); return; }
  if (pathname === '/') pathname = '/index.html';

  const segs = pathname.split('/').filter(Boolean);
  if (segs.some((s) => s.startsWith('.')) ||
      (segs.length && !['index.html', 'src', 'data', 'assets', 'icons', 'manifest.webmanifest', 'sw.js'].includes(segs[0])) ||
      pathname.includes('_ecdict.csv')) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  const target = path.resolve(ROOT, '.' + pathname);
  if (!target.startsWith(ROOT + path.sep) && target !== ROOT) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  fs.stat(target, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); res.end('Not Found'); return; }
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    fs.createReadStream(target).pipe(res);
  });
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') console.error('端口 ' + PORT + ' 已被占用，请换一个：node tools/serve.js 37622');
  else console.error('服务启动失败：', err.message);
  process.exit(1);
}).listen(PORT, '0.0.0.0', () => {
  const ips = lanIPs();
  console.log('拼词战机 局域网服务已启动');
  console.log('  本机访问: http://localhost:' + PORT);
  for (const ip of ips) console.log('  局域网访问: http://' + ip + ':' + PORT);
  if (!ips.length) console.log('  (未检测到局域网 IPv4，请检查网络连接)');
  console.log('  按 Ctrl+C 停止');
});
