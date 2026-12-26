/**
 * 一键冒烟回归（零依赖）：node tools/smoke.js [--quick]
 *
 * 在临时目录复制一份源码，注入测试探针，用无头 Chrome 逐项检查：
 *   首页 / 关卡地图 / 关卡预习 / 打卡日历 / 等级档案 / 上帝模式 / 无尽模式 / 闯关通关
 * --quick 跳过耗时较长的「闯关通关」场景。
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'wordstrike-smoke-'));
const QUICK = process.argv.includes('--quick');

function findBrowser() {
  const cands = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ];
  return cands.find((p) => fs.existsSync(p));
}
const CHROME = findBrowser();
if (!CHROME) { console.error('未找到 Chrome / Edge，无法执行冒烟测试'); process.exit(1); }

// 复制源码到临时目录并注入暴露探针
fs.mkdirSync(path.join(TMP, 'src'), { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, 'src'))) {
  fs.copyFileSync(path.join(ROOT, 'src', f), path.join(TMP, 'src', f));
}
let app = fs.readFileSync(path.join(TMP, 'src/app.js'), 'utf8')
  .split('requestAnimationFrame(frame)').join('setTimeout(function(){frame(performance.now());},16)')
  .replace(/\}\)\(\);\s*$/,
    'window.__G=G;window.__P=P;window.__type=typeChar;window.__setLane=setLane;window.__gameOver=gameOver;window.__stageClear=stageClear;window.__exportReport=exportReport;window.__skin=skinOf;window.__pool=enabledPool;window.__import=importInto;window.__order=campaignOrder;window.__theme=function(){return TH;};})();\n');
fs.writeFileSync(path.join(TMP, 'src/app.js'), app, 'utf8');
const baseHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const AUTO = 'setInterval(function(){var G=window.__G;if(!G||G.state!=="playing")return;var best=null;for(var k=0;k<G.enemies.length;k++){var e=G.enemies[k];if(!best||e.x<best.x)best=e;}if(best&&G.player.lane!==best.lane)window.__setLane(best.lane);if(G.target)window.__type(G.target.word.charAt(G.target.typed));},110);';
const CASES = [
  ['首页与词库', 3500, 'setTimeout(function(){document.body.setAttribute("data-out",JSON.stringify({books:Object.keys(window.__BOOKS).length,plays:document.querySelectorAll("#playSeg button").length,opts:document.querySelectorAll("#campaignBook option").length,sents:Object.keys(window.__SENT||{}).length,icons:document.querySelectorAll(".hud-ico svg").length}));},250);',
    (o) => o.books === 7 && o.plays === 5 && o.opts >= 7 && o.sents > 5000 && o.icons === 4],
  ['设置与涂装', 3500, 'document.getElementById("openSet").click();setTimeout(function(){document.body.setAttribute("data-out",JSON.stringify({skins:document.querySelectorAll("#skList .sk-btn").length,skin:window.__skin?window.__skin().name:""}));},250);',
    (o) => o.skins === 4],
  ['词书词库联动', 3500, 'document.getElementById("campaignBook").value="junior";document.getElementById("campaignBook").dispatchEvent(new Event("change"));' +
    'var a={bk:window.__P.campaignBook,pool:window.__pool().length,junior:window.__P.banks.junior.enabled,cet4:window.__P.banks.cet4.enabled};' +
    'document.getElementById("campaignBook").value="cet4";document.getElementById("campaignBook").dispatchEvent(new Event("change"));' +
    'window.__import("cet4","zzzzword 测试补充词");var o=window.__order("cet4");' +
    'document.body.setAttribute("data-out",JSON.stringify({a:a,back:window.__P.campaignBook,pool:window.__pool().length,last:o[o.length-1][0],err:window.__err}));',
    (o) => o.a.bk === 'junior' && o.a.pool === 1973 && o.a.junior && !o.a.cet4 && o.back === 'cet4' && o.pool === 4464 && o.last === 'zzzzword'],
  ['关卡地图', 3500, 'document.getElementById("openMap").click();setTimeout(function(){document.body.setAttribute("data-out",JSON.stringify({nodes:document.querySelectorAll(".map-node").length}));},250);',
    (o) => o.nodes === 5],
  ['关卡预习', 3500, 'document.getElementById("openPreview").click();setTimeout(function(){document.body.setAttribute("data-out",JSON.stringify({rows:document.querySelectorAll("#pvList .pv-row").length}));},250);',
    (o) => o.rows === 20],
  ['打卡日历', 3500, 'document.getElementById("streakBox").click();setTimeout(function(){document.body.setAttribute("data-out",JSON.stringify({cells:document.querySelectorAll("#calGrid .cal-cell").length,out:document.querySelectorAll("#calGrid .cal-cell.out").length}));},250);',
    (o) => o.cells === 42 && o.out > 0],
  ['等级档案', 3500, 'document.getElementById("pilotBox").click();setTimeout(function(){document.body.setAttribute("data-out",JSON.stringify({ranks:document.querySelectorAll(".lv-rank").length,path:document.querySelectorAll(".lv-p").length}));},250);',
    (o) => o.ranks === 5 && o.path >= 15],
  ['学习报告', 3500, 'document.getElementById("streakBox").click();setTimeout(function(){document.querySelector("#calTabs button[data-tab=report]").click();setTimeout(function(){document.body.setAttribute("data-out",JSON.stringify({cells:document.querySelectorAll("#rpGrid .rp-cell").length,books:document.querySelectorAll("#rpBooks .rp-bk").length,bars:document.querySelectorAll("#rpBars .rp-col").length}));},200);},250);',
    (o) => o.cells === 4 && o.books === 7 && o.bars >= 6],
  ['单词例句', 4000, 'document.getElementById("openWords").click();setTimeout(function(){var inp=document.getElementById("wdSearch");inp.value="abandon";inp.dispatchEvent(new Event("input"));setTimeout(function(){var r=document.querySelector("#wdList .wd-row");if(r)r.click();setTimeout(function(){document.body.setAttribute("data-out",JSON.stringify({shown:!document.getElementById("wdSentSec").classList.contains("hidden"),items:document.querySelectorAll("#wdSent .wd-sent-item").length}));},200);},200);},250);',
    (o) => o.shown && o.items >= 1],
  ['战报图片', 4000, 'document.getElementById("startBtn").click();setTimeout(function(){var G=window.__G;' +
    'G.score=4860;G.kills=8;G.destroyed=9;G.maxCombo=46;G.lives=5;G.lettersCorrect=62;G.lettersWrong=4;G.time=73.4;G.bossPhase="done";window.__stageClear();' +
    'setTimeout(function(){var orig=HTMLAnchorElement.prototype.click,url="";HTMLAnchorElement.prototype.click=function(){url=this.href||"";};' +
    'window.__exportReport(true);HTMLAnchorElement.prototype.click=orig;' +
    'document.body.setAttribute("data-out",JSON.stringify({png:url.slice(0,22),len:url.length}));},250);},400);',
    (o) => o.png === 'data:image/png;base64,' && o.len > 100000],
  ['周挑战', 4000, 'document.querySelector("#playSeg button[data-play=weekly]").click();setTimeout(function(){document.getElementById("startBtn").click();setTimeout(function(){var G=window.__G;document.body.setAttribute("data-out",JSON.stringify({weekly:G.weekly,list:G.stageList.length,goal:G.goal,err:window.__err}));},250);},150);',
    (o) => o.weekly && o.list === 30 && o.goal === 60],
  ['上帝模式', 4500, 'document.querySelector("#playSeg button[data-play=god]").click();setTimeout(function(){document.getElementById("startBtn").click();setTimeout(function(){var G=window.__G;document.getElementById("godWord").value="resilience";document.getElementById("godSpawn").click();var ok=G.enemies.some(function(e){return e.word==="resilience";});document.getElementById("godExit").click();document.body.setAttribute("data-out",JSON.stringify({spawned:ok,panel:document.getElementById("godPanel").classList.contains("hidden"),kills:window.__P.kills}));},400);},150);',
    (o) => o.spawned && o.panel && o.kills === 0],
  ['无尽模式', 12000, 'document.querySelector("#playSeg button[data-play=endless]").click();setTimeout(function(){document.getElementById("startBtn").click();' + AUTO + 'setTimeout(function(){var G=window.__G;G.lives=0;window.__gameOver();setTimeout(function(){document.body.setAttribute("data-out",JSON.stringify({endless:G.endless,title:document.getElementById("overTitle").innerText,best:window.__P.endless.bestKills>=0,cleared:window.__P.cleared}));},200);},4000);},150);',
    (o) => o.endless && o.title === '无尽挑战结束' && o.cleared === 0]
];
if (!QUICK) {
  CASES.push(['闯关完整通关', 180000,
    'document.getElementById("startBtn").click();' + AUTO +
    'setInterval(function(){var G=window.__G;if(!G)return;document.body.setAttribute("data-out",JSON.stringify({state:G.state,goal:G.goal,kills:G.kills,boss:G.bossPhase,cleared:window.__P.cleared}));},200);',
    (o) => o.state === 'clear' && o.boss === 'done' && o.cleared === 1]);
}

let fail = 0;
CASES.forEach(([name, budget, body, check], i) => {
  const harness = '<script>window.__err="";window.onerror=function(m,s,l,c){window.__err=String(m)+" @"+l+":"+c;};' +
    'window.addEventListener("load",function(){setTimeout(function(){' + body + '},350);});<\/script>';
  const file = path.join(TMP, 'case' + i + '.html');
  fs.writeFileSync(file, baseHtml.replace('</body>', harness + '</body>'), 'utf8');
  const profile = path.join(TMP, 'p' + i);
  let dom = '';
  try {
    dom = execFileSync(CHROME, [
      '--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--mute-audio',
      '--user-data-dir=' + profile, '--window-size=1440,900',
      '--virtual-time-budget=' + budget, '--dump-dom', 'file:///' + file.replace(/\\/g, '/')
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 32 * 1024 * 1024, timeout: 400000 });
  } catch (e) {
    console.log('FAIL  ' + name + ' · 浏览器执行失败：' + e.message);
    fail++;
    return;
  }
  const m = dom.match(/data-out="([^"]*)"/);
  let o = {};
  try { o = JSON.parse(m[1].replace(/&quot;/g, '"')); } catch (e) {}
  const ok = !o.err && check(o);
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (ok ? '' : ' · ' + JSON.stringify(o)));
  if (!ok) fail++;
});
console.log('\n' + (CASES.length - fail) + ' / ' + CASES.length + ' 通过');
fs.rmSync(TMP, { recursive: true, force: true });
process.exit(fail ? 1 : 0);
