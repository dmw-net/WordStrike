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
    'window.__G=G;window.__P=P;window.__type=typeChar;window.__setLane=setLane;window.__gameOver=gameOver;window.__stageClear=stageClear;window.__exportReport=exportReport;window.__skin=skinOf;window.__skinById=skinById;window.__pool=enabledPool;window.__import=importInto;window.__order=campaignOrder;window.__theme=function(){return TH;};window.__activateSkill=activateSkill;window.__startStage=startStage;window.__renderHome=renderHome;window.__dictOf=dictOf;window.__sortedBooks=function(){var n=0;for(var k in campaignCache)if(campaignCache[k])n++;return n;};window.__modalCount=function(){return openModalCount;};})();\n');
fs.writeFileSync(path.join(TMP, 'src/app.js'), app, 'utf8');
const baseHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const AUTO = 'setInterval(function(){var G=window.__G;if(!G||G.state!=="playing")return;var best=null;for(var k=0;k<G.enemies.length;k++){var e=G.enemies[k];if(!best||e.x<best.x)best=e;}if(best&&G.player.lane!==best.lane)window.__setLane(best.lane);if(G.target)window.__type(G.target.word.charAt(G.target.typed));},110);';
const CASES = [
  ['首页与词库', 3500, 'setTimeout(function(){var d=window.__dictOf("boat"),dn=window.__dictOf("zzzznotaword");document.body.setAttribute("data-out",JSON.stringify({books:Object.keys(window.__BOOKS).length,plays:document.querySelectorAll("#playSeg button").length,opts:document.querySelectorAll("#campaignBook option").length,sents:Object.keys(window.__SENT||{}).length,icons:document.querySelectorAll(".hud-ico svg").length,sortedAtBoot:window.__sortedBooks(),dictOk:!!(d&&d.p&&d.t)&&dn===null,modalCount:window.__modalCount()}));},250);',
    (o) => o.books === 7 && o.plays === 5 && o.opts >= 7 && o.sents > 5000 && o.icons === 4 && o.sortedAtBoot === 0 && o.dictOk && o.modalCount === 0],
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
  ['单词例句', 5000, 'document.getElementById("openWords").click();setTimeout(function(){var inp=document.getElementById("wdSearch");inp.value="abandon";inp.dispatchEvent(new Event("input"));setTimeout(function(){var r=document.querySelector("#wdList .wd-row");if(r)r.click();setTimeout(function(){var shown=!document.getElementById("wdSentSec").classList.contains("hidden"),items=document.querySelectorAll("#wdSent .wd-sent-item").length,mcStacked=window.__modalCount();document.getElementById("wdClose").click();var mcAfterDetail=window.__modalCount();document.getElementById("wordsClose").click();var cleared=document.getElementById("wdList").childNodes.length===0,mcClosed=window.__modalCount();document.getElementById("openWords").click();setTimeout(function(){document.body.setAttribute("data-out",JSON.stringify({shown:shown,items:items,mcStacked:mcStacked,mcAfterDetail:mcAfterDetail,cleared:cleared,reopened:document.querySelectorAll("#wdList .wd-row").length,mcClosed:mcClosed,mcReopen:window.__modalCount(),err:window.__err}));},250);},200);},200);},250);',
    (o) => o.shown && o.items >= 1 && o.mcStacked === 2 && o.mcAfterDetail === 1 && o.cleared && o.reopened >= 1 && o.mcClosed === 0 && o.mcReopen === 1],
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
  ,
  ['护盾脉冲与拦截', 5000, 'document.getElementById("startBtn").click();setTimeout(function(){var G=window.__G;G.skillCharge=100;window.__activateSkill();var activated=G.aegisHits===1&&G.skillCharge===0;G.combo=7;G.lives=5;var e=G.enemies[0];e.lane=0;e.x=180;G.player.lane=2;G.player.y=200;setTimeout(function(){document.body.setAttribute("data-out",JSON.stringify({activated:activated,lives:G.lives,combo:G.combo,shieldLeft:G.aegisHits,err:window.__err}));},250);},300);',
    (o) => o.activated && o.lives === 5 && o.combo === 7 && o.shieldLeft === 0],
  ['字母 e 与技能热键不冲突', 5000, 'document.getElementById("startBtn").click();setTimeout(function(){var G=window.__G,e=G.target||G.enemies[0],oldW=e.word,oldT=e.typed;e.word="even";e.typed=0;G.target=e;G.skillCharge=50;window.dispatchEvent(new KeyboardEvent("keydown",{key:"e"}));var typedE=e.typed===1,chargeGrew=G.skillCharge>50&&G.aegisHits===0;e.word=oldW;e.typed=oldT;G.skillCharge=100;var t0=e.typed;window.dispatchEvent(new KeyboardEvent("keydown",{key:"Shift"}));var shiftOk=e.typed===t0&&G.aegisHits===1;G.skillCharge=100;window.dispatchEvent(new KeyboardEvent("keydown",{key:"Tab"}));var tabOk=e.typed===t0&&G.aegisHits===1;document.body.setAttribute("data-out",JSON.stringify({typedE:typedE,chargeGrew:chargeGrew,shiftOk:shiftOk,tabOk:tabOk,err:window.__err}));},250);',
    (o) => o.typedE && o.chargeGrew && o.shiftOk && o.tabOk],
  ['机库星核购买与换色', 5000, 'window.__P.level=3;window.__P.cores=300;window.__P.skins={sky:true};document.getElementById("openHangar").click();document.querySelector("[data-paint-id=crimson]").click();document.getElementById("hangarAction").click();var a=document.createElement("canvas"),b=document.createElement("canvas");a.width=b.width=200;a.height=b.height=100;window.WS_SPRITES.drawHangar(a,1,{id:"sky"});window.WS_SPRITES.drawHangar(b,1,{id:"crimson",ch:0.96,ah:0.02});var da=a.getContext("2d").getImageData(0,0,200,100).data,db=b.getContext("2d").getImageData(0,0,200,100).data,diff=0;for(var i=0;i<da.length;i+=4){if(Math.abs(da[i]-db[i])+Math.abs(da[i+1]-db[i+1])>20)diff++;}document.body.setAttribute("data-out",JSON.stringify({cores:window.__P.cores,skin:window.__P.skin,owned:!!window.__P.skins.crimson,cards:document.querySelectorAll("#hangarGrid .paint-card").length,settingSkins:document.querySelectorAll("#skList .sk-btn").length,diff:diff,err:window.__err}));',
    (o) => o.cores === 90 && o.skin === 'crimson' && o.owned && o.cards === 8 && o.settingSkins === 4 && o.diff > 500],
  ['星域补给箱领取', 5000, 'window.__P.stageStars={1:3,2:3,3:2,4:1,5:1};window.__renderHome();var before=window.__P.cores,ready=document.getElementById("claimStarChest").classList.contains("ready");document.getElementById("claimStarChest").click();setTimeout(function(){var saved=JSON.parse(localStorage.getItem("wordstrike.v2"));document.body.setAttribute("data-out",JSON.stringify({gain:window.__P.cores-before,claimed:Object.keys(window.__P.starChests).length,saved:Object.keys(saved.starChests||{}).length,ready:ready}));},150);',
    (o) => o.ready && o.gain === 65 && o.claimed === 2 && o.saved >= 2],
  ['听力与看义显示规则', 5000, 'document.querySelector("#modeSeg button[data-mode=listen]").click();window.__startStage(1);setTimeout(function(){var listenHidden=document.getElementById("hudMeaning").classList.contains("hidden");document.querySelector("#modeSeg button[data-mode=meaning]").click();window.__startStage(1);var slots=Array.from(document.querySelectorAll("#wordSlots .ws")).map(function(e){return e.textContent;}).join("");var meaningShown=!document.getElementById("hudMeaning").classList.contains("hidden");document.querySelector("#modeSeg button[data-mode=word]").click();document.body.setAttribute("data-out",JSON.stringify({listenHidden:listenHidden,meaningShown:meaningShown,dots:slots.indexOf("·")>=0}));},250);',
    (o) => o.listenHidden && o.meaningShown && o.dots],
  ['精学提前结算保护', 5000, 'document.querySelector("#playSeg button[data-play=loop]").click();window.__startStage(1);window.__P.xp=0;window.__P.level=1;window.__G.score=400;window.__G.lettersCorrect=12;window.__G.lettersWrong=2;window.__stageClear();setTimeout(function(){document.body.setAttribute("data-out",JSON.stringify({stars:document.querySelectorAll("#clrStars .star.on").length,grade:document.querySelector("#clrGrade b").textContent,level:window.__P.level,cleared:window.__P.cleared,toast:document.getElementById("toast").classList.contains("show")}));},150);',
    (o) => o.stars === 0 && o.grade === 'C' && o.level === 1 && o.cleared === 0 && !o.toast]
  ,
  ['王牌白与苍穹蓝机身保真', 6000, '(async function(){var img=new Image();img.src=window.__WS_ART.player;await img.decode();var oc=document.createElement("canvas");oc.width=640;oc.height=391;var og=oc.getContext("2d");og.drawImage(img,0,0);var od=og.getImageData(0,0,640,391).data;' +
    'function draw(sk){var c=document.createElement("canvas");c.width=640;c.height=391;var g=c.getContext("2d");window.WS_SPRITES.drawShip(g,"player",320,195.5,640,{skin:sk,time:0,thrust:0});return g.getImageData(0,0,640,391).data;}' +
    'function outside(x,y){if(x>=300&&x<=565&&y>=100&&y<=215)return false;if(x>=145&&x<=250&&y>=15&&y<=105)return false;if(x>=145&&x<=250&&y>=285&&y<=375)return false;if(x>=565&&x<=595&&y>=165&&y<=215)return false;return true;}' +
    'var sd=draw(window.__skinById("sky")),ad=draw(window.__skinById("ace")),skyDiff=0,hullDiff=0,checked=0,aceCyan=0,cr=0,cb=0,cn=0,i,x,y,r,gg,b;' +
    'for(y=0;y<391;y++)for(x=0;x<640;x++){i=(y*640+x)*4;if(od[i+3]<250)continue;if(sd[i]!==od[i]||sd[i+1]!==od[i+1]||sd[i+2]!==od[i+2])skyDiff++;if(outside(x,y)){checked++;if(Math.abs(ad[i]-od[i])+Math.abs(ad[i+1]-od[i+1])+Math.abs(ad[i+2]-od[i+2])>2)hullDiff++;}}' +
    'for(y=130;y<175;y++)for(x=355;x<470;x++){i=(y*640+x)*4;r=ad[i];gg=ad[i+1];b=ad[i+2];if(b>r+20&&b>gg+10)aceCyan++;cr+=r;cb+=b;cn++;}' +
    'document.body.setAttribute("data-out",JSON.stringify({skyDiff:skyDiff,hullDiff:hullDiff,checked:checked,aceCyan:aceCyan,avgR:Math.round(cr/cn),avgB:Math.round(cb/cn),err:window.__err}));})().catch(function(e){document.body.setAttribute("data-out",JSON.stringify({err:String(e)}));});',
    (o) => o.skyDiff === 0 && o.hullDiff === 0 && o.checked > 50000 && o.aceCyan === 0 && o.avgR >= o.avgB]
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
