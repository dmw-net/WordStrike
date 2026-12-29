/**
 * 性能基准与预算审计（零依赖）：
 *   node tools/perf.js [--cpu-rate=4] [--json=report.json] [--budget] [--root=<dir>]
 * 在临时目录复制源码并注入基准探针，使用独立临时 Chrome Profile 与 CPU 降速测量。
 * 也可通过 require('./tools/perf.js') 复用 prepareHarness / launchChrome / connect 做自定义诊断。
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'wordstrike-perf-'));

function argVal(prefix, fallback) {
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}
const ROOT = path.resolve(argVal('--root=', path.join(__dirname, '..')));
const CPU_RATE = Math.max(1, Number(argVal('--cpu-rate=', '4')) || 4);
const JSON_OUT = argVal('--json=', '');

function findBrowser() {
  const cands = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ];
  return cands.find((p) => fs.existsSync(p));
}

function percentile(arr, p) {
  if (!arr.length) return 0;
  const s = arr.slice().sort((a, b) => a - b);
  return +s[Math.min(s.length - 1, Math.floor((s.length - 1) * p))].toFixed(2);
}
function avg(arr) { return arr.length ? +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3) : 0; }
function copyDirSync(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const a = path.join(src, entry.name), b = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDirSync(a, b);
    else if (entry.isFile()) fs.copyFileSync(a, b);
  }
}

function prepareHarness() {
  fs.mkdirSync(path.join(TMP, 'src'), { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, 'src'))) {
    fs.copyFileSync(path.join(ROOT, 'src', f), path.join(TMP, 'src', f));
  }
  let app = fs.readFileSync(path.join(TMP, 'src', 'app.js'), 'utf8');
  app = app
    .replace('function draw() {', 'function __perfDrawImpl() {')
    .replace('function update(dt) {', 'function __perfUpdateImpl(dt) {')
    .replace(/\}\)\(\);\s*$/, [
      'function draw(){var t=performance.now();window.__perfDrawTs.push(t);__perfDrawImpl();window.__perfDraw.push(performance.now()-t);}',
      'function update(dt){var t=performance.now();__perfUpdateImpl(dt);window.__perfUpd.push(performance.now()-t);}',
      'window.__perfDraw=[];window.__perfUpd=[];window.__perfDrawTs=[];',
      'window.__PERF={',
      '  G:G,P:P,campaignCache:campaignCache,',
      '  cachedBooks:function(){var n=0;for(var k in campaignCache)if(campaignCache[k]&&campaignCache[k].length)n++;return n;},',
      '  stress:function(){',
      "    G.state='playing';G.stage=5;G.god=true;G.godInv=true;G.endless=true;G.loop=false;G.weekly=false;G.bossPhase='none';",
      '    G.lives=5;G.player.lane=2;G.player.y=laneY(2);G.player.targetY=G.player.y;G.reduceMotion=false;',
      '    G.mechs={};G.jamTimer=9999;G.silentCd=9999;G.silentT=0;G.spawnTimer=9999;G.pendingClear=0;G.banner=null;',
      '    G.enemies.length=0;G.particles.length=0;G.tracers.length=0;G.impacts.length=0;G.floats.length=0;',
      "    var words=[['resilience','n. 韧性'],['question','n. 问题'],['between','prep. 在两者之间'],['establish','v. 建立'],['through','prep. 穿过'],['achieve','v. 实现'],['private','adj. 私人的'],['theory','n. 理论'],['award','n. 奖励'],['scheme','n. 方案'],['approach','v. 接近'],['deal','n. 交易']];",
      '    for(var i=0;i<15;i++){',
      '      var w=words[i%words.length],lane=i%5,span=Math.max(240,W-BREACH_X-360),x=BREACH_X+150+((i*127)%span);',
      '      G.enemies.push({word:w[0],meaning:w[1],lane:lane,x:x,w:enemyWidth(w[0],w[1],false),h:56,typed:i%3,slow:i%4===0?1:0,hitFlash:0,errs:i%3,errT:0,popT:0,popIdx:-1,wob:i*0.7,speed:0});',
      '    }',
      "    var bw='characteristic';",
      "    G.enemies.push({boss:true,word:bw,meaning:'adj. 典型的',lane:1,x:Math.min(W-300,BREACH_X+360),w:enemyWidth(bw,'adj. 典型的',true),h:78,typed:2,shield:2,shieldFlash:0,slow:0,hitFlash:0,errs:1,errT:0,popT:0,popIdx:-1,wob:0,speed:0});",
      '    G.godFreeze=true;G.target=null;TH=CHAPTERS[1];bgKey=\'\';laneGradKey=\'\';',
      '    refreshTarget();updateHUD(true);',
      "    document.getElementById('hud').classList.remove('hidden');document.getElementById('homeScreen').classList.add('hidden');",
      '  },',
      '  fx:function(){',
      "    for(var i=0;i<2;i++){var e=G.enemies[(i*3)%G.enemies.length];if(e)G.tracers.push({x1:PLAYER_X+56,y1:G.player.y,x2:e.x+18,y2:laneY(e.lane)-10,t:i*0.02,ch:i?'E':'A'});}",
      "    if(G.enemies[0])sparks(G.enemies[0].x+18,laneY(G.enemies[0].lane),'#5ee7ff',5,0);",
      '    G.fieldSlow=0.7;G.fieldPulse=1;',
      '  }',
      '};',
      '})();'
    ].join('\n'));
  fs.writeFileSync(path.join(TMP, 'src', 'app.js'), app, 'utf8');

  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(
    '<script src="src/app.js"></script>',
    '<script src="src/app.js"></script><script>window.__appReadyAt=performance.now();window.__booksSortedAtBoot=(window.__PERF&&window.__PERF.cachedBooks())||0;</script>'
  );
  fs.writeFileSync(path.join(TMP, 'index.html'), html, 'utf8');
  copyDirSync(path.join(ROOT, 'icons'), path.join(TMP, 'icons'));
  copyDirSync(path.join(ROOT, 'assets'), path.join(TMP, 'assets'));
  fs.copyFileSync(path.join(ROOT, 'manifest.webmanifest'), path.join(TMP, 'manifest.webmanifest'));
}

function launchChrome() {
  return new Promise((resolve, reject) => {
    const bin = findBrowser();
    if (!bin) return reject(new Error('未找到 Chrome / Edge'));
    const proc = spawn(bin, [
      '--headless=new', '--no-sandbox', '--no-first-run', '--no-default-browser-check', '--mute-audio',
      '--enable-precise-memory-info', '--user-data-dir=' + path.join(TMP, 'profile'), '--remote-debugging-port=0',
      '--window-size=1440,900', 'about:blank'
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    const timer = setTimeout(() => reject(new Error('Chrome DevTools 启动超时：' + stderr)), 20000);
    proc.stderr.on('data', (d) => {
      stderr += d.toString();
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(timer); resolve({ proc, wsUrl: m[1] }); }
    });
    proc.on('exit', (code) => { clearTimeout(timer); reject(new Error('Chrome 提前退出 ' + code + '：' + stderr)); });
  });
}

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0;
  const pending = new Map(), loadWaiters = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString());
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id); pending.delete(msg.id);
      if (msg.error) p.rej(new Error(JSON.stringify(msg.error))); else p.res(msg.result);
    } else if (msg.method === 'Page.loadEventFired') {
      for (const fn of loadWaiters.splice(0)) fn();
    }
  };
  const rawSend = (method, params, sessionId) => new Promise((res, rej) => {
    const id = ++seq; pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params: params || {}, ...(sessionId ? { sessionId } : {}) }));
  });
  const { targetId } = await rawSend('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await rawSend('Target.attachToTarget', { targetId, flatten: true });
  const send = (m, p) => rawSend(m, p, sessionId);
  await send('Page.enable'); await send('Runtime.enable'); await send('Performance.enable');
  return {
    ws,
    send,
    async goto(u) {
      const loaded = new Promise((res) => loadWaiters.push(res));
      await send('Page.navigate', { url: u });
      await loaded;
    },
    async eval(expression) {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error('页面脚本异常：' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text));
      return r.result.value;
    },
    async wait(expression, timeout = 20000) {
      const start = Date.now();
      while (Date.now() - start < timeout) {
        try { if (await this.eval('!!(' + expression + ')')) return; } catch (e) {}
        await new Promise((r) => setTimeout(r, 60));
      }
      throw new Error('等待超时：' + expression);
    },
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    async metrics() {
      const r = await send('Performance.getMetrics'), o = {};
      for (const m of r.metrics) o[m.name] = m.value;
      return o;
    }
  };
}

function deltaMetrics(a, b) {
  return {
    taskSec: +(b.TaskDuration - a.TaskDuration).toFixed(3),
    scriptSec: +(b.ScriptDuration - a.ScriptDuration).toFixed(3),
    layoutMs: +((b.LayoutDuration - a.LayoutDuration) * 1000).toFixed(1),
    styleMs: +((b.RecalcStyleDuration - a.RecalcStyleDuration) * 1000).toFixed(1)
  };
}

async function run() {
  prepareHarness();
  const { proc, wsUrl } = await launchChrome();
  let api;
  const report = { cpuRate: CPU_RATE, scenarios: {} };
  try {
    api = await connect(wsUrl);
    await api.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await api.send('Emulation.setCPUThrottlingRate', { rate: CPU_RATE });
    await api.send('Page.addScriptToEvaluateOnNewDocument', {
      source: 'window.__longTasks=[];try{new PerformanceObserver(function(l){var e=l.getEntries();for(var i=0;i<e.length;i++)window.__longTasks.push({s:e[i].startTime,d:e[i].duration});}).observe({entryTypes:["longtask"]});}catch(err){}'
    });

    const boots = [];
    for (let i = 0; i < 3; i++) {
      await api.goto('file:///' + path.join(TMP, 'index.html').replace(/\\/g, '/') + '?boot=' + i);
      await api.wait('window.__appReadyAt');
      await api.sleep(250);
      await api.send('HeapProfiler.collectGarbage');
      boots.push(await api.eval(`(() => {
        const nav=performance.getEntriesByType('navigation')[0]||{};
        const fcp=performance.getEntriesByName('first-contentful-paint')[0];
        const lt=window.__longTasks||[];
        return { appReadyMs:+window.__appReadyAt.toFixed(1), dclMs:+(nav.domContentLoadedEventEnd||0).toFixed(1), fcpMs:+(fcp?fcp.startTime:0).toFixed(1), longTasks:lt.length, longTaskMs:+lt.reduce((a,x)=>a+x.d,0).toFixed(1), booksSortedAtBoot:window.__booksSortedAtBoot, heapAfterGcMB:+(performance.memory.usedJSHeapSize/1048576).toFixed(1) };
      })()`));
    }
    report.scenarios.startup = boots;

    await api.sleep(800);
    await api.eval('window.__perfDraw.length=0;window.__perfUpd.length=0;');
    const m0 = await api.metrics(), t0 = Date.now();
    await api.sleep(4000);
    const m1 = await api.metrics(), t1 = Date.now();
    const menuFrames = await api.eval('window.__perfDraw.length');
    report.scenarios.menuIdle = Object.assign(deltaMetrics(m0, m1), {
      wallSec: +((t1 - t0) / 1000).toFixed(2),
      canvasDrawsPerSec: +(menuFrames / ((t1 - t0) / 1000)).toFixed(1),
      runningCssAnimations: await api.eval('document.getAnimations().filter(function(a){return a.playState==="running";}).length')
    });
    await api.eval(`(() => { window.__pauseStyle=document.createElement('style'); window.__pauseStyle.textContent='*,*::before,*::after{animation-play-state:paused!important}'; document.head.appendChild(window.__pauseStyle); })()`);
    await api.sleep(500);
    const mp0 = await api.metrics(), tp0 = Date.now();
    await api.sleep(3000);
    const mp1 = await api.metrics(), tp1 = Date.now();
    report.scenarios.menuIdleCssPaused = Object.assign(deltaMetrics(mp0, mp1), { wallSec: +((tp1 - tp0) / 1000).toFixed(2) });
    await api.eval('window.__pauseStyle.remove()');

    await api.eval(`(() => {
      window.__PERF.stress();
      window.__perfDraw.length=0;window.__perfUpd.length=0;
      window.__frameDeltas=[];window.__sampleFrames=true;window.__lastTs=0;
      (function tick(ts){if(!window.__sampleFrames)return;if(window.__lastTs)window.__frameDeltas.push(ts-window.__lastTs);window.__lastTs=ts;requestAnimationFrame(tick);})(performance.now());
      window.__fxTimer=setInterval(function(){window.__PERF.fx();},65);
    })()`);
    await api.sleep(1200);
    await api.eval('window.__perfDraw.length=0;window.__perfUpd.length=0;window.__perfDrawTs.length=0;window.__frameDeltas.length=0;');
    const c0 = await api.metrics(), tc0 = Date.now();
    await api.sleep(6000);
    const c1 = await api.metrics(), tc1 = Date.now();
    const pd = await api.eval('window.__sampleFrames=false;clearInterval(window.__fxTimer);({draw:window.__perfDraw.slice(),upd:window.__perfUpd.slice(),ts:window.__perfDrawTs.slice(),raf:window.__frameDeltas.length})');
    const wall = (tc1 - tc0) / 1000, d = pd.draw, u = pd.upd, ts = pd.ts;
    const drawGaps = [];
    for (let i = 1; i < ts.length; i++) drawGaps.push(ts[i] - ts[i - 1]);
    report.scenarios.combatStress = Object.assign(deltaMetrics(c0, c1), {
      wallSec: +wall.toFixed(2), renderedFps: +(d.length / wall).toFixed(1), rawRafCallbacks: pd.raf,
      drawIntervalAvgMs: avg(drawGaps), drawIntervalP50Ms: percentile(drawGaps, 0.5), drawIntervalP95Ms: percentile(drawGaps, 0.95),
      intervalsOver25ms: drawGaps.filter((x) => x > 25).length,
      drawAvgMs: avg(d), drawP95Ms: percentile(d, 0.95),
      updateAvgMs: avg(u), updateP95Ms: percentile(u, 0.95)
    });

    report.scenarios.canvasCalls = await api.eval(`(() => {
      const proto=CanvasRenderingContext2D.prototype, counts={measureText:0,gradients:0,drawImage:0,fillText:0};
      const mt=proto.measureText, cl=proto.createLinearGradient, cr=proto.createRadialGradient, di=proto.drawImage, ft=proto.fillText;
      proto.measureText=function(){counts.measureText++;return mt.apply(this,arguments);};
      proto.createLinearGradient=function(){counts.gradients++;return cl.apply(this,arguments);};
      proto.createRadialGradient=function(){counts.gradients++;return cr.apply(this,arguments);};
      proto.drawImage=function(){counts.drawImage++;return di.apply(this,arguments);};
      proto.fillText=function(){counts.fillText++;return ft.apply(this,arguments);};
      return new Promise(resolve=>{
        setTimeout(function(){
          for(const k in counts)counts[k]=0;
          const d0=window.__perfDraw.length;
          setTimeout(function(){
            proto.measureText=mt;proto.createLinearGradient=cl;proto.createRadialGradient=cr;proto.drawImage=di;proto.fillText=ft;
            const draws=Math.max(1,window.__perfDraw.length-d0), per={draws:draws};
            for(const k in counts)per[k+'PerDraw']=+(counts[k]/draws).toFixed(2);
            resolve(per);
          },2500);
        },50);
      });
    })()`);

    await api.send('HeapProfiler.collectGarbage');
    const g0 = await api.metrics(), nodes0 = await api.eval('document.getElementsByTagName("*").length');
    await api.eval(`(() => {
      const ids=[['heroMapBtn','mapClose'],['openWords','wordsClose'],['openConfig','configClose'],['openHangar','hangarClose'],['openAch','achClose'],['openHow','howClose']];
      for(let r=0;r<6;r++)for(const pair of ids){document.getElementById(pair[0]).click();document.getElementById(pair[1]).click();}
    })()`);
    await api.send('HeapProfiler.collectGarbage');
    const g1 = await api.metrics(), nodes1 = await api.eval('document.querySelectorAll("*").length');
    report.scenarios.retention = {
      heapDeltaKB: +(((g1.JSHeapUsedSize - g0.JSHeapUsedSize) || 0) / 1024).toFixed(1),
      domNodesDelta: nodes1 - nodes0, nodesAfter: nodes1
    };
  } finally {
    try { if (api) api.ws.close(); } catch (e) {}
    try { proc.kill('SIGKILL'); } catch (e) {}
    await new Promise((r) => setTimeout(r, 350));
    try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
  }

  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  if (process.argv.includes('--budget')) {
    const fails = [], s = report.scenarios, c = s.canvasCalls || {};
    if ((s.startup || []).some((x) => x.booksSortedAtBoot > 0)) fails.push('首页同步执行了整本词书排序（booksSortedAtBoot > 0）');
    if (c.measureTextPerDraw > 2) fails.push('稳态战斗每帧 measureText 过多：' + c.measureTextPerDraw);
    if (c.gradientsPerDraw > 4) fails.push('稳态战斗每帧创建渐变过多：' + c.gradientsPerDraw);
    if (c.drawImagePerDraw > 20) fails.push('稳态战斗每帧整屏/精灵 blit 过多：' + c.drawImagePerDraw);
    if (s.menuIdle && s.menuIdle.canvasDrawsPerSec > 25) fails.push('首页后台每秒重绘过多：' + s.menuIdle.canvasDrawsPerSec);
    if (s.menuIdle && s.menuIdle.layoutMs > 5) fails.push('首页空闲状态触发同步布局：' + s.menuIdle.layoutMs + 'ms');
    if (s.menuIdle && s.menuIdle.runningCssAnimations > 0) fails.push('首页存在持续运行且触发布局/样式采样的 CSS 动画：' + s.menuIdle.runningCssAnimations);
    if (s.retention && s.retention.domNodesDelta > 150) fails.push('弹层开关后常驻 DOM 增长过多：' + s.retention.domNodesDelta);
    if (fails.length) { console.error('性能预算未达标：\n - ' + fails.join('\n - ')); process.exit(2); }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  run().catch((e) => { console.error(e); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} process.exit(1); });
}
module.exports = { prepareHarness, launchChrome, connect };
