(function () {
  'use strict';

  /* =====================================================================
     常量与工具
     ===================================================================== */
  var W = 1000, H = 640, LANES = 5, TOP = 78, BOT = 628, LANE_H = (BOT - TOP) / LANES;
  var PLAYER_X = 112, BREACH_X = 188;
  var TRACER_FLY = 0.14, TRACER_LIFE = 0.34; // 飞行不变速，命中后字母停留淡出
  var CFG = { odTime: 4.0, odEvery: 12, lives: 5, baseSpeed: 80, speedPerStage: 6,
    baseSpawn: 2.55, spawnDecay: 0.14, minSpawn: 1.2, bossBreachLoss: 2,
    // 压制场：拼对字母时，除锁定目标外的其余敌机短暂弱减速
    fieldSlow: 0.78, fieldSlowHi: 0.70, fieldComboAt: 12, fieldTime: 0.7,
    skillPerLetter: 5.0, skillSlowTime: 5.5,
    // 关卡旗舰：护盾层数、速度倍率、旗舰战期间普通敌机的刷新放宽倍率
    bossShield: 2, bossSpeedMul: 0.62, bossSpawnMul: 1.6 };
  var FONT_WORD = '700 23px "Barlow Condensed","Bahnschrift","Trebuchet MS","Segoe UI",Arial,sans-serif';
  var FONT_BOSS = '700 27px "Barlow Condensed","Bahnschrift","Trebuchet MS","Segoe UI",Arial,sans-serif';
  var FONT_UI = '"Segoe UI","PingFang SC","Microsoft YaHei UI","Microsoft YaHei",system-ui,sans-serif';
  var FONT_NUM = '"Barlow Condensed","Bahnschrift","DIN Alternate","Segoe UI",Roboto,Arial,sans-serif';
  var SAVE_KEY = 'wordstrike.v2';
  var OLD_KEY = 'wordstrike.v1';

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function laneY(i) { return TOP + LANE_H * (i + 0.5); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
  function fmtNum(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (m) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]; }); }

  /* =====================================================================
     词库数据
     ===================================================================== */
  var BUILTIN = [
    ['cat', '猫'], ['dog', '狗'], ['sun', '太阳'], ['cup', '杯子'], ['box', '盒子'], ['key', '钥匙'],
    ['map', '地图'], ['pen', '钢笔'], ['bus', '公共汽车'], ['hat', '帽子'], ['red', '红色'], ['egg', '鸡蛋'],
    ['ant', '蚂蚁'], ['bag', '包'], ['ice', '冰'], ['joy', '快乐'], ['oak', '橡树'], ['sky', '天空'],
    ['book', '书'], ['tree', '树'], ['fish', '鱼'], ['milk', '牛奶'], ['rain', '雨'], ['bird', '鸟'],
    ['moon', '月亮'], ['door', '门'], ['blue', '蓝色'], ['star', '星星'], ['wind', '风'], ['cake', '蛋糕'],
    ['ship', '船'], ['gold', '黄金'], ['frog', '青蛙'], ['lamp', '台灯'], ['leaf', '叶子'], ['nose', '鼻子'],
    ['rose', '玫瑰'], ['snow', '雪'], ['song', '歌'], ['wall', '墙'], ['wolf', '狼'], ['hand', '手'],
    ['apple', '苹果'], ['water', '水'], ['house', '房子'], ['green', '绿色'], ['train', '火车'], ['cloud', '云'],
    ['music', '音乐'], ['tiger', '老虎'], ['bread', '面包'], ['dream', '梦想'], ['light', '光'], ['river', '河流'],
    ['happy', '快乐的'], ['smile', '微笑'], ['plant', '植物'], ['stone', '石头'], ['sugar', '糖'], ['table', '桌子'],
    ['beach', '海滩'], ['candy', '糖果'], ['chair', '椅子'], ['clock', '时钟'], ['dance', '跳舞'], ['earth', '地球'],
    ['grape', '葡萄'], ['heart', '心'], ['honey', '蜂蜜'], ['lemon', '柠檬'], ['night', '夜晚'], ['ocean', '海洋'],
    ['piano', '钢琴'], ['queen', '女王'], ['snake', '蛇'], ['space', '太空'], ['storm', '风暴'], ['sweet', '甜的'],
    ['tower', '塔'], ['whale', '鲸鱼'],
    ['orange', '橙子'], ['school', '学校'], ['garden', '花园'], ['friend', '朋友'], ['summer', '夏天'],
    ['winter', '冬天'], ['yellow', '黄色'], ['monkey', '猴子'], ['flower', '花'], ['silver', '银色的'],
    ['planet', '行星'], ['bridge', '桥'], ['market', '市场'], ['pocket', '口袋'], ['animal', '动物'],
    ['banana', '香蕉'], ['camera', '相机'], ['candle', '蜡烛'], ['castle', '城堡'], ['coffee', '咖啡'],
    ['dragon', '龙'], ['forest', '森林'], ['island', '岛屿'], ['jacket', '夹克'], ['kitten', '小猫'],
    ['mirror', '镜子'], ['pencil', '铅笔'], ['rabbit', '兔子'], ['rocket', '火箭'], ['singer', '歌手'],
    ['spring', '春天'], ['sunset', '日落'], ['target', '目标'], ['turtle', '乌龟'],
    ['rainbow', '彩虹'], ['morning', '早晨'], ['freedom', '自由'], ['holiday', '假日'], ['library', '图书馆'],
    ['picture', '图片'], ['machine', '机器'], ['journey', '旅程'], ['thunder', '雷声'], ['silence', '寂静'],
    ['teacher', '老师'], ['village', '村庄'], ['airport', '机场'], ['balance', '平衡'], ['captain', '船长'],
    ['crystal', '水晶'], ['diamond', '钻石'], ['evening', '傍晚'], ['feather', '羽毛'], ['giraffe', '长颈鹿'],
    ['harvest', '收获'], ['iceberg', '冰山'], ['lantern', '灯笼'], ['mystery', '谜'], ['octopus', '章鱼'],
    ['painter', '画家'], ['penguin', '企鹅'], ['pyramid', '金字塔'], ['sunrise', '日出'], ['whisper', '低语'],
    ['mountain', '山'], ['birthday', '生日'], ['sunshine', '阳光'], ['elephant', '大象'], ['hospital', '医院'],
    ['painting', '绘画'], ['treasure', '宝藏'], ['notebook', '笔记本'], ['umbrella', '雨伞'], ['sandwich', '三明治'],
    ['airplane', '飞机'], ['calendar', '日历'], ['computer', '电脑'], ['daughter', '女儿'], ['delicious', '美味的'],
    ['festival', '节日'], ['football', '足球'], ['keyboard', '键盘'], ['language', '语言'], ['november', '十一月'],
    ['password', '密码'], ['princess', '公主'], ['question', '问题'], ['snowball', '雪球'], ['starfish', '海星'],
    ['tomorrow', '明天'], ['vacation', '假期'],
    ['adventure', '冒险'], ['beautiful', '美丽的'], ['wonderful', '精彩的'], ['chocolate', '巧克力'],
    ['knowledge', '知识'], ['butterfly', '蝴蝶'], ['education', '教育'], ['vegetable', '蔬菜'], ['yesterday', '昨天'],
    ['breakfast', '早餐'], ['classroom', '教室'], ['dangerous', '危险的'], ['different', '不同的'], ['direction', '方向'],
    ['furniture', '家具'], ['happiness', '幸福'], ['important', '重要的'], ['landscape', '风景'], ['newspaper', '报纸'],
    ['passenger', '乘客'], ['telephone', '电话'],
    ['strawberry', '草莓'], ['dictionary', '词典'], ['university', '大学'], ['experience', '经验'],
    ['technology', '科技'], ['restaurant', '餐馆'], ['basketball', '篮球'], ['government', '政府'],
    ['background', '背景'], ['playground', '操场'], ['instrument', '乐器'], ['watermelon', '西瓜'],
    ['temperature', '温度'], ['environment', '环境'], ['imagination', '想象力'], ['celebration', '庆祝'],
    ['information', '信息'], ['electricity', '电']
  ];

  function parseEmbedded(str) {
    var out = [];
    if (!str) return out;
    var parts = String(str).split('|');
    for (var i = 0; i < parts.length; i++) {
      var s = parts[i], sp = s.indexOf(' ');
      if (sp > 0) out.push([s.slice(0, sp), s.slice(sp + 1)]);
    }
    return out;
  }
  // 7 本内嵌词书（来源 KyleBing/english-vocabulary，BSD-3-Clause）：初中 / 高中 / 四级 / 六级 / 考研 / 托福 / SAT
  var EMB_BOOKS = window.__BOOKS || {};
  var BOOK_STOCK = {
    junior: parseEmbedded(EMB_BOOKS.junior),
    senior: parseEmbedded(EMB_BOOKS.senior),
    cet4: parseEmbedded(EMB_BOOKS.cet4),
    cet6: parseEmbedded(EMB_BOOKS.cet6),
    kaoyan: parseEmbedded(EMB_BOOKS.kaoyan),
    toefl: parseEmbedded(EMB_BOOKS.toefl),
    sat: parseEmbedded(EMB_BOOKS.sat)
  };

  // 词典数据（ECDICT，MIT）：与 BOOK_STOCK 平行的数组，值为 "音标|标签|词形"
  var EMB_DICT = window.__DICT || {};
  // 词典按需解析：索引只存整数位置，首次查词时才建立；对象仅为实际查过的词创建（避免启动拆 3.3 万字符串）
  var DICT_POS = null, DICT_KEYS = [], DICT_CACHE = Object.create(null);
  function ensureDictIndex() {
    if (DICT_POS) return;
    DICT_POS = Object.create(null); DICT_KEYS.length = 0;
    var names = ['junior', 'senior', 'cet4', 'cet6', 'kaoyan', 'toefl', 'sat'], i, b, arr, darr, w;
    for (var n = 0; n < names.length; n++) {
      b = names[n]; arr = BOOK_STOCK[b]; darr = EMB_DICT[b];
      if (!arr || !darr) continue;
      var bi = DICT_KEYS.length; DICT_KEYS.push(b);
      for (i = 0; i < arr.length; i++) {
        if (!darr[i]) continue;
        w = arr[i][0];
        if (w) DICT_POS[w.toLowerCase()] = bi * 100000 + i + 1;
      }
    }
  }
  var TAG_NAME = { z: '中考', g: '高考', '4': '四级', '6': '六级', k: '考研', t: '托福', i: '雅思', e: 'GRE' };
  var EX_NAME = { s: '复数', p: '过去式', d: '过去分词', i: '现在分词', '3': '三单', r: '比较级', t: '最高级' };
  function dictOf(word) {
    var w = String(word).toLowerCase();
    if (w in DICT_CACHE) return DICT_CACHE[w] || null;
    ensureDictIndex();
    var code = DICT_POS[w], out = null;
    if (code) {
      var n = code - 1, bi = Math.floor(n / 100000), idx = n % 100000;
      var raw = (EMB_DICT[DICT_KEYS[bi]] || [])[idx];
      if (raw) { var p = raw.split('|'); out = { p: p[0] || '', t: p[1] || '', x: p[2] || '' }; }
    }
    DICT_CACHE[w] = out || false;
    return out;
  }
  function tagHtml(word) {
    var d = dictOf(word), out = '', i;
    if (!d || !d.t) return out;
    for (i = 0; i < d.t.length; i++) {
      var n = TAG_NAME[d.t.charAt(i)];
      if (n) out += '<span class="tag-chip">' + n + '</span>';
    }
    return out;
  }
  function exHtml(word) {
    var d = dictOf(word), out = '';
    if (!d || !d.x) return out;
    d.x.split('/').forEach(function (seg) {
      var i = seg.indexOf(':');
      if (i < 0) return;
      var k = seg.slice(0, i), v = seg.slice(i + 1);
      out += '<span class="ex-item"><i>' + (EX_NAME[k] || k) + '</i>' + esc(v) + '</span>';
    });
    return out;
  }

  var BANKS = {
    builtin: { name: '内置精选', badge: 'CORE', desc: '常用基础词，适合热身', group: '基础' },
    junior: { name: '初中词汇', badge: 'JUNIOR', desc: '初中英语词汇', group: '升学' },
    senior: { name: '高中词汇', badge: 'SENIOR', desc: '高中 / 高考词汇', group: '升学' },
    cet4: { name: '四级词汇', badge: 'CET-4', desc: '大学英语四级词汇', group: '考试' },
    cet6: { name: '六级词汇', badge: 'CET-6', desc: '大学英语六级词汇', group: '考试' },
    kaoyan: { name: '考研词汇', badge: 'KAOYAN', desc: '考研英语大纲词汇', group: '考试' },
    toefl: { name: '托福词汇', badge: 'TOEFL', desc: '托福核心词汇', group: '考试' },
    sat: { name: 'SAT 词汇', badge: 'SAT', desc: 'SAT 高频词汇', group: '考试' },
    custom: { name: '自定义词库', badge: 'CUSTOM', desc: '导入你自己的单词表', group: '自定义' }
  };
  var BANK_ORDER = ['builtin', 'junior', 'senior', 'cet4', 'cet6', 'kaoyan', 'toefl', 'sat', 'custom'];

  /* =====================================================================
     存档与档案
     ===================================================================== */
  function defaultProfile() {
    return {
      dataVer: 8,
      campaignBook: 'cet6', campaign: {}, checkins: {}, makeup: 0, seenMech: {},
      endless: { bestScore: 0, bestTime: 0, bestKills: 0, bestCombo: 0 },
      loopClears: 0, weeklyClears: 0, weekly: {}, skin: 'sky',
      xp: 0, level: 1, totalScore: 0, plays: 0, kills: 0, bosses: 0, cleared: 0, selStage: 1,
      cores: 0, skins: { sky: true }, starChests: {},
      bestScore: 0, bestCombo: 0, bestAcc: 0, listenClears: 0, threeStars: 0,
      review: false, daily: { date: '', kills: 0, clears: 0, combo: 0, claimed: [false, false, false] },
      streak: { n: 0, last: '' },
      stageStars: {}, ach: {}, words: {},
      banks: {
        builtin: { enabled: true, words: [] },
        junior: { enabled: false, words: [] },
        senior: { enabled: false, words: [] },
        cet4: { enabled: false, words: [] },
        cet6: { enabled: true, words: [] },
        kaoyan: { enabled: false, words: [] },
        toefl: { enabled: false, words: [] },
        sat: { enabled: false, words: [] },
        custom: { enabled: false, words: [] }
      },
      settings: { voiceOn: true, sfxOn: true, musicOn: true, mode: 'word', playMode: 'stage', reduceMotion: false,
        musicVol: 0.5, sfxVol: 0.9, voiceVol: 1, rate: 0.95, speakMeaning: true, voiceName: 'auto', accent: 'auto', uiTheme: 'amber' }
    };
  }
  var P = defaultProfile();

  function loadProfile() {
    var raw = null;
    try { raw = window.localStorage.getItem(SAVE_KEY); } catch (e) {}
    if (raw) {
      try {
        var o = JSON.parse(raw);
        var d = defaultProfile();
        var k;
        for (k in d) { if (typeof d[k] !== 'object' && o[k] !== undefined && typeof o[k] === typeof d[k]) P[k] = o[k]; }
        if (o.banks) { for (k in d.banks) { if (o.banks[k]) { P.banks[k].enabled = !!o.banks[k].enabled; if (Array.isArray(o.banks[k].words)) P.banks[k].words = o.banks[k].words; } } }
        if (o.settings) {
          var sd = d.settings, so = o.settings, sk, dv;
          for (sk in sd) {
            if (so[sk] === undefined) continue;
            dv = sd[sk];
            if (typeof dv === 'boolean') P.settings[sk] = !!so[sk];
            else if (typeof dv === 'number') { var num = Number(so[sk]); if (isFinite(num)) P.settings[sk] = num; }
            else if (typeof dv === 'string') P.settings[sk] = String(so[sk]);
          }
          if (so.mode === undefined && so.listenMode) P.settings.mode = 'listen';
          if (['word', 'listen', 'meaning'].indexOf(P.settings.mode) < 0) P.settings.mode = 'word';
          if (['stage', 'loop', 'god', 'endless', 'weekly'].indexOf(P.settings.playMode) < 0) P.settings.playMode = 'stage';
          if (['auto', 'us', 'uk'].indexOf(P.settings.accent) < 0) P.settings.accent = 'auto';
          P.settings.rate = clamp(Number(P.settings.rate) || 0.95, 0.6, 1.4);
          var mv = Number(P.settings.musicVol), sv = Number(P.settings.sfxVol), vv = Number(P.settings.voiceVol);
          P.settings.musicVol = isFinite(mv) ? clamp(mv, 0, 1) : 0.5;
          P.settings.sfxVol = isFinite(sv) ? clamp(sv, 0, 1) : 0.9;
          P.settings.voiceVol = isFinite(vv) ? clamp(vv, 0, 1) : 1;
        }
        if (o.stageStars) P.stageStars = o.stageStars;
        if (o.campaignBook && BOOK_STOCK[o.campaignBook]) P.campaignBook = o.campaignBook;
        if (o.campaign && typeof o.campaign === 'object') P.campaign = o.campaign;
        if (o.ach) P.ach = o.ach;
        if (o.words) P.words = o.words;
        if (o.daily && typeof o.daily === 'object') {
          P.daily = { date: o.daily.date || '', kills: o.daily.kills || 0, clears: o.daily.clears || 0, combo: o.daily.combo || 0,
            claimed: Array.isArray(o.daily.claimed) ? [!!o.daily.claimed[0], !!o.daily.claimed[1], !!o.daily.claimed[2]] : [false, false, false],
            fullReward: !!o.daily.fullReward };
        }
        if (o.streak && typeof o.streak === 'object') P.streak = { n: o.streak.n || 0, last: o.streak.last || '' };
        if (o.checkins && typeof o.checkins === 'object') P.checkins = o.checkins;
        if (o.skins && typeof o.skins === 'object') {
          for (var skId in o.skins) if (o.skins[skId]) P.skins[skId] = true;
        }
        if (o.starChests && typeof o.starChests === 'object') P.starChests = o.starChests;
        P.cores = Math.max(0, Number(P.cores) || 0);
        P.makeup = Math.max(0, Number(o.makeup) || 0);
        if (o.seenMech && typeof o.seenMech === 'object') P.seenMech = o.seenMech;
        if (o.weekly && typeof o.weekly === 'object') P.weekly = o.weekly;
        P.loopClears = Math.max(0, Number(o.loopClears) || 0);
        P.weeklyClears = Math.max(0, Number(o.weeklyClears) || 0);
        if (o.skin) P.skin = o.skin;
        if (o.endless && typeof o.endless === 'object') {
          P.endless = { bestScore: o.endless.bestScore || 0, bestTime: o.endless.bestTime || 0,
            bestKills: o.endless.bestKills || 0, bestCombo: o.endless.bestCombo || 0 };
        }
        var dv = Number(o.dataVer) || 0;
        if (dv < 7) {
          if (dv < 3) migrateBankData();
          if (dv < 4) migrateWordStats();
          if (dv < 5) migrateCampaign();
          P.dataVer = 7;
          persist();
        }
        if (dv < 8) {
          // v6：默认语速提到 0.95，并开启「英文后朗读中文释义」
          if (P.settings.rate === 0.78) P.settings.rate = 0.95;
          P.settings.speakMeaning = true;
          P.dataVer = 8;
          persist();
        }
        return;
      } catch (e) {}
    }
    // 从 v1 迁移战绩
    try {
      var old = window.localStorage.getItem(OLD_KEY);
      if (old) {
        var v1 = JSON.parse(old);
        if (v1.best) P.bestScore = v1.best;
        if (v1.kills) P.kills = v1.kills;
        if (v1.bestCombo) P.bestCombo = v1.bestCombo;
        if (v1.bestWave) P.cleared = Math.max(0, v1.bestWave - 1);
        if (v1.voiceOn === false || v1.sfxOn === false) {
          P.settings.voiceOn = v1.voiceOn !== false;
          P.settings.sfxOn = v1.sfxOn !== false;
        }
        P.cleared = Math.min(P.cleared, 12);
        P.selStage = Math.min(P.cleared + 1, 99);
      }
    } catch (e) {}
  }
  function persist() {
    try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(P)); } catch (e) {}
  }

  // 旧存档升级：v2 及更早把整本词库的副本写进了存档；现在词书已内嵌，存档只保留用户自行导入的补充词
  function migrateBankData() {
    var k, key, arr, stock, set, i, out;
    for (k = 0; k < BANK_ORDER.length; k++) {
      key = BANK_ORDER[k];
      if (key === 'builtin' || key === 'custom') continue;
      stock = BOOK_STOCK[key];
      if (!stock) continue;
      set = {};
      for (i = 0; i < stock.length; i++) set[stock[i][0]] = 1;
      arr = P.banks[key].words || [];
      out = [];
      for (i = 0; i < arr.length; i++) if (arr[i] && arr[i][0] && !set[arr[i][0]]) out.push(arr[i]);
      P.banks[key].words = out;
    }
    P.dataVer = 3;
    persist();
  }

  // 旧存档升级（dataVer 4）：掌握从"击毁 1 次"改为"连续击毁 3 次且不漏线"
  function migrateWordStats() {
    var w, st, k, m;
    for (w in P.words) {
      if (!P.words.hasOwnProperty(w)) continue;
      st = P.words[w];
      if (!st || typeof st !== 'object') continue;
      k = st.k || 0; m = st.m || 0;
      if (typeof st.s !== 'number') {
        st.s = Math.min(MASTERY_NEED, k);
        if (m > 0) st.s = Math.min(st.s, MASTERY_NEED - 1);
      }
    }
    P.dataVer = 4;
    persist();
  }

  function bankWords(key) {
    if (key === 'builtin') return BUILTIN;
    var stock = BOOK_STOCK[key], extra = P.banks[key].words || [];
    if (!stock) return extra;
    if (!extra.length) return stock;
    return stock.concat(extra);
  }
  function bankCount(key) { return bankWords(key).length; }
  function bankMastered(key) {
    var arr = bankWords(key), n = 0, i, st;
    for (i = 0; i < arr.length; i++) {
      st = P.words[arr[i][0].toLowerCase()];
      if (isMastered(st)) n++;
    }
    return n;
  }

  /* =====================================================================
     等级 / 经验 / 成就
     ===================================================================== */
  function xpNeed(level) { return 100 + (level - 1) * 60; }
  function rankName(level) {
    if (level >= 15) return '王牌飞行员';
    if (level >= 10) return '高级飞行员';
    if (level >= 6) return '中级飞行员';
    if (level >= 3) return '初级飞行员';
    return '见习飞行员';
  }
  function addXP(amount) {
    var res = { gain: amount, from: P.level, to: P.level, leveled: false };
    P.xp += amount;
    while (P.xp >= xpNeed(P.level) && P.level < 99) { P.xp -= xpNeed(P.level); P.level++; res.leveled = true; }
    res.to = P.level;
    return res;
  }

  /* ---------- 每日挑战 / 连续天数 ---------- */
  function dateStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  var DAILY_TASKS = [
    { name: '击毁 10 个单词', goal: 10, xp: 30, cores: 10, get: function () { return P.daily.kills; } },
    { name: '通关 1 个关卡', goal: 1, xp: 40, cores: 15, get: function () { return P.daily.clears; } },
    { name: '达成 15 连击', goal: 15, xp: 30, cores: 10, get: function () { return P.daily.combo; } }
  ];
  function addCores(n) {
    n = Math.max(0, Math.round(Number(n) || 0));
    P.cores = Math.max(0, Math.round(Number(P.cores) || 0)) + n;
    if (typeof G !== 'undefined' && G && (G.state === 'playing' || G.state === 'over' || G.state === 'clear')) {
      G.coresEarned = (G.coresEarned || 0) + n;
    }
    return n;
  }
  function ensureDaily() {
    var today = dateStr();
    if (!P.daily || P.daily.date !== today) {
      P.daily = { date: today, kills: 0, clears: 0, combo: 0, claimed: [false, false, false], fullReward: false };
    }
    if (P.daily.fullReward === undefined) P.daily.fullReward = false;
  }
  function dailyCheck() {
    ensureDaily();
    var newlyDone = false;
    for (var i = 0; i < DAILY_TASKS.length; i++) {
      if (P.daily.claimed[i]) continue;
      if (DAILY_TASKS[i].get() >= DAILY_TASKS[i].goal) {
        P.daily.claimed[i] = true;
        newlyDone = true;
        var r = addXP(DAILY_TASKS[i].xp);
        addCores(DAILY_TASKS[i].cores);
        toast('每日任务达成 · <b>' + DAILY_TASKS[i].name + '</b> +' + DAILY_TASKS[i].xp + ' EXP · +' + DAILY_TASKS[i].cores + ' 星核');
        if (r.leveled) toast('等级提升 · Lv.' + r.to + ' ' + rankName(r.to));
        persist();
      }
    }
    if (P.daily.claimed[0] && P.daily.claimed[1] && P.daily.claimed[2] && !P.daily.fullReward) {
      P.daily.fullReward = true;
      recordCheckin('full', true);
      addCores(30);
      AudioSys.sfx('levelup');
      toast('满勤补给箱开启！额外奖励 <b>+30 星核</b>');
      persist();
    } else if (newlyDone) {
      persist();
    }
  }
  function touchStreak() {
    var today = dateStr();
    if (!P.checkins[today]) {
      P.checkins[today] = { kills: 0, clears: 0, full: false };
    }
    if (P.streak.last === today) { persist(); return; }
    var y = new Date(); y.setDate(y.getDate() - 1);
    P.streak.n = (P.streak.last === dateStr(y)) ? (P.streak.n || 0) + 1 : 1;
    P.streak.last = today;
    if (P.streak.n % 3 === 0) {
      P.makeup = (P.makeup || 0) + 1;
      toast('连续打卡 ' + P.streak.n + ' 天 · 奖励 <b>补签卡 ×1</b>');
    }
    persist();
  }
  function recordCheckin(field, val) {
    var today = dateStr();
    if (!P.checkins[today]) P.checkins[today] = { kills: 0, clears: 0, full: false };
    var c = P.checkins[today];
    if (field === 'full') c.full = true;
    else c[field] = Math.max(c[field] || 0, val);
  }
  function bumpCheckin(field, n) {
    var today = dateStr();
    if (!P.checkins[today]) P.checkins[today] = { kills: 0, clears: 0, full: false };
    var c = P.checkins[today];
    c[field] = (c[field] || 0) + n;
  }
  function recalcStreak() {
    var d = new Date(), today = dateStr(d), n = 0, last = '';
    if (!P.checkins[today]) d.setDate(d.getDate() - 1);
    while (P.checkins[dateStr(d)]) {
      last = dateStr(d); n++;
      d.setDate(d.getDate() - 1);
    }
    P.streak.n = n;
    P.streak.last = last || P.streak.last;
    persist();
  }
  function makeupCheckin(key) {
    if (!/^\d{4}-\d{1,2}-\d{1,2}$/.test(key)) return false;
    var now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var p = key.split('-'), target = new Date(+p[0], +p[1] - 1, +p[2]);
    var diff = Math.round((today - target) / DAY_MS);
    if (diff < 1 || diff > 30 || P.checkins[key]) return false;
    if ((P.makeup || 0) < 1) { toast('没有补签卡，连续打卡 3 天可获得 1 张'); return false; }
    P.makeup--;
    P.checkins[key] = { kills: 0, clears: 0, full: false, makeup: true };
    recalcStreak();
    renderCalendar();
    AudioSys.sfx('star');
    toast('已补签 <b>' + key + '</b>');
    return true;
  }
  function dueStats() {
    var now = Date.now(), end = now + 7 * DAY_MS, byDay = [0, 0, 0, 0, 0, 0, 0];
    var today = 0, week7 = 0, total = 0, w, st, dd;
    for (w in P.words) {
      if (!P.words.hasOwnProperty(w)) continue;
      st = P.words[w];
      if (!isMastered(st) || !st.due) continue;
      total++;
      if (st.due <= now) today++;
      if (st.due <= end) {
        week7++;
        dd = Math.max(0, Math.floor((st.due - now) / DAY_MS));
        byDay[Math.min(6, dd)]++;
      }
    }
    return { today: today, week7: week7, total: total, byDay: byDay };
  }

  var calState = { y: 0, m: 0 }, reportState = { tab: 'cal', range: 'week' };
  function openCalendar() {
    var now = new Date();
    calState.y = now.getFullYear(); calState.m = now.getMonth();
    renderCalendar();
    if (reportState.tab === 'report') renderReport();
    show(overlays.cal, true);
    AudioSys.sfx('ui');
  }
  function renderReport() {
    var now = new Date(), range = reportState.range, days = [], i, j, d, key, c;
    if (range === 'week') {
      var lead = (now.getDay() + 6) % 7;
      for (i = 0; i < 7; i++) {
        d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - lead + i);
        days.push({ key: dateStr(d), label: ['一', '二', '三', '四', '五', '六', '日'][i], future: d > now });
      }
    } else {
      var dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      for (i = 1; i <= dim; i++) {
        d = new Date(now.getFullYear(), now.getMonth(), i);
        days.push({ key: dateStr(d), label: String(i), future: d > now });
      }
    }
    var kills = 0, clears = 0, full = 0, mastered = 0, correct = 0, total = 0, checkinDays = 0;
    for (i = 0; i < days.length; i++) {
      if (days[i].future) continue;
      c = P.checkins[days[i].key];
      if (!c) continue;
      checkinDays++;
      kills += c.kills || 0; clears += c.clears || 0; mastered += c.mastered || 0;
      correct += c.correct || 0; total += c.total || 0;
      if (c.full) full++;
    }
    var acc = total ? Math.round(correct / total * 100) : 0;
    $('rpLabel').textContent = range === 'week' ? '本周学习概览 · 数据来自每日打卡' : '本月学习概览 · 数据来自每日打卡';
    $('rpGrid').innerHTML =
      '<div class="rp-cell hl"><span class="k">击毁单词</span><span class="v">' + kills + '</span></div>' +
      '<div class="rp-cell"><span class="k">新增掌握</span><span class="v">' + mastered + '</span></div>' +
      '<div class="rp-cell gold"><span class="k">字母正确率</span><span class="v">' + acc + '%</span></div>' +
      '<div class="rp-cell"><span class="k">打卡 / 满勤</span><span class="v">' + checkinDays + '/' + full + '</span></div>';
    var groups = [];
    if (range === 'week') {
      for (i = 0; i < days.length; i++) {
        var dc = P.checkins[days[i].key];
        groups.push({ label: days[i].label, v: dc ? (dc.kills || 0) : 0 });
      }
    } else {
      for (i = 0; i < days.length; i += 5) {
        var sum = 0;
        for (j = i; j < Math.min(i + 5, days.length); j++) {
          var cc = P.checkins[days[j].key];
          if (cc) sum += cc.kills || 0;
        }
        groups.push({ label: (i + 1) + '-' + Math.min(i + 5, days.length), v: sum });
      }
    }
    var mx = 0;
    for (i = 0; i < groups.length; i++) mx = Math.max(mx, groups[i].v);
    var bh = '';
    for (i = 0; i < groups.length; i++) {
      var h = mx ? Math.max(3, Math.round(groups[i].v / mx * 56)) : 3;
      bh += '<div class="rp-col"><b>' + (groups[i].v || '') + '</b><i style="height:' + h + 'px"></i><span>' + groups[i].label + '</span></div>';
    }
    $('rpBars').innerHTML = bh;
    var bk = '', bkKeys = ['junior', 'senior', 'cet4', 'cet6', 'kaoyan', 'toefl', 'sat'];
    for (i = 0; i < bkKeys.length; i++) {
      var bkId = bkKeys[i], tot = bankCount(bkId), ms = bankMastered(bkId), pct = tot ? Math.round(ms / tot * 100) : 0;
      bk += '<div class="rp-bk"><span class="nm">' + BANKS[bkId].name.replace('词汇', '') + '</span>' +
        '<div class="bar xs"><i style="width:' + pct + '%"></i></div>' +
        '<span class="num">' + ms + '/' + tot + '</span></div>';
    }
    $('rpBooks').innerHTML = bk;
  }
  function renderCalendar() {
    var y = calState.y, m = calState.m, now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var days = new Date(y, m + 1, 0).getDate();
    var lead = (new Date(y, m, 1).getDay() + 6) % 7;
    var start = new Date(y, m, 1 - lead);
    var checked = 0, full = 0, monthKills = 0, i, d, key, c, cls, tip, diff, cellDate, inMonth;

    // 固定 6 行 × 7 列 = 42 格；前后月份日期补位并置灰，切换月份时尺寸不变化
    var html = '';
    for (i = 0; i < 42; i++) {
      cellDate = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      inMonth = cellDate.getFullYear() === y && cellDate.getMonth() === m;
      d = cellDate.getDate();
      key = cellDate.getFullYear() + '-' + (cellDate.getMonth() + 1) + '-' + d;
      c = P.checkins[key];
      diff = Math.round((today - cellDate) / DAY_MS);
      if (inMonth && c) { checked++; monthKills += c.kills || 0; if (c.full) full++; }
      cls = 'cal-cell' + (inMonth ? '' : ' out');
      if (c) {
        if (c.full) cls += ' full';
        else if (c.makeup) cls += ' makeup';
        else cls += ' done';
      } else if (diff >= 1 && diff <= 30 && (P.makeup || 0) > 0) {
        cls += ' can-makeup';
      }
      if (key === dateStr(now)) cls += ' today';
      tip = c ? (key + ' · 击毁 ' + (c.kills || 0) + ' 词' + (c.full ? ' · 满勤' : '')) :
        (diff >= 1 && diff <= 30 ? (P.makeup > 0 ? key + ' · 点击补签' : key + ' · 未打卡') : key);
      html += '<div class="' + cls + '" data-key="' + key + '" title="' + esc(tip) + '">' +
        '<span class="d">' + d + '</span>' +
        (c ? '<span class="m">' + (c.full ? '★ 满勤' : ((c.kills || 0) + ' 词')) + '</span>' : '') +
        (c && c.makeup ? '<span class="mk">补</span>' : '') + '</div>';
    }
    $('calMonth').textContent = y + '-' + (m + 1);
    $('calGrid').innerHTML = html;
    $('calBadges').innerHTML =
      '<span class="ms hot">连续 <b>' + (P.streak.n || 0) + '</b> 天</span>' +
      '<span class="ms teal">补签卡 <b>' + (P.makeup || 0) + '</b></span>' +
      '<span class="ms">本月出勤 <b>' + checked + '/' + days + '</b></span>' +
      '<span class="ms">满勤 <b>' + full + '</b> 天 · 击毁 <b>' + monthKills + '</b> 词</span>';
    $('calNext').disabled = (y === now.getFullYear() && m === now.getMonth());

    var ds = dueStats(), mx = Math.max.apply(null, ds.byDay), bars = '';
    var labels = ['今', '明', '+2', '+3', '+4', '+5', '+6'];
    for (d = 0; d < 7; d++) {
      var h = mx ? Math.max(4, Math.round(ds.byDay[d] / mx * 44)) : 4;
      bars += '<div class="cr-col' + (d === 0 ? ' now' : '') + '">' +
        '<span class="cr-n">' + (ds.byDay[d] || '') + '</span>' +
        '<i class="cr-bar" style="height:' + h + 'px"></i>' +
        '<span class="cr-l">' + labels[d] + '</span></div>';
    }
    $('crBars').innerHTML = bars;
    $('crStat').textContent = '今日 ' + ds.today + ' 词 · 7 天内 ' + ds.week7 + ' 词 · 总计 ' + ds.total + ' 词';
  }

  var ACHS = [
    { id: 'first', name: '首次击毁', desc: '击毁第一个单词敌机', xp: 20, test: function () { return P.kills >= 1; }, prog: function () { return [Math.min(P.kills, 1), 1]; } },
    { id: 'k10', name: '小试牛刀', desc: '累计击毁 10 个单词', xp: 30, test: function () { return P.kills >= 10; }, prog: function () { return [Math.min(P.kills, 10), 10]; } },
    { id: 'k50', name: '词汇猎手', desc: '累计击毁 50 个单词', xp: 60, test: function () { return P.kills >= 50; }, prog: function () { return [Math.min(P.kills, 50), 50]; } },
    { id: 'k200', name: '词海遨游', desc: '累计击毁 200 个单词', xp: 150, test: function () { return P.kills >= 200; }, prog: function () { return [Math.min(P.kills, 200), 200]; } },
    { id: 'c20', name: '连击达人', desc: '单局最高连击达到 20', xp: 40, test: function () { return P.bestCombo >= 20; }, prog: function () { return [Math.min(P.bestCombo, 20), 20]; } },
    { id: 'c50', name: '节奏大师', desc: '单局最高连击达到 50', xp: 100, test: function () { return P.bestCombo >= 50; }, prog: function () { return [Math.min(P.bestCombo, 50), 50]; } },
    { id: 's3', name: '突破防线', desc: '通关第 3 关', xp: 60, test: function () { return P.cleared >= 3; }, prog: function () { return [Math.min(P.cleared, 3), 3]; } },
    { id: 's5', name: '深空巡航', desc: '通关第 5 关', xp: 100, test: function () { return P.cleared >= 5; }, prog: function () { return [Math.min(P.cleared, 5), 5]; } },
    { id: 'boss1', name: '旗舰猎手', desc: '击毁 1 艘重型词舰', xp: 50, test: function () { return P.bosses >= 1; }, prog: function () { return [Math.min(P.bosses, 1), 1]; } },
    { id: 'acc95', name: '神枪手', desc: '单局正确率达到 95%（击毁 ≥8 词）', xp: 80, test: function () { return P.bestAcc >= 95; }, prog: function () { return [Math.min(P.bestAcc, 95), 95]; } },
    { id: 'star3', name: '满星通关', desc: '以三星评价通关任意一关', xp: 80, test: function () { return P.threeStars >= 1; }, prog: function () { return [Math.min(P.threeStars, 1), 1]; } },
    { id: 'listen1', name: '闭眼也能打', desc: '在听力挑战模式下通关 1 关', xp: 100, test: function () { return P.listenClears >= 1; }, prog: function () { return [Math.min(P.listenClears, 1), 1]; } },
    { id: 'lv5', name: '渐入佳境', desc: '飞行员等级达到 Lv.5', xp: 60, test: function () { return P.level >= 5; }, prog: function () { return [Math.min(P.level, 5), 5]; } },
    { id: 'm50', name: '铭记于心', desc: '累计掌握 50 个单词', xp: 80, test: function () { return countMastered() >= 50; }, prog: function () { return [Math.min(countMastered(), 50), 50]; } },
    { id: 'm200', name: '词汇基石', desc: '累计掌握 200 个单词', xp: 160, test: function () { return countMastered() >= 200; }, prog: function () { return [Math.min(countMastered(), 200), 200]; } },
    { id: 'm500', name: '词典活页', desc: '累计掌握 500 个单词', xp: 300, test: function () { return countMastered() >= 500; }, prog: function () { return [Math.min(countMastered(), 500), 500]; } },
    { id: 'streak7', name: '持之以恒', desc: '连续打卡 7 天', xp: 180, test: function () { return (P.streak.n || 0) >= 7; }, prog: function () { return [Math.min(P.streak.n || 0, 7), 7]; } },
    { id: 'end180', name: '持久巡航', desc: '无尽模式存活 180 秒', xp: 200, test: function () { return (P.endless.bestTime || 0) >= 180; }, prog: function () { return [Math.min(P.endless.bestTime || 0, 180), 180]; } },
    { id: 'end100', name: '无尽词潮', desc: '无尽模式单局击毁 100 词', xp: 240, test: function () { return (P.endless.bestKills || 0) >= 100; }, prog: function () { return [Math.min(P.endless.bestKills || 0, 100), 100]; } },
    { id: 'loop1', name: '逐词攻克', desc: '循环精学完成 1 关全掌握', xp: 150, test: function () { return (P.loopClears || 0) >= 1; }, prog: function () { return [Math.min(P.loopClears || 0, 1), 1]; } },
    { id: 'week1', name: '周挑战者', desc: '完成 1 次每周挑战', xp: 150, test: function () { return (P.weeklyClears || 0) >= 1; }, prog: function () { return [Math.min(P.weeklyClears || 0, 1), 1]; } }
  ];
  function countMastered() {
    var n = 0, w;
    for (w in P.words) if (P.words.hasOwnProperty(w) && isMastered(P.words[w])) n++;
    return n;
  }
  function achUnlocked(id) { return !!P.ach[id]; }
  function checkAch() {
    var unlocked = [];
    for (var i = 0; i < ACHS.length; i++) {
      var a = ACHS[i];
      if (P.ach[a.id]) continue;
      var ok = false;
      try { ok = !!a.test(); } catch (e) {}
      if (ok) {
        P.ach[a.id] = true;
        var r = addXP(a.xp);
        var ac = Math.max(5, Math.round(a.xp * 0.15));
        addCores(ac);
        unlocked.push({ name: a.name, xp: a.xp, cores: ac, leveled: r.leveled, to: r.to });
      }
    }
    if (unlocked.length) {
      if (typeof G !== 'undefined' && G && G.achUnlockedRun) {
        for (var u = 0; u < unlocked.length; u++) G.achUnlockedRun.push(unlocked[u]);
      }
      persist();
      for (var j = 0; j < unlocked.length; j++) {
        toast('成就解锁 · <b>' + unlocked[j].name + '</b> +' + unlocked[j].xp + ' EXP · +' + unlocked[j].cores + ' 星核');
      }
    }
    return unlocked;
  }

  /* =====================================================================
     音频系统
     ===================================================================== */
  var AudioSys = (function () {
    var actx = null, master = null, musicGain = null, sfxGain = null, noiseBuf = null;
    var music = { on: false, timer: 0, step: 0, next: 0, bpm: 104, key: 0 };
    var musicDuck = 1;

    function makeNoise() {
      var len = Math.floor(actx.sampleRate * 1.0);
      var buf = actx.createBuffer(1, len, actx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return buf;
    }
    function init() {
      if (actx) { if (actx.state === 'suspended') { try { actx.resume(); } catch (e) {} } return; }
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        actx = new AC();
        master = actx.createDynamicsCompressor();
        master.threshold.value = -16; master.knee.value = 18; master.ratio.value = 6;
        master.attack.value = 0.003; master.release.value = 0.2;
        master.connect(actx.destination);
        musicGain = actx.createGain(); musicGain.gain.value = P.settings.musicVol * 0.52 * musicDuck; musicGain.connect(master);
        sfxGain = actx.createGain(); sfxGain.gain.value = P.settings.sfxVol; sfxGain.connect(master);
        noiseBuf = makeNoise();
      } catch (e) { actx = null; }
    }
    function osc(f1, f2, dur, type, vol, dest, t0, attack) {
      if (!actx) return;
      var t = t0 || actx.currentTime;
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(Math.max(20, f1), t);
      if (f2 && f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + (attack || 0.008));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || sfxGain);
      o.start(t); o.stop(t + dur + 0.03);
    }
    function noiseBurst(dur, vol, filterType, freq, dest, t0) {
      if (!actx || !noiseBuf) return;
      var t = t0 || actx.currentTime;
      var src = actx.createBufferSource(); src.buffer = noiseBuf;
      var f = actx.createBiquadFilter(); f.type = filterType || 'lowpass'; f.frequency.setValueAtTime(freq || 1200, t);
      var g = actx.createGain();
      g.gain.setValueAtTime(Math.max(0.0002, vol), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(dest || sfxGain);
      src.start(t); src.stop(t + dur + 0.03);
    }
    var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
    function sfx(name, p) {
      if (!actx || !G.sfxOn) return;
      var t = actx.currentTime, i, ns;
      if (name === 'tick') {
        var semi = PENTA[(p || 1) % PENTA.length];
        var f = 620 * Math.pow(2, semi / 12);
        osc(f, f * 1.02, 0.07, 'triangle', 0.085, sfxGain, t);
        osc(f * 2, f * 2.02, 0.04, 'square', 0.022, sfxGain, t);
      } else if (name === 'err') {
        osc(190, 95, 0.16, 'sawtooth', 0.07, sfxGain, t);
        noiseBurst(0.08, 0.04, 'lowpass', 600, sfxGain, t);
      } else if (name === 'boom') {
        noiseBurst(0.32, 0.20, 'lowpass', 2200, sfxGain, t);
        osc(240, 45, 0.30, 'sine', 0.20, sfxGain, t);
      } else if (name === 'bigboom') {
        noiseBurst(0.6, 0.28, 'lowpass', 1800, sfxGain, t);
        osc(200, 32, 0.6, 'sine', 0.26, sfxGain, t);
        osc(420, 60, 0.35, 'sawtooth', 0.08, sfxGain, t);
        noiseBurst(0.5, 0.10, 'highpass', 4200, sfxGain, t + 0.05);
      } else if (name === 'breach') {
        osc(520, 520, 0.12, 'square', 0.06, sfxGain, t);
        osc(380, 380, 0.16, 'square', 0.06, sfxGain, t + 0.14);
        noiseBurst(0.3, 0.16, 'lowpass', 900, sfxGain, t);
      } else if (name === 'move') {
        osc(480, 760, 0.07, 'sine', 0.05, sfxGain, t);
      } else if (name === 'waveup') {
        osc(220, 660, 0.32, 'sawtooth', 0.05, sfxGain, t);
        osc(880, 880, 0.16, 'triangle', 0.05, sfxGain, t + 0.3);
        osc(1318, 1318, 0.22, 'triangle', 0.05, sfxGain, t + 0.42);
      } else if (name === 'alarm') {
        osc(660, 660, 0.14, 'square', 0.05, sfxGain, t);
        osc(520, 520, 0.14, 'square', 0.05, sfxGain, t + 0.16);
        osc(660, 660, 0.14, 'square', 0.05, sfxGain, t + 0.32);
        osc(520, 520, 0.22, 'square', 0.05, sfxGain, t + 0.48);
      } else if (name === 'overdrive') {
        ns = [523.25, 659.25, 783.99, 1046.5];
        for (i = 0; i < ns.length; i++) osc(ns[i], ns[i], 0.14, 'triangle', 0.07, sfxGain, t + i * 0.055);
        osc(261.6, 523.2, 0.5, 'sawtooth', 0.04, sfxGain, t);
      } else if (name === 'combo') {
        osc(783.99, 783.99, 0.1, 'triangle', 0.06, sfxGain, t);
        osc(1174.66, 1174.66, 0.16, 'triangle', 0.05, sfxGain, t + 0.06);
      } else if (name === 'star') {
        osc(880, 880, 0.18, 'triangle', 0.07, sfxGain, t);
        osc(1318.5, 1318.5, 0.24, 'triangle', 0.06, sfxGain, t + 0.07);
      } else if (name === 'levelup') {
        ns = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        for (i = 0; i < ns.length; i++) osc(ns[i], ns[i], 0.2, 'triangle', 0.07, sfxGain, t + i * 0.07);
      } else if (name === 'ui') {
        osc(660, 880, 0.045, 'sine', 0.04, sfxGain, t);
      } else if (name === 'shield') {
        osc(1240, 980, 0.10, 'triangle', 0.055, sfxGain, t);
        noiseBurst(0.09, 0.05, 'highpass', 3000, sfxGain, t);
      } else if (name === 'shieldbreak') {
        osc(1400, 560, 0.2, 'triangle', 0.065, sfxGain, t);
        noiseBurst(0.24, 0.11, 'highpass', 2400, sfxGain, t);
      } else if (name === 'skill') {
        noiseBurst(0.42, 0.08, 'bandpass', 1800, sfxGain, t);
        osc(130, 520, 0.32, 'sawtooth', 0.045, sfxGain, t);
        osc(523.25, 1046.5, 0.42, 'sine', 0.09, sfxGain, t + 0.03);
        osc(783.99, 1567.98, 0.36, 'triangle', 0.055, sfxGain, t + 0.08);
      } else if (name === 'intercept') {
        noiseBurst(0.36, 0.16, 'lowpass', 3200, sfxGain, t);
        osc(720, 180, 0.24, 'triangle', 0.09, sfxGain, t);
        osc(1046.5, 1318.5, 0.2, 'sine', 0.07, sfxGain, t + 0.08);
      } else if (name === 'gameover') {
        ns = [392, 329.6, 261.6, 196];
        for (i = 0; i < ns.length; i++) osc(ns[i], ns[i] * 0.98, 0.34, 'triangle', 0.08, sfxGain, t + i * 0.16);
      }
    }
    function kick(t) {
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.20, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 0.2);
    }
    function hat(t) { noiseBurst(0.035, 0.035, 'highpass', 7800, musicGain, t); }
    function bass(t, f, dur) {
      var o = actx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t);
      var fl = actx.createBiquadFilter(); fl.type = 'lowpass';
      fl.frequency.setValueAtTime(560, t);
      fl.frequency.exponentialRampToValueAtTime(170, t + dur);
      fl.Q.value = 5;
      var g = actx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.085, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(fl); fl.connect(g); g.connect(musicGain); o.start(t); o.stop(t + dur + 0.02);
    }
    function pluck(t, f, dur) {
      var o = actx.createOscillator(); o.type = 'square';
      o.frequency.setValueAtTime(f, t);
      var fl = actx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 1900;
      var g = actx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.024, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(fl); fl.connect(g); g.connect(musicGain); o.start(t); o.stop(t + dur + 0.02);
    }
    function pad(t, root, dur) {
      var ratios = [1, 1.25, 1.5], k = Math.pow(2, (music.key || 0) / 12);
      for (var i = 0; i < ratios.length; i++) {
        var o = actx.createOscillator(), g = actx.createGain(), fl = actx.createBiquadFilter();
        o.type = i === 1 ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(root * ratios[i] * k, t);
        fl.type = 'lowpass'; fl.frequency.value = 900;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.022, t + 0.35);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(fl); fl.connect(g); g.connect(musicGain);
        o.start(t); o.stop(t + dur + 0.05);
      }
    }
    var BASS_NOTES = [55, 55, 65.41, 55, 82.41, 55, 73.42, 65.41];
    var ARP_NOTES = [220, 261.63, 329.63, 392, 329.63, 261.63, 440, 329.63, 220, 261.63, 329.63, 523.25, 392, 329.63, 261.63, 196];
    function schedule(i, t, spb) {
      var s = i % 16, bar = (i / 16) | 0;
      var k = Math.pow(2, (music.key || 0) / 12);
      if (s % 4 === 0) kick(t);
      if (s % 4 === 2) hat(t);
      if (s === 0 && bar % 2 === 0) pad(t, 110, spb * 30);
      if (s % 2 === 0) bass(t, BASS_NOTES[(s / 2) | 0] * k, spb * 1.7);
      if (s % 2 === 0) pluck(t, ARP_NOTES[s] * k * (bar % 2 ? 2 : 1), 0.085);
      if (bar % 4 === 3 && s === 14) pluck(t, ARP_NOTES[11] * k * 2, 0.14);
    }
    function tick() {
      if (!music.on || !actx) return;
      if (music.next < actx.currentTime - 0.4) music.next = actx.currentTime + 0.06;
      var spb = 60 / music.bpm / 4;
      while (music.next < actx.currentTime + 0.12) {
        schedule(music.step, music.next, spb);
        music.step = (music.step + 1) % 32;
        music.next += spb;
      }
    }
    function musicStart() {
      if (!actx || !G.musicOn || music.on) return;
      music.on = true; music.step = 0; music.next = actx.currentTime + 0.08;
      clearInterval(music.timer);
      music.timer = setInterval(tick, 25);
    }
    function musicStop() { music.on = false; clearInterval(music.timer); }
    function musicTempo(bpm) { music.bpm = clamp(bpm, 80, 160); }
    function musicKey(semitones) { music.key = semitones || 0; }
    function applyVolumes() {
      if (!actx) return;
      try {
        if (musicGain) musicGain.gain.setTargetAtTime(P.settings.musicVol * 0.52 * musicDuck, actx.currentTime, 0.06);
        if (sfxGain) sfxGain.gain.value = P.settings.sfxVol;
      } catch (e) {}
    }
    function duck(on) { musicDuck = on ? 0.38 : 1; applyVolumes(); }
    return { init: init, sfx: sfx, musicStart: musicStart, musicStop: musicStop, musicTempo: musicTempo,
      musicKey: musicKey, applyVolumes: applyVolumes, duck: duck };
  })();

  /* =====================================================================
     语音合成：循环朗读当前锁定单词
     ===================================================================== */
  var SPEECH_OK = ('speechSynthesis' in window) && (typeof SpeechSynthesisUtterance !== 'undefined');
  var speechGen = 0, speechTimer = 0, speechWatch = 0;
  var speechFail = 0, speechLastErr = '', speechWarned = false, zhSpeechWarned = false, speechVoiceWait = 0;
  var badVoices = {}, speechNoVoice = false, lastSpeechStart = 0, lastSpeechKick = 0;

  function voiceKey(v) { return (v && (v.name || v.lang)) || ''; }
  function usableVoice(v) { return !!v && !badVoices[voiceKey(v)]; }
  function markBadVoice(v) { var k = voiceKey(v); if (k) badVoices[k] = true; }

  function speechErrText(code) {
    switch (code) {
      case 'voice-unavailable':
      case 'language-unavailable': return '缺少英文语音包';
      case 'synthesis-unavailable':
      case 'synthesis-failed': return '系统语音引擎不可用';
      case 'audio-hardware':
      case 'audio-busy': return '音频设备忙或不可用';
      case 'not-allowed': return '浏览器阻止了语音播放';
      case 'timeout': return '发音无响应（引擎可能卡住）';
      default: return '发音失败' + (code ? '（' + code + '）' : '');
    }
  }
  function clearSpeechWarn() {
    speechFail = 0; speechLastErr = ''; speechWarned = false; speechVoiceWait = 0;
    speechNoVoice = false; badVoices = {};
    var w = $('speechWarn'); if (w) w.classList.add('hidden');
  }
  function voiceCount() {
    try { return (window.speechSynthesis.getVoices() || []).length; } catch (e) { return 0; }
  }
  function unlockSpeech() {
    try {
      var ss = window.speechSynthesis;
      // 不在这里 cancel：Chrome 紧接 cancel 后立刻 speak 容易丢 utterance，cancel 只在 stopSpeech 里做
      if (ss.paused) ss.resume();
    } catch (e) {}
  }
  function noteSpeechFailure(code) {
    if (code === 'canceled' || code === 'interrupted') return;
    speechFail++;
    speechLastErr = code || 'unknown';
    if (speechFail < 3 || speechWarned) return;
    speechWarned = true;
    stopSpeech();
    var w = $('speechWarn'), wt = $('speechWarnText');
    if (w && wt) {
      wt.textContent = '发音失败：' + speechErrText(speechLastErr) + '，已切换为显示单词';
      w.classList.remove('hidden');
    }
    if (P.settings.mode === 'listen') {
      P.settings.mode = 'word'; G.listenMode = false; G.meaningMode = false;
      persist(); syncSetUI();
      toast('语音不可用，已自动切到<b>显示单词</b>模式');
    }
  }
  function noteZhFailure(code) {
    if (zhSpeechWarned) return;
    zhSpeechWarned = true;
    toast('中文释义朗读失败（' + speechErrText(code) + '），已跳过；画面仍显示释义');
  }

  function pickVoice() {
    try {
      var vs = window.speechSynthesis.getVoices() || [], i;
      var chosen = P && P.settings && P.settings.voiceName;
      if (chosen && chosen !== 'auto') {
        for (i = 0; i < vs.length; i++) if (voiceKey(vs[i]) === chosen && usableVoice(vs[i])) return vs[i];
      }
      var acc = (P && P.settings && P.settings.accent) || 'auto';
      if (acc === 'uk') { for (i = 0; i < vs.length; i++) { if (/^en[-_]GB/i.test(vs[i].lang) && usableVoice(vs[i])) return vs[i]; } }
      if (acc === 'us') { for (i = 0; i < vs.length; i++) { if (/^en[-_]US/i.test(vs[i].lang) && usableVoice(vs[i])) return vs[i]; } }
      for (i = 0; i < vs.length; i++) {
        if (/^en[-_]US/i.test(vs[i].lang) && /Google US|Aria|Jenny|Samantha|Natural|Zira|Guy/i.test(vs[i].name) && usableVoice(vs[i])) return vs[i];
      }
      for (i = 0; i < vs.length; i++) { if (/^en[-_]US/i.test(vs[i].lang) && usableVoice(vs[i])) return vs[i]; }
      for (i = 0; i < vs.length; i++) { if (/^en/i.test(vs[i].lang) && usableVoice(vs[i])) return vs[i]; }
    } catch (e) {}
    return null;
  }
  function pickZhVoice() {
    try {
      var vs = window.speechSynthesis.getVoices() || [], i;
      for (i = 0; i < vs.length; i++) if (/^zh[-_]CN/i.test(vs[i].lang) && usableVoice(vs[i])) return vs[i];
      for (i = 0; i < vs.length; i++) if (/^zh/i.test(vs[i].lang) && usableVoice(vs[i])) return vs[i];
    } catch (e) {}
    return null;
  }
  function pickAnyVoice() {
    try {
      var vs = window.speechSynthesis.getVoices() || [];
      for (var i = 0; i < vs.length; i++) if (usableVoice(vs[i])) return vs[i];
    } catch (e) {}
    return null;
  }
  // 没有可用英文语音时退回系统任意语音（Chrome 要求 lang 与 voice 匹配）
  function applyEnVoice(u) {
    if (speechNoVoice) return false;
    var v = pickVoice();
    if (v) { u.voice = v; return false; }
    var fb = pickAnyVoice();
    if (fb) { u.voice = fb; u.lang = fb.lang; return true; }
    return false;
  }
  function stopSpeech() {
    speechGen++;
    clearTimeout(speechTimer);
    clearTimeout(speechWatch);
    AudioSys.duck(false);
    try { if (SPEECH_OK) window.speechSynthesis.cancel(); } catch (e) {}
  }
  function speakOnce(word, gen) {
    if (gen !== speechGen || G.state !== 'playing' || !G.voiceOn) return;
    if (!G.target || G.target.word !== word) return;
    var gap = 260;
    var retry = function (delay) {
      if (gen !== speechGen) return;
      speechTimer = setTimeout(function () { speakOnce(word, gen); }, delay);
    };
    // 某个语音无响应时先拉黑并自动换下一个，再试「不指定语音」；全试过才计数失败
    var onBadSpeak = function (code) {
      var used = u.voice;
      if (used) { markBadVoice(used); speechVoiceWait = 0; retry(180); return; }
      if (!speechNoVoice) { speechNoVoice = true; retry(180); return; }
      noteSpeechFailure(code);
      if (speechFail < 3) retry(180);
    };
    // Chrome 首次加载语音包是异步的：先等最多 3 次，再判定失败
    if (!voiceCount()) {
      if (speechVoiceWait < 3) { speechVoiceWait++; retry(300); return; }
      noteSpeechFailure('voice-unavailable');
      if (speechFail < 3) retry(600);
      return;
    }
    var u = new SpeechSynthesisUtterance(word);
    u.lang = 'en-US'; u.rate = P.settings.rate; u.volume = P.settings.voiceVol; u.pitch = 1;
    var fallback = applyEnVoice(u);
    // 中文语音念英文时稍快一点，避免拖沓
    if (fallback) u.rate = clamp(P.settings.rate + 0.12, 0.9, 1.25);
    // 英文读完后，若开启「朗读释义」且系统有中文语音包，则追加中文释义（留出间隔，避免 Chrome 连发丢声）
    var speakMeaningThenRetry = function () {
      if (gen !== speechGen) return;
      var zh = G.target && G.target.meaning;
      var zv = P.settings.speakMeaning && zh ? pickZhVoice() : null;
      if (!zv) { retry(gap); return; }
      speechTimer = setTimeout(function () {
        if (gen !== speechGen) return;
        var plain = String(zh).replace(/^[a-z]+\.\s*/i, '');
        var mu = new SpeechSynthesisUtterance(plain);
        mu.lang = 'zh-CN'; mu.voice = zv;
        mu.rate = clamp(P.settings.rate + 0.08, 0.7, 1.35);
        mu.volume = P.settings.voiceVol * 0.85; mu.pitch = 1;
        mu.onstart = function () { if (gen !== speechGen) return; lastSpeechStart = performance.now(); speechFail = 0; speechLastErr = ''; };
        mu.onend = function () { if (gen !== speechGen) return; clearTimeout(speechWatch); retry(gap); };
        mu.onerror = function (ev) {
          if (gen !== speechGen) return;
          clearTimeout(speechWatch); noteZhFailure(ev && ev.error || '');
          retry(gap + 300);
        };
        clearTimeout(speechWatch);
        speechWatch = setTimeout(function () {
          if (gen !== speechGen) return;
          noteZhFailure('timeout');
          retry(gap);
        }, Math.max(3200, plain.length * 240 + 1800));
        try { window.speechSynthesis.speak(mu); } catch (e) { noteZhFailure(''); retry(gap); }
      }, 120);
    };
    u.onstart = function () {
      if (gen !== speechGen) return;
      lastSpeechStart = performance.now();
      speechFail = 0; speechLastErr = ''; speechVoiceWait = 0; speechNoVoice = false;
    };
    u.onend = function () { if (gen !== speechGen) return; clearTimeout(speechWatch); speakMeaningThenRetry(); };
    u.onerror = function (ev) {
      if (gen !== speechGen) return;
      clearTimeout(speechWatch);
      onBadSpeak(ev && ev.error || '');
    };
    clearTimeout(speechWatch);
    speechWatch = setTimeout(function () {
      if (gen !== speechGen) return;
      try { window.speechSynthesis.cancel(); } catch (e) {}
      onBadSpeak('timeout');
    }, Math.max(2400, word.length * 300 + 1400));
    unlockSpeech();
    try { window.speechSynthesis.speak(u); }
    catch (e) {
      clearTimeout(speechWatch);
      noteSpeechFailure('speak-exception');
      if (speechFail < 3) retry(600);
    }
  }
  function startSpeechLoop(word) {
    if (!SPEECH_OK || !G.voiceOn) return;
    stopSpeech();
    AudioSys.duck(true);
    var gen = speechGen;
    speechTimer = setTimeout(function () { speakOnce(word, gen); }, 120);
  }
  function restartSpeech() {
    stopSpeech();
    lastSpeechStart = performance.now();
    if (G.target && G.voiceOn && !G.meaningMode) startSpeechLoop(G.target.word);
  }
  // 击毁瞬间再读一遍中文释义，读完恢复新目标的英文循环
  function speakKillMeaning(meaning) {
    if (!SPEECH_OK || !G.voiceOn || !P.settings.speakMeaning || !meaning) return;
    var zv = pickZhVoice();
    if (!zv) { noteZhFailure('no-zh-voice'); return; }
    stopSpeech();
    var gen = speechGen;
    var plain = String(meaning).replace(/^[a-z]+\.\s*/i, '');
    var mu = new SpeechSynthesisUtterance(plain);
    mu.lang = 'zh-CN'; mu.voice = zv;
    mu.rate = clamp(P.settings.rate + 0.08, 0.7, 1.35);
    mu.volume = P.settings.voiceVol * 0.9; mu.pitch = 1;
    var resume = function () {
      if (gen !== speechGen) return;
      clearTimeout(speechWatch);
      AudioSys.duck(false);
      if (G.state === 'playing' && G.target && G.voiceOn && !G.meaningMode) startSpeechLoop(G.target.word);
    };
    mu.onstart = function () { if (gen === speechGen) { lastSpeechStart = performance.now(); AudioSys.duck(true); } };
    mu.onend = resume;
    mu.onerror = function (ev) {
      if (gen !== speechGen) return;
      clearTimeout(speechWatch); noteZhFailure(ev && ev.error || '');
      resume();
    };
    clearTimeout(speechWatch);
    speechWatch = setTimeout(function () {
      if (gen !== speechGen) return;
      noteZhFailure('timeout');
      try { window.speechSynthesis.cancel(); } catch (e) {}
      resume();
    }, Math.max(2800, plain.length * 240 + 1800));
    unlockSpeech();
    try { window.speechSynthesis.speak(mu); } catch (e) { noteZhFailure(''); resume(); }
  }

  /* =====================================================================
     词池构建与加权选词
     ===================================================================== */
  function enabledPool() {
    var seen = {}, out = [], i, j, key, arr, w, m;
    for (i = 0; i < BANK_ORDER.length; i++) {
      key = BANK_ORDER[i];
      if (!P.banks[key].enabled) continue;
      arr = bankWords(key);
      for (j = 0; j < arr.length; j++) {
        w = String(arr[j][0] || '').toLowerCase();
        m = arr[j][1] || '';
        if (!w || seen[w]) continue;
        seen[w] = 1;
        out.push([w, m, key]);
      }
    }
    return out;
  }

  // 掌握判定：连续击毁 3 次且期间没有漏线才算掌握
  var MASTERY_NEED = 3;
  // 自适应遗忘曲线（简化 SM-2）：按回忆质量 q(0-5) 调整间隔与难度系数 ease
  var SRS_DAYS = [1, 3, 7, 15, 30], DAY_MS = 86400000;
  var SRS_BASE = 2.5, SRS_MIN = 1.3, SRS_MAX = 3.0;
  function srsUpdate(st, q) {
    var now = Date.now();
    st.ease = clamp(Number(st.ease) || SRS_BASE, SRS_MIN, SRS_MAX);
    if (q >= 3) {
      st.reps = (st.reps || 0) + 1;
      st.iv = st.reps === 1 ? 1 : (st.reps === 2 ? 3 : Math.max(1, Math.round((st.iv || 3) * st.ease)));
      st.ease = clamp(st.ease + (q === 5 ? 0.1 : (q === 4 ? 0 : -0.15)), SRS_MIN, SRS_MAX);
      st.srs = (st.srs || 0) + 1;
      st.s = MASTERY_NEED;
      st.due = now + st.iv * DAY_MS;
    } else {
      srsReset(st);
    }
  }
  function srsReset(st) {
    st.lapses = (st.lapses || 0) + 1;
    st.ease = Math.max(SRS_MIN, clamp(Number(st.ease) || SRS_BASE, SRS_MIN, SRS_MAX) - 0.2);
    st.reps = 0; st.iv = 0; st.srs = 0; st.s = 0; st.due = 0;
  }
  function isMastered(st) { return !!st && (st.s || 0) >= MASTERY_NEED; }
  function wordWeight(st) {
    if (!st) return 1;
    if (isMastered(st)) return 0.3;                 // 已掌握：少出
    if (st.m > 0) return (st.s || 0) === 0 ? 4 : 2.2; // 漏过：优先
    if ((st.s || 0) > 0) return 0.8;
    return 1;
  }

  // 按权重无放回抽 n 个词（用于"本关词表"）
  function pickWeighted(pool, n, maxLen) {
    var cands = [], weights = [], i, w, total = 0, picked = [], used = {}, st;
    for (i = 0; i < pool.length; i++) {
      w = pool[i][0];
      if (w.length < 2 || w.length > maxLen) continue;
      st = P.words[w];
      cands.push(pool[i]); weights.push(wordWeight(st)); total += weights[weights.length - 1];
    }
    if (!cands.length) {
      // 回退：放宽词长上限，避免词库全是长词时无词可出
      for (i = 0; i < pool.length; i++) {
        w = pool[i][0];
        if (w.length >= 2 && w.length <= 12) { cands.push(pool[i]); weights.push(wordWeight(P.words[w])); total += weights[weights.length - 1]; }
      }
    }
    while (picked.length < n && picked.length < cands.length) {
      var r = Math.random() * total, acc = 0, idx = -1;
      for (i = 0; i < cands.length; i++) {
        if (used[i]) continue;
        acc += weights[i];
        if (r <= acc) { idx = i; break; }
      }
      if (idx < 0) { for (i = 0; i < cands.length; i++) if (!used[i]) { idx = i; break; } }
      if (idx < 0) break;
      used[idx] = 1; total -= weights[idx];
      picked.push(cands[idx]);
    }
    return picked;
  }

  // 本关词表：每关 goal/2 个不重复词，每个出现 2 次（第二遍漏过的词优先回来）
  // 另外把到期复习的已掌握词（最多 2 个）插到本关，标为"复习机"
  function buildStageWords(pool, goal, maxLen) {
    var now = Date.now(), due = [], i, w, st, seen = {}, out = [];
    G.reviewSet = {};
    // 战役固定词表：本词书按词频排序后的第 (stage-1)*20 .. stage*20 个词
    var base = campaignStageWords(campaignBook(), G.stage);
    for (i = 0; i < base.length; i++) { seen[base[i][0]] = 1; out.push(base[i]); }
    if (!out.length) {
      var need = Math.max(2, Math.ceil(goal / 2));
      var picked = pickWeighted(pool, need, maxLen);
      for (i = 0; i < picked.length; i++) { seen[picked[i][0]] = 1; out.push(picked[i]); }
    }
    // SRS 到期词额外插入（最多 2 个），不挤占本关词表
    for (i = 0; i < pool.length; i++) {
      w = pool[i][0]; st = P.words[w];
      if (!st || !(st.s >= MASTERY_NEED) || !st.due || st.due > now) continue;
      if (seen[w]) continue;
      if (w.length < 2 || w.length > maxLen) continue;
      due.push(pool[i]);
    }
    due.sort(function (a, b) {
      var sa = P.words[a[0]], sb = P.words[b[0]];
      return ((sb.due ? (now - sb.due) / DAY_MS : 0) + (sb.lapses || 0) * 2) -
        ((sa.due ? (now - sa.due) / DAY_MS : 0) + (sa.lapses || 0) * 2);
    });
    if (due.length > 4) due = due.slice(0, 4);
    for (i = 0; i < due.length; i++) { seen[due[i][0]] = 1; out.push(due[i]); G.reviewSet[due[i][0]] = 1; }
    return out;
  }

  function buildQueue(list) {
    var n = list.length, q = [], i, k, j, t;
    for (i = 0; i < n; i++) q.push(list[i]);
    var second = list.slice().sort(function (a, b) {
      var sa = P.words[a[0]], sb = P.words[b[0]];
      var ma = (sa && sa.m > 0 && !isMastered(sa)) ? 0 : 1, mb = (sb && sb.m > 0 && !isMastered(sb)) ? 0 : 1;
      if (ma !== mb) return ma - mb;
      return Math.random() - 0.5;
    });
    for (i = 0; i < n; i++) q.push(second[i]);
    // 同一词至少隔开 min(4, n-1) 个位置
    var win = Math.min(4, Math.max(1, n - 1));
    for (i = 0; i < q.length; i++) {
      for (k = 1; k <= win && i - k >= 0; k++) {
        if (q[i][0] === q[i - k][0]) {
          for (j = i + 1; j < q.length; j++) {
            if (q[j][0] !== q[i][0] && q[j][0] !== q[i - k][0]) { t = q[j]; q[j] = q[i]; q[i] = t; break; }
          }
          break;
        }
      }
    }
    return q;
  }

  // 按本关队列出词；队列空了就循环本关词表
  function nextStageWord() {
    var i, tries = 0, pk;
    while (G.queue.length && tries < G.queue.length + 1) {
      pk = G.queue.shift();
      var on = false;
      for (i = 0; i < G.enemies.length; i++) { if (G.enemies[i].word === pk[0]) { on = true; break; } }
      if (!on) return pk;
      G.queue.push(pk); tries++;
    }
    if (G.stageList.length) {
      if (G.loop) return null;           // 循环模式：本轮词出完就等轮次结算
      G.queue = buildQueue(G.stageList);
      return G.queue.shift();
    }
    return pickFromPool(G.pool);
  }

  function pickFromPool(pool) {
    var cands = [], i, j, w, st, wt, on;
    for (i = 0; i < pool.length; i++) {
      w = pool[i][0];
      if (w.length < 2 || w.length > 12) continue;
      if (G.used.indexOf(w) >= 0) continue;
      on = false;
      for (j = 0; j < G.enemies.length; j++) { if (G.enemies[j].word === w) { on = true; break; } }
      if (on) continue;
      if (w.length > G.maxLen) continue;
      cands.push(pool[i]);
    }
    if (!cands.length) {
      // 回退：放宽词长上限，避免词库全是长词时（如只启用六级/自定义）无词可出导致不刷怪
      for (i = 0; i < pool.length; i++) {
        w = pool[i][0];
        if (w.length >= 2 && w.length <= 12) cands.push(pool[i]);
      }
    }
    if (!cands.length) return null;
    var total = 0, weights = [];
    for (i = 0; i < cands.length; i++) {
      st = P.words[cands[i][0]];
      wt = wordWeight(st);
      weights.push(wt); total += wt;
    }
    var r = Math.random() * total, acc = 0, idx = cands.length - 1;
    for (i = 0; i < cands.length; i++) { acc += weights[i]; if (r <= acc) { idx = i; break; } }
    var pk = cands[idx];
    G.used.push(pk[0]);
    if (G.used.length > 10) G.used.shift();
    return pk;
  }

  function pickBossWord(pool) {
    var i, best;
    // 战役旗舰 = 本关 20 词里最长的词（本关最难词复习）
    if (G.stageList.length) {
      best = G.stageList[0];
      for (i = 1; i < G.stageList.length; i++) {
        if (G.stageList[i][0].length > best[0].length) best = G.stageList[i];
      }
      return best;
    }
    var cands = [], j, w, on;
    for (i = 0; i < pool.length; i++) {
      w = pool[i][0];
      if (w.length < 9 || w.length > 12) continue;
      // 不与本关词表重复（避免刚打过的词立刻当旗舰）
      var inStage = false;
      for (j = 0; j < G.stageList.length; j++) { if (G.stageList[j][0] === w) { inStage = true; break; } }
      if (inStage) continue;
      on = false;
      for (j = 0; j < G.enemies.length; j++) { if (G.enemies[j].word === w) { on = true; break; } }
      if (!on) cands.push(pool[i]);
    }
    if (!cands.length) {
      for (i = 0; i < pool.length; i++) {
        w = pool[i][0];
        if (w.length < 9 || w.length > 12) continue;
        on = false;
        for (j = 0; j < G.enemies.length; j++) { if (G.enemies[j].word === w) { on = true; break; } }
        if (!on) cands.push(pool[i]);
      }
    }
    if (!cands.length) {
      for (i = 0; i < pool.length; i++) if (pool[i][0].length >= 7) cands.push(pool[i]);
    }
    if (!cands.length) return null;
    return cands[(Math.random() * cands.length) | 0];
  }

  /* =====================================================================
     批量导入：解析 / 校验 / 去重 / 报告
     ===================================================================== */
  function parseLine(line, ln) {
    var s = String(line).trim();
    if (!s) return { word: '', meaning: '', line: ln };
    // 先取行首英文单词，其余部分作为释义原文（避免释义里的逗号/分号被当成列分隔符）
    var m = s.match(/^([A-Za-z][A-Za-z'\-]*)([\s\S]*)$/);
    if (!m) return { word: s, meaning: '', line: ln };
    var word = m[1], rest = m[2];
    // 单词后面必须紧跟分隔符（空白或标点）；否则整行视为单个无效 token（如 ab12、hello）
    if (rest && !/^[\s\t,，;；:：\-—–]/.test(rest)) return { word: s, meaning: '', line: ln };
    rest = rest.replace(/^[\s\t,，;；:：\-—–]+/, '').trim();
    // 兼容 word,meaning,level 三列：末尾为等级标签时忽略
    rest = rest.replace(/[,，\t]\s*(cet[-_ ]?[46]|四级|六级|level(\s*\d+)?|lv\.?\s*\d+)\s*$/i, '').trim();
    return { word: word, meaning: rest, line: ln };
  }

  function validateItem(it) {
    var w = String(it.word == null ? '' : it.word).trim().replace(/^["']|["']$/g, '');
    var m = String(it.meaning == null ? '' : it.meaning).trim().replace(/^["']|["']$/g, '');
    if (!w) return { ok: false, reason: '缺少单词' };
    if (!/^[A-Za-z]+$/.test(w)) return { ok: false, reason: '仅支持英文字母' };
    if (w.length < 2) return { ok: false, reason: '单词少于 2 位' };
    if (w.length > 12) return { ok: false, reason: '单词超过 12 位' };
    if (!m) return { ok: false, reason: '缺少释义' };
    if (m.length > 20) m = m.slice(0, 20);
    return { ok: true, word: w.toLowerCase(), meaning: m };
  }

  function existingWordSet() {
    var set = {}, i, j, key, arr;
    for (i = 0; i < BANK_ORDER.length; i++) {
      key = BANK_ORDER[i];
      arr = bankWords(key);
      for (j = 0; j < arr.length; j++) set[String(arr[j][0]).toLowerCase()] = key;
    }
    return set;
  }

  function importInto(bankKey, text) {
    var rep = { ok: 0, dup: 0, bad: 0, total: 0, dups: [], badList: [], bankKey: bankKey, empty: false, fatal: '' };
    var raw = String(text == null ? '' : text).replace(/^\uFEFF/, '').trim();
    if (!raw) { rep.empty = true; return rep; }
    var items = [], i, arr, it;

    if (raw.charAt(0) === '[' || raw.charAt(0) === '{') {
      var data;
      try { data = JSON.parse(raw); }
      catch (e) { rep.fatal = 'JSON 解析失败，请检查括号与引号'; return rep; }
      if (Array.isArray(data)) arr = data;
      else if (data && Array.isArray(data.words)) arr = data.words;
      else if (data && typeof data === 'object') {
        arr = [];
        for (var k in data) if (typeof data[k] === 'string') arr.push({ word: k, meaning: data[k] });
      } else arr = [];
      for (i = 0; i < arr.length; i++) {
        it = arr[i];
        if (typeof it === 'string') items.push(parseLine(it, i + 1));
        else if (it && typeof it === 'object') {
          items.push({ word: it.word != null ? it.word : (it.w != null ? it.w : (it.en != null ? it.en : '')),
            meaning: it.meaning != null ? it.meaning : (it.m != null ? it.m : (it.cn != null ? it.cn : (it.zh != null ? it.zh : ''))),
            line: i + 1 });
        }
      }
    } else {
      var lines = raw.split(/\r?\n/);
      for (i = 0; i < lines.length; i++) {
        var line = lines[i].trim();
        if (!line || line.charAt(0) === '#' || line.indexOf('//') === 0) continue;
        items.push(parseLine(line, i + 1));
      }
    }

    // 跳过 CSV 表头
    if (items.length && /^word$/i.test(String(items[0].word).trim()) && /^meaning$/i.test(String(items[0].meaning).trim())) items.shift();

    var existing = existingWordSet();
    var bank = P.banks[bankKey];
    var seenBatch = {};
    var added = [];
    rep.total = items.length;
    for (i = 0; i < items.length; i++) {
      it = items[i];
      var v = validateItem(it);
      if (!v.ok) {
        rep.bad++;
        if (rep.badList.length < 8) rep.badList.push({ line: it.line, text: (String(it.word || '') + ' ' + String(it.meaning || '')).trim().slice(0, 22), reason: v.reason });
        continue;
      }
      if (existing[v.word] || seenBatch[v.word]) {
        rep.dup++;
        if (rep.dups.length < 8) rep.dups.push({ word: v.word, where: existing[v.word] || '本次导入' });
        continue;
      }
      seenBatch[v.word] = 1;
      added.push([v.word, v.meaning]);
    }
    if (added.length) {
      bank.words = (bank.words || []).concat(added);
      bank.enabled = true;
      rep.ok = added.length;
      campaignCache[bankKey] = null;
      persist();
    }
    return rep;
  }

  /* =====================================================================
     提示条
     ===================================================================== */
  var toastQ = [], toastBusy = false, toastGen = 0;
  function mechNotice(key, text) {
    if (P.seenMech[key]) return;
    P.seenMech[key] = 1;
    persist();
    toast('<b>新机制 · ' + text + '</b>');
  }
  function toast(html) {
    toastQ.push(html);
    pumpToast();
  }
  function pumpToast() {
    if (toastBusy || !toastQ.length) return;
    toastBusy = true;
    var gen = toastGen;
    var el = document.getElementById('toast');
    el.innerHTML = toastQ.shift();
    el.classList.add('show');
    setTimeout(function () {
      if (gen !== toastGen) return;
      el.classList.remove('show');
      setTimeout(function () { if (gen !== toastGen) return; toastBusy = false; pumpToast(); }, 280);
    }, 1950);
  }
  function clearToasts() {
    toastQ.length = 0; toastGen++; toastBusy = false;
    var el = document.getElementById('toast');
    if (el) el.classList.remove('show');
  }

  /* =====================================================================
     界面渲染：首页 / 词库 / 成就
     ===================================================================== */
  var $ = function (id) { return document.getElementById(id); };
  var overlays = {}, overlayZ = 10, openModalCount = 0;
  function clearNodes() {
    for (var i = 0; i < arguments.length; i++) {
      var n = $(arguments[i]);
      if (n && n.firstChild) n.innerHTML = '';
    }
  }
  function releaseOverlayDom(id) {
    if (id === 'wordsScreen') clearNodes('wdList');
    else if (id === 'achScreen') clearNodes('achList');
    else if (id === 'mapScreen') clearNodes('mapSum', 'mapChapters', 'mapCanvas', 'mapDetail');
    else if (id === 'libScreen') clearNodes('bankGrid');
    else if (id === 'previewScreen') { stopPreviewRead(); clearNodes('pvList', 'pvStat'); }
  }
  function show(el, on) {
    if (!el) return;
    var wasVisible = !el.classList.contains('hidden');
    el.classList.toggle('hidden', !on);
    if (el.classList && el.classList.contains('overlay') && el.id !== 'homeScreen') {
      if (on && !wasVisible) openModalCount++;
      else if (!on && wasVisible) openModalCount = Math.max(0, openModalCount - 1);
    }
    if (!on && wasVisible) releaseOverlayDom(el.id);
    // 后打开的弹层始终置顶，避免 DOM 顺序导致同 z-index 弹层互相遮挡
    // （例如：星图 → 预习本关词表、出击配置 → 词库/星图）
    if (on && el.classList && el.classList.contains('overlay')) el.style.zIndex = String(++overlayZ);
  }

  /* =====================================================================
     词书战役：按词频升序切 20 词/关，每本词书独立进度
     ===================================================================== */
  var CAMPAIGN_SIZE = 20;
  var campaignCache = {};
  var CAMPAIGN_BOOKS = ['junior', 'senior', 'cet4', 'cet6', 'kaoyan', 'toefl', 'sat', 'custom'];

  function campaignBook() {
    return (P.campaignBook && (BOOK_STOCK[P.campaignBook] || P.campaignBook === 'custom'))
      ? P.campaignBook : 'cet6';
  }
  function campaignOrder(book) {
    book = book || campaignBook();
    if (campaignCache[book]) return campaignCache[book];
    var stock = book === 'custom' ? [] : (BOOK_STOCK[book] || []);
    var extra = (P.banks[book] && P.banks[book].words) || [];
    var arr = stock.slice(), seen = {}, i;
    for (i = 0; i < stock.length; i++) seen[stock[i][0]] = 1;
    for (i = 0; i < extra.length; i++) {
      if (extra[i] && extra[i][0] && !seen[extra[i][0].toLowerCase()]) {
        seen[extra[i][0].toLowerCase()] = 1;
        arr.push(extra[i]);
      }
    }
    var ranks = (window.__RANK && window.__RANK[book]) || [];
    var idx = [];
    for (i = 0; i < arr.length; i++) idx.push(i);
    idx.sort(function (a, b) {
      var ra = ranks[a] || 999999, rb = ranks[b] || 999999;
      return (ra - rb) || arr[a][0].localeCompare(arr[b][0]);
    });
    var out = [];
    for (i = 0; i < idx.length; i++) out.push(arr[idx[i]]);
    campaignCache[book] = out;
    return out;
  }
  function campaignWordCount(book) {
    book = book || campaignBook();
    if (campaignCache[book]) return campaignCache[book].length;
    var stock = book === 'custom' ? [] : (BOOK_STOCK[book] || []);
    var extra = (P.banks[book] && P.banks[book].words) || [];
    if (!extra.length) return stock.length;
    var seen = Object.create(null), count = stock.length, i, w;
    for (i = 0; i < stock.length; i++) seen[stock[i][0]] = 1;
    for (i = 0; i < extra.length; i++) {
      if (!extra[i] || !extra[i][0]) continue;
      w = String(extra[i][0]).toLowerCase();
      if (!seen[w]) { seen[w] = 1; count++; }
    }
    return count;
  }
  function campaignStageWordCount(book, stage) {
    var n = campaignWordCount(book) - (Math.max(1, stage) - 1) * CAMPAIGN_SIZE;
    return n <= 0 ? 0 : (n > CAMPAIGN_SIZE ? CAMPAIGN_SIZE : n);
  }
  function campaignTotalStages(book) {
    return Math.max(1, Math.ceil(campaignWordCount(book) / CAMPAIGN_SIZE));
  }
  function campaignStageWords(book, stage) {
    var arr = campaignOrder(book);
    return arr.slice((stage - 1) * CAMPAIGN_SIZE, stage * CAMPAIGN_SIZE);
  }
  function campaignState(book) {
    book = book || campaignBook();
    if (!P.campaign[book]) P.campaign[book] = { stage: 0, stars: {} };
    if (!P.campaign[book].stars) P.campaign[book].stars = {};
    return P.campaign[book];
  }
  function syncCampaign() {
    var cp = campaignState(), cur = campaignBook(), i;
    // 词书与词库合一：当前词书 + 自定义补充词即为唯一启用词池
    for (i = 0; i < BANK_ORDER.length; i++) {
      var k = BANK_ORDER[i];
      P.banks[k].enabled = (k === cur || k === 'custom');
    }
    campaignCache[cur] = null;
    P.cleared = cp.stage;
    P.stageStars = cp.stars;
    var maxS = campaignTotalStages();
    if (P.selStage < 1) P.selStage = 1;
    if (P.selStage > maxS) P.selStage = Math.min(maxS, cp.stage + 1);
  }
  function migrateCampaign() {
    // 旧档的全局 cleared / stageStars 迁移到默认战役词书（四级），保留原有进度
    if (!P.campaign || !Object.keys(P.campaign).length) {
      P.campaign = {};
      P.campaign.cet4 = { stage: Math.min(99, P.cleared || 0), stars: P.stageStars || {} };
    }
    if (!P.campaignBook) P.campaignBook = 'cet4';
    syncCampaign();
    P.dataVer = 5;
    persist();
  }

  function stageGoal(stage) { return campaignStageWordCount(campaignBook(), stage) * 2; }
  function stageDiffStars(stage) {
    return Math.min(5, 1 + Math.floor((stage - 1) / Math.max(1, campaignTotalStages()) * 4.99));
  }
  function starStr(n) {
    var s = '', i;
    for (i = 0; i < 5; i++) s += i < n ? '★' : '☆';
    return s;
  }

  function countWrong() {
    var pool = enabledPool(), n = 0, i, st;
    for (i = 0; i < pool.length; i++) {
      st = P.words[pool[i][0]];
      if (st && st.m > 0 && !isMastered(st)) n++;
    }
    return n;
  }
  function buildPool() {
    var pool = enabledPool(), wrong = [], i, st;
    if (!P.review) return pool;
    for (i = 0; i < pool.length; i++) {
      st = P.words[pool[i][0]];
      if (st && st.m > 0 && !isMastered(st)) wrong.push(pool[i]);
    }
    if (!wrong.length) {
      for (i = 0; i < pool.length; i++) {
        st = P.words[pool[i][0]];
        if (st && st.m > 0) wrong.push(pool[i]);
      }
    }
    return wrong.length ? wrong : pool;
  }

  function starChestKey(ch, threshold) { return campaignBook() + ':' + ch + ':' + threshold; }
  function sectorMilestones(ch) {
    var totalSt = campaignTotalStages(), st0 = ch * CHAPTER_SIZE_SAFE + 1;
    var count = Math.max(1, Math.min(CHAPTER_SIZE_SAFE, totalSt - st0 + 1));
    var maxStars = count * 3, thresholds;
    if (count === 5) thresholds = [5, 10, 15];
    else thresholds = [Math.max(1, Math.ceil(maxStars * 0.34)), Math.max(2, Math.ceil(maxStars * 0.67)), maxStars];
    var out = [], seen = {};
    for (var i = 0; i < thresholds.length; i++) {
      var t = Math.min(maxStars, thresholds[i]);
      if (seen[t]) continue;
      seen[t] = 1;
      out.push({ threshold: t, reward: count === 5 ? [25, 40, 60][i] : [20, 30, 45][i], key: starChestKey(ch, t), claimed: !!P.starChests[starChestKey(ch, t)] });
    }
    return out;
  }
  var CHAPTER_SIZE_SAFE = 5;
  function sectorStars(ch) {
    var totalSt = campaignTotalStages(), st0 = ch * CHAPTER_SIZE + 1, sum = 0, sts = [];
    for (var s = st0; s < st0 + CHAPTER_SIZE && s <= totalSt; s++) { sts.push(s); sum += P.stageStars[s] || 0; }
    return { stars: sum, stages: sts };
  }
  function claimSectorChest(ch, threshold) {
    var list = sectorMilestones(ch), m = null;
    for (var i = 0; i < list.length; i++) if (list[i].threshold === threshold) m = list[i];
    if (!m) return false;
    var info = sectorStars(ch);
    if (m.claimed) { toast('这份星域补给已经领取过了'); return false; }
    if (info.stars < m.threshold) { toast('星域星星达到 <b>★ ' + m.threshold + '</b> 即可开启（当前 ★ ' + info.stars + '）'); return false; }
    P.starChests[m.key] = true;
    addCores(m.reward);
    var r = addXP(20);
    persist();
    AudioSys.sfx('levelup');
    toast('星域补给开启！获得 <b>+' + m.reward + ' 星核</b> · +20 EXP');
    if (r.leveled) toast('等级提升 · Lv.' + r.to + ' ' + rankName(r.to));
    renderHome();
    if (!overlays.map.classList.contains('hidden')) renderMap();
    return true;
  }
  function claimNextSectorChest() {
    var ch = chapterOf(P.selStage), list = sectorMilestones(ch), info = sectorStars(ch), count = 0, cores = 0;
    for (var i = 0; i < list.length; i++) {
      if (!list[i].claimed && info.stars >= list[i].threshold) {
        P.starChests[list[i].key] = true; count++; cores += list[i].reward;
      }
    }
    if (!count) {
      for (var j = 0; j < list.length; j++) if (!list[j].claimed) {
        toast('再收集 <b>' + Math.max(0, list[j].threshold - info.stars) + ' 颗星</b> 可开启下一份星域补给（重打关卡可冲三星）');
        return;
      }
      toast('本星域补给已全部领取，前往下一星域继续收集吧！');
      return;
    }
    addCores(cores);
    var r = addXP(20 * count);
    persist(); AudioSys.sfx('levelup');
    toast('开启 ' + count + ' 份星域补给 · 获得 <b>+' + cores + ' 星核</b> · +' + (20 * count) + ' EXP');
    if (r.leveled) toast('等级提升 · Lv.' + r.to + ' ' + rankName(r.to));
    renderHome();
  }

  /* =====================================================================
     关卡地图（航线星图）
     ===================================================================== */
  var CHAPTERS = [
    { name: '训练空域', color: '#48dfff', rgb: '72,223,255', rgb2: '36,138,214', en: 'NOVA SECTOR', key: 0, hue: 192 },
    { name: '磁暴带', color: '#a99be0', rgb: '169,155,224', rgb2: '124,108,190', en: 'MAGNETIC', key: 2, hue: 255 },
    { name: '冰晶星云', color: '#8fd6c2', rgb: '143,214,194', rgb2: '86,160,150', en: 'CRYO NEBULA', key: -2, hue: 170 },
    { name: '熔核战区', color: '#ff8a4c', rgb: '255,138,76', rgb2: '214,80,50', en: 'MOLTEN CORE', key: 5, hue: 20 },
    { name: '深空回廊', color: '#e2808f', rgb: '226,128,143', rgb2: '170,90,110', en: 'DEEP CORRIDOR', key: 3, hue: 350 },
    { name: '星门边界', color: '#9db4e8', rgb: '157,180,232', rgb2: '110,130,190', en: 'STAR GATE', key: -3, hue: 220 }
  ];
  var TH = CHAPTERS[0];
  function themeOf(stage) { return CHAPTERS[chapterOf(stage || 1) % CHAPTERS.length]; }
  // 界面主题预设（与 6 个星域配色一致），只影响 UI 外壳，不影响战斗画布章节主题
  var UI_THEMES = [
    { id: 'amber', name: '新星蓝', color: '#48dfff' },
    { id: 'violet', name: '星云紫', color: '#ae8dff' },
    { id: 'cryo', name: '极光青', color: '#4ff0d2' },
    { id: 'molten', name: '熔岩橙', color: '#ff8c52' },
    { id: 'rose', name: '绯红星云', color: '#ff7396' },
    { id: 'star', name: '深空蓝', color: '#7cb6ff' }
  ];
  function applyUiTheme(id) {
    var t = UI_THEMES[0], i;
    for (i = 0; i < UI_THEMES.length; i++) if (UI_THEMES[i].id === id) t = UI_THEMES[i];
    document.documentElement.setAttribute('data-theme', t.id);
    P.settings.uiTheme = t.id;
  }
  var CHAPTER_SIZE = 5;
  var mapState = { chapter: 0, stage: 1 };

  function chapterOf(stage) { return Math.floor((stage - 1) / CHAPTER_SIZE); }
  function chapterInfo(idx) {
    var c = CHAPTERS[idx % CHAPTERS.length];
    return { name: c.name, en: c.en, color: c.color,
      title: idx < CHAPTERS.length ? c.name : c.name + ' ' + (Math.floor(idx / CHAPTERS.length) + 1) };
  }
  function maxUnlockedStage() { return Math.min(campaignTotalStages(), P.cleared + 1); }
  function mapStarsHtml(st) {
    var h = '';
    for (var i = 0; i < 3; i++) h += '<i' + (i < st ? ' class="on"' : '') + '>★</i>';
    return h;
  }
  function mapNodeXY(i, ch) {
    return [10 + i * 20, 50 + Math.sin((i + ch * 0.75) * 1.15) * 24];
  }
  function openMap() {
    mapState.chapter = chapterOf(P.selStage);
    mapState.stage = P.selStage;
    renderMap();
    show(overlays.map, true);
    AudioSys.sfx('ui');
  }
  function renderMapLegacy() {
    var ms = maxUnlockedStage(), maxCh = chapterOf(ms), i, k;
    if (mapState.chapter > maxCh) mapState.chapter = maxCh;
    if (mapState.chapter < 0) mapState.chapter = 0;
    var ci = chapterInfo(mapState.chapter);
    var totalSt = campaignTotalStages();
    var st0 = mapState.chapter * CHAPTER_SIZE + 1, sts = [];
    for (i = 0; i < CHAPTER_SIZE; i++) { var s = st0 + i; if (s <= totalSt) sts.push(s); }
    if (sts.indexOf(mapState.stage) < 0) mapState.stage = sts[0];

    var totalStar = 0, threeN = 0;
    for (k in P.stageStars) {
      if (!P.stageStars.hasOwnProperty(k)) continue;
      var v = P.stageStars[k] || 0;
      totalStar += v; if (v === 3) threeN++;
    }
    $('mapSum').innerHTML =
      '<span class="ms">已通关 <b>' + Math.min(totalSt, P.cleared) + '</b> / ' + totalSt + '</span>' +
      '<span class="ms gold">累计星数 <b>★ ' + totalStar + '</b></span>' +
      '<span class="ms">三星关卡 <b>' + threeN + '</b></span>' +
      '<span class="ms">当前进度 <b>第 ' + P.selStage + ' 关</b></span>';

    var chHtml = '';
    for (i = 0; i <= maxCh; i++) {
      var c = chapterInfo(i);
      chHtml += '<button class="ch-tab' + (i === mapState.chapter ? ' on' : '') + '" data-ch="' + i +
        '" style="--ch:' + c.color + '"><span class="cn">CH ' + (i + 1) + '</span>' + c.title + '</button>';
    }
    $('mapChapters').innerHTML = chHtml;

    var canvas = $('mapCanvas');
    canvas.style.setProperty('--ch', ci.color);
    var pts = [], path = '', lit = '', litDone = true;
    for (i = 0; i < sts.length; i++) {
      var p = mapNodeXY(i, mapState.chapter);
      pts.push(p);
      path += (i ? ' L ' : 'M ') + p[0] + ' ' + p[1];
      if (i > 0) {
        if (sts[i - 1] <= P.cleared && litDone) lit += ' L ' + p[0] + ' ' + p[1];
        else litDone = false;
      }
    }
    var svg = '<svg class="map-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="r-base" d="' + path + '"/>' +
      (lit ? '<path class="r-lit" d="M ' + pts[0][0] + ' ' + pts[0][1] + lit + '"/>' : '') + '</svg>';
    var nodes = '<div class="map-ch-label"><span class="dot"></span><b>' + ci.title + '</b><span>' + ci.en + '</span></div>';
    for (i = 0; i < sts.length; i++) {
      var sn = sts[i], p2 = pts[i], st = P.stageStars[sn] || 0;
      var lock = sn > ms;
      var cls = 'map-node' + (lock ? ' lock' : (sn <= P.cleared ? ' done' : ' cur')) + (sn === mapState.stage ? ' sel' : '');
      nodes += '<button class="' + cls + '" data-stage="' + sn + '"' + (lock ? ' disabled' : '') +
        ' style="left:' + p2[0] + '%;top:' + p2[1] + '%" title="第 ' + sn + ' 关' + (lock ? '（未解锁）' : '') + '">' +
        sn + '<small>' + (lock ? 'LOCK' : (sn <= P.cleared ? 'CLEAR' : 'READY')) + '</small>' +
        (st ? '<span class="nstars">' + mapStarsHtml(st) + '</span>' : '') + '</button>';
    }
    canvas.innerHTML = svg + nodes;

    var sel = mapState.stage, own = campaignStageWords(campaignBook(), sel);
    var indep = own.length, goal = indep * 2;
    var maxLen = 0;
    for (i = 0; i < own.length; i++) if (own[i][0].length > maxLen) maxLen = own[i][0].length;
    var speed = Math.round(CFG.baseSpeed + 26 * Math.log(1 + (sel - 1) / 4));
    var best = P.stageStars[sel] || 0, locked = sel > ms;
    var detail = $('mapDetail');
    detail.style.setProperty('--ch', ci.color);
    detail.innerHTML =
      '<div class="md-eyebrow">STAGE ' + sel + '</div>' +
      '<div class="md-stage">第 ' + sel + ' 关</div>' +
      '<div class="md-diff">' + starStr(stageDiffStars(sel)) + '</div>' +
      '<div class="md-ch">' + chapterInfo(chapterOf(sel)).title +
        (sel === ms ? ' · 当前关卡' : (sel <= P.cleared ? ' · 已通关' : '')) + '</div>' +
      '<div class="md-grid">' +
        '<div class="md-cell"><span class="k">击毁次数</span><span class="v">' + goal + ' 次</span></div>' +
        '<div class="md-cell"><span class="k">本关词数</span><span class="v">' + indep + ' 词</span></div>' +
        '<div class="md-cell"><span class="k">词长上限</span><span class="v">≤ ' + maxLen + '</span></div>' +
        '<div class="md-cell"><span class="k">敌机速度</span><span class="v">' + speed + '</span></div>' +
      '</div>' +
      '<div class="md-best">本关最佳 <span class="bstars">' + mapStarsHtml(best) + '</span></div>' +
      '<button class="btn-ghost sm" id="pvFromMap">预习本关词表</button>' +
      '<button class="btn-primary" id="mapGo"' + (locked ? ' disabled' : '') + '>' +
        (locked ? '尚未解锁' : (sel <= P.cleared ? '重打第 ' + sel + ' 关' : '出击第 ' + sel + ' 关')) + '</button>';
  }
  function mapCurvePath(points, fromIndex) {
    if (!points.length) return '';
    var start = fromIndex || 0, d = 'M ' + points[start][0] + ' ' + points[start][1];
    for (var i = start; i < points.length - 1; i++) {
      var p0 = points[Math.max(start, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C ' + c1x.toFixed(2) + ' ' + c1y.toFixed(2) + ', ' + c2x.toFixed(2) + ' ' + c2y.toFixed(2) + ', ' + p2[0] + ' ' + p2[1];
    }
    return d;
  }

  function renderMap() {
    var ms = maxUnlockedStage(), totalSt = campaignTotalStages(), maxChIdx = Math.max(0, chapterOf(totalSt) || 0), i;
    mapState.chapter = clamp(mapState.chapter, 0, maxChIdx);
    var ci = chapterInfo(mapState.chapter);
    var st0 = mapState.chapter * CHAPTER_SIZE + 1, sts = [];
    for (i = 0; i < CHAPTER_SIZE; i++) { var s = st0 + i; if (s <= totalSt) sts.push(s); }
    if (sts.indexOf(mapState.stage) < 0) mapState.stage = sts[0];

    var totalStar = 0, threeN = 0;
    for (var k in P.stageStars) {
      if (!P.stageStars.hasOwnProperty(k)) continue;
      var v = P.stageStars[k] || 0; totalStar += v; if (v === 3) threeN++;
    }
    $('mapSum').innerHTML =
      '<span class="ms">已通关 <b>' + Math.min(totalSt, P.cleared) + '</b> / ' + totalSt + '</span>' +
      '<span class="ms gold">累计星数 <b>★ ' + totalStar + '</b></span>' +
      '<span class="ms">三星关卡 <b>' + threeN + '</b></span>' +
      '<span class="ms">可出击 <b>第 ' + ms + ' 关</b></span>';

    var fromCh = Math.max(0, Math.min(mapState.chapter - 3, maxChIdx - 8)), toCh = Math.min(maxChIdx, fromCh + 8);
    fromCh = Math.max(0, toCh - 8);
    var chHtml = '<button class="ch-nav-btn" data-ch-nav="-1"' + (fromCh <= 0 ? ' disabled' : '') + ' title="前面的星域">‹</button>';
    for (i = fromCh; i <= toCh; i++) {
      var c = chapterInfo(i), lockedCh = i * CHAPTER_SIZE + 1 > ms;
      chHtml += '<button class="ch-tab' + (i === mapState.chapter ? ' on' : '') + (lockedCh ? ' locked-ch' : '') + '" data-ch="' + i +
        '" style="--ch:' + c.color + '"><span class="cn">CH ' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span>' + c.title +
        (lockedCh ? '<span class="lock-mini">· 预览</span>' : '') + '</button>';
    }
    chHtml += '<button class="ch-nav-btn" data-ch-nav="1"' + (toCh >= maxChIdx ? ' disabled' : '') + ' title="后面的星域">›</button>';
    $('mapChapters').innerHTML = chHtml;

    var canvas = $('mapCanvas');
    canvas.style.setProperty('--ch', ci.color);
    var coords = [[10, 64], [29, 39], [49, 58], [69, 35], [89, 50]], pts = [], litEnd = 0;
    for (i = 0; i < sts.length; i++) {
      var baseP = coords[i] || [10 + i * 20, 50];
      pts.push([baseP[0], clamp(baseP[1] + Math.sin((mapState.chapter % 4) * 1.1 + i * 0.6) * 5, 27, 69)]);
      if (sts[i] <= ms) litEnd = i;
    }
    var basePath = mapCurvePath(pts, 0), litPath = litEnd > 0 ? mapCurvePath(pts.slice(0, litEnd + 1), 0) : '';
    var svg = '<div class="map-orbit-deco"></div><svg class="map-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="r-base" vector-effect="non-scaling-stroke" d="' + basePath + '"/>' +
      (litPath ? '<path class="r-lit" vector-effect="non-scaling-stroke" d="' + litPath + '"/>' : '') + '</svg>';
    var nodes = '<div class="map-ch-label"><span class="dot"></span><b>' + ci.title + '</b><span>' + ci.en + '</span></div>';
    for (i = 0; i < sts.length; i++) {
      var sn = sts[i], p2 = pts[i], st = P.stageStars[sn] || 0, lock = sn > ms;
      var cls = 'map-node' + (lock ? ' lock' : (sn <= P.cleared ? ' done' : ' cur')) + (sn === mapState.stage ? ' sel' : '');
      nodes += '<button class="' + cls + '" data-stage="' + sn + '" aria-disabled="' + (lock ? 'true' : 'false') + '"' +
        ' style="left:' + p2[0] + '%;top:' + p2[1] + '%;z-index:2" title="第 ' + sn + ' 关' + (lock ? '（预览，通关前一关解锁）' : ' · 点击查看详情') + '">' +
        sn + '<small>' + (lock ? 'LOCK' : (sn <= P.cleared ? 'CLEAR' : 'READY')) + '</small>' +
        '<span class="nstars">' + mapStarsHtml(st) + '</span></button>';
    }
    nodes += '<div class="map-chests">';
    var chests = sectorMilestones(mapState.chapter), sec = sectorStars(mapState.chapter);
    for (i = 0; i < chests.length; i++) {
      var mc = chests[i], mcls = mc.claimed ? 'claimed' : (sec.stars >= mc.threshold ? 'ready' : '');
      nodes += '<button class="map-chest-btn ' + mcls + '" data-chest-th="' + mc.threshold + '">补给 ' + mc.threshold + '★ · ' + (mc.claimed ? '已领' : (sec.stars >= mc.threshold ? '可领 +' + mc.reward : mc.reward + '星核')) + '</button>';
    }
    nodes += '</div>';
    canvas.innerHTML = svg + nodes;

    var sel = mapState.stage, own = campaignStageWords(campaignBook(), sel), indep = own.length, goal = indep * 2;
    var maxLen = 0, wordChips = '';
    for (i = 0; i < own.length; i++) {
      if (own[i][0].length > maxLen) maxLen = own[i][0].length;
      if (i < 5) wordChips += '<button class="md-word" data-md-word="' + esc(own[i][0]) + '" data-md-meaning="' + esc(own[i][1] || '') + '" title="查看单词详情与例句">' + esc(own[i][0]) + '</button>';
    }
    var speed = Math.round(CFG.baseSpeed + 26 * Math.log(1 + (sel - 1) / 4));
    var best = P.stageStars[sel] || 0, locked = sel > ms, detail = $('mapDetail'), tags = '';
    detail.style.setProperty('--ch', ci.color);
    if (sel >= 3) tags += '<span>双机编队</span>';
    if (sel >= 7) tags += '<span>旗舰护航</span>';
    if (sel >= 9) tags += '<span>干扰机</span>';
    if (sel >= 11) tags += '<span>静默航道</span>';
    if (sel % 5 === 0) tags += '<span>章末精英旗舰</span>';
    if (!tags) tags = '<span>标准巡逻舰队</span><span>新手友好</span>';
    detail.innerHTML =
      '<div class="md-eyebrow">STAGE ' + sel + (locked ? ' · SECTOR PREVIEW' : '') + '</div>' +
      '<div class="md-stage">第 ' + sel + ' 关</div>' +
      '<div class="md-diff">' + starStr(stageDiffStars(sel)) + '</div>' +
      '<div class="md-ch">' + ci.title + (sel === ms ? ' · 当前推进关卡' : (sel <= P.cleared ? ' · 已通关' : ' · 通关第 ' + (sel - 1) + ' 关解锁')) + '</div>' +
      '<div class="md-grid">' +
        '<div class="md-cell"><span class="k">出击次数</span><span class="v">' + goal + '</span></div>' +
        '<div class="md-cell"><span class="k">核心词数</span><span class="v">' + indep + '</span></div>' +
        '<div class="md-cell"><span class="k">最长词</span><span class="v">' + maxLen + ' 字母</span></div>' +
        '<div class="md-cell"><span class="k">基准速度</span><span class="v">' + speed + '</span></div>' +
      '</div>' +
      '<div class="md-tags">' + tags + '</div>' +
      '<div class="md-words"><span>本关部分生词 · 点击预习详情</span><div class="md-word-chips">' + wordChips + '</div></div>' +
      '<div class="md-best">本关最佳 <span class="bstars">' + mapStarsHtml(best) + '</span></div>' +
      '<button class="btn-ghost sm" id="pvFromMap">预习完整词表（' + indep + ' 词）</button>' +
      '<button class="btn-primary" id="mapGo"' + (locked ? ' disabled' : '') + '>' +
        (locked ? '尚未解锁 · 先推主线' : (sel <= P.cleared ? '重打第 ' + sel + ' 关冲星' : '出击第 ' + sel + ' 关')) + '</button>';
  }

  function mapLaunch(stage) {
    if (stage > maxUnlockedStage()) return;
    P.selStage = stage; persist();
    show(overlays.map, false);
    renderHome();
    startStage(stage);
  }
  function mapStep(dir) {
    var sts = [], i;
    var totalSt = campaignTotalStages(), maxChIdx = Math.max(0, chapterOf(totalSt));
    for (i = 0; i < CHAPTER_SIZE; i++) { var s = mapState.chapter * CHAPTER_SIZE + 1 + i; if (s <= totalSt) sts.push(s); }
    var idx = sts.indexOf(mapState.stage);
    var ni = idx + dir;
    if (ni < 0 && mapState.chapter > 0) { mapState.chapter--; renderMap(); mapState.stage = Math.min(maxChIdx >= mapState.chapter ? totalSt : 1, (mapState.chapter + 1) * CHAPTER_SIZE); if (mapState.stage > totalSt) mapState.stage = totalSt; AudioSys.sfx('ui'); renderMap(); return; }
    if (ni >= sts.length && mapState.chapter < maxChIdx) { mapState.chapter++; mapState.stage = mapState.chapter * CHAPTER_SIZE + 1; AudioSys.sfx('ui'); renderMap(); return; }
    var next = sts[clamp(ni, 0, sts.length - 1)];
    if (next !== undefined) { mapState.stage = next; AudioSys.sfx('ui'); renderMap(); }
  }

  /* =====================================================================
     关卡预习：词表预览 / 发音 / 遮词自测 / 掌握标记
     ===================================================================== */
  var previewState = { stage: 1, hide: false, timer: 0, idx: -1, reading: false };

  function speakPreview(word) {
    if (!SPEECH_OK || !G.voiceOn) { toast('请先在 HUD 打开「发音」'); return; }
    try {
      var u = new SpeechSynthesisUtterance(word);
      u.lang = 'en-US'; u.rate = P.settings.rate; u.volume = P.settings.voiceVol; u.pitch = 1;
      var v = pickVoice(); if (v) u.voice = v;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function stopPreviewRead() {
    clearTimeout(previewState.timer);
    previewState.reading = false; previewState.idx = -1;
    var btn = $('pvPlayAll');
    if (btn) { btn.textContent = '▶ 连续朗读'; btn.classList.remove('on'); }
    try { if (SPEECH_OK) window.speechSynthesis.cancel(); } catch (e) {}
  }
  function openPreview(stage) {
    previewState.stage = Math.max(1, stage || P.selStage);
    previewState.hide = false;
    stopPreviewRead();
    renderPreview();
    show(overlays.preview, true);
    AudioSys.sfx('ui');
  }
  function renderPreview() {
    var st = previewState.stage, words = campaignStageWords(campaignBook(), st);
    var d, w, mean, stat, doneN = 0, wrongN = 0, i, html = '';
    $('pvStage').textContent = st;
    $('pvGo').textContent = '出击第 ' + st + ' 关';
    $('pvHide').classList.toggle('on', previewState.hide);
    $('pvHide').textContent = previewState.hide ? '显示单词' : '遮词自测';
    for (i = 0; i < words.length; i++) {
      w = words[i][0]; mean = words[i][1]; stat = P.words[w];
      if (isMastered(stat)) doneN++;
      if (stat && stat.m > 0 && !isMastered(stat)) wrongN++;
      d = dictOf(w);
      html += '<div class="pv-row' + (isMastered(stat) ? ' done' : '') +
        (stat && stat.m > 0 && !isMastered(stat) ? ' wrong' : '') + (previewState.hide ? ' hid' : '') +
        '" data-w="' + esc(w) + '">' +
        '<button class="pv-say" data-act="say" title="朗读">🔊</button>' +
        '<span class="pv-w" data-act="reveal" title="点击查看单词详情">' + esc(w) + '</span>' +
        '<span class="pv-phon">' + (d && d.p ? '/' + esc(d.p) + '/' : '') + '</span>' +
        '<span class="pv-m">' + meaningHtml(mean) + '</span>' +
        '<button class="pv-know" data-act="know" title="标记已掌握 / 取消掌握">✓</button></div>';
    }
    $('pvList').innerHTML = html || '<p class="sub">本关暂无词表</p>';
    $('pvStat').innerHTML = '<span>共 <b>' + words.length + '</b> 词</span>' +
      '<span class="ok">已掌握 <b>' + doneN + '</b></span>' +
      '<span class="bad">待巩固 <b>' + wrongN + '</b></span>';
  }
  function previewReadNext() {
    var rows = $('pvList').querySelectorAll('.pv-row'), p = previewState;
    if (!p.reading) return;
    if (p.idx >= 0 && rows[p.idx]) rows[p.idx].classList.remove('playing');
    p.idx++;
    if (p.idx >= rows.length) { stopPreviewRead(); return; }
    rows[p.idx].classList.add('playing');
    speakPreview(rows[p.idx].getAttribute('data-w'));
    try { rows[p.idx].scrollIntoView({ block: 'nearest' }); } catch (e) {}
    p.timer = setTimeout(previewReadNext, 1000);
  }

  /* =====================================================================
     等级档案预览
     ===================================================================== */
  var RANK_TIERS = [
    { min: 1, max: 2, name: '见习飞行员' },
    { min: 3, max: 5, name: '初级飞行员' },
    { min: 6, max: 9, name: '中级飞行员' },
    { min: 10, max: 14, name: '高级飞行员' },
    { min: 15, max: 99, name: '王牌飞行员' }
  ];
  function xpCumulative(level) {
    var s = 0;
    for (var i = 1; i < level; i++) s += xpNeed(i);
    return s;
  }
  function openLevel() {
    renderLevel();
    show(overlays.lv, true);
    AudioSys.sfx('ui');
  }
  function renderLevel() {
    var lv = P.level, need = xpNeed(lv), pct = clamp(P.xp / need * 100, 0, 100);
    $('lvHero').innerHTML =
      '<div class="big-lv">Lv.' + lv + '</div><div class="hi">' +
      '<div class="t">' + rankName(lv) + '<small>累计 ' + (xpCumulative(lv) + P.xp) + ' EXP</small></div>' +
      '<div class="bar"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
      '<div class="s">' + P.xp + ' / ' + need + ' EXP · 距 Lv.' + (lv + 1) + ' 还需 ' + (need - P.xp) + ' EXP</div></div>';
    var rh = '', i, t, st;
    for (i = 0; i < RANK_TIERS.length; i++) {
      t = RANK_TIERS[i];
      st = lv > t.max ? 'done' : (lv >= t.min ? 'cur' : '');
      rh += '<div class="lv-rank ' + st + '"><div class="rl">Lv.' + t.min + (t.max > t.min ? ' – ' + t.max : '') + '</div>' +
        '<div class="rn">' + t.name + '</div><div class="rx">' + (st === 'done' ? '✓ 已达成' : (st === 'cur' ? '当前称号' : xpCumulative(t.min) + ' EXP')) + '</div></div>';
    }
    $('lvRanks').innerHTML = rh;
    var top = Math.max(15, Math.min(20, lv)), ph = '';
    for (i = 1; i <= top; i++) {
      st = i < lv ? 'done' : (i === lv ? 'cur' : '');
      ph += '<div class="lv-p ' + st + '"><span>' + (st === 'done' ? '✓ ' : '') + 'Lv.' + i + '</span>' +
        '<span class="need">' + (i < lv ? '达成' : xpNeed(i) + ' EXP') + '</span></div>';
    }
    $('lvPath').innerHTML = ph;
  }

  function renderHomeLegacy() {
    var totalSt = campaignTotalStages(), maxStage = Math.min(totalSt, P.cleared + 1);
    if (P.selStage < 1) P.selStage = 1;
    if (P.selStage > maxStage) P.selStage = maxStage;
    ensureDaily();

    var bkSel = $('campaignBook'), bkHtml = '', bi;
    for (bi = 0; bi < CAMPAIGN_BOOKS.length; bi++) {
      var bk = CAMPAIGN_BOOKS[bi];
      if (bk === 'custom' && !campaignOrder('custom').length) continue;
      bkHtml += '<option value="' + bk + '">' + BANKS[bk].name + ' · ' + campaignTotalStages(bk) + ' 关</option>';
    }
    bkSel.innerHTML = bkHtml;
    bkSel.value = campaignBook();

    $('lvBadge').textContent = 'Lv.' + P.level;
    $('rankName').textContent = rankName(P.level);
    $('xpFill').style.width = clamp(P.xp / xpNeed(P.level) * 100, 0, 100) + '%';
    $('xpText').textContent = P.xp + ' / ' + xpNeed(P.level) + ' EXP';
    $('pilotBox').title = 'Lv.' + P.level + ' ' + rankName(P.level) + ' · 点击查看等级档案与经验来源';

    var today = dateStr();
    var sBox = $('streakBox');
    sBox.classList.toggle('off', P.streak.last !== today);
    sBox.classList.toggle('hot', P.streak.last === today && P.streak.n >= 3);
    $('streakN').textContent = P.streak.n;
    sBox.title = '连续 ' + (P.streak.n || 0) + ' 天 · 今日待复习 ' + dueStats().today + ' 词 · 点击查看打卡日历';

    $('hBestStage').textContent = Math.min(totalSt, P.cleared) + ' / ' + totalSt + ' 关';
    $('hTotal').textContent = fmtNum(P.totalScore);
    $('hKills').textContent = fmtNum(P.kills);
    var unlocked = 0, i;
    for (i = 0; i < ACHS.length; i++) if (P.ach[ACHS[i].id]) unlocked++;
    $('hAch').textContent = unlocked + '/' + ACHS.length;

    var st = P.selStage;
    var wrongN = countWrong();
    $('selStage').textContent = st;
    $('stageDiff').textContent = starStr(stageDiffStars(st));
    var indepN = campaignStageWords(campaignBook(), st).length;
    if (P.settings.playMode === 'god') {
      $('stageGoalText').textContent = '上帝模式 · 无敌 / 冻结 / 调速 / 刷词 · 沙盒不写入任何进度';
    } else if (P.settings.playMode === 'endless') {
      $('stageGoalText').textContent = '无尽模式 · 敌机持续加速 · 最佳 ' + P.endless.bestScore + ' 分 / ' + P.endless.bestTime + ' 秒';
    } else if (P.settings.playMode === 'weekly') {
      var wr = P.weekly[weekKey()];
      $('stageGoalText').textContent = '周挑战 ' + weekKey() + ' · 固定 30 词 × 2 遍 · ' +
        (wr ? '本周最佳 ' + wr.bestScore + ' 分 / ' + wr.bestTime + ' 秒' : '本周尚未挑战');
    } else {
      $('stageGoalText').textContent = P.settings.playMode === 'loop'
        ? (P.review && wrongN ? '错词复习 · ' : '') + '循环精学 · 把本关 ' + indepN + ' 个词全部掌握（连对 ' + MASTERY_NEED + ' 次）'
        : (P.review && wrongN ? '错词复习 · ' : '') +
          '按词频排序 · 本关 ' + indepN + ' 词各出现 2 遍，并击落本关最长词旗舰';
    }
    // 本关最佳星级 + 全账号累计星数
    var best = P.stageStars[st] || 0, totalStars = 0, starK;
    for (starK in P.stageStars) { if (P.stageStars.hasOwnProperty(starK)) totalStars += P.stageStars[starK] || 0; }
    var bsHtml = '';
    for (i = 0; i < 3; i++) bsHtml += '<i' + (i < best ? ' class="on"' : '') + '>★</i>';
    $('stageBest').innerHTML = '<span class="eyebrow">本关最佳</span><span class="bstars">' + bsHtml + '</span>' +
      '<span class="sep">·</span><span class="eyebrow">累计</span><b>★ ' + totalStars + '</b>' +
      '<button class="pv-link" id="openPreview" title="预习本关 ' + indepN + ' 个词">预习 ▸</button>';
    $('stagePrev').disabled = st <= 1;
    $('stageNext').disabled = st >= maxStage;

    // 词书与词库已合一，首页只保留「词书」选择 + 管理入口
    $('openLibFromHome').title = '词书管理 / 导入 / 错词本（' + wrongN + ' 词）' +
      (P.review ? ' · 错词复习已开启' : '');

    var segBtns = $('modeSeg').querySelectorAll('button');
    for (i = 0; i < segBtns.length; i++) {
      var mode = segBtns[i].getAttribute('data-mode');
      segBtns[i].classList.toggle('on', mode === P.settings.mode);
      if (mode === 'listen') segBtns[i].disabled = !SPEECH_OK;
    }
    var pBtns = $('playSeg').querySelectorAll('button');
    for (i = 0; i < pBtns.length; i++) pBtns[i].classList.toggle('on', pBtns[i].getAttribute('data-play') === P.settings.playMode);

    var dh = '', doneN = 0;
    for (i = 0; i < DAILY_TASKS.length; i++) {
      var t = DAILY_TASKS[i], cur = Math.min(t.get(), t.goal), ok = P.daily.claimed[i] || cur >= t.goal;
      if (ok) doneN++;
      dh += '<div class="daily-item' + (ok ? ' done' : '') + '">' +
        '<span class="txt">' + t.name + '</span>' +
        '<div class="bar xs' + (ok ? ' teal' : '') + '"><i style="width:' + (cur / t.goal * 100) + '%"></i></div>' +
        '<span class="prog">' + cur + '/' + t.goal + '</span>' +
        '<span class="rw">+' + t.xp + '</span></div>';
    }
    $('dailyBox').innerHTML = '<div class="daily-head"><span class="daily-title"><i></i>每日挑战</span>' +
      '<span class="daily-count">' + doneN + ' / ' + DAILY_TASKS.length + ' 完成 · 0 点刷新</span></div>' + dh;

    // v4.0 Launchpad：主视觉与两条摘要入口（设置收进出击配置弹层）
    var bk = campaignBook(), bkName = (BANKS[bk] && BANKS[bk].name) || '当前词书';
    var playName = { stage: '闯关', loop: '循环精学', god: '上帝模式', endless: '无尽模式', weekly: '周挑战' }[P.settings.playMode] || '闯关';
    var modeName = { word: '显示单词', listen: '听力挑战', meaning: '看义拼词' }[P.settings.mode] || '显示单词';
    $('heroBookLabel').textContent = bkName;
    $('configSummary').textContent = bkName + ' · ' + playName + ' · ' + modeName;
    $('dailyTeaser').textContent = doneN + ' / ' + DAILY_TASKS.length + ' 已完成';

    var poolN = enabledPool().length;
    $('startBtn').disabled = poolN === 0;
    $('launchSub').textContent = 'STAGE ' + st;
    $('launchMain').textContent = poolN === 0 ? '请先启用词库' : (P.review && wrongN ? '开始复习' : '开始战斗');
  }

  function missionTitleFor(st) {
    var names = ['启航点火', '星环巡航', '引力截击', '超频突围', '旗舰决战'];
    return names[(st - 1) % names.length];
  }

  function renderHome() {
    var totalSt = campaignTotalStages(), maxStage = Math.min(totalSt, P.cleared + 1);
    if (P.selStage < 1) P.selStage = 1;
    if (P.selStage > maxStage) P.selStage = maxStage;
    ensureDaily();

    var bkSel = $('campaignBook'), bkHtml = '', bi;
    for (bi = 0; bi < CAMPAIGN_BOOKS.length; bi++) {
      var bk = CAMPAIGN_BOOKS[bi];
      if (bk === 'custom' && !campaignWordCount('custom')) continue;
      bkHtml += '<option value="' + bk + '">' + BANKS[bk].name + ' · ' + campaignTotalStages(bk) + ' 关</option>';
    }
    bkSel.innerHTML = bkHtml;
    bkSel.value = campaignBook();

    $('lvBadge').textContent = 'Lv.' + P.level;
    $('rankName').textContent = rankName(P.level);
    $('xpFill').style.width = clamp(P.xp / xpNeed(P.level) * 100, 0, 100) + '%';
    $('xpText').textContent = P.xp + ' / ' + xpNeed(P.level) + ' EXP';
    $('pilotBox').title = 'Lv.' + P.level + ' ' + rankName(P.level) + ' · 点击查看等级档案与经验来源';
    $('coreCount').textContent = fmtNum(P.cores || 0);

    var today = dateStr(), sBox = $('streakBox');
    sBox.classList.toggle('off', P.streak.last !== today);
    sBox.classList.toggle('hot', P.streak.last === today && P.streak.n >= 3);
    $('streakN').textContent = P.streak.n;
    sBox.title = '连续 ' + (P.streak.n || 0) + ' 天 · 今日待复习 ' + dueStats().today + ' 词 · 点击查看打卡日历';

    $('hBestStage').textContent = Math.min(totalSt, P.cleared) + ' / ' + totalSt + ' 关';
    $('hTotal').textContent = fmtNum(P.totalScore);
    $('hKills').textContent = fmtNum(P.kills);
    var unlocked = 0, i;
    for (i = 0; i < ACHS.length; i++) if (P.ach[ACHS[i].id]) unlocked++;
    $('hAch').textContent = unlocked + '/' + ACHS.length;

    var st = P.selStage, wrongN = countWrong(), playMode = P.settings.playMode;
    $('selStage').textContent = st;
    if ($('cfgSelStage')) $('cfgSelStage').textContent = st;
    $('stageDiff').textContent = starStr(stageDiffStars(st));
    if ($('cfgStageDiff')) $('cfgStageDiff').textContent = starStr(stageDiffStars(st));

    var bk = campaignBook(), bkName = (BANKS[bk] && BANKS[bk].name) || '当前词书';
    var chIdx = chapterOf(st), ci = chapterInfo(chIdx), stInCh = (st - 1) % CHAPTER_SIZE + 1;
    var indepN = campaignStageWordCount(campaignBook(), st);
    $('topSector').textContent = ci.title + ' · CH.' + (chIdx + 1 < 10 ? '0' : '') + (chIdx + 1);
    $('heroChapter').textContent = 'CH.' + (chIdx + 1 < 10 ? '0' : '') + (chIdx + 1) + ' · ' + ci.title;
    $('heroMissionCode').textContent = '// ' + (st < 10 ? '0' : '') + st;
    $('heroBookLabel').textContent = bkName;

    var titles = { stage: missionTitleFor(st), loop: '循环精学', endless: '无尽词潮', weekly: '每周挑战', god: '自由沙盒' };
    $('heroTitle').textContent = titles[playMode] || missionTitleFor(st);
    var objHtml = '';
    if (playMode === 'god') {
      $('stageGoalText').textContent = '上帝沙盒：无敌、冻结、调速、指定刷词与自由跳关，不写入正式进度。';
      objHtml = '<span class="obj-chip"><b>∞</b> 自由调速</span><span class="obj-chip"><b>∞</b> 指定刷词</span><span class="obj-chip gold"><b>0</b> 进度风险</span>';
    } else if (playMode === 'endless') {
      $('stageGoalText').textContent = '敌机速度与密度持续攀升，每击毁 15 词进入新一波，看看你能守多久。';
      objHtml = '<span class="obj-chip gold"><b>最佳</b> ' + fmtNum(P.endless.bestScore) + '</span><span class="obj-chip"><b>15 词</b> 一波</span><span class="obj-chip"><b>经验</b> 照常累积</span>';
    } else if (playMode === 'weekly') {
      var wr = P.weekly[weekKey()];
      $('stageGoalText').textContent = weekKey() + ' 固定 30 词 × 2 遍，所有玩家同一词表，通关额外 +60 EXP。';
      objHtml = '<span class="obj-chip gold"><b>本周</b> ' + (wr ? fmtNum(wr.bestScore) + ' 分' : '未挑战') + '</span><span class="obj-chip"><b>60 EXP</b> 通关加成</span>';
    } else if (playMode === 'loop') {
      $('stageGoalText').textContent = '只刷本关未掌握的词，每词连续拼对 ' + MASTERY_NEED + ' 次记为掌握，全部拿下才算完成。';
      objHtml = '<span class="obj-chip"><b>3 连对</b> 记为掌握</span><span class="obj-chip"><b>' + indepN + ' 词</b> 本关词表</span><span class="obj-chip gold"><b>+40</b> 全掌握 EXP</span>';
    } else {
      var bossLabel = campaignCache[campaignBook()] ? '「' + pickBossPreviewWord(st) + '」旗舰' : '本关最长词旗舰';
      $('stageGoalText').textContent = (P.review && wrongN ? '错词复习优先 · ' : '') + '本关 ' + indepN + ' 词复现 2 轮，并击落' + bossLabel + '。';
      objHtml = '<span class="obj-chip"><b>通关</b> 解锁下关</span><span class="obj-chip"><b>85%</b> 正确率加星</span><span class="obj-chip gold"><b>零掉命</b> 满星</span>';
    }
    $('heroObjectives').innerHTML = objHtml;

    var best = P.stageStars[st] || 0, totalStars = 0, starK, bsHtml = '';
    for (starK in P.stageStars) { if (P.stageStars.hasOwnProperty(starK)) totalStars += P.stageStars[starK] || 0; }
    for (i = 0; i < 3; i++) bsHtml += '<i' + (i < best ? ' class="on"' : '') + '>★</i>';
    $('stageBest').innerHTML = '<span class="eyebrow">本关最佳</span><span class="bstars">' + bsHtml + '</span>' +
      '<button class="pv-link" id="openPreview" title="预习本关 ' + indepN + ' 个词">预习 ' + indepN + ' 词 ▸</button>';
    $('stagePrev').disabled = st <= 1;
    $('stageNext').disabled = st >= maxStage;
    $('openLibFromHome').title = '词书管理 / 导入 / 错词本（' + wrongN + ' 词）' + (P.review ? ' · 错词复习已开启' : '');

    var segBtns = $('modeSeg').querySelectorAll('button');
    for (i = 0; i < segBtns.length; i++) {
      var mode = segBtns[i].getAttribute('data-mode');
      segBtns[i].classList.toggle('on', mode === P.settings.mode);
      if (mode === 'listen') segBtns[i].disabled = !SPEECH_OK;
    }
    var pBtns = $('playSeg').querySelectorAll('button');
    for (i = 0; i < pBtns.length; i++) pBtns[i].classList.toggle('on', pBtns[i].getAttribute('data-play') === playMode);
    var hmBtns = $('homeModeGrid').querySelectorAll('[data-home-play]');
    for (i = 0; i < hmBtns.length; i++) hmBtns[i].classList.toggle('on', hmBtns[i].getAttribute('data-home-play') === playMode);
    $('homeEndlessBest').textContent = P.endless.bestScore ? '最佳 ' + fmtNum(P.endless.bestScore) + ' 分' : '每 15 词一波';
    var wrNow = P.weekly[weekKey()];
    $('homeWeeklyBest').textContent = wrNow ? '最佳 ' + fmtNum(wrNow.bestScore) + ' 分' : '固定 30 词 · 周奖励';

    var secCh = chapterOf(st), secInfo = sectorStars(secCh), maxSecStars = secInfo.stages.length * 3;
    $('sectorTitle').textContent = chapterInfo(secCh).title + ' · 航段推进';
    $('sectorStarText').textContent = '★ ' + secInfo.stars + ' / ' + maxSecStars;
    var secChests = sectorMilestones(secCh), claimable = 0, nextNeed = 0;
    for (i = 0; i < secChests.length; i++) {
      if (!secChests[i].claimed && secInfo.stars >= secChests[i].threshold) claimable++;
      if (!nextNeed && !secChests[i].claimed) nextNeed = secChests[i].threshold;
    }
    var chestBtn = $('claimStarChest');
    chestBtn.classList.toggle('ready', claimable > 0);
    chestBtn.disabled = false;
    chestBtn.textContent = claimable ? '开启补给 +' + claimable + ' 份' : (nextNeed ? '补给 ' + secInfo.stars + '/' + nextNeed + '★' : '补给已领完');
    var snHtml = '';
    for (i = 0; i < secInfo.stages.length; i++) {
      var ss = secInfo.stages[i], lock = ss > maxStage, sst = P.stageStars[ss] || 0, stStars = '';
      for (var si2 = 0; si2 < 3; si2++) stStars += '<i class="' + (si2 < sst ? 'on' : '') + '">★</i>';
      snHtml += '<button class="sector-node' + (lock ? ' lock' : (ss <= P.cleared ? ' done' : ' cur')) + (ss === st ? ' cur' : '') + (ss % CHAPTER_SIZE === 0 ? ' boss-node' : '') + '" data-home-stage="' + ss + '" title="' + (lock ? '通关前一关解锁' : '选择第 ' + ss + ' 关') + '">' +
        '<span class="sn-top"><span class="sn-num">' + (ss < 10 ? '0' : '') + ss + '</span><small>' + (lock ? '锁定' : (ss === st ? '当前' : (ss <= P.cleared ? '已通关' : '可出击'))) + '</small></span>' +
        '<span class="sn-stars">' + stStars + '</span></button>';
    }
    $('sectorNodes').innerHTML = snHtml;

    var dh = '', dc = '', doneN = 0;
    for (i = 0; i < DAILY_TASKS.length; i++) {
      var t = DAILY_TASKS[i], cur = Math.min(t.get(), t.goal), ok = P.daily.claimed[i] || cur >= t.goal;
      if (ok) doneN++;
      dh += '<div class="daily-item' + (ok ? ' done' : '') + '">' +
        '<span class="txt">' + t.name + '</span>' +
        '<div class="bar xs' + (ok ? ' teal' : '') + '"><i style="width:' + (cur / t.goal * 100) + '%"></i></div>' +
        '<span class="prog">' + cur + '/' + t.goal + '</span>' +
        '<span class="rw">+' + t.xp + ' EXP · +' + t.cores + ' 星核</span></div>';
      dc += '<div class="dc-row' + (ok ? ' done' : '') + '"><span class="dc-name">' + t.name + '</span><div class="bar"><i style="width:' + (cur / t.goal * 100) + '%"></i></div><span class="dc-num">' + (ok ? '✓ ' : '') + cur + '/' + t.goal + '</span></div>';
    }
    var firstWon = !!(P.checkins[today] && P.checkins[today].win);
    $('dailyBox').innerHTML = '<div class="daily-hero"><div class="daily-hero-top"><b>满勤补给进度</b><span>' + doneN + ' / 3</span></div>' +
      '<p>全部完成开启满勤宝箱，额外获得 <b>30 星核</b>。今日首战通关再送 <b>+80 EXP · +40 星核</b>。</p>' +
      '<div class="bar gold"><i style="width:' + (doneN / 3 * 100) + '%"></i></div></div>' + dh +
      '<div class="daily-note">今日首战奖励：' + (firstWon ? '✓ 已领取' : '未完成（任意正式关卡通关即得）') + ' · 每日 0 点刷新任务。连续 3 天打卡另赠补签卡。</div>';
    $('dailyCompact').innerHTML = dc;
    $('dailyDoneBadge').textContent = doneN + '/3';
    $('dailyTeaser').textContent = doneN + ' / 3 已完成';
    $('dailyChestIcon').textContent = P.daily.fullReward ? '已开启' : (doneN === 3 ? '可开启' : '补给箱 ' + doneN + '/3');
    $('dailyChestIcon').classList.toggle('ready', !!P.daily.fullReward);

    var playName = { stage: '闯关', loop: '循环精学', god: '上帝模式', endless: '无尽模式', weekly: '周挑战' }[playMode] || '闯关';
    var modeName = { word: '显示单词', listen: '听力挑战', meaning: '看义拼词' }[P.settings.mode] || '显示单词';
    $('configSummary').textContent = bkName + ' · ' + playName + ' · ' + modeName;
    var poolN = enabledPool().length;
    $('startBtn').disabled = poolN === 0;
    var launchLabels = { stage: '立即出击', loop: '开始精学', endless: '冲击无尽', weekly: '挑战本周', god: '进入沙盒' };
    $('launchSub').textContent = playMode === 'weekly' ? 'WEEKLY · ' + weekKey() : (playMode === 'endless' ? 'ENDLESS · BEST ' + fmtNum(P.endless.bestScore) : 'STAGE ' + (st < 10 ? '0' : '') + st + ' · READY');
    $('launchMain').textContent = poolN === 0 ? '请先选择词书' : (P.review && wrongN && (playMode === 'stage' || playMode === 'loop') ? '错词突袭' : (launchLabels[playMode] || '立即出击'));
    $('heroSkinLabel').textContent = skinOf().name + '涂装';
    $('stageDiff').style.display = (playMode === 'stage' || playMode === 'loop') ? '' : 'none';

    var skins = allSkins(), nextSk = null;
    for (i = 0; i < skins.length; i++) if (!isSkinUnlocked(skins[i]) && (!nextSk || skins[i].cost < nextSk.cost)) nextSk = skins[i];
    if (nextSk) {
      $('nextSkinName').textContent = nextSk.name;
      $('skinGoalText').textContent = Math.min(P.cores, nextSk.cost) + ' / ' + nextSk.cost + ' 星核 · 或 Lv.' + nextSk.lv + ' 免费';
      if (!$('skinGoalBar')) $('skinGoalText').insertAdjacentHTML('afterend', '<div class="bar xs" id="skinGoalBar" style="margin-top:5px"><i></i></div>');
      $('skinGoalBar').firstElementChild.style.width = clamp(P.cores / Math.max(1, nextSk.cost) * 100, 0, 100) + '%';
    } else {
      $('nextSkinName').textContent = '全部涂装已集齐';
      $('skinGoalText').textContent = '王牌机库满配 · 随时换涂装出击';
      if ($('skinGoalBar')) $('skinGoalBar').firstElementChild.style.width = '100%';
    }
  }

  function pickBossPreviewWord(stage) {
    var words = campaignStageWords(campaignBook(), stage), best = '';
    for (var i = 0; i < words.length; i++) if (words[i][0].length > best.length) best = words[i][0];
    return best || 'flagship';
  }

  function setPlayMode(mode) {
    P.settings.playMode = ['stage', 'loop', 'god', 'endless', 'weekly'].indexOf(mode) >= 0 ? mode : 'stage';
    persist(); AudioSys.sfx('ui'); renderHome();
  }

  function renderBankChips() { renderHome(); }

  function renderLibrary() {
    var html = '', i, lastGroup = '', cur = campaignBook();
    for (i = 0; i < BANK_ORDER.length; i++) {
      var key = BANK_ORDER[i], b = P.banks[key], cnt = bankCount(key), mast = bankMastered(key);
      var g = BANKS[key].group || '';
      if (g !== lastGroup) {
        lastGroup = g;
        html += '<div class="bank-group"><span class="eyebrow">' + g + '</span><i></i></div>';
      }
      var extra = (P.banks[key].words || []).length;
      var canClear = key === 'custom' ? cnt > 0 : (key !== 'builtin' && extra > 0);
      var isCur = key === cur;
      var canSelect = key !== 'builtin' && (key !== 'custom' || cnt > 0);
      html += '<div class="bank-card' + (isCur ? ' cur on' : '') + '" data-card="' + key + '">' +
        '<div class="bank-top"><span class="bank-name"><span class="badge">' + BANKS[key].badge + '</span>' + BANKS[key].name + '</span>' +
        (isCur ? '<span class="cur-tag">当前词书</span>' : (canSelect ? '<button class="sel-btn" data-select="' + key + '">选为当前</button>' : '')) + '</div>' +
        '<div class="bank-meta"><span>共 <b>' + cnt + '</b> 词</span><span>已掌握 <b>' + mast + '</b></span>' +
        (extra && key !== 'custom' ? '<span>导入 <b>' + extra + '</b></span>' : '') +
        (canClear ? '<button class="link-btn danger" data-clear="' + key + '">' + (key === 'custom' ? '清空' : '清空导入词') + '</button>' : '') +
        '</div></div>';
    }
    $('bankGrid').innerHTML = html;
    var ls = $('libStat');
    if (ls) {
      ls.innerHTML = '当前词书 <b>' + BANKS[cur].name + '</b> · <b>' + fmtNum(campaignTotalStages(cur)) + '</b> 关' +
        '<span class="sep">·</span>当前词池 <b>' + fmtNum(enabledPool().length) + '</b> 词（含导入补充词）';
    }
    $('libReviewSw').classList.toggle('on', !!P.review);
    var sn = $('srcNote');
    if (sn) {
      var bookKeys = ['junior', 'senior', 'cet4', 'cet6', 'kaoyan', 'toefl', 'sat'], parts = [], total = 0;
      for (i = 0; i < bookKeys.length; i++) {
        var n = bankCount(bookKeys[i]);
        total += n;
        parts.push(BANKS[bookKeys[i]].name.replace(' 词汇', '').replace('词汇', '') + ' ' + n);
      }
      sn.textContent = '内置 7 本词书共 ' + fmtNum(total) + ' 词（' + parts.join(' / ') + '），来自开源词表 KyleBing/english-vocabulary（BSD-3-Clause），已清洗去重、释义压缩到 12 字内。';
    }
    var sel = $('impBank');
    for (i = 0; i < sel.options.length; i++) {
      var k = sel.options[i].value;
      sel.options[i].textContent = '导入到：' + BANKS[k].name + '（现有 ' + bankCount(k) + ' 词）';
    }
    if (cur !== 'custom') sel.value = cur;
  }

  /* =====================================================================
     单词详情 / 单词本 / 设置
     ===================================================================== */
  var wordState = { tab: 'all', q: '', limit: 80 };
  var curWord = '', resetArmed = false, resetTimer = 0;

  function meaningHtml(str) {
    if (!str) return '';
    var toks = String(str).split(' '), out = '', i;
    for (i = 0; i < toks.length; i++) {
      if (POS_TOKEN.test(toks[i])) out += '<span class="pos">' + esc(toks[i]) + '</span> ';
      else out += esc(toks[i]) + ' ';
    }
    return out.replace(/\s+$/, '');
  }

  function openWordDetail(word, meaning) {
    word = String(word).toLowerCase();
    curWord = word;
    var d = dictOf(word), st = P.words[word];
    var s = st ? (st.s || 0) : 0;
    $('wdWord').textContent = word;
    $('wdPhon').textContent = d && d.p ? '/' + d.p + '/' : '';
    $('wdTags').innerHTML = tagHtml(word);
    $('wdMean').innerHTML = meaningHtml(meaning || '');
    var ex = exHtml(word);
    $('wdEx').innerHTML = ex;
    $('wdExSec').classList.toggle('hidden', !ex);
    var sents = (window.__SENT && window.__SENT[word]) || [], sh = '';
    for (var si = 0; si < sents.length; si++) {
      sh += '<div class="wd-sent-item"><button class="pv-say" data-say="' + esc(sents[si][0]) + '" title="朗读例句">🔊</button>' +
        '<div><div class="en">' + esc(sents[si][0]) + '</div><div class="zh">' + esc(sents[si][1]) + '</div></div></div>';
    }
    $('wdSent').innerHTML = sh;
    $('wdSentSec').classList.toggle('hidden', !sents.length);
    var dueTxt = '';
    if (isMastered(st) && st.due) {
      var dd = Math.ceil((st.due - Date.now()) / DAY_MS);
      dueTxt = dd > 0 ? ' · 下次复习 ' + dd + ' 天后' : ' · 待复习';
      if (st.iv) dueTxt += '（间隔 ' + st.iv + ' 天 · 系数 ' + (st.ease || SRS_BASE).toFixed(2) + '）';
    }
    if (st && st.lapses) dueTxt += ' · 遗忘 ' + st.lapses + ' 次';
    $('wdStats').innerHTML =
      '<span>击毁<b>' + (st ? st.k || 0 : 0) + '</b>次</span>' +
      '<span>漏线<b>' + (st ? st.m || 0 : 0) + '</b>次</span>' +
      '<span class="' + (s >= MASTERY_NEED ? 'ok' : '') + '">连对<b>' + Math.min(s, MASTERY_NEED) + '/' + MASTERY_NEED + '</b>' +
      (s >= MASTERY_NEED ? '已掌握' : '未掌握') + dueTxt + '</span>';
    show(overlays.word, true);
  }

  function markWord(word, known) {
    word = String(word).toLowerCase();
    var st = P.words[word] || (P.words[word] = { k: 0, m: 0, s: 0 });
    if (known) {
      if (st.s >= MASTERY_NEED && st.iv) srsUpdate(st, 5);
      else {
        st.s = MASTERY_NEED; st.ease = SRS_BASE; st.iv = 1;
        st.reps = 1; st.srs = 1; st.due = Date.now() + DAY_MS;
      }
    } else {
      st.s = Math.min(st.s || 0, 1);
      st.srs = 0; st.iv = 0; st.reps = 0; st.due = 0;
    }
    persist();
    AudioSys.sfx(known ? 'star' : 'ui');
    toast(known ? '<b>' + esc(word) + '</b> 已标记为掌握' : '<b>' + esc(word) + '</b> 已重新加入待巩固');
    renderHome();
    if (!overlays.words.classList.contains('hidden')) renderWords();
  }

  function renderWords() {
    var pool = enabledPool(), rows = [], i, k, w, m, st, s, mastered;
    var q = wordState.q.trim().toLowerCase(), tab = wordState.tab;
    var cAll = 0, cWrong = 0, cTodo = 0, cDone = 0;
    for (i = 0; i < pool.length; i++) {
      w = pool[i][0]; m = pool[i][1] || ''; st = P.words[w]; s = st ? (st.s || 0) : 0;
      mastered = s >= MASTERY_NEED;
      cAll++;
      if (mastered) cDone++; else { cTodo++; if (st && st.m > 0) cWrong++; }
      if (tab === 'wrong' && !(st && st.m > 0 && !mastered)) continue;
      if (tab === 'todo' && mastered) continue;
      if (tab === 'done' && !mastered) continue;
      if (q && w.indexOf(q) < 0 && m.toLowerCase().indexOf(q) < 0) continue;
      rows.push([w, m, s, st]);
    }
    if (tab === 'all' || tab === 'todo' || tab === 'wrong') {
      rows.sort(function (a, b) {
        var ma = a[3] && a[3].m > 0 ? 0 : 1, mb = b[3] && b[3].m > 0 ? 0 : 1;
        if (ma !== mb) return ma - mb;
        if (a[2] !== b[2]) return a[2] - b[2];
        return a[0] < b[0] ? -1 : 1;
      });
    } else rows.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });

    var total = rows.length, list = rows.slice(0, wordState.limit), html = '';
    for (i = 0; i < list.length; i++) {
      var r = list[i], d = dictOf(r[0]), dots = '';
      for (k = 0; k < MASTERY_NEED; k++) dots += '<i' + (k < r[2] ? ' class="on"' : '') + '></i>';
      html += '<button class="wd-row" data-w="' + esc(r[0]) + '" data-m="' + esc(r[1]) + '">' +
        '<span class="wd-w">' + esc(r[0]) + '</span>' +
        '<span class="wd-p">' + (d && d.p ? '/' + esc(d.p) + '/' : '') + '</span>' +
        '<span class="wd-m">' + esc(r[1]) + '</span>' +
        '<span class="wd-s">' + dots + '</span></button>';
    }
    if (!html) html = '<div class="wd-empty">' + (tab === 'wrong' ? '错词本是空的，先去打一局吧' : (q ? '没有匹配「' + esc(wordState.q) + '」的单词' : '这里还没有单词')) + '</div>';
    $('wdList').innerHTML = html;
    show($('wdMore'), total > wordState.limit);
    $('wdMore').textContent = '加载更多（还有 ' + Math.max(0, total - wordState.limit) + ' 个）';
    var tabs = $('wdTabs').querySelectorAll('button');
    var cnts = { all: cAll, wrong: cWrong, todo: cTodo, done: cDone };
    var names = { all: '全部', wrong: '错词', todo: '未掌握', done: '已掌握' };
    for (i = 0; i < tabs.length; i++) {
      var tk = tabs[i].getAttribute('data-tab');
      tabs[i].classList.toggle('on', tk === tab);
      tabs[i].textContent = names[tk] + ' ' + cnts[tk];
    }
  }

  function syncSetUI() {
    var s = P.settings;
    $('volMusic').value = Math.round(s.musicVol * 100); $('volMusicV').textContent = Math.round(s.musicVol * 100);
    $('volSfx').value = Math.round(s.sfxVol * 100); $('volSfxV').textContent = Math.round(s.sfxVol * 100);
    $('volVoice').value = Math.round(s.voiceVol * 100); $('volVoiceV').textContent = Math.round(s.voiceVol * 100);
    $('spdRate').value = Math.round(s.rate * 100); $('spdRateV').textContent = Math.round(s.rate * 100);
    $('speakMeaningSw').classList.toggle('on', !!s.speakMeaning);
    var zn = $('zhVoiceNote');
    if (zn) {
      if (s.speakMeaning && !pickZhVoice()) {
        zn.textContent = '未检测到中文语音包：不朗读中文释义，画面仍显示释义。';
        zn.classList.remove('hidden');
      } else zn.classList.add('hidden');
    }
    var en = $('enVoiceNote');
    if (en) {
      if (!voiceCount()) {
        en.textContent = '未检测到任何系统语音包：浏览器语音合成不可用，建议换 Edge 或在 Windows「设置 → 时间和语言 → 语音 → 语音包」安装语音。';
        en.classList.remove('hidden');
      } else if (!pickVoice()) {
        en.textContent = '未检测到英文语音包：已用系统语音朗读英文，发音可能不准；可在 Windows「设置 → 时间和语言 → 语音 → 语音包」添加英语（美国）。';
        en.classList.remove('hidden');
      } else en.classList.add('hidden');
    }
    var vd = $('voiceDiag'), badN = 0, bk;
    for (bk in badVoices) if (badVoices.hasOwnProperty(bk)) badN++;
    if (vd) {
      var vs = [];
      try { vs = window.speechSynthesis.getVoices() || []; } catch (e) {}
      if (badN || (vs.length && !pickVoice())) {
        var names = [];
        for (var vi = 0; vi < Math.min(5, vs.length); vi++) names.push(vs[vi].lang + ' ' + vs[vi].name);
        vd.textContent = '检测到语音：' + names.join('、') + (badN ? '（已自动跳过 ' + badN + ' 个无响应语音）' : '');
        vd.classList.remove('hidden');
      } else vd.classList.add('hidden');
    }
    $('voiceAccent').value = s.accent;
    var vp = $('voicePick');
    if (vp) {
      var vs = [];
      try { vs = window.speechSynthesis.getVoices() || []; } catch (e) {}
      var vh = '<option value="auto">自动（推荐）</option>';
      for (var vi = 0; vi < vs.length; vi++) {
        var vk = voiceKey(vs[vi]);
        vh += '<option value="' + esc(vk) + '">' + esc(vs[vi].lang + ' · ' + vs[vi].name) + '</option>';
      }
      vp.innerHTML = vh;
      var cur = s.voiceName || 'auto';
      if (cur !== 'auto' && !vs.some(function (v) { return voiceKey(v) === cur; })) cur = 'auto';
      vp.value = cur;
    }
    $('setMotion').textContent = '动效：' + (s.reduceMotion ? '减弱' : '标准');
    var sh = '';
    for (var i = 0; i < SKINS.length; i++) {
      var sk = SKINS[i], locked = !isSkinUnlocked(sk), on = P.skin === sk.id;
      sh += '<button class="sk-btn' + (on ? ' on' : '') + '" data-skin="' + sk.id + '"' + (locked ? ' disabled' : '') +
        ' title="' + (locked ? 'Lv.' + sk.lv + ' 免费解锁，或到机库用星核提前解锁' : sk.name) + '"><i style="background:' + sk.c1 + '"></i>' +
        (locked ? 'Lv.' + sk.lv : sk.name) + '</button>';
    }
    $('skList').innerHTML = sh;
    if (!$('skHangarLink')) {
      $('skList').insertAdjacentHTML('afterend', '<button class="btn-ghost sm" id="skHangarLink" style="margin-top:8px">打开机库 · 预览全部 8 款涂装与星核解锁 ›</button>');
      $('skHangarLink').addEventListener('click', openHangar);
    }
    var th = '';
    for (i = 0; i < UI_THEMES.length; i++) {
      var ut = UI_THEMES[i], on = (P.settings.uiTheme || 'amber') === ut.id;
      th += '<button class="th-btn' + (on ? ' on' : '') + '" data-theme="' + ut.id + '"><i style="--dot:' + ut.color + '"></i>' + ut.name + '</button>';
    }
    $('thList').innerHTML = th;
  }

  function speakSample(word) {
    if (!SPEECH_OK) { toast('当前浏览器不支持语音合成'); return; }
    if (!voiceCount()) { toast('语音包尚未就绪，请稍后再试'); return; }
    try {
      var u = new SpeechSynthesisUtterance(word);
      u.lang = P.settings.accent === 'uk' ? 'en-GB' : 'en-US';
      u.rate = P.settings.rate; u.volume = P.settings.voiceVol; u.pitch = 1;
      applyEnVoice(u);
      var started = false, done = false;
      u.onstart = function () { started = true; };
      u.onend = function () { done = true; clearTimeout(sw); };
      u.onerror = function (ev) {
        done = true; clearTimeout(sw);
        if (ev && (ev.error === 'canceled' || ev.error === 'interrupted')) return;
        toast('试听失败：' + speechErrText(ev && ev.error || ''));
      };
      var sw = setTimeout(function () {
        if (done || started) return;
        try { window.speechSynthesis.cancel(); } catch (e) {}
        if (u.voice) {
          markBadVoice(u.voice);
          toast('该语音无响应，已自动换下一个；请再点一次「试听」');
        } else toast('试听无响应：' + speechErrText('timeout'));
      }, 2600);
      unlockSpeech();
      window.speechSynthesis.speak(u);
    } catch (e) { toast('试听失败：' + speechErrText('speak-exception')); }
  }

  function exportReport(clear) {
    try {
      var c = document.createElement('canvas');
      c.width = 720; c.height = 420;
      var g = c.getContext('2d'), R = '72,223,255';
      var bg = g.createLinearGradient(0, 0, 720, 420);
      bg.addColorStop(0, '#0c1c34'); bg.addColorStop(0.6, '#071325'); bg.addColorStop(1, '#050c19');
      g.fillStyle = bg; g.fillRect(0, 0, 720, 420);
      var bArt = getBattleArtImage();
      if (bArt && bArt.complete && bArt.naturalWidth) {
        var sc = Math.max(720 / bArt.naturalWidth, 420 / bArt.naturalHeight);
        g.globalAlpha = 0.42; g.drawImage(bArt, (720 - bArt.naturalWidth * sc) / 2, (420 - bArt.naturalHeight * sc) / 2, bArt.naturalWidth * sc, bArt.naturalHeight * sc); g.globalAlpha = 1;
      }
      var glow = g.createRadialGradient(120, 60, 0, 120, 60, 420);
      glow.addColorStop(0, 'rgba(72,223,255,0.14)'); glow.addColorStop(1, 'rgba(72,223,255,0)');
      g.fillStyle = glow; g.fillRect(0, 0, 720, 420);
      // 远程警戒弧
      g.save();
      g.strokeStyle = 'rgba(' + R + ',0.16)'; g.lineWidth = 1; g.setLineDash([2, 8]);
      for (var ri = 0; ri < 4; ri++) { g.beginPath(); g.arc(640, 70, 36 + ri * 40, 0, 6.283); g.stroke(); }
      g.restore();
      // 外框 + 琥珀色顶条 + 角标
      g.strokeStyle = 'rgba(110,220,255,0.28)'; g.lineWidth = 1; g.strokeRect(18.5, 18.5, 683, 383);
      g.fillStyle = '#48dfff'; g.fillRect(18, 18, 112, 4); g.fillStyle = '#ffbe55'; g.fillRect(648, 18, 54, 4);
      if (window.WS_SPRITES) WS_SPRITES.drawShip(g, 'player', 610, 96, 176, { skin: skinOf(), time: 1.4, angle: -0.06, overdrive: true });

      var mode = G.god ? 'GOD MODE' : (G.weekly ? 'WEEKLY ' + weekKey() :
        (G.endless ? 'ENDLESS · ' + Math.round(G.time) + 's' : (G.loop ? '循环精学' : 'STAGE ' + G.stage)));
      var title = clear ? ('第 ' + G.stage + ' 关 · ' + $('clrSuffix').textContent) : $('overTitle').textContent;
      var score = clear ? $('clrScore').textContent : $('stScore').textContent;
      var kills = clear ? $('clrKills').textContent : $('stKills').textContent;
      var combo = clear ? $('clrCombo').textContent : $('stCombo').textContent;
      var acc = clear ? $('clrAcc').textContent : $('stAcc').textContent;

      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.font = '700 13px ' + FONT_NUM; g.fillStyle = '#5ee7ff';
      g.fillText('WORD STRIKE  //  拼词战机', 44, 62);
      g.font = '800 29px ' + FONT_UI; g.fillStyle = '#f3faff';
      g.fillText(title, 44, 108);
      g.font = '600 14px ' + FONT_NUM; g.fillStyle = '#9dbbd9';
      g.fillText(mode, 44, 134);
      if (clear) {
        var stars = $('clrStars').querySelectorAll('.star.on').length;
        g.font = '700 25px ' + FONT_UI; g.fillStyle = '#ffc857';
        g.fillText('★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars), 560, 104);
      }
      var cells = [['得分', score], ['击毁单词', kills], ['最高连击', combo], ['正确率', acc]];
      for (var i = 0; i < 4; i++) {
        var x = 44 + i * 160;
        rr(g, x, 172, 146, 104, 12); g.fillStyle = 'rgba(16,36,62,0.88)'; g.fill();
        g.strokeStyle = 'rgba(110,210,255,0.2)'; g.lineWidth = 1; g.stroke();
        g.font = '600 12px ' + FONT_UI; g.fillStyle = '#8aa8c9';
        g.fillText(cells[i][0], x + 16, 202);
        g.font = '700 30px ' + FONT_NUM; g.fillStyle = i === 0 ? '#5ee7ff' : '#f2f8ff';
        g.fillText(String(cells[i][1]), x + 16, 246);
      }
      g.strokeStyle = 'rgba(110,210,255,0.16)';
      g.beginPath(); g.moveTo(44, 310); g.lineTo(676, 310); g.stroke();
      g.font = '600 15px ' + FONT_UI; g.fillStyle = '#e8f5ff';
      g.fillText('Lv.' + P.level + ' · ' + rankName(P.level) + '   ·   星核 ' + fmtNum(P.cores || 0), 44, 348);
      g.font = '500 13px ' + FONT_NUM; g.fillStyle = '#809bb9';
      g.fillText(dateStr(), 44, 374);
      g.textAlign = 'right'; g.fillStyle = 'rgba(120,232,255,0.9)';
      g.fillText('听音拼写 · 单词即敌人', 676, 360);

      var a = document.createElement('a');
      a.href = c.toDataURL('image/png');
      a.download = 'wordstrike-' + dateStr() + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      toast('战报图片已生成');
    } catch (e) { toast('战报生成失败：' + (e && e.message ? e.message : '')); }
  }
  function exportSave() {
    try {
      var blob = new Blob([JSON.stringify(P)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = 'wordstrike-save.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 800);
      toast('存档已导出为 wordstrike-save.json');
    } catch (e) { toast('导出失败：' + (e && e.message ? e.message : e)); }
  }

  function renderAch() {
    var html = '', i, doneN = 0, xpSum = 0;
    for (i = 0; i < ACHS.length; i++) {
      var a = ACHS[i], on = !!P.ach[a.id], pr = [0, 1];
      if (on) { doneN++; xpSum += a.xp; }
      try { pr = a.prog() || [0, 1]; } catch (e) {}
      var pct = clamp(pr[0] / pr[1] * 100, 0, 100);
      html += '<div class="ach' + (on ? ' on' : '') + '">' +
        '<div class="ach-icon">' + (on ? '✓' : (i + 1)) + '</div>' +
        '<div class="ach-info"><div class="ach-name">' + a.name + '</div>' +
        '<div class="ach-desc">' + a.desc + '</div>' +
        (on ? '' : '<div class="bar xs ach-bar"><i style="width:' + pct.toFixed(1) + '%"></i></div>') +
        '</div>' +
        '<div class="ach-xp">' + (on ? '已达成' : '+' + a.xp + ' EXP') + '</div></div>';
    }
    $('achList').innerHTML = html;
    var sum = $('achSum');
    if (sum) {
      sum.innerHTML = '<span class="n">' + doneN + ' / ' + ACHS.length + '</span>' +
        '<div class="t">已解锁 <b>' + doneN + '</b> 项成就，累计获得 <b>+' + xpSum + '</b> EXP<br>未解锁的成就也会显示当前进度</div>' +
        '<div class="bar xs gold"><i style="width:' + (doneN / ACHS.length * 100).toFixed(1) + '%"></i></div>';
    }
  }

  function renderImportResult(rep) {
    var el = $('impResult');
    if (rep.empty) {
      el.className = 'import-result err';
      el.innerHTML = '<div class="res-head"><span class="dot"></span>没有可导入的内容</div><div class="res-list"><li>请粘贴单词文本，或选择 .txt / .csv / .json 文件。</li></div>';
      return;
    }
    if (rep.fatal) {
      el.className = 'import-result err';
      el.innerHTML = '<div class="res-head"><span class="dot"></span>导入失败</div><div class="res-list"><li>' + esc(rep.fatal) + '</li></div>';
      return;
    }
    var cls = rep.ok > 0 ? 'ok' : (rep.bad > 0 && rep.ok === 0 && rep.dup === 0 ? 'err' : 'warn');
    var head = rep.ok > 0 ? '导入完成 · ' + BANKS[rep.bankKey].name : (rep.ok === 0 && rep.dup > 0 && rep.bad === 0 ? '没有新增 · 全部为重复词' : '未导入任何单词');
    var h = '<div class="res-head"><span class="dot"></span>' + head + '</div>' +
      '<div class="res-stats">' +
      '<div class="res-stat good"><b>' + rep.ok + '</b><span>成功导入</span></div>' +
      '<div class="res-stat dup"><b>' + rep.dup + '</b><span>重复跳过</span></div>' +
      '<div class="res-stat bad"><b>' + rep.bad + '</b><span>格式无效</span></div>' +
      '<div class="res-stat"><b>' + rep.total + '</b><span>读取总数</span></div>' +
      '</div>';
    var list = '';
    for (var i = 0; i < rep.dups.length; i++) {
      list += '<li class="dup"><span class="tag">重复</span><span>' + esc(rep.dups[i].word) + '（已存在于' + esc(rep.dups[i].where === '本次导入' ? '本次导入' : BANKS[rep.dups[i].where].name) + '）</span></li>';
    }
    for (var j = 0; j < rep.badList.length; j++) {
      list += '<li class="bad"><span class="tag">无效</span><span>第 ' + rep.badList[j].line + ' 行「' + esc(rep.badList[j].text) + '」：' + esc(rep.badList[j].reason) + '</span></li>';
    }
    if ((rep.dup > rep.dups.length && rep.dups.length) || (rep.bad > rep.badList.length && rep.badList.length)) {
      list += '<li><span class="tag">…</span><span>仅显示前 8 条，其余同类条目已自动处理</span></li>';
    }
    if (list) h += '<ul class="res-list">' + list + '</ul>';
    if (rep.ok > 0) h += '<div class="res-list" style="margin-top:6px"><li><span class="tag">词库</span><span>' + BANKS[rep.bankKey].name + ' 现有 ' + bankCount(rep.bankKey) + ' 词，已自动启用</span></li></div>';
    el.className = 'import-result ' + cls;
    el.innerHTML = h;
  }

  /* =====================================================================
     游戏状态与关卡逻辑
     ===================================================================== */
  var G = {
    state: 'menu',
    stage: 1, goal: 8, kills: 0, maxLen: 5, pool: [],
    score: 0, combo: 0, maxCombo: 0, lives: 5, destroyed: 0,
    lettersCorrect: 0, lettersWrong: 0, time: 0, spawnTimer: 0.9,
    bossPhase: 'none', pendingClear: 0, hitstop: 0, whiteFlash: 0, shareText: '', reduceMotion: false,
    overdrive: 0, odFlash: 0, fieldSlow: 0, fieldPulse: 0, damageFlash: 0, wrongFlash: 0, shake: 0,
    banner: null, noTargetT: 0,
    enemies: [], particles: [], tracers: [], impacts: [], floats: [], used: [],
    stageList: [], queue: [], stageTouched: {}, stageMiss: {}, stageBoss: {}, reviewSet: {},
    loop: false, round: 1, roundMastered: [], loopEarly: false,
    god: false, endless: false, weekly: false, godInv: true, godFreeze: false, godSpeed: 1, endlessWave: 1,
    mechs: {}, jamLeft: 0, jamTimer: 0, silentLane: -1, silentT: 0, silentCd: 0,
    target: null, wrongFloat: null, player: { lane: 2, y: 0, targetY: 0 },
    listenMode: false, meaningMode: false, voiceOn: true, sfxOn: true, musicOn: true,
    stars: [], exT: 0, demoTimer: 0, demoLaneT: 0,
    skillCharge: 0, aegisHits: 0, aegisTime: 0, tacticalSlow: 0, shieldPulse: 0, invuln: 0,
    coresEarned: 0, achUnlockedRun: [], skillReadyNotified: false
  };

  var canvas = $('game');
  var ctx = canvas.getContext('2d');
  var DPR = 1, VS = 1, PIX = 1, SPD = 1, compactField = false;

  // 星空使用三层 Path2D 矢量点集：保留视差但不再分配 3 张全屏离屏位图（节省约 15–20MB 显存与全屏 blit）
  var starLayers = [];
  function initStars() {
    starLayers = [];
    var specs = [
      { count: 70, r0: 0.5, r1: 1.2, sp: 10, a: 0.22 },
      { count: 46, r0: 0.8, r1: 1.7, sp: 26, a: 0.36 },
      { count: 26, r0: 1.2, r1: 2.3, sp: 54, a: 0.62 }
    ];
    for (var li = 0; li < specs.length; li++) {
      var sp = specs[li], path = (typeof Path2D !== 'undefined') ? new Path2D() : null, pts = [];
      for (var i = 0; i < sp.count; i++) {
        var sx = Math.random() * W, sy = Math.random() * H, sr = sp.r0 + Math.random() * (sp.r1 - sp.r0);
        if (path) { path.moveTo(sx + sr, sy); path.arc(sx, sy, sr, 0, 6.283); }
        else pts.push([sx, sy, sr]);
      }
      starLayers.push({ path: path, pts: pts, ox: 0, sp: sp.sp, alpha: sp.a });
    }
  }

  // 全屏自适应：横屏保持 640 逻辑高度（宽屏向两侧扩展），竖屏收窄逻辑宽度放大字号与触控目标
  function layout() {
    var stEl = $('stage');
    var cw = Math.max(300, (stEl && stEl.clientWidth) || window.innerWidth || 1000);
    var ch = Math.max(300, (stEl && stEl.clientHeight) || window.innerHeight || 640);
    var rawDpr = Math.min(2, window.devicePixelRatio || 1);
    // 像素预算自适应：高分屏手机/4K 显示器限制总帧缓冲像素，防止过度绘制（软件渲染下 160 万像素足够清晰）
    DPR = rawDpr;
    if (cw * ch * rawDpr * rawDpr > 1600000) DPR = Math.max(1, Math.sqrt(1600000 / (cw * ch)));
    var aspect = cw / ch;
    if (aspect >= 1.15) {
      VS = ch / 640; W = cw / VS; H = 640;
      if (W < 1000) { W = 1000; VS = cw / W; H = ch / VS; }
    } else {
      W = cw < 360 ? 560 : (cw >= 680 ? 760 : 620);
      VS = cw / W; H = ch / VS;
    }
    canvas.width = Math.round(cw * DPR);
    canvas.height = Math.round(ch * DPR);
    PIX = DPR * VS;

    // 用 HUD 实际高度决定顶部预留；底部为输入槽与提示预留
    var hudH = 56, wasHidden = false;
    if (elHud) {
      wasHidden = elHud.classList.contains('hidden');
      if (wasHidden) elHud.classList.remove('hidden');
      hudH = elHud.offsetHeight || 56;
      if (wasHidden) elHud.classList.add('hidden');
    }
    var tpEl = $('touchPad'), padOpen = tpEl && !tpEl.classList.contains('hidden');
    compactField = ch < 520 && cw > 640;
    var reserve = ch < 520 ? 86 : 104;
    if (padOpen || compactField) {
      var baseB = padOpen ? ((tpEl.offsetHeight || 120) + 7) : 28;
      var slotsH = compactField ? 32 : (cw <= 640 ? 42 : 51);
      var meanH = P.settings.mode !== 'listen' ? (compactField ? 23 : 28) : 0;
      reserve = baseB + slotsH + (meanH ? meanH + 6 : 6) + 10;
    }
    TOP = hudH / VS + (ch < 520 ? 8 : 14);
    BOT = H - reserve / VS;
    var minLaneSpan = compactField ? 165 : 260;
    if (BOT - TOP < minLaneSpan) { BOT = TOP + minLaneSpan; if (BOT > H - 6) BOT = H - 6; }
    LANE_H = (BOT - TOP) / LANES;
    SPD = (W + 34 - BREACH_X) / 892;

    if (G.player) { G.player.y = laneY(G.player.lane); G.player.targetY = laneY(G.player.lane); }
    bgKey = '';
    laneGradKey = '';
    initStars();
    if (typeof positionCombatDock === 'function') positionCombatDock();
    G.staticDirty = true;
    heroFxDirty = true;
  }

  function resetGame(stage, pool) {
    G.stage = stage || 1;
    G.kills = 0;
    G.maxLen = 12;
    G.pool = pool || enabledPool();
    // 词书战役：本关固定 20 词（按词频排序切片），每个出现 2 遍；到期复习词额外插入
    G.stageList = buildStageWords(G.pool, 0, G.maxLen);
    G.goal = Math.max(2, G.stageList.length * 2);
    G.queue = buildQueue(G.stageList);
    TH = themeOf(G.stage); bgKey = ''; laneGradKey = '';
    AudioSys.musicKey(TH.key);
    G.stageTouched = {}; G.stageMiss = {}; G.stageBoss = {};
    G.loop = false; G.round = 1; G.roundMastered = []; G.loopEarly = false;
    G.god = false; G.endless = false; G.weekly = false; G.godInv = true; G.godFreeze = false; G.godSpeed = 1; G.endlessWave = 1;
    G.score = 0; G.combo = 0; G.maxCombo = 0; G.lives = CFG.lives;
    G.destroyed = 0; G.lettersCorrect = 0; G.lettersWrong = 0; G.time = 0;
    G.spawnTimer = 0.9; G.bossPhase = 'none'; G.pendingClear = 0;
    G.overdrive = 0; G.odFlash = 0; G.fieldSlow = 0; G.fieldPulse = 0; G.damageFlash = 0; G.wrongFlash = 0; G.shake = 0;
    G.noTargetT = 0;
    G.skillCharge = 0; G.aegisHits = 0; G.aegisTime = 0; G.tacticalSlow = 0; G.shieldPulse = 0; G.invuln = 0;
    G.coresEarned = 0; G.achUnlockedRun = []; G.skillReadyNotified = false;
    G.mechs = {
      twin: G.stage >= 3, escort: G.stage >= 7, jammer: G.stage >= 9,
      silent: G.stage >= 11, enhanced: G.stage >= 5 && G.stage % 5 === 0
    };
    G.jamLeft = G.mechs.jammer ? 2 : 0; G.jamTimer = 7;
    G.silentLane = -1; G.silentT = 0; G.silentCd = 12;
    G.banner = { text: 'STAGE ' + G.stage, sub: 'CH' + (chapterOf(G.stage) + 1) + ' ' + TH.name + ' · 本关 ' + G.stageList.length + ' 词 × 2 遍 · 击落最长词旗舰', t: 0, kind: 'stage' };
    G.enemies.length = 0; G.particles.length = 0; G.tracers.length = 0; G.impacts.length = 0;
    G.floats.length = 0; G.used.length = 0;
    G.target = null; G.wrongFloat = null;
    G.player.lane = 2; G.player.y = laneY(2); G.player.targetY = laneY(2);
    G.exT = 0; G.demoTimer = 0.4; G.demoLaneT = 0;
  }

  function resetDemo() {
    G.state = 'menu'; G.loop = false; G.god = false; G.endless = false; G.weekly = false;
    G.banner = null;
    G.target = null; G.wrongFloat = null; G.bossPhase = 'none'; G.pendingClear = 0;
    G.overdrive = 0; G.fieldSlow = 0; G.tacticalSlow = 0; G.aegisHits = 0; G.aegisTime = 0; G.skillCharge = 0;
    G.damageFlash = 0; G.wrongFlash = 0; G.whiteFlash = 0; G.shake = 0; G.hitstop = 0;
    G.enemies.length = 0; G.particles.length = 0; G.tracers.length = 0; G.impacts.length = 0; G.floats.length = 0;
    G.player.lane = 2; G.player.y = laneY(2); G.player.targetY = G.player.y;
    TH = themeOf(P.selStage || 1); bgKey = ''; laneGradKey = ''; G.staticDirty = true;
  }

  function findTarget() {
    var best = null;
    for (var i = 0; i < G.enemies.length; i++) {
      var e = G.enemies[i];
      if (e.lane === G.player.lane && e.x + e.w * 0.35 < W && (!best || e.x < best.x)) best = e;
    }
    return best;
  }
  function refreshTarget() {
    var t = findTarget();
    if (t === G.target) { updateSlots(); return; }
    G.target = t;
    stopSpeech();
    if (t && G.voiceOn && !G.meaningMode && !(G.silentLane === G.player.lane && G.silentT > 0)) startSpeechLoop(t.word);
    updateSlots();
  }

  // 单次朗读（看义拼词模式下击毁后确认发音）
  function speakWord(word) {
    if (!SPEECH_OK || !G.voiceOn || G.state !== 'playing') return;
    try {
      var u = new SpeechSynthesisUtterance(word);
      u.lang = 'en-US'; u.rate = P.settings.rate; u.volume = P.settings.voiceVol; u.pitch = 1;
      var v = pickVoice();
      if (v) u.voice = v;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  // 词频战役可能长达 200+ 关，速度用对数曲线缓慢爬升，避免后期数值失控
  function stageSpeed(stage) { return (CFG.baseSpeed + 26 * Math.log(1 + (stage - 1) / 4)) * SPD; }

  var POS_TOKEN = /^[a-z]{1,5}\.$/;
  // 文本测量缓存：字体加载完成后清空一次，之后稳态渲染零 measureText
  var textWidthCache = new Map(), letterMetricCache = new Map(), meaningLayoutCache = new Map(), fontStrCache = {};
  function clearTextMetricCaches() {
    textWidthCache.clear(); letterMetricCache.clear(); meaningLayoutCache.clear();
  }
  if (document.fonts) {
    if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', clearTextMetricCaches);
    if (document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(clearTextMetricCaches);
  }
  function measureCached(str, font) {
    str = String(str);
    var key = font + '|' + str, w = textWidthCache.get(key);
    ctx.font = font;
    if (w !== undefined) return w;
    w = ctx.measureText(str).width;
    if (textWidthCache.size > 1200) textWidthCache.clear();
    textWidthCache.set(key, w);
    return w;
  }
  var unitLinearCache = {}, rgbaStrCache = {}, vigCanvases = {};
  function unitLinear(key, vertical, stops) {
    var g = unitLinearCache[key];
    if (g) return g;
    g = vertical ? ctx.createLinearGradient(0, 0, 0, 1) : ctx.createLinearGradient(0, 0, 1, 0);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    unitLinearCache[key] = g;
    return g;
  }
  function fillUnitGrad(x, y, w, h, key, vertical, stops, alpha) {
    var grad = unitLinear(key, vertical, stops);
    ctx.save();
    if (alpha !== undefined) ctx.globalAlpha = ctx.globalAlpha * alpha;
    ctx.translate(x, y); ctx.scale(w, h);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 1, 1);
    ctx.restore();
  }
  function rgbaCached(rgb, alpha) {
    var pct = Math.round(Math.max(0, Math.min(1, alpha)) * 100), k = rgb + '|' + pct;
    return rgbaStrCache[k] || (rgbaStrCache[k] = 'rgba(' + rgb + ',' + (pct / 100) + ')');
  }
  function wordLetterMetrics(word, font, tracking) {
    var key = font + '|' + tracking + '|' + word, hit = letterMetricCache.get(key);
    if (hit) return hit;
    ctx.font = font;
    var cw = [], left = [], total = 0, i, n = word.length;
    for (i = 0; i < n; i++) {
      cw[i] = ctx.measureText(word.charAt(i)).width + tracking;
      left[i] = total;
      total += cw[i];
    }
    var out = { cw: cw, left: left, total: total };
    if (letterMetricCache.size > 1500) letterMetricCache.clear();
    letterMetricCache.set(key, out);
    return out;
  }
  // 绘制"词性 + 释义"行：按颜色分段缓存测量结果，每行只需 1–3 次 fillText
  function drawMeaningLine(str, cx, y, baseColor, size) {
    var sz = size || 11, font = fontStrCache['m' + sz] || (fontStrCache['m' + sz] = '600 ' + sz + 'px ' + FONT_UI);
    var key = sz + '|' + str, layout = meaningLayoutCache.get(key), i;
    if (!layout) {
      var raw = String(str).split(' '), toks = [];
      for (i = 0; i < raw.length; i++) if (raw[i]) toks.push(raw[i]);
      var groups = [], sp = measureCached(' ', font), gpos = -1;
      for (i = 0; i < toks.length; i++) {
        var p = POS_TOKEN.test(toks[i]) ? 1 : 0;
        if (p !== gpos) { groups.push({ pos: p, parts: [toks[i]] }); gpos = p; }
        else groups[groups.length - 1].parts.push(toks[i]);
      }
      var runs = [], total = 0;
      for (i = 0; i < groups.length; i++) {
        var text = groups[i].parts.join(' '), w = measureCached(text, font);
        if (i) total += sp;
        runs.push({ text: text, dx: total, pos: groups[i].pos });
        total += w;
      }
      layout = { runs: runs, total: total };
      if (meaningLayoutCache.size > 600) meaningLayoutCache.clear();
      meaningLayoutCache.set(key, layout);
    }
    ctx.font = font;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    var x = cx - layout.total / 2, runs = layout.runs;
    for (i = 0; i < runs.length; i++) {
      ctx.fillStyle = runs[i].pos ? '#ffc45c' : baseColor;
      ctx.fillText(runs[i].text, x + runs[i].dx, y);
    }
  }

  function enemyWidth(word, meaning, boss) {
    var font = boss ? FONT_BOSS : FONT_WORD, tw = measureCached(word, font);
    if (compactField) {
      var cwCard = boss ? Math.max(150, Math.ceil(tw * 1.06) + 52) : Math.max(88, Math.ceil(tw * 1.06) + 34);
      return cwCard + (boss ? 108 : 70);
    }
    var mw = 0;
    if (meaning) { mw = measureCached(meaning, '500 11px ' + FONT_UI); }
    return boss ? Math.max(218, Math.ceil(tw * 1.06) + 78, Math.ceil(mw * 1.15) + 62)
                : Math.max(124, Math.ceil(tw * 1.06) + 58, Math.ceil(mw * 1.12) + 56);
  }

  function spawnEnemy() {
    if (G.bossPhase === 'pending') {
      if (spawnBoss()) { G.bossPhase = 'active'; return; }
    }
    // 旗舰战期间普通敌机继续来袭（刷新间隔按 bossSpawnMul 放宽）
    var cand = [], l, i;
    for (l = 0; l < LANES; l++) {
      var busy = false;
      for (i = 0; i < G.enemies.length; i++) {
        if (G.enemies[i].lane === l && G.enemies[i].x > W - 260) { busy = true; break; }
      }
      if (!busy) cand.push(l);
    }
    if (!cand.length) return;
    var lane = cand[(Math.random() * cand.length) | 0];
    var pk = nextStageWord();
    if (!pk) return;
    ctx.font = FONT_WORD;
    var e = {
      word: pk[0], meaning: pk[1], bank: pk[2], lane: lane, x: W + 8,
      w: enemyWidth(pk[0], pk[1], false), h: 56, typed: 0, slow: 0, hitFlash: 0,
      errs: 0, errT: 0, popT: 0, popIdx: -1, wob: Math.random() * 6.28,
      speed: (G.endless ? stageSpeed(1) * (1 + 1.625 * (1 - Math.exp(-G.time / 120)))
        : (G.god ? stageSpeed(1) : stageSpeed(G.stage) * (G.loop ? Math.min(1.3, 1 + 0.05 * (G.round - 1)) : 1))) *
        G.godSpeed * (0.92 + Math.random() * 0.16)
    };
    if (G.mechs.jammer && G.jamLeft > 0 && Math.random() < 0.28) {
      e.jammer = true; G.jamLeft--;
      mechNotice('jammer', '干扰机登场 · 在场时每隔 7 秒清空一次已拼字母');
    }
    G.enemies.push(e);
    // 第 3 关起：双词同航道，后方再跟随一架
    if (G.mechs.twin && Math.random() < 0.28) {
      var pk2 = nextStageWord();
      if (pk2) {
        G.enemies.push({ word: pk2[0], meaning: pk2[1], bank: pk2[2], lane: lane, x: W + 340,
          w: enemyWidth(pk2[0], pk2[1], false), h: 56, typed: 0, slow: 0, hitFlash: 0,
          errs: 0, popT: 0, popIdx: -1, wob: Math.random() * 6.28,
          speed: e.speed * 0.96 });
        mechNotice('twin', '双词同航道 · 同一条航道会连续逼近两架敌机');
      }
    }
    if (!G.target) refreshTarget();
  }

  function spawnBoss() {
    var pk = pickBossWord(G.pool) || pickBossWord(BUILTIN);
    if (!pk) return false;
    var lane = 2, tries = [2, 1, 3, 0, 4], li = 0, j;
    for (li = 0; li < tries.length; li++) {
      var free = true;
      for (j = 0; j < G.enemies.length; j++) {
        if (G.enemies[j].lane === tries[li] && G.enemies[j].x > W - 360) { free = false; break; }
      }
      if (free) { lane = tries[li]; break; }
    }
    var e = {
      boss: true, word: pk[0], meaning: pk[1], lane: lane, x: W + 46,
      w: enemyWidth(pk[0], pk[1], true), h: 78, typed: 0, slow: 0, hitFlash: 0,
      shield: G.mechs.enhanced ? 3 : CFG.bossShield, shieldFlash: 0,
      errs: 0, errT: 0, popT: 0, popIdx: -1, wob: 0, speed: stageSpeed(G.stage) * CFG.bossSpeedMul * (G.mechs.enhanced ? 1.1 : 1)
    };
    G.enemies.push(e);
    G.banner = { text: '关卡旗舰来袭', sub: '长单词 ' + pk[0].length + ' 位 · 先破 ' + CFG.bossShield + ' 层护盾 · 击毁即通关', t: 0, kind: 'boss' };
    AudioSys.sfx('alarm');
    if (!G.target) refreshTarget();
    return true;
  }

  function addFloat(x, y, text, color, size, rise) {
    G.floats.push({ x: x, y: y, text: text, color: color, size: size || 14, life: 0.7, max: 0.7, rise: rise || 48 });
  }
  function sparks(x, y, color, n, dir) {
    if (G.particles.length >= 220) return;
    for (var i = 0; i < n && G.particles.length < 220; i++) {
      var a = dir !== undefined ? dir + (Math.random() - 0.5) * 1.15 : Math.random() * 6.283;
      var sp = 90 + Math.random() * 250;
      G.particles.push({ kind: 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.14 + Math.random() * 0.2, max: 0.34, size: 1.1 + Math.random() * 1.5, color: color });
    }
  }
  function explosion(x, y, color, count, power) {
    if (G.particles.length >= 220) return;
    power = power || 1;
    var i;
    // 烟尘
    for (i = 0; i < Math.min(4, Math.round(count / 7)); i++) {
      G.particles.push({ kind: 'smoke', x: x + (Math.random() - 0.5) * 24, y: y + (Math.random() - 0.5) * 16,
        vx: 16 + Math.random() * 26, vy: (Math.random() - 0.5) * 16, life: 0.5 + Math.random() * 0.4, max: 0.9,
        size: 8 + Math.random() * 9, color: '#5c584c' });
    }
    // 机体碎片
    for (i = 0; i < Math.min(9, Math.round(count / 3)); i++) {
      var da = Math.random() * 6.283, ds = (70 + Math.random() * 190) * power;
      G.particles.push({ kind: 'debris', x: x + (Math.random() - 0.5) * 18, y: y + (Math.random() - 0.5) * 12,
        vx: Math.cos(da) * ds, vy: Math.sin(da) * ds - 34, life: 0.45 + Math.random() * 0.5, max: 0.95,
        size: 1.6 + Math.random() * 2.4, rot: Math.random() * 6.283, vr: (Math.random() - 0.5) * 14,
        color: Math.random() < 0.5 ? color : '#2c332c' });
    }
    // 火花
    for (i = 0; i < count && G.particles.length < 220; i++) {
      var a = Math.random() * 6.283, sp = (80 + Math.random() * 320) * power;
      G.particles.push({ kind: 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.18 + Math.random() * 0.4, max: 0.58, size: 1.2 + Math.random() * 1.6,
        color: Math.random() < 0.5 ? color : (Math.random() < 0.5 ? '#ffe2a8' : '#fff6e0') });
    }
  }
  function pushImpact(x, y, max, r) { G.impacts.push({ x: x, y: y, t: 0, max: max, r: r }); }
  // 击毁时把单词拆成字母碎片飞散
  function letterShards(e, cx, cy) {
    if (G.particles.length >= 220) return;
    var w = e.word, shards = 0, k;
    for (k = 0; k < G.particles.length; k++) if (G.particles[k].char) shards++;
    var n = Math.min(w.length, Math.max(0, 40 - shards));
    for (var i = 0; i < n; i++) {
      var a = (Math.random() - 0.5) * 2.4, sp = 80 + Math.random() * 150;
      G.particles.push({
        x: cx + (i - (n - 1) / 2) * 11, y: cy + (Math.random() - 0.5) * 14,
        vx: Math.cos(a) * sp * 0.55 + 30, vy: Math.sin(a) * sp - 50,
        life: 0.55 + Math.random() * 0.4, max: 0.95, size: e.boss ? 24 : 17,
        color: Math.random() < 0.55 ? '#ffd28a' : '#fff3d6', char: w.charAt(i),
        rot: (Math.random() - 0.5) * 1.2, vr: (Math.random() - 0.5) * 7
      });
    }
  }
  function mult() { return 1 + Math.min(4, Math.floor(G.combo / 10)); }
  function gain(points, x, y, color, size) {
    var p = Math.round(points * (G.overdrive > 0 ? 2 : 1));
    G.score += p;
    if (x !== undefined) addFloat(x, y, '+' + p, color || '#ece7d6', size || 13, 58);
    return p;
  }

  function triggerOverdrive() {
    G.overdrive = CFG.odTime;
    G.odFlash = 1;
    if (!G.reduceMotion) G.shake = Math.max(G.shake, 6);
    AudioSys.sfx('overdrive');
    addFloat(PLAYER_X + 96, G.player.y - 46, '超频 ×2', '#ffc857', 24, 30);
    pushImpact(PLAYER_X, G.player.y, 0.5, 110);
    showComboCallout(0, '超频超载', 'OVERDRIVE · SCORE ×2');
  }

  var comboCalloutTimer = 0, lastSkillHint = 0;
  function showComboCallout(combo, customTitle, customSub) {
    var el = $('comboCallout');
    if (!el) return;
    var title = customTitle || (combo >= 50 ? '王牌领域' : (combo >= 30 ? '火力全开' : '节奏升温'));
    var sub = customSub || ('COMBO ' + combo + ' · 继续保持');
    el.innerHTML = esc(title) + '<small>' + esc(sub) + '</small>';
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(comboCalloutTimer);
    comboCalloutTimer = setTimeout(function () { el.classList.remove('show'); }, 1450);
  }

  function activateSkill() {
    if (G.state !== 'playing' || G.pendingClear > 0) return false;
    if (G.skillCharge < 99.9) {
      var now = performance.now();
      if (now - lastSkillHint > 1200) {
        lastSkillHint = now;
        addFloat(PLAYER_X + 58, G.player.y - 48, '护盾充能 ' + Math.floor(G.skillCharge) + '%', '#8fdfff', 14, 30);
      }
      return false;
    }
    G.skillCharge = 0; G.aegisHits = 1; G.aegisTime = 12;
    G.tacticalSlow = CFG.skillSlowTime; G.shieldPulse = 1;
    G.skillReadyNotified = false;
    if (!G.reduceMotion) G.shake = Math.max(G.shake, 8);
    for (var i = 0; i < G.enemies.length; i++) {
      var e = G.enemies[i];
      e.x += e.boss ? 38 : 82;
      e.slow = Math.max(e.slow || 0, 1.6);
    }
    pushImpact(PLAYER_X + 20, G.player.y, 0.72, 300);
    pushImpact(PLAYER_X + 20, G.player.y, 0.48, 170);
    sparks(PLAYER_X + 36, G.player.y, '#6ef3ff', 26, 0);
    addFloat(PLAYER_X + 100, G.player.y - 48, '护盾脉冲 · 展开', '#7ef3ff', 21, 26);
    AudioSys.sfx('skill');
    updateHUD(true);
    return true;
  }

  function seedOpeningWave() {
    if (G.god) return;
    var lanes = [2, 1, 3], desired = [0.6, 0.78, 0.92];
    for (var i = 0; i < lanes.length; i++) {
      var pk = nextStageWord();
      if (!pk) break;
      var w = enemyWidth(pk[0], pk[1], false);
      var x = Math.min(W * desired[i], W - w - 12);
      G.enemies.push({
        word: pk[0], meaning: pk[1], bank: pk[2], lane: lanes[i], x: x,
        w: w, h: 56, typed: 0, slow: 0, hitFlash: 0, errs: 0, errT: 0, popT: 0, popIdx: -1,
        wob: i * 2.1, speed: stageSpeed(G.stage) * (0.92 + i * 0.04)
      });
    }
    G.spawnTimer = 1.6;
    refreshTarget();
  }

  function typeChar(ch) {
    if (G.state !== 'playing' || G.pendingClear > 0) return;
    var e = G.target;
    if (!e) {
      G.noTargetT = 0.6;
      AudioSys.sfx('err');
      return;
    }
    var w = e.word;
    if (ch === w.charAt(e.typed)) {
      e.typed++;
      e.popT = 0.16; e.popIdx = e.typed - 1;
      G.lettersCorrect++;
      G.combo++;
      G.skillCharge = Math.min(100, G.skillCharge + CFG.skillPerLetter + (G.combo >= 10 ? 0.8 : 0));
      if (G.skillCharge >= 99.9 && !G.skillReadyNotified) {
        G.skillReadyNotified = true;
        AudioSys.sfx('star');
        toast('护盾脉冲已充满 · 按 <b>Shift</b> 或点击右上护盾释放');
      }
      if (G.combo > G.maxCombo) G.maxCombo = G.combo;
      e.hitFlash = 1;
      e.errT = 0;
      // 旗舰护盾：前 N 个字母只破盾，不触发减速
      if (e.boss && e.shield > 0) {
        e.shield--;
        e.shieldFlash = 1;
        AudioSys.sfx(e.shield > 0 ? 'shield' : 'shieldbreak');
        addFloat(e.x + e.w / 2, laneY(e.lane) - 46, e.shield > 0 ? '护盾 -1' : '护盾击破', '#ffc857', 14, 34);
        if (G.mechs.enhanced && e.shield === 0) {
          e.speed *= 1.2;
          toast('章末旗舰 <b>护盾击破 · 敌机加速</b>');
        }
      } else {
        e.slow = Math.min(2.6, e.slow + 0.8);
      }
      // 压制场：拼对字母的同时，全场其余敌机短暂弱减速（停手即恢复）
      G.fieldSlow = CFG.fieldTime;
      G.fieldPulse = 1;
      G.hitstop = Math.max(G.hitstop, 0.045);
      if (!G.reduceMotion) G.shake = Math.max(G.shake, 1.6);
      var ex = e.x + 14, ey = laneY(e.lane);
      // 连续字母沿敌机前缘依次错开，避免重叠成一团
      var stagger = (4 - ((e.typed - 1) % 5)) * 10;
      G.tracers.push({ x1: PLAYER_X + 56, y1: G.player.y, x2: ex - stagger, y2: ey - (e.boss ? 10 : 10), t: 0, ch: ch.toUpperCase() });
      pushImpact(ex, ey, 0.22, 22);
      sparks(ex, ey, '#7dd3fc', 6);
      AudioSys.sfx('tick', G.combo);
      gain(10 * mult(), e.x + 30, ey + 46, '#ffe2a8', 13);
      ensureDaily();
      if (G.combo > P.daily.combo) { P.daily.combo = G.combo; if (P.daily.combo >= 15) dailyCheck(); }
      if (G.combo >= 10 && G.combo % 10 === 0) {
        addFloat(e.x + e.w / 2, ey - 56, 'COMBO ×' + G.combo, '#ffc857', 20, 24);
        AudioSys.sfx('combo');
        showComboCallout(G.combo);
        if (!G.god) addCores(G.combo % 30 === 0 ? 8 : 4);
      }
      if (G.combo > 0 && G.combo % CFG.odEvery === 0) triggerOverdrive();
      if (e.typed >= w.length) destroyEnemy(e);
      updateHUD(true);
    } else {
      G.lettersWrong++;
      e.errs = (e.errs || 0) + 1;
      G.combo = 0;
      if (!G.reduceMotion) G.shake = Math.max(G.shake, 5);
      G.wrongFlash = 0.25;
      e.errT = 0.35;
      if (G.wrongFloat && G.floats.indexOf(G.wrongFloat) >= 0) {
        G.wrongFloat.x = PLAYER_X + 26; G.wrongFloat.y = G.player.y - 26; G.wrongFloat.life = 0.45;
      } else {
        G.wrongFloat = { x: PLAYER_X + 26, y: G.player.y - 26, text: '×', color: '#ff6b5e', size: 24, life: 0.45, max: 0.45, rise: 30 };
        G.floats.push(G.wrongFloat);
      }
      AudioSys.sfx('err');
      updateHUD(true);
    }
  }

  function clearField() {
    for (var i = 0; i < G.enemies.length; i++) {
      var e = G.enemies[i];
      explosion(e.x + e.w / 2, laneY(e.lane), '#fbbf24', 18, 1);
    }
    G.enemies.length = 0;
  }

  function destroyEnemy(e) {
    var idx = G.enemies.indexOf(e);
    if (idx >= 0) G.enemies.splice(idx, 1);
    G.destroyed++;
    var cx = e.x + e.w / 2, cy = laneY(e.lane);
    if (G.endless && G.destroyed % 15 === 0) {
      G.endlessWave++;
      G.banner = { text: 'WAVE ' + G.endlessWave, sub: '击毁 ' + G.destroyed + ' 词 · 敌机再度提速', t: 0, kind: 'stage' };
      gain(100, cx, cy - 40, '#ffb03b', 18);
      AudioSys.sfx('combo');
    }
    if (!G.god) {
      var st = P.words[e.word] || (P.words[e.word] = { k: 0, m: 0, s: 0, ease: SRS_BASE, iv: 0, reps: 0, lapses: 0 });
      var wasMastered = (st.s || 0) >= MASTERY_NEED;
      st.k++;
      var q = Math.max(1, 5 - Math.min(4, e.errs || 0));
      if (wasMastered && st.due && st.due <= Date.now()) {
        srsUpdate(st, q);  // 到期复习：按本次回忆质量自适应
      } else {
        st.s = Math.min(MASTERY_NEED, (st.s || 0) + 1);
        if (st.s >= MASTERY_NEED) {
          st.ease = clamp(clamp(Number(st.ease) || SRS_BASE, SRS_MIN, SRS_MAX) +
            (q === 5 ? 0.1 : (q === 4 ? 0 : -0.15)), SRS_MIN, SRS_MAX);
          st.reps = 1; st.iv = 1; st.srs = 1;
          st.due = Date.now() + DAY_MS;
        }
      }
      G.stageTouched[e.word] = e.meaning || '';
      if (!wasMastered && st.s >= MASTERY_NEED && !e.boss) {
        bumpCheckin('mastered', 1);
        addFloat(cx, cy - 42, '已掌握', '#86e39a', 16, 30);
        AudioSys.sfx('star');
        G.roundMastered.push([e.word, e.meaning || '']);
      }
      P.kills++;
      addCores(G.overdrive > 0 ? 2 : 1);
    }
    if (e.boss) {
      if (!G.god) P.bosses++;
      G.stageBoss[e.word] = 1;
      if (!G.reduceMotion) G.shake = Math.max(G.shake, 20);
      G.hitstop = Math.max(G.hitstop, 0.09);
      G.whiteFlash = 0.55;
      letterShards(e, cx, cy);
      explosion(cx, cy, '#f5c56b', 60, 1.7);
      explosion(cx - 54, cy - 18, '#fb7185', 22, 1.2);
      explosion(cx + 54, cy + 18, '#fde3ac', 22, 1.2);
      pushImpact(cx, cy, 0.6, 140);
      var bp = gain(300 + e.word.length * 15, cx, cy - 26, '#ffc857', 28);
      G.banner = { text: '旗舰击毁', sub: '+' + bp + ' 分 · 通关！', t: 0, kind: 'boss' };
      G.overdrive = Math.max(G.overdrive, 2.0);
      AudioSys.sfx('bigboom');
      G.bossPhase = 'done';
      if (!G.god) addCores(15);
      clearField();
      G.pendingClear = 1.05;
      updateHUD(true);
      refreshTarget();
      if (G.meaningMode) speakWord(e.word); else speakKillMeaning(e.meaning);
      if (!G.god) checkAch();
      return;
    }
    if (G.loop) G.kills = loopMasteredCount(); else if (!G.god && !G.endless) G.kills++;
    if (!G.reduceMotion) G.shake = Math.max(G.shake, 4);    G.hitstop = Math.max(G.hitstop, 0.06);
    G.whiteFlash = Math.max(G.whiteFlash, 0.22);
    letterShards(e, cx, cy);
    explosion(cx, cy, '#fbbf24', 28, 1);
    pushImpact(cx, cy, 0.34, 60);
    gain(60 + e.word.length * 8 + Math.min(60, G.combo * 2), cx, cy - 16, '#ffd28a', 21);
    AudioSys.sfx('boom');
    if (!G.god) {
      ensureDaily();
      P.daily.kills++;
      recordCheckin('kills', P.daily.kills);
      recordCheckin('correct', G.lettersCorrect);
      recordCheckin('total', G.lettersCorrect + G.lettersWrong);
      dailyCheck();
    }
    if (!G.loop && !G.endless && !G.god && G.kills >= G.goal && G.bossPhase === 'none') {
      G.bossPhase = 'pending';
      G.spawnTimer = Math.min(G.spawnTimer, 0.9);
      toast('目标达成 · <b>关卡旗舰</b> 来袭');
    }
    updateHUD(true);
    refreshTarget();
    if (G.meaningMode) speakWord(e.word); else speakKillMeaning(e.meaning);
    if (!G.god) checkAch();
  }

  function breach(e) {
    var idx = G.enemies.indexOf(e);
    if (idx >= 0) G.enemies.splice(idx, 1);
    if (!G.god && G.aegisHits > 0) {
      G.aegisHits = 0; G.aegisTime = 0; G.shieldPulse = 1; G.invuln = 0.9;
      explosion(BREACH_X, laneY(e.lane), '#5ee7ff', 34, 1.1);
      pushImpact(BREACH_X, laneY(e.lane), 0.55, 150);
      addFloat(PLAYER_X + 86, G.player.y - 44, '护盾拦截 · 连击保留', '#8ef7ff', 18, 34);
      AudioSys.sfx('intercept');
      if (e.boss) { G.bossPhase = 'pending'; G.spawnTimer = 2.5; }
      updateHUD(true); refreshTarget();
      return;
    }
    if (!G.god && G.invuln > 0) {
      e.x = BREACH_X + 115; e.slow = Math.max(e.slow || 0, 1.1);
      G.enemies.push(e);
      addFloat(BREACH_X + 40, laneY(e.lane) - 20, '无敌保护', '#a9dfff', 12, 24);
      return;
    }
    if (!G.god) {
      var st = P.words[e.word] || (P.words[e.word] = { k: 0, m: 0, s: 0 });
      st.m++;
      srsReset(st);
      G.stageTouched[e.word] = e.meaning || '';
      recordCheckin('total', G.lettersCorrect + G.lettersWrong);
    }
    G.stageMiss[e.word] = (G.stageMiss[e.word] || 0) + 1;
    if (e.boss) G.stageBoss[e.word] = 1;
    if (G.god && G.godInv) {
      addFloat(BREACH_X + 34, laneY(e.lane) - 22, '无敌 · 免疫', '#ffe2a8', 14, 20);
      AudioSys.sfx('shield');
      refreshTarget();
      return;
    }
    var loss = e.boss ? CFG.bossBreachLoss : 1;
    G.lives -= loss;
    G.combo = 0;
    G.invuln = 0.95;
    if (!G.reduceMotion) G.shake = e.boss ? 26 : 16;
    G.damageFlash = 1;
    explosion(e.x + 16, laneY(e.lane), '#fb7185', e.boss ? 46 : 24, 1.2);
    pushImpact(BREACH_X, laneY(e.lane), 0.5, 90);
    AudioSys.sfx('breach');
    if (e.boss) {
      toast('旗舰突破防线 · 生命 -2');
      if (G.lives > 0) { G.bossPhase = 'pending'; G.spawnTimer = 2.6; }
    }
    updateHUD(true);
    if (G.lives <= 0) { G.lives = 0; updateHUD(true); gameOver(); return; }
    refreshTarget();
  }

  function setLane(lane, wrap) {
    if (G.state !== 'playing' || G.pendingClear > 0) return;
    var raw = lane;
    lane = wrap ? ((lane % LANES) + LANES) % LANES : clamp(lane, 0, LANES - 1);
    if (lane === G.player.lane) return;
    // 跨边界循环：从对应画布外侧滑入，避免斜穿中间航道
    if (wrap && raw !== lane) {
      G.player.y = raw >= LANES ? TOP - LANE_H * 0.7 : BOT + LANE_H * 0.7;
    }
    G.player.lane = lane;
    G.player.targetY = laneY(lane);
    AudioSys.sfx('move');
    refreshTarget();
  }
  function moveLane(dir) { setLane(G.player.lane + dir, true); }

  function update(dt) {
    G.time += dt;
    // 机制阶梯：干扰机与静默航道
    if (G.mechs.jammer) {
      G.jamTimer -= dt;
      if (G.jamTimer <= 0) {
        G.jamTimer = 7;
        var hasJam = false;
        for (var ji = 0; ji < G.enemies.length; ji++) if (G.enemies[ji].jammer) { hasJam = true; break; }
        if (hasJam && G.target && G.target.typed > 0) {
          G.target.typed = 0; G.target.popIdx = -1; G.target.errT = 0.35;
          G.wrongFlash = 0.25; G.combo = 0;
          addFloat(PLAYER_X + 28, G.player.y - 26, '干扰!', '#b9a3e3', 16, 24);
          AudioSys.sfx('err');
          mechNotice('jammerHit', '干扰机清空了当前拼写进度');
          updateSlots();
        }
      }
    }
    if (G.mechs.silent) {
      if (G.silentT > 0) {
        G.silentT -= dt;
        if (G.silentT <= 0) { G.silentLane = -1; refreshTarget(); }
      } else {
        G.silentCd -= dt;
        if (G.silentCd <= 0) {
          G.silentCd = 18; G.silentT = 6;
          G.silentLane = (Math.random() * LANES) | 0;
          mechNotice('silent', '静默航道 · 第 ' + (G.silentLane + 1) + ' 条航道 6 秒不发音');
          refreshTarget();
        }
      }
    }
    if (G.overdrive > 0) G.overdrive = Math.max(0, G.overdrive - dt);
    if (G.tacticalSlow > 0) G.tacticalSlow = Math.max(0, G.tacticalSlow - dt);
    if (G.aegisTime > 0) {
      G.aegisTime = Math.max(0, G.aegisTime - dt);
      if (G.aegisTime === 0) G.aegisHits = 0;
    }
    if (G.shieldPulse > 0) G.shieldPulse = Math.max(0, G.shieldPulse - dt * 2);
    if (G.invuln > 0) G.invuln = Math.max(0, G.invuln - dt);
    if (G.skillCharge < 100) G.skillCharge = Math.min(100, G.skillCharge + dt * 1.6);
    if (G.fieldSlow > 0) G.fieldSlow = Math.max(0, G.fieldSlow - dt);
    if (G.fieldPulse > 0) G.fieldPulse = Math.max(0, G.fieldPulse - dt * 2.6);
    if (G.noTargetT > 0) G.noTargetT = Math.max(0, G.noTargetT - dt);

    var p = G.player;
    p.y += (p.targetY - p.y) * Math.min(1, dt * 14);

    if (G.pendingClear > 0) {
      G.pendingClear -= dt;
      decayFx(dt);
      if (G.pendingClear <= 0) stageClear();
      return;
    }

    G.spawnTimer -= dt;
    if (G.spawnTimer <= 0) {
      spawnEnemy();
      var base = G.endless ? (0.8 + 1.8 * Math.exp(-G.time / 70))
        : (G.god ? Math.max(0.8, 2.6 / G.godSpeed)
          : Math.max(1.3, CFG.baseSpawn - 0.72 * Math.log(1 + (G.stage - 1) / 4)));
      if (G.bossPhase === 'active') base *= (G.mechs.escort ? 1.15 : CFG.bossSpawnMul);
      G.spawnTimer = base * (0.85 + Math.random() * 0.3);
    }

    var odMul = G.overdrive > 0 ? 0.55 : 1;
    var fieldMul = G.fieldSlow > 0 ? (G.combo >= CFG.fieldComboAt ? CFG.fieldSlowHi : CFG.fieldSlow) : 1;
    for (var i = G.enemies.length - 1; i >= 0; i--) {
      var e = G.enemies[i];
      e.slow = Math.max(0, e.slow - dt);
      e.hitFlash = Math.max(0, e.hitFlash - dt * 4.5);
      if (e.shieldFlash > 0) e.shieldFlash = Math.max(0, e.shieldFlash - dt * 3);
      if (e.popT > 0) e.popT = Math.max(0, e.popT - dt);
      if (e.errT > 0) e.errT = Math.max(0, e.errT - dt);
      var m = (e.slow > 0 ? 0.28 : 1) * (e === G.target ? 1 : fieldMul) * odMul * (G.tacticalSlow > 0 ? 0.48 : 1);
      if (!G.godFreeze) e.x -= e.speed * m * dt;
      if (e.x <= BREACH_X) breach(e);
    }

    // 同航道保持间距，避免敌机追尾重叠
    for (var l = 0; l < LANES; l++) {
      var arr = [];
      for (i = 0; i < G.enemies.length; i++) if (G.enemies[i].lane === l) arr.push(G.enemies[i]);
      if (arr.length < 2) continue;
      arr.sort(function (a, b) { return a.x - b.x; });
      for (var q2 = 1; q2 < arr.length; q2++) {
        var minX = arr[q2 - 1].x + arr[q2 - 1].w + 18;
        if (arr[q2].x < minX) arr[q2].x = minX;
      }
    }

    G.exT -= dt;
    if (G.exT <= 0) {
      G.exT = 0.026;
      G.particles.push({
        x: PLAYER_X - 30, y: p.y + (Math.random() - 0.5) * 7,
        vx: -70 - Math.random() * 90, vy: (Math.random() - 0.5) * 24,
        life: 0.2 + Math.random() * 0.2, max: 0.4, size: 1.2 + Math.random() * 1.8,
        color: Math.random() < 0.5 ? '#fbbf24' : '#fb923c'
      });
    }

    decayFx(dt);
  }

  function decayFx(dt) {
    var i;
    for (i = G.tracers.length - 1; i >= 0; i--) {
      G.tracers[i].t += dt;
      if (G.tracers[i].t > TRACER_LIFE) G.tracers.splice(i, 1);
    }
    for (i = G.impacts.length - 1; i >= 0; i--) {
      G.impacts[i].t += dt;
      if (G.impacts[i].t > G.impacts[i].max) G.impacts.splice(i, 1);
    }
    for (i = G.particles.length - 1; i >= 0; i--) {
      var q = G.particles[i];
      q.x += q.vx * dt; q.y += q.vy * dt;
      var d = Math.max(0, 1 - 3.0 * dt);
      q.vx *= d; q.vy *= d;
      q.life -= dt;
      if (q.life <= 0) G.particles.splice(i, 1);
    }
    for (i = G.floats.length - 1; i >= 0; i--) {
      var f = G.floats[i];
      f.y -= f.rise * dt; f.life -= dt;
      if (f.life <= 0) {
        if (f === G.wrongFloat) G.wrongFloat = null;
        G.floats.splice(i, 1);
      }
    }
    G.shake = Math.max(0, G.shake - dt * 36);
    G.damageFlash = Math.max(0, G.damageFlash - dt * 2.4);
    G.whiteFlash = Math.max(0, G.whiteFlash - dt * 4.5);
    G.odFlash = Math.max(0, G.odFlash - dt * 2.5);
    G.wrongFlash = Math.max(0, G.wrongFlash - dt * 4);
    if (G.banner) { G.banner.t += dt; if (G.banner.t > 1.75) G.banner = null; }
    // 循环模式：本轮词出完且场上清空 → 轮次结算
    if (G.loop && G.state === 'playing' && G.bossPhase === 'none' && !G.queue.length && !G.enemies.length) endRound();
  }

  /* ===================== 循环精学 ===================== */
  function loopQueue() {
    var arr = [], i, j, t;
    for (i = 0; i < G.stageList.length; i++) if (!isMastered(P.words[G.stageList[i][0]])) arr.push(G.stageList[i]);
    for (i = arr.length - 1; i > 0; i--) { j = (Math.random() * (i + 1)) | 0; t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }
  function loopMasteredCount() {
    var n = 0, i;
    for (i = 0; i < G.stageList.length; i++) if (isMastered(P.words[G.stageList[i][0]])) n++;
    return n;
  }
  function setupLoop() {
    G.loop = true;
    G.round = 1;
    G.goal = Math.max(1, G.stageList.length);
    G.kills = 0;
    G.roundMastered = [];
    G.queue = loopQueue();
    G.banner = { text: '第 ' + G.stage + ' 关 · 循环精学', sub: '把 ' + G.goal + ' 个词全部掌握（每个词连续答对 ' + MASTERY_NEED + ' 次）', t: 0, kind: 'stage' };
    updateHUD(true);
  }
  function setupGod() {
    G.stageList = []; G.queue = [];
    G.goal = 999999; G.kills = 0;
    G.spawnTimer = 0.5;
    G.banner = { text: 'GOD MODE', sub: '自由掌控 · 沙盒模式不写入任何进度', t: 0, kind: 'stage' };
    syncGodUI();
    updateHUD(true);
  }
  function setupEndless() {
    G.stageList = []; G.queue = [];
    G.goal = 999999; G.kills = 0;
    G.spawnTimer = 0.5; G.endlessWave = 1;
    G.banner = { text: 'ENDLESS', sub: '无尽挑战 · 敌机持续加速，撑到最后一刻', t: 0, kind: 'stage' };
    updateHUD(true);
  }
  function weekKey(d) {
    d = d || new Date();
    var t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    t.setDate(t.getDate() - ((t.getDay() + 6) % 7) + 3);
    var year = t.getFullYear(), first = new Date(year, 0, 4);
    first.setDate(first.getDate() - ((first.getDay() + 6) % 7) + 3);
    var w = 1 + Math.round((t - first) / (7 * DAY_MS));
    return year + '-W' + (w < 10 ? '0' + w : w);
  }
  function weekSeed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function weeklyWords() {
    var arr = campaignOrder('cet4'), s = weekSeed(weekKey()), out = [], taken = {}, i = 0;
    while (out.length < 30 && i < arr.length) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      var idx = s % arr.length;
      if (taken[idx]) continue;
      taken[idx] = 1; out.push(arr[idx]); i++;
    }
    return out;
  }
  function setupWeekly() {
    G.weekly = true;
    G.stage = 5;
    TH = CHAPTERS[weekSeed(weekKey()) % CHAPTERS.length];
    bgKey = ''; laneGradKey = ''; AudioSys.musicKey(TH.key);
    G.stageList = weeklyWords();
    G.goal = Math.max(2, G.stageList.length * 2);
    G.queue = buildQueue(G.stageList);
    G.kills = 0; G.spawnTimer = 0.6;
    G.banner = { text: 'WEEKLY ' + weekKey(), sub: '本周固定 ' + G.stageList.length + ' 词 × 2 遍 · 记录本周最佳', t: 0, kind: 'stage' };
    updateHUD(true);
  }
  function syncGodUI() {
    $('godInv').textContent = G.godInv ? 'ON' : 'OFF';
    $('godInv').classList.toggle('on', G.godInv);
    $('godFreezeBtn').textContent = G.godFreeze ? 'ON' : 'OFF';
    $('godFreezeBtn').classList.toggle('on', G.godFreeze);
    $('godSpeedV').textContent = G.godSpeed.toFixed(1) + '×';
    $('godSpeed').value = Math.round(G.godSpeed * 100);
  }
  function endRound() {
    var mastered = loopMasteredCount();
    G.kills = mastered;
    updateHUD(true);
    if (mastered >= G.goal) { finishLoop(false); return; }
    G.state = 'round';
    syncTouchPadVisibility();
    stopSpeech(); AudioSys.musicStop();
    $('rdRound').textContent = G.round;
    $('rdTxt').textContent = mastered + ' / ' + G.goal + ' 已掌握';
    $('rdFill').style.width = clamp(mastered / G.goal * 100, 0, 100) + '%';
    $('rdSub').textContent = mastered > 0
      ? '已有 ' + mastered + ' 个词掌握，继续下一轮巩固剩下的 ' + (G.goal - mastered) + ' 个。'
      : '这一轮都拼完了，继续下一轮把它们打熟。';
    var nw = G.roundMastered.slice();
    if (nw.length) renderReview('rdNew', nw, 0, '本轮新掌握');
    else { $('rdNew').classList.add('hidden'); $('rdNew').innerHTML = ''; }
    show(overlays.round, true);
  }
  function finishLoop(early) {
    G.loopEarly = !!early;
    stageClear();
  }

  function updateDemo(dt) {
    G.time += dt;
    G.demoTimer -= dt;
    if (G.demoTimer <= 0) {
      G.demoTimer = 1.0 + Math.random() * 0.9;
      if (G.enemies.length < 4) {
        var lane = (Math.random() * LANES) | 0;
        var pk = pickFromPool(G.pool);
        if (pk) {
          G.enemies.push({ word: pk[0], meaning: pk[1], lane: lane, x: W + 34,
            w: enemyWidth(pk[0], pk[1], false), h: 56, typed: 0, slow: 0, hitFlash: 0,
            errs: 0, popT: 0, popIdx: -1, wob: Math.random() * 6.28, speed: (58 + Math.random() * 36) * SPD });
        }
      }
    }
    for (var i = G.enemies.length - 1; i >= 0; i--) {
      var e = G.enemies[i];
      e.x -= e.speed * dt;
      if (e.x + e.w < -60) G.enemies.splice(i, 1);
    }
    G.demoLaneT -= dt;
    if (G.demoLaneT <= 0) {
      G.demoLaneT = 2.8 + Math.random() * 1.8;
      G.player.targetY = laneY((Math.random() * LANES) | 0);
    }
    var p = G.player;
    p.y += (p.targetY - p.y) * Math.min(1, dt * 4.2);
    decayFx(dt);
  }

  function updateStars(dt) {
    var sp = G.state === 'playing' ? 1 : (G.state === 'menu' ? 0.45 : (G.state === 'over' || G.state === 'clear' ? 0.3 : 0));
    for (var i = 0; i < starLayers.length; i++) {
      starLayers[i].ox = (starLayers[i].ox + starLayers[i].sp * dt * sp) % W;
    }
  }

  function objRow(ok, label, val) {
    return '<div class="obj ' + (ok ? 'ok' : 'no') + '"><span class="mk">' + (ok ? '✓' : '✕') + '</span><span>' + label + '</span><span class="val">' + val + '</span></div>';
  }

  /* =====================================================================
     渲染
     ===================================================================== */
  // 静态背景按「尺寸 + 章节主题」烘焙到离屏 canvas，运行时只需一次 drawImage
  var bgCanvas = document.createElement('canvas'), bgCtx = bgCanvas.getContext('2d');
  var bgKey = '', odGlow = null, odGlowKey = '', laneGradKey = '', laneGrads = [], hlGrad = null, blGrad = null;
  // v6 雷达战术台配色（与 style.css 主题层保持一致）
  var C_INK = '#ece7d6', C_AMBER = '#ffb03b', C_GREEN = '#86e39a', C_RED = '#ff6b5e', C_GOLD = '#ffc857';
  var RGB_INK = [236, 231, 214], RGB_AMBER = [255, 176, 59], RGB_GREEN = [134, 227, 154], RGB_RED = [255, 107, 94], RGB_GOLD = [255, 200, 87];
  function rgbOf(str) { var p = String(str).split(','); return [+p[0] | 0, +p[1] | 0, +p[2] | 0]; }
  function mixA(a, b, t) { return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]; }
  function rgba(a, al) { return 'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',' + al + ')'; }

  // 静态背景按「尺寸 + 章节主题」烘焙：墨黑底 + 章节色调 + 远程警戒弧 + 底部甲板
  function bakeSceneLegacy() {
    var key = [Math.round(W), Math.round(H), PIX.toFixed(2), Math.round(BOT), Math.round(TOP), TH.name].join('|');
    if (key === bgKey) return;
    bgKey = key;
    bgCanvas.width = Math.max(1, Math.round(W * PIX));
    bgCanvas.height = Math.max(1, Math.round(H * PIX));
    var g = bgCtx, R = Math.max(W, H), rgb = TH.rgb, rgb2 = TH.rgb2;
    g.setTransform(PIX, 0, 0, PIX, 0, 0);
    var base = g.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, '#0a110d'); base.addColorStop(0.5, '#080d0a'); base.addColorStop(1, '#060a08');
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    var n1 = g.createRadialGradient(W * 0.12, H * 0.06, 0, W * 0.12, H * 0.06, R * 0.6);
    n1.addColorStop(0, 'rgba(' + rgb + ',0.075)'); n1.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = n1; g.fillRect(0, 0, W, H);
    var n2 = g.createRadialGradient(W * 0.9, H * 0.94, 0, W * 0.9, H * 0.94, R * 0.62);
    n2.addColorStop(0, 'rgba(' + rgb2 + ',0.08)'); n2.addColorStop(1, 'rgba(' + rgb2 + ',0)');
    g.fillStyle = n2; g.fillRect(0, 0, W, H);
    // 远程警戒弧（以右侧站台为圆心的测距环）
    g.save();
    g.strokeStyle = 'rgba(' + rgb + ',0.11)';
    g.lineWidth = 1; g.setLineDash([2, 9]);
    var rcx = W + 90, rcy = (TOP + BOT) / 2;
    for (var ri = 0; ri < 4; ri++) { g.beginPath(); g.arc(rcx, rcy, 220 + ri * 150, Math.PI * 0.62, Math.PI * 1.38); g.stroke(); }
    g.restore();
    // 暗角
    var vg = g.createRadialGradient(W / 2, H / 2, R * 0.32, W / 2, H / 2, R * 0.94);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    // 底部甲板（斜纹警示带）
    if (H - BOT > 6) {
      var deck = g.createLinearGradient(0, BOT, 0, H);
      deck.addColorStop(0, '#0c130f'); deck.addColorStop(1, '#070b09');
      g.fillStyle = deck; g.fillRect(0, BOT, W, H - BOT);
      g.save();
      g.strokeStyle = 'rgba(' + rgb + ',0.08)'; g.lineWidth = 1;
      for (var dx = -H; dx < W; dx += 16) {
        g.beginPath(); g.moveTo(dx, H); g.lineTo(dx + (H - BOT), BOT); g.stroke();
      }
      g.restore();
    }
    // 底线上方微光 + 底线
    var hz = g.createLinearGradient(0, BOT - 70, 0, BOT);
    hz.addColorStop(0, 'rgba(' + rgb + ',0)'); hz.addColorStop(1, 'rgba(' + rgb + ',0.06)');
    g.fillStyle = hz; g.fillRect(0, BOT - 70, W, 70);
    var sl2 = g.createLinearGradient(0, 0, W, 0);
    sl2.addColorStop(0, 'rgba(' + rgb + ',0)'); sl2.addColorStop(0.5, 'rgba(' + rgb + ',0.42)'); sl2.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = sl2; g.fillRect(0, BOT, W, 1);
  }
  var battleArtImg = null;
  function getBattleArtImage() {
    if (!battleArtImg) {
      battleArtImg = new Image();
      battleArtImg.onload = function () { bgKey = ''; };
      battleArtImg.src = (window.__WS_ART && window.__WS_ART.battle) || '';
    }
    return battleArtImg;
  }
  function bakeScene() {
    var art = getBattleArtImage(), artReady = art && art.complete && art.naturalWidth > 0;
    var key = [Math.round(W), Math.round(H), PIX.toFixed(2), Math.round(BOT), Math.round(TOP), TH.name, artReady ? 1 : 0].join('|');
    if (key === bgKey) return;
    bgKey = key;
    bgCanvas.width = Math.max(1, Math.round(W * PIX));
    bgCanvas.height = Math.max(1, Math.round(H * PIX));
    var g = bgCtx, R = Math.max(W, H), rgb = TH.rgb, rgb2 = TH.rgb2;
    g.setTransform(PIX, 0, 0, PIX, 0, 0);
    g.fillStyle = '#050c19'; g.fillRect(0, 0, W, H);
    if (artReady) {
      var iw = art.naturalWidth, ih = art.naturalHeight, sc = Math.max(W / iw, H / ih);
      var dw = iw * sc, dh = ih * sc;
      g.drawImage(art, (W - dw) * 0.5, (H - dh) * 0.46, dw, dh);
      g.fillStyle = 'rgba(3, 9, 20, 0.2)'; g.fillRect(0, 0, W, H);
    } else {
      var fb = g.createLinearGradient(0, 0, W, H);
      fb.addColorStop(0, '#071426'); fb.addColorStop(0.55, '#061020'); fb.addColorStop(1, '#0b1629');
      g.fillStyle = fb; g.fillRect(0, 0, W, H);
    }

    var a1 = g.createRadialGradient(W * 0.82, H * 0.2, 0, W * 0.82, H * 0.2, R * 0.62);
    a1.addColorStop(0, 'rgba(' + rgb + ',0.12)'); a1.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = a1; g.fillRect(0, 0, W, H);
    var a2 = g.createRadialGradient(W * 0.16, H * 0.82, 0, W * 0.16, H * 0.82, R * 0.55);
    a2.addColorStop(0, 'rgba(' + rgb2 + ',0.11)'); a2.addColorStop(1, 'rgba(' + rgb2 + ',0)');
    g.fillStyle = a2; g.fillRect(0, 0, W, H);

    g.save();
    g.strokeStyle = 'rgba(112, 200, 255, 0.024)'; g.lineWidth = 1;
    for (var gx = 0; gx < W; gx += 64) { g.beginPath(); g.moveTo(gx, TOP); g.lineTo(gx, BOT); g.stroke(); }
    for (var gy = TOP; gy < BOT; gy += 64) { g.beginPath(); g.moveTo(0, gy); g.lineTo(W, gy); g.stroke(); }
    g.strokeStyle = 'rgba(' + rgb + ',0.065)'; g.setLineDash([4, 10]);
    var rcx = W + 50, rcy = (TOP + BOT) * 0.5;
    for (var ri = 0; ri < 4; ri++) { g.beginPath(); g.arc(rcx, rcy, 240 + ri * 145, Math.PI * 0.6, Math.PI * 1.4); g.stroke(); }
    g.restore();

    var vg = g.createRadialGradient(W * 0.5, H * 0.48, R * 0.25, W * 0.5, H * 0.5, R * 0.78);
    vg.addColorStop(0, 'rgba(2,7,16,0)'); vg.addColorStop(1, 'rgba(2,7,16,0.52)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);

    if (H - BOT > 4) {
      var deck = g.createLinearGradient(0, BOT, 0, H);
      deck.addColorStop(0, 'rgba(7, 20, 38, 0.86)'); deck.addColorStop(1, 'rgba(4, 10, 22, 0.98)');
      g.fillStyle = deck; g.fillRect(0, BOT, W, H - BOT);
      var hl = g.createLinearGradient(0, 0, W, 0);
      hl.addColorStop(0, 'rgba(' + rgb + ',0.1)'); hl.addColorStop(0.5, 'rgba(' + rgb + ',0.55)'); hl.addColorStop(1, 'rgba(' + rgb + ',0.1)');
      g.fillStyle = hl; g.fillRect(0, BOT, W, 1.5);
    }
  }

  function drawBg() {
    bakeScene();
    ctx.drawImage(bgCanvas, 0, 0, W, H);
    var R = Math.max(W, H);
    if (G.overdrive > 0 && G.state === 'playing') {
      var key = Math.round(W) + '|' + Math.round(H);
      if (!odGlow || odGlowKey !== key) {
        odGlow = ctx.createRadialGradient(W / 2, H / 2, R * 0.2, W / 2, H / 2, R * 0.95);
        odGlow.addColorStop(0, 'rgba(255,176,59,0)');
        odGlow.addColorStop(1, 'rgba(255,176,59,0.13)');
        odGlowKey = key;
      }
      ctx.save();
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(G.time * 8);
      ctx.fillStyle = odGlow; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    if (G.odFlash > 0) {
      ctx.fillStyle = 'rgba(255,214,150,' + (0.12 * G.odFlash).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    // 超频速度线（横向拉丝）
    if (G.overdrive > 0 && G.state === 'playing' && !G.reduceMotion) {
      ctx.save();
      for (var sl = 0; sl < 16; sl++) {
        var sy = TOP + Math.random() * (BOT - TOP), slen = 30 + Math.random() * 150;
        var sx = Math.random() * (W + 100) - 50;
        ctx.strokeStyle = 'rgba(255,214,150,' + (0.05 + Math.random() * 0.1).toFixed(3) + ')';
        ctx.lineWidth = Math.random() < 0.3 ? 2 : 1;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + slen, sy); ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawStars() {
    for (var i = 0; i < starLayers.length; i++) {
      var l = starLayers[i];
      ctx.save();
      ctx.globalAlpha = l.alpha;
      ctx.fillStyle = 'rgb(214,234,250)';
      ctx.translate(-l.ox, 0);
      if (l.path) {
        ctx.fill(l.path);
        if (l.ox > 0.5) { ctx.translate(W, 0); ctx.fill(l.path); }
      } else {
        for (var j = 0; j < l.pts.length; j++) {
          var p = l.pts[j], x = p[0] - l.ox;
          for (var rep = 0; rep < 2; rep++) {
            ctx.beginPath(); ctx.arc(x + rep * W, p[1], p[2], 0, 6.283); ctx.fill();
            if (l.ox <= 0.5) break;
          }
        }
      }
      ctx.restore();
    }
  }

  function drawLanesLegacy() {
    var lane = G.player.lane;
    var y0 = TOP + lane * LANE_H;
    var gk = [Math.round(W), Math.round(H), TOP.toFixed(1), BOT.toFixed(1), LANE_H.toFixed(1), TH.name].join('|');
    if (laneGradKey !== gk) {
      laneGradKey = gk;
      laneGrads = [];
      for (var q = 0; q < LANES; q++) {
        var qy = TOP + q * LANE_H;
        var g0 = ctx.createLinearGradient(0, qy, 0, qy + LANE_H);
        g0.addColorStop(0, 'rgba(' + TH.rgb + ',0.018)');
        g0.addColorStop(0.5, 'rgba(' + TH.rgb + ',0.10)');
        g0.addColorStop(1, 'rgba(' + TH.rgb + ',0.018)');
        laneGrads.push(g0);
      }
      hlGrad = ctx.createLinearGradient(0, 0, W, 0);
      hlGrad.addColorStop(0, 'rgba(' + TH.rgb + ',0.7)');
      hlGrad.addColorStop(0.22, 'rgba(' + TH.rgb + ',0.42)');
      hlGrad.addColorStop(0.78, 'rgba(' + TH.rgb + ',0.42)');
      hlGrad.addColorStop(1, 'rgba(' + TH.rgb + ',0.7)');
      blGrad = ctx.createLinearGradient(0, 0, W, 0);
      blGrad.addColorStop(0, 'rgba(236,231,214,0)');
      blGrad.addColorStop(0.5, 'rgba(236,231,214,0.22)');
      blGrad.addColorStop(1, 'rgba(236,231,214,0)');
    }
    // 选中航道：色带 + 上下亮线 + 左端琥珀指示条
    ctx.fillStyle = laneGrads[lane]; ctx.fillRect(0, y0, W, LANE_H);
    ctx.strokeStyle = hlGrad; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, y0 + 0.5); ctx.lineTo(W, y0 + 0.5);
    ctx.moveTo(0, y0 + LANE_H - 0.5); ctx.lineTo(W, y0 + LANE_H - 0.5); ctx.stroke();
    ctx.fillStyle = C_AMBER;
    ctx.fillRect(3, y0 + 5, 3, LANE_H - 10);

    // 航道分隔：短刻度虚线
    ctx.save();
    ctx.strokeStyle = 'rgba(236,231,214,0.10)'; ctx.lineWidth = 1; ctx.setLineDash([2, 10]);
    for (var i = 1; i < LANES; i++) {
      var y = TOP + i * LANE_H;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.restore();

    // 防线（突破线）：红色虚线 + 朝向敌机的箭头刻度
    ctx.save();
    ctx.strokeStyle = 'rgba(255,107,94,0.30)'; ctx.lineWidth = 1; ctx.setLineDash([5, 7]);
    ctx.beginPath(); ctx.moveTo(BREACH_X + 0.5, TOP); ctx.lineTo(BREACH_X + 0.5, BOT); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,107,94,0.42)';
    for (var ty = TOP + 14; ty < BOT - 10; ty += 34) {
      if (Math.abs(ty - G.player.y) < 34) continue;
      ctx.beginPath(); ctx.moveTo(BREACH_X + 1, ty); ctx.lineTo(BREACH_X + 7, ty + 4); ctx.lineTo(BREACH_X + 1, ty + 8); ctx.closePath(); ctx.fill();
    }

    // 左舷甲板边缘警示条
    for (var hy = 0, hi = 0; hy < H; hy += 10, hi++) {
      ctx.fillStyle = hi % 2 ? 'rgba(255,176,59,0.18)' : 'rgba(236,231,214,0.05)';
      ctx.fillRect(0, hy, 3, 10);
    }

    // 航道编号
    ctx.font = '700 10px ' + FONT_NUM; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    for (i = 0; i < LANES; i++) {
      var silent = (i === G.silentLane && G.silentT > 0);
      ctx.fillStyle = silent ? 'rgba(185,163,227,0.95)' : (i === lane ? 'rgba(255,176,59,0.95)' : 'rgba(236,231,214,0.28)');
      ctx.fillText(silent ? '静默' : '0' + (i + 1), 14, laneY(i) - LANE_H / 2 + 16);
    }
    // 底线与刻度
    ctx.strokeStyle = blGrad; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, BOT + 0.5); ctx.lineTo(W, BOT + 0.5); ctx.stroke();
    ctx.fillStyle = 'rgba(236,231,214,0.16)';
    for (var tx = 40; tx < W; tx += 40) ctx.fillRect(tx, BOT + 1, 1, 3);
  }

  function drawLanes() {
    var lane = G.player.lane, y0 = TOP + lane * LANE_H, rgb = TH.rgb, i;
    for (i = 0; i < LANES; i++) {
      var ly = TOP + i * LANE_H;
      if (i !== lane) {
        ctx.fillStyle = i % 2 ? 'rgba(8, 20, 38, 0.12)' : 'rgba(8, 20, 38, 0.03)';
        ctx.fillRect(0, ly, W, LANE_H);
      }
    }
    fillUnitGrad(0, y0, W, LANE_H, 'laneActive|' + rgb, true, [
      [0, 'rgba(' + rgb + ',0.02)'], [0.5, 'rgba(' + rgb + ',0.12)'], [1, 'rgba(' + rgb + ',0.02)']
    ]);

    ctx.save();
    for (i = 1; i < LANES; i++) {
      var yy = TOP + i * LANE_H;
      ctx.strokeStyle = i === lane || i - 1 === lane ? 'rgba(' + rgb + ',0.26)' : 'rgba(145, 204, 255, 0.09)';
      ctx.lineWidth = i === lane || i - 1 === lane ? 1.2 : 1;
      ctx.setLineDash(i === lane || i - 1 === lane ? [] : [3, 9]);
      ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(' + rgb + ',0.42)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, y0); ctx.lineTo(W, y0); ctx.moveTo(0, y0 + LANE_H); ctx.lineTo(W, y0 + LANE_H); ctx.stroke();
    ctx.fillStyle = '#58e7ff'; ctx.fillRect(0, y0 + 8, 3, LANE_H - 16);
    ctx.restore();

    // Defense forcefield line: readable protection boundary ahead of player nose.
    var fx = BREACH_X;
    fillUnitGrad(fx - 14, TOP, 30, BOT - TOP, 'forceFieldGlow', false, [
      [0, 'rgba(72,223,255,0)'], [0.5, 'rgba(72,223,255,0.1)'], [1, 'rgba(72,223,255,0)']
    ]);
    ctx.save();
    ctx.strokeStyle = 'rgba(92,228,255,0.38)'; ctx.lineWidth = 1.3; ctx.setLineDash([5, 8]); ctx.lineDashOffset = G.time * 18;
    ctx.beginPath(); ctx.moveTo(fx, TOP); ctx.lineTo(fx, BOT); ctx.stroke();
    ctx.restore();
    for (i = 0; i < LANES; i++) {
      var cy = laneY(i), silent = (i === G.silentLane && G.silentT > 0);
      ctx.save();
      rr(ctx, 10, cy - 12, 28, 24, 7);
      ctx.fillStyle = i === lane ? 'rgba(72,223,255,0.22)' : 'rgba(9,24,43,0.78)';
      ctx.fill();
      ctx.strokeStyle = silent ? 'rgba(182,140,255,0.65)' : (i === lane ? 'rgba(100,236,255,0.75)' : 'rgba(125,196,255,0.18)');
      ctx.lineWidth = 1; ctx.stroke();
      ctx.font = '700 13px ' + FONT_NUM; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = silent ? '#c9a9ff' : (i === lane ? '#a7f4ff' : '#7694b5');
      ctx.fillText(silent ? '静' : '0' + (i + 1), 24, cy + 0.5);
      ctx.restore();

      ctx.fillStyle = 'rgba(92,228,255,0.46)';
      ctx.beginPath(); ctx.moveTo(fx - 3, cy); ctx.lineTo(fx, cy - 4); ctx.lineTo(fx + 3, cy); ctx.lineTo(fx, cy + 4); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(90,205,255,0.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, BOT + 0.5); ctx.lineTo(W, BOT + 0.5); ctx.stroke();
  }

  function drawTargetingLink() {
    var t = G.target;
    if (!t || G.state !== 'playing' || G.enemies.indexOf(t) < 0) return;
    var x1 = PLAYER_X + 56, y1 = G.player.y;
    var x2 = t.x + t.w * 0.18, y2 = laneY(t.lane) - (t.boss ? 14 : 15);
    ctx.save();
    ctx.strokeStyle = 'rgba(94, 231, 255, 0.22)'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 9]); ctx.lineDashOffset = -G.time * 65;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 - 12, x2, y2); ctx.stroke();
    ctx.setLineDash([]);
    var p = (G.time * 2.8) % 1, ix = x1 + (x2 - x1) * p, iy = y1 + (y2 - y1) * p;
    ctx.fillStyle = 'rgba(156, 246, 255, 0.7)'; ctx.beginPath(); ctx.arc(ix, iy, 2, 0, 6.283); ctx.fill();
    ctx.restore();
  }

  function drawEdgeDanger() {
    if (G.state !== 'playing') return;
    var minX = 1e9, i;
    for (i = 0; i < G.enemies.length; i++) if (G.enemies[i].x < minX) minX = G.enemies[i].x;
    if (minX > 360) return;
    var k = 1 - clamp((minX - BREACH_X) / (360 - BREACH_X), 0, 1);
    var a = k * (0.6 + 0.4 * Math.sin(G.time * 9));
    fillUnitGrad(0, TOP, 230, BOT - TOP, 'dangerEdge', false, [
      [0, 'rgba(255,107,94,1)'], [1, 'rgba(255,107,94,0)']
    ], 0.3 * a);
    ctx.fillStyle = rgbaCached('255,107,94', 0.75 * a);
    ctx.fillRect(0, TOP, 3, BOT - TOP);
  }

  function drawBrackets(cx, cy, w, h, color, alpha) {
    var x0 = cx - w / 2, y0 = cy - h / 2, x1 = cx + w / 2, y1 = cy + h / 2, L = 12;
    ctx.save();
    ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = 1.8; ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(x0, y0 + L); ctx.lineTo(x0, y0); ctx.lineTo(x0 + L, y0);
    ctx.moveTo(x1 - L, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + L);
    ctx.moveTo(x1, y1 - L); ctx.lineTo(x1, y1); ctx.lineTo(x1 - L, y1);
    ctx.moveTo(x0 + L, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - L);
    ctx.stroke();
    ctx.restore();
  }

  function enemyAccent(e, danger) {
    var base = e.boss ? RGB_GOLD : (e.jammer ? [185, 163, 227] : rgbOf(TH.rgb));
    return mixA(base, RGB_RED, clamp(danger * 1.1 - 0.25, 0, 0.85));
  }
  function enemyHull(x, y, w, half) {
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x + 16, y - half * 0.74);
    ctx.lineTo(x + w - 30, y - half * 0.86);
    ctx.lineTo(x + w - 8, y - half * 0.58);
    ctx.lineTo(x + w - 2, y - half * 0.2);
    ctx.lineTo(x + w - 2, y + half * 0.2);
    ctx.lineTo(x + w - 8, y + half * 0.58);
    ctx.lineTo(x + w - 30, y + half * 0.86);
    ctx.lineTo(x + 16, y + half * 0.74);
    ctx.closePath();
  }

  function drawEnemyLegacy(e) {
    var half = e.h / 2;
    var t = G.time;
    var bob = Math.sin(t * 1.6 + e.wob) * (e.boss ? 1.4 : 2.2);
    var y = laneY(e.lane) + bob;
    var x = e.x, w = e.w;
    var danger = clamp(1 - (e.x - BREACH_X) / 640, 0, 1);
    var acc = enemyAccent(e, danger);
    var slowed = e.slow > 0;
    var isTarget = (e === G.target);
    var cx = x + w / 2;
    var j, d;

    // ---- 尾焰（双发，机尾在右）----
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var ex0 = x + w - 1;
    var flameCol = slowed ? RGB_GREEN : [255, 170, 70];
    var flameLen = (e.boss ? 30 : 22) + Math.sin(t * 26 + e.wob) * 5;
    for (var en = 0; en < 2; en++) {
      var fy = y + (en ? 1 : -1) * half * 0.34;
      var fg = ctx.createLinearGradient(ex0, 0, ex0 + flameLen, 0);
      fg.addColorStop(0, rgba([255, 236, 190], 0.9));
      fg.addColorStop(0.35, rgba(flameCol, 0.7));
      fg.addColorStop(1, rgba(flameCol, 0));
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(ex0 - 2, fy - 3.2); ctx.lineTo(ex0 + flameLen, fy); ctx.lineTo(ex0 - 2, fy + 3.2);
      ctx.closePath(); ctx.fill();
      var glow = ctx.createRadialGradient(ex0, fy, 0, ex0, fy, 18);
      glow.addColorStop(0, rgba(flameCol, 0.2)); glow.addColorStop(1, rgba(flameCol, 0));
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(ex0, fy, 18, 0, 6.283); ctx.fill();
    }
    ctx.restore();

    // ---- 后掠机翼 + 翼尖识别条 ----
    var wingSpan = e.boss ? 17 : 16;
    var wingX1 = x + w - 4, wingX2 = x + w - 48;
    var wingGrad = ctx.createLinearGradient(wingX2, 0, wingX1, 0);
    wingGrad.addColorStop(0, '#1c241e'); wingGrad.addColorStop(1, '#313d34');
    ctx.fillStyle = wingGrad;
    ctx.beginPath(); ctx.moveTo(wingX2 + 10, y - half + 4); ctx.lineTo(wingX1 - 18, y - half - wingSpan); ctx.lineTo(wingX1 - 2, y - half - wingSpan); ctx.lineTo(wingX1 - 22, y - half + 4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(wingX2 + 10, y + half - 4); ctx.lineTo(wingX1 - 18, y + half + wingSpan); ctx.lineTo(wingX1 - 2, y + half + wingSpan); ctx.lineTo(wingX1 - 22, y + half - 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgba(acc, 0.9);
    ctx.beginPath(); ctx.moveTo(wingX1 - 18, y - half - wingSpan); ctx.lineTo(wingX1 - 5, y - half - wingSpan); ctx.lineTo(wingX1 - 4, y - half - wingSpan + 3.4); ctx.lineTo(wingX1 - 17.4, y - half - wingSpan + 3.4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(wingX1 - 18, y + half + wingSpan); ctx.lineTo(wingX1 - 5, y + half + wingSpan); ctx.lineTo(wingX1 - 4, y + half + wingSpan - 3.4); ctx.lineTo(wingX1 - 17.4, y + half + wingSpan - 3.4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(236,231,214,0.16)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(wingX2 + 10, y - half + 4); ctx.lineTo(wingX1 - 18, y - half - wingSpan); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wingX2 + 10, y + half - 4); ctx.lineTo(wingX1 - 18, y + half + wingSpan); ctx.stroke();

    // ---- 机身（长炮艇轮廓：尖鼻在左、收尾在右）----
    var hg = ctx.createLinearGradient(0, y - half, 0, y + half);
    hg.addColorStop(0, '#3a463c'); hg.addColorStop(0.42, '#232c25'); hg.addColorStop(0.62, '#18201a'); hg.addColorStop(1, '#0c110d');
    enemyHull(x, y, w, half); ctx.fillStyle = hg; ctx.fill();
    ctx.strokeStyle = 'rgba(236,231,214,0.22)'; ctx.lineWidth = 1; ctx.stroke();

    // 机腹暗部 / 脊线 / 面板线 / 顶部受光（裁剪在机身内）
    ctx.save();
    enemyHull(x, y, w, half); ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.26)'; ctx.fillRect(x, y + half * 0.36, w, half);
    ctx.strokeStyle = 'rgba(236,231,214,0.08)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 4, y); ctx.lineTo(x + w - 4, y); ctx.stroke();
    var segs = [0.3, 0.54, 0.76];
    for (j = 0; j < segs.length; j++) {
      var px = x + w * segs[j];
      ctx.beginPath(); ctx.moveTo(px, y - half); ctx.lineTo(px, y + half); ctx.stroke();
    }
    var topLight = ctx.createLinearGradient(0, y - half, 0, y - half * 0.2);
    topLight.addColorStop(0, 'rgba(236,231,214,0.14)'); topLight.addColorStop(1, 'rgba(236,231,214,0)');
    ctx.fillStyle = topLight; ctx.fillRect(x, y - half, w, half * 0.8);
    if (e.boss) {
      ctx.strokeStyle = 'rgba(255,200,87,0.32)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 18, y - half * 0.72); ctx.lineTo(x + w - 26, y - half * 0.72);
      ctx.moveTo(x + 18, y + half * 0.72); ctx.lineTo(x + w - 26, y + half * 0.72);
      ctx.stroke();
    }
    ctx.restore();

    // 机鼻识别色 + 警示斜纹
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x + 16, y - half * 0.74); ctx.lineTo(x + 16, y + half * 0.74); ctx.closePath();
    ctx.fillStyle = rgba(acc, 0.94); ctx.fill();
    ctx.clip();
    ctx.strokeStyle = 'rgba(20,16,10,0.4)'; ctx.lineWidth = 3;
    for (var hs = -14; hs < 22; hs += 8) { ctx.beginPath(); ctx.moveTo(x - 14 + hs, y - half); ctx.lineTo(x + 4 + hs, y + half); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x + 16, y - half * 0.74); ctx.lineTo(x + 16, y + half * 0.74); ctx.closePath(); ctx.stroke();

    // 座舱
    var cg = ctx.createLinearGradient(0, y - half * 0.5, 0, y + half * 0.05);
    cg.addColorStop(0, '#cfe8d8'); cg.addColorStop(0.5, '#5f8f7a'); cg.addColorStop(1, '#1e352c');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.ellipse(x + 27, y - half * 0.16, 7.5, 3.4, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = 'rgba(12,17,13,0.6)'; ctx.lineWidth = 1; ctx.stroke();

    // 双发喷口
    for (d = 0; d < 2; d++) {
      var ny = y + (d ? 1 : -1) * half * 0.34;
      ctx.fillStyle = '#0b100c';
      rr(ctx, x + w - 9, ny - 4.6, 9, 9.2, 2); ctx.fill();
      ctx.strokeStyle = 'rgba(236,231,214,0.25)'; ctx.lineWidth = 1; rr(ctx, x + w - 9, ny - 4.6, 9, 9.2, 2); ctx.stroke();
    }

    // 干扰机：天线桅杆 + 闪烁信标
    if (e.jammer) {
      var jx = x + w * 0.56, jy = y - half * 0.86;
      ctx.strokeStyle = 'rgba(185,163,227,0.9)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(jx, jy); ctx.lineTo(jx, jy - 15); ctx.moveTo(jx - 6, jy - 10); ctx.lineTo(jx + 6, jy - 10); ctx.stroke();
      var bl = 0.5 + 0.5 * Math.sin(t * 9);
      ctx.fillStyle = 'rgba(185,163,227,' + (0.35 + 0.65 * bl).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(jx, jy - 16, 2.3, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(185,163,227,' + (0.3 * (1 - bl)).toFixed(3) + ')'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(jx, jy - 16, 4 + bl * 8, 0, 6.283); ctx.stroke();
    }

    // 旗舰：铆钉装甲线 / 尾部炮塔 / 指挥旗杆
    if (e.boss) {
      ctx.fillStyle = 'rgba(255,200,87,0.45)';
      for (var rx = x + 36; rx < x + w - 34; rx += 22) {
        ctx.fillRect(rx, y - half * 0.7, 2, 2); ctx.fillRect(rx, y + half * 0.66, 2, 2);
      }
      for (var tu = 0; tu < 2; tu++) {
        var tx = x + w - 46, ty2 = y + (tu ? 1 : -1) * half * 0.5;
        ctx.fillStyle = '#1a221c'; ctx.beginPath(); ctx.arc(tx, ty2, 6.4, 0, 6.283); ctx.fill();
        ctx.strokeStyle = 'rgba(236,231,214,0.3)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.strokeStyle = '#0c110d'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(tx, ty2); ctx.lineTo(tx - 15, ty2); ctx.stroke();
      }
      var fx = x + w - 30, fy2 = y - half * 0.86;
      ctx.strokeStyle = 'rgba(255,200,87,0.85)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(fx, fy2); ctx.lineTo(fx, fy2 - 16); ctx.stroke();
      ctx.fillStyle = C_GOLD;
      ctx.beginPath(); ctx.moveTo(fx, fy2 - 16); ctx.lineTo(fx + 12, fy2 - 12); ctx.lineTo(fx, fy2 - 8); ctx.closePath(); ctx.fill();
    }

    // 压制场：非锁定敌机叠一层淡绿冷调
    if (!isTarget && G.fieldSlow > 0 && G.state === 'playing') {
      enemyHull(x, y, w, half);
      ctx.fillStyle = 'rgba(134,227,154,' + (0.05 + 0.04 * G.fieldPulse).toFixed(3) + ')';
      ctx.fill();
    }

    // 受击白闪
    if (e.hitFlash > 0) {
      enemyHull(x, y, w, half);
      ctx.fillStyle = 'rgba(255,250,235,' + (0.55 * e.hitFlash).toFixed(3) + ')';
      ctx.fill();
    }

    // 旗舰护盾：虚线能量环 + 剩余层数刻度
    if (e.boss && e.shield > 0) {
      var sPulse = 0.5 + 0.5 * Math.sin(t * 5 + e.wob);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,200,87,' + Math.min(1, 0.34 + 0.22 * sPulse + 0.34 * (e.shieldFlash || 0)).toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([10, 7]); ctx.lineDashOffset = -t * 30;
      rr(ctx, x - 9, y - half - 9, w + 18, e.h + 18, 5);
      ctx.stroke();
      ctx.restore();
      for (d = 0; d < CFG.bossShield; d++) {
        var spx = x + w - 8 - d * 15, spy = y - half - 18;
        ctx.beginPath();
        ctx.moveTo(spx, spy - 5); ctx.lineTo(spx + 4.4, spy); ctx.lineTo(spx, spy + 5); ctx.lineTo(spx - 4.4, spy);
        ctx.closePath();
        ctx.fillStyle = d < e.shield ? C_GOLD : 'rgba(255,200,87,0.2)';
        ctx.fill();
      }
    }

    // 减速：绿色牵引锁定罩
    if (slowed) {
      enemyHull(x, y, w, half);
      ctx.fillStyle = 'rgba(134,227,154,' + (0.10 + 0.05 * Math.sin(t * 6)).toFixed(3) + ')';
      ctx.fill();
      ctx.save();
      ctx.strokeStyle = 'rgba(134,227,154,0.85)'; ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 5]); ctx.lineDashOffset = -t * 28;
      rr(ctx, x - 6, y - half - 6, w + 12, e.h + 12, 5); ctx.stroke();
      ctx.restore();
      ctx.font = '700 10px ' + FONT_UI; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = 'rgba(134,227,154,0.95)';
      ctx.fillText('减速', x + 6, y - half - wingSpan - 2);
    }

    // 字母
    ctx.font = e.boss ? FONT_BOSS : FONT_WORD;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    var ww = e.word, cw = [], total = 0;
    for (j = 0; j < ww.length; j++) { cw[j] = ctx.measureText(ww.charAt(j)).width; total += cw[j]; }
    var x0 = x + (w - total) / 2;
    var baseY = y - (e.boss ? 5 : 3);
    for (j = 0; j < ww.length; j++) {
      var ch = ww.charAt(j), lx = x0 + cw[j] / 2;
      if (G.listenMode && j >= e.typed) {
        ctx.fillStyle = 'rgba(236,231,214,0.42)';
        ctx.fillText('•', lx, baseY);
      } else {
        if (j < e.typed) ctx.fillStyle = C_GREEN;
        else if (j === e.typed && isTarget) ctx.fillStyle = (e.errT > 0 ? C_RED : '#fffdf4');
        else ctx.fillStyle = 'rgba(236,231,214,0.78)';
        if (j === e.popIdx && e.popT > 0) {
          var k2 = 1 + 0.42 * (e.popT / 0.16);
          ctx.save(); ctx.translate(lx, baseY); ctx.scale(k2, k2); ctx.fillText(ch, 0, 0); ctx.restore();
        } else {
          ctx.fillText(ch, lx, baseY);
        }
      }
      if (j === e.typed && isTarget) {
        ctx.strokeStyle = e.errT > 0 ? C_RED : C_AMBER; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        var jx2 = e.errT > 0 ? Math.sin(t * 72) * 2.2 * (e.errT / 0.35) : 0;
        ctx.beginPath();
        ctx.moveTo(lx - cw[j] * 0.36 + jx2, baseY + 8); ctx.lineTo(lx + cw[j] * 0.36 + jx2, baseY + 8);
        ctx.stroke();
      }
      x0 += cw[j];
    }

    // 释义（词性用琥珀色高亮）
    if (e.meaning) {
      drawMeaningLine(e.meaning, cx, baseY + (e.boss ? 24 : 20), 'rgba(236,231,214,0.62)');
    }

    // 复习机 / 干扰机标识
    if (G.state !== 'menu' && (G.reviewSet && G.reviewSet[e.word] || e.jammer)) {
      ctx.font = '700 10px ' + FONT_UI; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = e.jammer ? 'rgba(185,163,227,0.98)' : 'rgba(134,227,154,0.95)';
      ctx.fillText(e.jammer ? '干扰' : '复习', x + 6, y - half - 12);
    }

    // 旗舰血条
    if (e.boss) {
      var bx = x + 18, bw = w - 36, byy = y + half - 12;
      rr(ctx, bx, byy, bw, 4, 1); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill();
      if (e.shield > 0) {
        var sbarX = bx + bw * e.typed / ww.length, sbarW = bw * e.shield / ww.length;
        rr(ctx, sbarX, byy, Math.max(3, sbarW), 4, 1); ctx.fillStyle = 'rgba(255,200,87,0.7)'; ctx.fill();
      }
      if (e.typed > 0) {
        rr(ctx, bx, byy, Math.max(4, bw * e.typed / ww.length), 4, 1);
        ctx.fillStyle = C_AMBER; ctx.fill();
      }
    }

    // 锁定角标
    if (isTarget) {
      drawBrackets(cx, y, w + 16, e.h + 14, C_AMBER, 0.55 + 0.35 * Math.sin(t * 7));
    }
  }

  function cutPanel(g, x, y, w, h, cut) {
    cut = cut || 7;
    g.beginPath();
    g.moveTo(x + cut, y); g.lineTo(x + w - cut, y); g.lineTo(x + w, y + cut);
    g.lineTo(x + w, y + h - cut); g.lineTo(x + w - cut, y + h); g.lineTo(x + cut, y + h);
    g.lineTo(x, y + h - cut); g.lineTo(x, y + cut); g.closePath();
  }

  function drawEnemy(e) {
    if (!window.WS_SPRITES) return;
    var t = G.time, lane = e.lane;
    var bob = Math.sin(t * 1.7 + e.wob) * (e.boss ? 1.1 : 1.8);
    var y = laneY(lane) + bob, x = e.x, w = e.w;
    var shakeX = e.errT > 0 ? Math.sin(t * 92) * 2.4 * (e.errT / 0.35) : 0;
    x += shakeX;
    var cx = x + w / 2, danger = clamp(1 - (e.x - BREACH_X) / 430, 0, 1);
    var isTarget = e === G.target && G.state !== 'menu';
    var slowed = e.slow > 0 || G.tacticalSlow > 0 || (G.fieldSlow > 0 && !isTarget && G.state === 'playing');
    var room = LANE_H >= 125;
    var compact = compactField;
    var shipW = compact ? (e.boss ? clamp(LANE_H * 1.65, 96, 150) : clamp(LANE_H * 1.05, 56, 90)) : (e.boss ? (room ? clamp(LANE_H * 1.65, 210, 280) : clamp(LANE_H * 2.35, 196, 236))
                        : (room ? clamp(LANE_H * 1.05, 106, 136) : clamp(LANE_H * 1.12, 88, 118)));
    var shipH = shipW * (e.boss ? 0.397 : 0.612);
    var shipAllow = compact ? (e.boss ? 108 : 70) : 0;
    var shipCx = compact ? (x + shipW * 0.42) : cx;
    var shipY = compact ? (y - 1) : (e.boss ? y - (room ? 28 : 25) : y - (room ? 23 : LANE_H * 0.165));
    var cardH = compact ? (e.boss ? 32 : 28) : (e.boss ? 40 : (room ? 42 : 35));
    var cardTop = compact ? (y - cardH / 2) : (e.boss ? y + (room ? 18 : 16) : y + (room ? 17 : LANE_H * 0.075));
    var cardW = compact ? Math.max(84, w - shipAllow) : (e.boss ? Math.min(264, Math.max(196, w)) : Math.max(116, w + 4));
    var cardLeft0 = compact ? (x + shipAllow - 8) : (cx - cardW / 2);
    cx = cardLeft0 + cardW / 2;
    var topBound = Math.min(shipY - shipH * 0.44, cardTop), botBound = cardTop + cardH;
    var col = e.boss ? [255, 198, 88] : (e.jammer ? [188, 132, 255] : [92, 220, 255]);
    col = mixA(col, RGB_RED, danger * 0.72);
    if (e.errT > 0) col = RGB_RED;
    else if (isTarget && danger < 0.45) col = [92, 231, 255];
    var colStr = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',';

    if (danger > 0.5 && G.state === 'playing') {
      var da = (danger - 0.5) * 0.8 * (0.65 + 0.35 * Math.sin(t * 10));
      ctx.save();
      if (window.WS_SPRITES) WS_SPRITES.fillGlow(ctx, cx, y, cardW * 0.85, LANE_H * 0.72, '255,70,96', da * 0.5);
      ctx.restore();
    }

    // Engine lock-on halo under each hostile craft.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var haloRgb = e.boss ? '255,198,88' : (e.jammer ? '188,132,255' : '92,220,255');
    if (window.WS_SPRITES) WS_SPRITES.fillGlow(ctx, cx, shipY + shipH * 0.2, shipW * 0.65, shipW * 0.48, haloRgb, isTarget ? 0.24 : 0.11);
    ctx.restore();

    WS_SPRITES.drawShip(ctx, e.boss ? 'boss' : 'enemy', shipCx, shipY, shipW, {
      time: t, angle: Math.sin(t * 1.9 + e.wob) * 0.018,
      variant: e.jammer ? 'jammer' : (e.boss && G.mechs.enhanced ? 'eliteBoss' : 'base'),
      jammer: !!e.jammer, flash: e.hitFlash || 0, slow: slowed, shield: e.shield || 0,
      shieldFlash: e.shieldFlash || 0
    });

    // Holographic word plate overlapping lower fuselage.
    var cardLeft = cardLeft0;
    ctx.save();
    if (isTarget) {
      cutPanel(ctx, cardLeft - 2, cardTop - 2, cardW + 4, cardH + 4, 8);
      ctx.strokeStyle = colStr + (0.1 + 0.08 * Math.sin(t * 7)).toFixed(3) + ')'; ctx.lineWidth = 5; ctx.stroke();
    }
    cutPanel(ctx, cardLeft, cardTop, cardW, cardH, 7);
    ctx.fillStyle = isTarget ? 'rgba(10, 29, 50, 0.96)' : 'rgba(8, 19, 35, 0.95)';
    ctx.fill();
    ctx.strokeStyle = colStr + (isTarget ? '0.82' : (danger > 0.5 ? '0.6' : '0.28')) + ')';
    ctx.lineWidth = isTarget ? 1.5 : 1; ctx.stroke();

    ctx.fillStyle = colStr + (isTarget ? '0.95' : '0.55') + ')';
    ctx.fillRect(cardLeft + 10, cardTop, Math.min(34, cardW * 0.2), 2);

    ctx.save();
    ctx.beginPath(); ctx.rect(cardLeft + 5, cardTop, cardW - 10, cardH - 3); ctx.clip();
    var font = e.boss ? FONT_BOSS : FONT_WORD;
    ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    var ww = e.word, lm = wordLetterMetrics(ww, font, e.boss ? 1.2 : 0.8), cw = lm.cw, left = lm.left;
    var x0 = cx - lm.total / 2, ch;
    var showMean = !compact && e.meaning && P.settings.mode !== 'listen';
    var baseY = cardTop + (showMean ? (e.boss ? 22.5 : (room ? 21 : 18.5)) : cardH * 0.69);
    for (var j = 0; j < ww.length; j++) {
      ch = ww.charAt(j);
      var lx = x0 + left[j] + cw[j] * 0.5;
      if (G.listenMode && j >= e.typed) {
        ctx.fillStyle = 'rgba(145, 196, 236, 0.48)';
        ctx.fillText('·', lx, baseY);
      } else {
        if (j < e.typed) ctx.fillStyle = '#58f0c2';
        else if (j === e.typed && isTarget) ctx.fillStyle = e.errT > 0 ? '#ff778c' : '#ffffff';
        else ctx.fillStyle = isTarget ? 'rgba(226, 243, 255, 0.94)' : 'rgba(209, 226, 245, 0.84)';
        if (j === e.popIdx && e.popT > 0) {
          var k2 = 1 + 0.45 * (e.popT / 0.16);
          ctx.save(); ctx.translate(lx, baseY); ctx.scale(k2, k2); ctx.fillText(ch, 0, 0); ctx.restore();
        } else ctx.fillText(ch, lx, baseY);
      }
      if (j === e.typed && isTarget) {
        ctx.fillStyle = e.errT > 0 ? '#ff627c' : '#5ee7ff';
        ctx.fillRect(lx - cw[j] * 0.32, baseY + 3, cw[j] * 0.64, 2);
      }
    }
    if (showMean) {
      drawMeaningLine(e.meaning, cx, cardTop + (e.boss ? 34.5 : (room ? 34 : 29.5)), 'rgba(176, 204, 231, 0.88)', e.boss ? 10.5 : (room ? 10.5 : 9.5));
    }
    ctx.restore();

    var prog = e.typed / Math.max(1, ww.length);
    if (prog > 0) {
      ctx.fillStyle = e.boss && e.shield > 0 ? '#ffd064' : '#58f0c2';
      ctx.fillRect(cardLeft + 7, cardTop + cardH - 2, (cardW - 14) * prog, 2);
    }
    if (e.boss && e.shield > 0) {
      for (var d = 0; d < e.shield; d++) {
        var px = cardLeft + cardW - 9 - d * 10, py = cardTop + 5;
        ctx.fillStyle = '#ffd064'; ctx.beginPath(); ctx.arc(px, py, 2.4, 0, 6.283); ctx.fill();
      }
    }
    ctx.restore();

    if (!compact && G.state !== 'menu' && ((G.reviewSet && G.reviewSet[e.word]) || e.jammer)) {
      var tag = e.jammer ? '干扰机' : (e.boss ? (e.shield > 0 ? '护盾 ×' + e.shield : '旗舰') : '复习');
      var tagFont = '700 10px ' + FONT_UI;
      ctx.font = tagFont;
      var tw = measureCached(tag, tagFont) + 12, tx = cx - tw / 2, ty = topBound - 17;
      rr(ctx, tx, ty, tw, 15, 5);
      ctx.fillStyle = e.jammer ? 'rgba(57, 32, 96, 0.9)' : (e.boss ? 'rgba(61, 43, 13, 0.92)' : 'rgba(14, 63, 56, 0.9)'); ctx.fill();
      ctx.fillStyle = e.jammer ? '#d6b8ff' : (e.boss ? '#ffd576' : '#8cf7d7');
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tag, cx, ty + 7.5);
    }

    if (isTarget) {
      var brLeft = compact ? Math.min(shipCx - shipW * 0.5, cardLeft) : cardLeft;
      var brRight = compact ? cardLeft + cardW : cardLeft + cardW;
      var bw = compact ? (brRight - brLeft + 12) : Math.max(cardW, shipW * 0.86) + 16, bh = botBound - topBound + 10;
      drawBrackets((brLeft + brRight) / 2, (topBound + botBound) / 2, bw, bh, e.errT > 0 ? '#ff627c' : '#5ee7ff', 0.65 + 0.3 * Math.sin(t * 8));
    }
    if (danger > 0.62 && G.state === 'playing') {
      var wx = (cardLeft + cardW) + 10, wy = cardTop + cardH * 0.5;
      if (wx < W - 5) {
        ctx.save();
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 11);
        ctx.fillStyle = '#ff5f7a';
        ctx.beginPath(); ctx.moveTo(wx, wy - 6); ctx.lineTo(wx + 5.5, wy + 5); ctx.lineTo(wx - 5.5, wy + 5); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawEnemies() {
    for (var i = 0; i < G.enemies.length; i++) if (!G.enemies[i].boss) drawEnemy(G.enemies[i]);
    for (i = 0; i < G.enemies.length; i++) if (G.enemies[i].boss) drawEnemy(G.enemies[i]);
    ctx.textAlign = 'left';
  }

  function drawTracersLegacy() {
    for (var i = 0; i < G.tracers.length; i++) {
      var tr = G.tracers[i], k = tr.t / TRACER_LIFE;
      var a = Math.max(0, 1 - k);
      var dx = tr.x2 - tr.x1, dy = tr.y2 - tr.y1;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      var ux = dx / len, uy = dy / len;
      // 前 0.14s 飞抵目标，之后停在命中点缓慢淡出；尾迹随之收束
      var fly = Math.min(1, tr.t / TRACER_FLY);
      var hold = Math.max(0, (tr.t - TRACER_FLY) / (TRACER_LIFE - TRACER_FLY));
      var p = 1 - Math.pow(1 - fly, 2);
      var bx = tr.x1 + dx * p, by = tr.y1 + dy * p - hold * 6;
      var trail = Math.min(len * p, 38 + fly * 42) * (1 - hold);
      var tx = bx - ux * trail, ty = by - uy * trail;
      ctx.save();
      ctx.lineCap = 'round';
      // 外晕尾迹
      ctx.strokeStyle = 'rgba(255,176,59,' + (0.2 * a).toFixed(3) + ')'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(bx, by); ctx.stroke();
      // 弹芯
      var lg = ctx.createLinearGradient(tx, ty, bx, by);
      lg.addColorStop(0, 'rgba(255,214,150,0)');
      lg.addColorStop(0.55, 'rgba(255,214,150,' + (0.8 * a).toFixed(3) + ')');
      lg.addColorStop(1, 'rgba(255,255,255,' + a.toFixed(3) + ')');
      ctx.strokeStyle = lg; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(bx, by); ctx.stroke();
      // 枪口焰
      if (tr.t < 0.07) {
        var ma = 1 - tr.t / 0.07;
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(255,200,120,' + (0.8 * ma).toFixed(3) + ')'; ctx.lineWidth = 2;
        for (var s = 0; s < 4; s++) {
          var ang = (s - 1.5) * 0.42 + (Math.random() - 0.5) * 0.2;
          var ml = 10 + ma * 12;
          ctx.beginPath(); ctx.moveTo(tr.x1, tr.y1);
          ctx.lineTo(tr.x1 + Math.cos(ang) * ml, tr.y1 + Math.sin(ang) * ml);
          ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      // 字母弹头：无圆底，双层琥珀光晕 + 亮白字形
      if (tr.ch) {
        ctx.font = '700 ' + (18 + hold * 3).toFixed(1) + 'px "Bahnschrift", "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.lineWidth = 5.5; ctx.strokeStyle = 'rgba(255,176,59,' + (0.32 * a).toFixed(3) + ')';
        ctx.strokeText(tr.ch, bx, by);
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(120, 62, 8, ' + (0.85 * a).toFixed(3) + ')';
        ctx.strokeText(tr.ch, bx, by);
        ctx.fillStyle = 'rgba(255, 250, 235, ' + a.toFixed(3) + ')';
        ctx.fillText(tr.ch, bx, by);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(bx, by, 2.4 + a * 1.6, 0, 6.283); ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawTracers() {
    var od = G.overdrive > 0;
    for (var i = 0; i < G.tracers.length; i++) {
      var tr = G.tracers[i], k = tr.t / TRACER_LIFE, a = Math.max(0, 1 - k);
      var dx = tr.x2 - tr.x1, dy = tr.y2 - tr.y1, len = Math.sqrt(dx * dx + dy * dy) || 1;
      var ux = dx / len, uy = dy / len;
      var fly = Math.min(1, tr.t / TRACER_FLY), hold = Math.max(0, (tr.t - TRACER_FLY) / (TRACER_LIFE - TRACER_FLY));
      var p = 1 - Math.pow(1 - fly, 2), bx = tr.x1 + dx * p, by = tr.y1 + dy * p - hold * 7;
      var trail = Math.min(len * p, 64 + fly * 74) * (1 - hold), tx = bx - ux * trail, ty = by - uy * trail;
      ctx.save(); ctx.lineCap = 'round'; ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = od ? 'rgba(255,192,72,0.22)' : 'rgba(62,224,255,0.24)';
      ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(bx, by); ctx.stroke();
      if (trail > 1) {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(tx, ty); ctx.rotate(Math.atan2(dy, dx)); ctx.scale(trail, 1);
        ctx.fillStyle = unitLinear(od ? 'tracerCometOd' : 'tracerComet', false, [
          [0, 'rgba(0,0,0,0)'], [0.55, od ? 'rgba(255,203,98,0.85)' : 'rgba(86,229,255,0.85)'], [1, 'rgba(255,255,255,1)']
        ]);
        ctx.fillRect(0, -1.6, 1, 3.2);
        ctx.restore();
      }
      ctx.strokeStyle = od ? 'rgba(255,218,130,0.9)' : 'rgba(200,250,255,0.92)';
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx - ux * 8, by - uy * 8); ctx.lineTo(bx, by); ctx.stroke();
      if (window.WS_SPRITES) WS_SPRITES.fillGlow(ctx, bx, by, 18, 18, od ? '255,205,95' : '72,223,255', 0.55);
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(bx, by, 2.2, 0, 6.283); ctx.fill();
      if (tr.t < 0.065) {
        var ma = 1 - tr.t / 0.065;
        ctx.strokeStyle = rgbaCached('165,248,255', 0.85 * ma); ctx.lineWidth = 2.2;
        for (var s = 0; s < 5; s++) {
          var ang = (s - 2) * 0.34, ml = 12 + ma * 18;
          ctx.beginPath(); ctx.moveTo(tr.x1, tr.y1); ctx.lineTo(tr.x1 + Math.cos(ang) * ml, tr.y1 + Math.sin(ang) * ml); ctx.stroke();
        }
      }
      ctx.restore();
      if (tr.ch) {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = rgbaCached(od ? '255,205,95' : '98,235,255', 0.85 * (1 - hold));
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(bx, by, 11 - hold * 3, 0, 6.283); ctx.stroke();
        var fsz = Math.round(23 + hold * 3), fkey = 'tr' + fsz;
        ctx.font = fontStrCache[fkey] || (fontStrCache[fkey] = '800 ' + fsz + 'px "Barlow Condensed","Bahnschrift",sans-serif');
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(3, 20, 36,0.88)';
        ctx.strokeText(tr.ch, bx, by - 1);
        ctx.fillStyle = od ? '#fff0be' : '#e9fcff'; ctx.fillText(tr.ch, bx, by - 1);
        ctx.restore();
      }
    }
    ctx.textAlign = 'left';
  }

  function drawImpacts() {
    for (var i = 0; i < G.impacts.length; i++) {
      var im = G.impacts[i], p = im.t / im.max, a = Math.max(0, 1 - p);
      var e2 = 1 - Math.pow(1 - p, 2);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,196,110,' + (0.75 * a).toFixed(3) + ')';
      ctx.lineWidth = 1 + 1.6 * a;
      ctx.beginPath(); ctx.arc(im.x, im.y, 3 + e2 * im.r, 0, 6.283); ctx.stroke();
      if (p < 0.35) {
        ctx.fillStyle = 'rgba(255,240,210,' + (0.8 * (1 - p / 0.35)).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(im.x, im.y, 3 + im.r * 0.12, 0, 6.283); ctx.fill();
      }
      ctx.restore();
    }
  }

  var SKINS = [
    { id: 'sky', name: '苍穹蓝', lv: 1, cost: 0, ch: 0.53, ah: 0.09,
      c1: '#58e4ff', c2: '#ffb84d', desc: '原版经典涂装：珍珠白陶瓷装甲、苍蓝座舱与琥珀双发尾焰。',
      w1: '#9fc3d6', w2: '#5f8aa3', w3: '#2c4a5c',
      wh1: '#b9d6e4', wh2: '#7fa8bd', wh3: '#3a5d70', line1: 'rgba(236,231,214,0.45)', line2: 'rgba(236,231,214,0.5)',
      body: ['#f2eddc', '#d6cfb8', '#a59f8a', '#5f6158'], nose: ['#f3e3b8', '#d9a441', '#8a5a12'], cock: ['#e3f2e9', '#8fbfa8', '#22453a'] },
    { id: 'ember', name: '熔岩金', lv: 5, cost: 120, ch: 0.1, ah: 0.03, stripe: '#ff7f32', stripe2: '#3a2220',
      flame: 'rgba(255,118,45,0.84)', glow: '255,135,55', wake: '255,150,70',
      c1: '#ffb938', c2: '#ff5c3d', desc: '干净白瓷机身配赤金机翼拉花、琥珀座舱与熔岩尾焰。',
      w1: '#ffcf6b', w2: '#e08a1e', w3: '#7c3f0c',
      wh1: '#ffe1a1', wh2: '#f0a43a', wh3: '#8f4d12', line1: 'rgba(255,236,190,0.55)', line2: 'rgba(255,236,190,0.6)',
      body: ['#fff8e6', '#efe1bf', '#c9a970', '#6e5628'], nose: ['#ffe0b0', '#ff8a3c', '#a13a12'], cock: ['#f6f0cf', '#e3b84a', '#7a5a12'] },
    { id: 'nebula', name: '星云紫', lv: 10, cost: 280, ch: 0.75, ah: 0.9, stripe: '#9d72ff', stripe2: '#3b265e',
      flame: 'rgba(178,118,255,0.82)', glow: '170,120,255', wake: '170,120,255',
      c1: '#b58cff', c2: '#ff78c8', desc: '白瓷机身配紫罗兰双拉花与洋红识别色，轻盈不厚重。',
      w1: '#cbb4e6', w2: '#8f73ad', w3: '#493862',
      wh1: '#e4d6f5', wh2: '#b195cf', wh3: '#5b4678', line1: 'rgba(236,224,250,0.5)', line2: 'rgba(236,224,250,0.55)',
      body: ['#f6f0fa', '#e0d5ec', '#b3a4c6', '#5f5372'], nose: ['#f6d9e6', '#d27fa8', '#7a2f55'], cock: ['#f0e4fb', '#b98fe0', '#4b2e7a'] },
    { id: 'ace', name: '王牌白', lv: 15, cost: 520, ch: 0.12, pearlCanopy: true, ah: 0.11,
      stripe: '#e3b23c', stripe2: '#253247',
      flame: 'rgba(255,218,138,0.86)', glow: '255,232,180', wake: '255,224,160',
      c1: '#ffffff', c2: '#e3b23c', desc: '纯白陶瓷机身、珍珠银白座舱与金色机翼拉花，干净利落的王牌纪念涂装。',
      w1: '#f2efe2', w2: '#b9b5a4', w3: '#6b695c',
      wh1: '#ffffff', wh2: '#d9d5c6', wh3: '#7e7c6e', line1: 'rgba(255,255,255,0.6)', line2: 'rgba(255,255,255,0.65)',
      body: ['#ffffff', '#f0ece0', '#cfc9b6', '#7d7a6c'], nose: ['#c9f0e2', '#4fb59a', '#1e5a4a'], cock: ['#eafaf3', '#7fc9b2', '#1f5546'] }
  ];
  var EXTRA_SKINS = [
    { id: 'cryo', name: '极光青', lv: 2, cost: 80, ch: 0.43, ah: 0.51, stripe: '#39dfae', stripe2: '#164f4c', flame: 'rgba(72,245,196,0.84)', glow: '80,245,200', wake: '80,245,200', c1: '#5fffd2', c2: '#3cc8ff', desc: '原版白瓷机身配薄荷青拉花与极光座舱，清爽干净。' },
    { id: 'crimson', name: '绯红夜莺', lv: 6, cost: 210, ch: 0.96, ah: 0.02, stripe: '#ff3f68', stripe2: '#3b1526', flame: 'rgba(255,70,105,0.84)', glow: '255,72,112', wake: '255,80,115', c1: '#ff658a', c2: '#ff6b42', desc: '白瓷机身配绯红竞速拉花与玫红座舱，锐利醒目。' },
    { id: 'solar', name: '日冕耀金', lv: 9, cost: 360, ch: 0.13, ah: 0.07, stripe: '#f5b82e', stripe2: '#4c3510', flame: 'rgba(255,190,52,0.86)', glow: '255,196,70', wake: '255,196,70', c1: '#ffd166', c2: '#ff9845', desc: '白瓷机身配日冕金拉花与金色流焰，为连击飞行员加冕。' },
    { id: 'void', name: '虚空幽灵', lv: 12, cost: 680, ch: 0.7, ah: 0.52, stripe: '#7c66ff', stripe2: '#241d52', flame: 'rgba(125,105,255,0.85)', glow: '130,115,255', wake: '130,115,255', c1: '#8b7bff', c2: '#4de8ff', desc: '白瓷机身配靛紫拉花与幽紫座舱，隐秘而利落。' }
  ];
  function allSkins() { return SKINS.concat(EXTRA_SKINS); }
  function isSkinUnlocked(sk) { return !!sk && (P.level >= sk.lv || !!(P.skins && P.skins[sk.id])); }
  function skinOf() {
    var all = allSkins();
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === P.skin && isSkinUnlocked(all[i])) return all[i];
    }
    return SKINS[0];
  }
  function skinById(id) {
    var all = allSkins();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return SKINS[0];
  }
  var hangarState = { skin: 'sky' };
  function renderHangar() {
    var sel = skinById(hangarState.skin || P.skin), all = allSkins(), unlocked = isSkinUnlocked(sel), equipped = P.skin === sel.id;
    hangarState.skin = sel.id;
    $('hangarCores').textContent = fmtNum(P.cores || 0);
    $('hangarSelName').textContent = sel.name;
    var stateText = unlocked ? '' : ' · 可用 ' + sel.cost + ' 星核提前解锁，或升到 Lv.' + sel.lv + ' 免费解锁';
    $('hangarSelDesc').textContent = sel.desc + stateText;
    var act = $('hangarAction');
    if (equipped) { act.textContent = '当前已装备'; act.disabled = true; }
    else if (unlocked) { act.textContent = '装备这款涂装'; act.disabled = false; }
    else if ((P.cores || 0) >= sel.cost) { act.textContent = '解锁涂装 · ' + sel.cost + ' 星核'; act.disabled = false; }
    else { act.textContent = '星核不足（还差 ' + (sel.cost - (P.cores || 0)) + '）'; act.disabled = true; }
    var gh = '';
    for (var i = 0; i < all.length; i++) {
      var sk = all[i], u = isSkinUnlocked(sk), eq = P.skin === sk.id;
      var badge = eq ? '使用中' : (u ? '已解锁' : sk.cost + ' 星核');
      gh += '<button class="paint-card' + (hangarState.skin === sk.id ? ' sel' : '') + '" data-paint-id="' + sk.id + '">' +
        '<span class="paint-state' + (eq ? ' equipped' : (u ? ' owned' : '')) + '">' + badge + '</span>' +
        '<span class="paint-swatches"><i style="background:' + sk.c1 + '"></i><i style="background:' + sk.c2 + '"></i></span>' +
        '<b>' + sk.name + '</b><small>' + (u ? '已可用 · 点击预览' : 'Lv.' + sk.lv + ' 免费 / ' + sk.cost + ' 星核提前解锁') + '</small></button>';
    }
    $('hangarGrid').innerHTML = gh;
    if (window.WS_SPRITES) {
      WS_SPRITES.drawHangar($('hangarBigCanvas'), performance.now() / 1000, sel);
      lastBigHangarDraw = performance.now();
    }
  }
  function openHangar() {
    hangarState.skin = P.skin || 'sky';
    renderHangar(); show(overlays.hangar, true); AudioSys.sfx('ui');
  }
  function drawPlayerLegacy() {
    var p = G.player, y = p.y, t = performance.now() / 1000, SK = skinOf();
    var rot = clamp((p.targetY - p.y) * 0.0022, -0.3, 0.3);
    var firing = G.tracers.length > 0 && (G.tracers[G.tracers.length - 1].t < 0.07);
    ctx.save();
    ctx.translate(PLAYER_X, y);

    // 超频：琥珀扫描环 + 暖色底晕
    if (G.overdrive > 0) {
      var og = ctx.createRadialGradient(0, 0, 8, 0, 0, 72);
      og.addColorStop(0, 'rgba(255,176,59,0.20)'); og.addColorStop(1, 'rgba(255,176,59,0)');
      ctx.fillStyle = og; ctx.beginPath(); ctx.arc(0, 0, 72, 0, 6.283); ctx.fill();
      ctx.save();
      ctx.strokeStyle = 'rgba(255,176,59,0.7)'; ctx.lineWidth = 1.4;
      ctx.setLineDash([8, 7]); ctx.lineDashOffset = -t * 46;
      ctx.beginPath(); ctx.arc(0, 0, 50, 0, 6.283); ctx.stroke();
      ctx.restore();
    }

    ctx.rotate(rot);

    // 声波（锁定目标时循环发声）
    var amp = G.target ? 1 : 0.16;
    for (var k = 0; k < 3; k++) {
      var ph = (t * 1.1 + k / 3) % 1;
      ctx.strokeStyle = 'rgba(255,176,59,' + ((1 - ph) * 0.5 * amp).toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(40, 0, 8 + ph * 40, -0.55, 0.55); ctx.stroke();
    }

    // 尾焰（加力燃烧室）
    var fl = 22 + Math.sin(t * 44) * 6 + (G.overdrive > 0 ? 8 : 0);
    var fg = ctx.createLinearGradient(-30, 0, -30 - fl, 0);
    fg.addColorStop(0, 'rgba(255,248,220,0.95)');
    fg.addColorStop(0.3, 'rgba(255,176,59,0.9)');
    fg.addColorStop(1, 'rgba(255,107,94,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(-29, -5.4); ctx.lineTo(-29 - fl, 0); ctx.lineTo(-29, 5.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.moveTo(-29, -2.4); ctx.lineTo(-29 - fl * 0.42, 0); ctx.lineTo(-29, 2.4); ctx.closePath(); ctx.fill();

    // 平尾
    ctx.fillStyle = SK.wh3;
    ctx.beginPath(); ctx.moveTo(-20, -4); ctx.lineTo(-32, -13); ctx.lineTo(-37, -13); ctx.lineTo(-30, -4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-20, 4); ctx.lineTo(-32, 13); ctx.lineTo(-37, 13); ctx.lineTo(-30, 4); ctx.closePath(); ctx.fill();

    // 下机翼
    var wg1 = ctx.createLinearGradient(0, 6, 0, 27);
    wg1.addColorStop(0, SK.w1); wg1.addColorStop(0.5, SK.w2); wg1.addColorStop(1, SK.w3);
    ctx.fillStyle = wg1;
    ctx.beginPath(); ctx.moveTo(10, 6); ctx.lineTo(-13, 27); ctx.lineTo(-25, 27); ctx.lineTo(-12, 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = SK.line1; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(10, 6); ctx.lineTo(-13, 27); ctx.stroke();
    // 上机翼
    var wg2 = ctx.createLinearGradient(0, -6, 0, -27);
    wg2.addColorStop(0, SK.wh1); wg2.addColorStop(0.5, SK.wh2); wg2.addColorStop(1, SK.wh3);
    ctx.fillStyle = wg2;
    ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(-13, -27); ctx.lineTo(-25, -27); ctx.lineTo(-12, -6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = SK.line2; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(-13, -27); ctx.stroke();
    // 翼尖条纹
    ctx.strokeStyle = 'rgba(20,16,10,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-15.6, 24.4); ctx.lineTo(-23.4, 24.4); ctx.moveTo(-15.6, -24.4); ctx.lineTo(-23.4, -24.4); ctx.stroke();

    // 翼尖航行灯（左红右绿）
    var blink = (Math.sin(t * 6) > 0.55) ? 1 : 0.18;
    ctx.fillStyle = 'rgba(255,107,94,' + (0.25 * blink) + ')'; ctx.beginPath(); ctx.arc(-23, -26, 6, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(255,107,94,' + blink + ')'; ctx.beginPath(); ctx.arc(-23, -26, 2, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(134,227,154,' + (0.25 * blink) + ')'; ctx.beginPath(); ctx.arc(-23, 26, 6, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(134,227,154,' + blink + ')'; ctx.beginPath(); ctx.arc(-23, 26, 2, 0, 6.283); ctx.fill();

    // 机身
    var bg = ctx.createLinearGradient(0, -10, 0, 10);
    bg.addColorStop(0, SK.body[0]); bg.addColorStop(0.42, SK.body[1]); bg.addColorStop(0.64, SK.body[2]); bg.addColorStop(1, SK.body[3]);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(43, 0); ctx.lineTo(22, -5.6); ctx.lineTo(8, -8.4); ctx.lineTo(-22, -9.2); ctx.lineTo(-31, -4.6);
    ctx.lineTo(-31, 4.6); ctx.lineTo(-22, 9.2); ctx.lineTo(8, 8.4); ctx.lineTo(22, 5.6);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(12,17,13,0.55)'; ctx.lineWidth = 1; ctx.stroke();

    // 进气道
    ctx.fillStyle = 'rgba(12,17,13,0.7)';
    ctx.beginPath(); ctx.moveTo(2, -8); ctx.lineTo(-6, -9); ctx.lineTo(-4, -5.4); ctx.lineTo(2, -5.4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, 8); ctx.lineTo(-6, 9); ctx.lineTo(-4, 5.4); ctx.lineTo(2, 5.4); ctx.closePath(); ctx.fill();

    // 面板线
    ctx.strokeStyle = 'rgba(12,17,13,0.28)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-22, 3.4); ctx.lineTo(8, 3.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, -8.4); ctx.lineTo(-8, 8.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, -8.6); ctx.lineTo(-20, 8.6); ctx.stroke();

    // 机鼻（识别色）
    var ng = ctx.createLinearGradient(20, -6, 26, 6);
    ng.addColorStop(0, SK.nose[0]); ng.addColorStop(0.5, SK.nose[1]); ng.addColorStop(1, SK.nose[2]);
    ctx.fillStyle = ng;
    ctx.beginPath(); ctx.moveTo(43, 0); ctx.lineTo(22, -5.6); ctx.lineTo(22, 5.6); ctx.closePath(); ctx.fill();

    // 尾喷口
    ctx.fillStyle = '#20261f';
    rr(ctx, -33, -4.4, 4, 8.8, 1.4); ctx.fill();

    // 座舱
    var cg = ctx.createLinearGradient(0, -7, 0, 3);
    cg.addColorStop(0, SK.cock[0]); cg.addColorStop(0.5, SK.cock[1]); cg.addColorStop(1, SK.cock[2]);
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.ellipse(14, -1.2, 9.4, 4.2, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = 'rgba(12,17,13,0.55)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.ellipse(11.5, -2.6, 4.2, 1.3, -0.12, 0, 6.283); ctx.fill();

    // 枪口焰
    if (firing) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var mf = 0.7 + Math.random() * 0.5;
      ctx.fillStyle = 'rgba(255,214,150,0.9)';
      ctx.beginPath(); ctx.moveTo(42, -3.2 * mf); ctx.lineTo(42 + 15 * mf, 0); ctx.lineTo(42, 3.2 * mf); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(43, 0, 2.2 * mf, 0, 6.283); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPlayer() {
    if (!window.WS_SPRITES) return;
    var p = G.player, y = p.y, t = performance.now() / 1000, sk = skinOf();
    var rot = clamp((p.targetY - p.y) * 0.003, -0.27, 0.27);
    var pw = clamp(LANE_H * 1.38, 106, 140);
    ctx.save();
    ctx.translate(PLAYER_X, y);
    ctx.rotate(rot);

    // Ion wake ribbon; widens and turns gold in Overdrive.
    var wakeLen = G.overdrive > 0 ? pw * 2.2 : (G.combo >= 20 ? pw * 1.15 : pw * 0.72);
    var wrgb = sk.wake || '72,223,255';
    ctx.strokeStyle = G.overdrive > 0 ? 'rgba(255,205,95,0.38)' : rgbaCached(wrgb, 0.26); ctx.lineCap = 'round';
    for (var wi = -1; wi <= 1; wi++) {
      ctx.lineWidth = wi === 0 ? 2.2 : 1.2;
      ctx.beginPath(); ctx.moveTo(-pw * 0.38, wi * 9);
      ctx.lineTo(-pw * 0.38 - wakeLen * (wi === 0 ? 1 : 0.72), wi * 9 + Math.sin(t * 18 + wi) * 2);
      ctx.stroke();
    }

    if (G.overdrive > 0) {
      ctx.strokeStyle = 'rgba(255,204,88,0.65)'; ctx.lineWidth = 1.5; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -t * 70;
      ctx.beginPath(); ctx.arc(4, 0, pw * 0.56, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();

    var blinkAlpha = (G.invuln > 0 && G.aegisHits <= 0) ? (0.58 + 0.4 * Math.abs(Math.sin(t * 22))) : 1;
    WS_SPRITES.drawShip(ctx, 'player', PLAYER_X, y, pw, {
      skin: sk, time: t, angle: rot, alpha: blinkAlpha,
      overdrive: G.overdrive > 0, aegis: G.aegisHits > 0 ? 1 : 0, thrust: G.overdrive > 0 ? 1.45 : 1
    });

    // Lock-on telemetry arcs and muzzle flash.
    ctx.save();
    ctx.translate(PLAYER_X, y); ctx.rotate(rot);
    if (G.target && G.voiceOn && !G.meaningMode) {
      for (var k = 0; k < 2; k++) {
        var ph = (t * 1.4 + k * 0.5) % 1;
        ctx.strokeStyle = 'rgba(94,231,255,' + ((1 - ph) * 0.38).toFixed(3) + ')';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(pw * 0.36, 0, 9 + ph * 32, -0.46, 0.46); ctx.stroke();
      }
    }
    var firing = G.tracers.length > 0 && G.tracers[G.tracers.length - 1].t < 0.065;
    if (firing) {
      ctx.globalCompositeOperation = 'lighter';
      if (window.WS_SPRITES) WS_SPRITES.fillGlow(ctx, pw * 0.46, 0, 28, 28, '94,231,255', 0.85);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(pw * 0.46, 0, 2.6, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles() {
    for (var i = 0; i < G.particles.length; i++) {
      var q = G.particles[i];
      var a = Math.max(0, q.life / q.max);
      if (q.char) {
        var age = q.max - q.life;
        ctx.save();
        ctx.globalAlpha = Math.min(1, a * 1.6);
        ctx.translate(q.x, q.y);
        ctx.rotate((q.rot || 0) + (q.vr || 0) * age);
        ctx.font = '700 ' + q.size + 'px ' + FONT_WORD;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = q.color;
        ctx.fillText(q.char, 0, 0);
        ctx.restore();
        continue;
      }
      if (q.kind === 'spark') {
        ctx.globalAlpha = a;
        ctx.strokeStyle = q.color; ctx.lineWidth = q.size; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * 0.045, q.y - q.vy * 0.045); ctx.stroke();
      } else if (q.kind === 'debris') {
        var age2 = q.max - q.life;
        ctx.save();
        ctx.globalAlpha = Math.min(1, a * 1.5);
        ctx.translate(q.x, q.y);
        ctx.rotate((q.rot || 0) + (q.vr || 0) * age2);
        ctx.fillStyle = q.color;
        ctx.fillRect(-q.size, -q.size * 0.5, q.size * 2, q.size);
        ctx.restore();
      } else if (q.kind === 'smoke') {
        ctx.globalAlpha = 1;
        ctx.fillStyle = rgbaCached('92,88,76', 0.16 * a);
        ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (1 + (1 - a) * 1.7), 0, 6.283); ctx.fill();
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = q.color;
        ctx.beginPath(); ctx.arc(q.x, q.y, q.size, 0, 6.283); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawFloats() {
    for (var i = 0; i < G.floats.length; i++) {
      var f = G.floats[i];
      var a = clamp(f.life / f.max, 0, 1);
      var age = f.max - f.life;
      var pop = 1 + 0.42 * Math.max(0, 1 - age / 0.13);
      ctx.globalAlpha = a;
      ctx.font = '700 ' + f.size + 'px ' + FONT_NUM;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,12,9,0.55)';
      if (pop > 1.01) {
        ctx.save(); ctx.translate(f.x, f.y); ctx.scale(pop, pop);
        ctx.strokeText(f.text, 0, 0); ctx.fillStyle = f.color; ctx.fillText(f.text, 0, 0);
        ctx.restore();
      } else {
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  // 压制场：拼写时全场其余敌机弱减速的视觉反馈（右侧雷达绿扫描幕 + 下移刻度）
  function drawField() {
    if (G.state !== 'playing' || G.fieldSlow <= 0) return;
    var k = clamp(G.fieldSlow / CFG.fieldTime, 0, 1);
    var span = BOT - TOP;
    ctx.save();
    fillUnitGrad(W - 190, TOP, 190, span, 'fieldEdge', false, [
      [0, 'rgba(134,227,154,0)'], [1, 'rgba(134,227,154,1)']
    ], 0.07 * k);
    var gap = 30, off = (G.time * 26) % gap;
    ctx.lineWidth = 1;
    for (var y = TOP + off; y < BOT; y += gap) {
      var d = (y - TOP) / span;
      var a = (0.06 + 0.12 * k) * (0.4 + 0.6 * Math.sin(Math.PI * d));
      ctx.strokeStyle = rgbaCached('134,227,154', a);
      ctx.beginPath();
      ctx.moveTo(W - 26, y); ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBannerLegacy() {
    var b = G.banner;
    if (!b || G.state === 'menu') return;
    var tt = b.t;
    var a = tt < 0.18 ? tt / 0.18 : (tt > 1.15 ? Math.max(0, (1.75 - tt) / 0.6) : 1);
    if (a <= 0) return;
    var isBoss = b.kind === 'boss';
    var col = isBoss ? C_GOLD : C_INK;
    var accent = isBoss ? 'rgba(255,200,87,' : 'rgba(' + TH.rgb + ',';
    var cy = H * 0.43;
    var slide = (1 - Math.min(1, tt / 0.22)) * 26;
    var lw = Math.min(W * 0.62, 520) * Math.min(1, tt * 3.2 + 0.15);
    ctx.save();
    ctx.globalAlpha = a;
    // 上下标尺线 + 端点方块
    ctx.strokeStyle = accent + '0.55)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W / 2 - lw / 2, cy - 46); ctx.lineTo(W / 2 + lw / 2, cy - 46);
    ctx.moveTo(W / 2 - lw / 2, cy + 58); ctx.lineTo(W / 2 + lw / 2, cy + 58);
    ctx.stroke();
    ctx.fillStyle = accent + '0.9)';
    ctx.fillRect(W / 2 - lw / 2 - 3, cy - 49, 6, 6); ctx.fillRect(W / 2 + lw / 2 - 3, cy - 49, 6, 6);
    ctx.fillRect(W / 2 - lw / 2 - 3, cy + 55, 6, 6); ctx.fillRect(W / 2 + lw / 2 - 3, cy + 55, 6, 6);
    // 主标题（硬投影 + 滑入）
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = '800 46px ' + FONT_UI;
    ctx.fillStyle = 'rgba(8,12,9,0.55)';
    ctx.fillText(b.text, W / 2 + 3 - slide * 0.3, cy + 3);
    ctx.fillStyle = col;
    ctx.fillText(b.text, W / 2 - slide * 0.3, cy);
    // 副标题
    ctx.font = '600 13px ' + FONT_UI;
    ctx.fillStyle = isBoss ? 'rgba(255,226,168,0.92)' : 'rgba(236,231,214,0.72)';
    ctx.fillText(b.sub, W / 2 + slide * 0.3, cy + 32);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  function drawBanner() {
    var b = G.banner;
    if (!b || G.state === 'menu') return;
    var tt = b.t;
    var a = tt < 0.16 ? tt / 0.16 : (tt > 1.12 ? Math.max(0, (1.62 - tt) / 0.5) : 1);
    if (a <= 0) return;
    var isBoss = b.kind === 'boss', accent = isBoss ? [255, 194, 82] : [80, 224, 255];
    var cy = isBoss ? BOT - 28 : TOP + 27;
    var bw = Math.min(540, W * 0.78), bh = 48, bx = W / 2 - bw / 2, by = cy - bh / 2;
    var slide = (1 - Math.min(1, tt / 0.2)) * 24;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(-slide * 0.5, 0);
    cutPanel(ctx, bx, by, bw, bh, 10);
    ctx.fillStyle = 'rgba(10,28,50,0.92)'; ctx.fill();
    ctx.strokeStyle = rgba(accent, 0.48); ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = rgba(accent, 0.95);
    ctx.fillRect(bx + 18, by, 56, 2); ctx.fillRect(bx + bw - 74, by + bh - 2, 56, 2);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = '800 23px ' + FONT_UI; ctx.fillStyle = isBoss ? '#ffd77e' : '#effaff';
    ctx.fillText(b.text, W / 2, cy + 2);
    ctx.font = '500 11px ' + FONT_UI; ctx.fillStyle = isBoss ? 'rgba(255,226,170,0.88)' : 'rgba(173,214,242,0.9)';
    ctx.fillText(b.sub, W / 2, cy + 20);
    ctx.restore(); ctx.textAlign = 'left';
  }

  function drawHintLegacy() {
    var p = G.player;
    if (G.noTargetT > 0) {
      ctx.globalAlpha = clamp(G.noTargetT / 0.6, 0, 1) * 0.9;
      ctx.font = '600 12px ' + FONT_UI; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = C_AMBER;
      ctx.fillText('本航道暂无目标', PLAYER_X + 50, p.y + 48);
      ctx.globalAlpha = 1;
    }
    if (G.stage === 1 && G.time < 20.5) {
      var tips = [
        [0, 4.8, '↑ ↓ 或点击航道，选择要攻击的敌机'],
        [4.8, 9.8, '跟着发音键入字母，拼对即开火'],
        [9.8, 15, '拼对越多敌机越慢；拼完整词直接击毁'],
        [15, 20.5, '拼对字母会压制全场：其余敌机也会短暂减速']
      ];
      for (var ti = 0; ti < tips.length; ti++) {
        var tp = tips[ti];
        if (G.time >= tp[0] && G.time < tp[1]) {
          var ta = Math.min(1, (G.time - tp[0]) / 0.35) * Math.min(1, (tp[1] - G.time) / 0.5);
          ctx.globalAlpha = 0.95 * ta;
          ctx.font = '600 13px ' + FONT_UI; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          ctx.fillStyle = C_AMBER;
          ctx.fillText('▸ ' + tp[2], 40, TOP + 22);
          ctx.globalAlpha = 1;
        }
      }
    }
    ctx.font = '500 11px ' + FONT_UI; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(236,231,214,0.46)';
    ctx.fillText('↑↓ / 1–5 切换航道 · 键入字母拼写 · Space 重听 · Esc 暂停', W / 2, H - 14);
    ctx.textAlign = 'left';
  }

  function drawHint() {
    var p = G.player;
    if (G.noTargetT > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(G.noTargetT / 0.6, 0, 1);
      rr(ctx, PLAYER_X + 50, p.y + 32, 104, 22, 7);
      ctx.fillStyle = 'rgba(12,28,48,0.9)'; ctx.fill();
      ctx.font = '600 11px ' + FONT_UI; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffd37d'; ctx.fillText('本航道暂无目标', PLAYER_X + 102, p.y + 43);
      ctx.restore();
    }
    if (G.stage === 1 && G.time < 18 && !G.endless && !G.loop) {
      var msg = G.destroyed === 0 ? '键入单词字母开火 · ↑↓ 或点航道换目标' : (G.skillCharge >= 99.9 ? '护盾已就绪！按 Shift 拦截漏线并减速敌机' : '拼对字母积蓄护盾 · 保持连击触发超频');
      ctx.save();
      ctx.font = '600 11.5px ' + FONT_UI;
      var mw = measureCached(msg, '600 11.5px ' + FONT_UI) + 26, mx = 48, my = Math.min(BOT - 32, TOP + 62);
      rr(ctx, mx, my, mw, 26, 8);
      ctx.fillStyle = 'rgba(8, 24, 44, 0.88)'; ctx.fill();
      ctx.strokeStyle = 'rgba(94,231,255,0.3)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#5ee7ff'; ctx.beginPath(); ctx.arc(mx + 11, my + 13, 3, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#d8f3ff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(msg, mx + 20, my + 13.5);
      ctx.restore();
    }
    ctx.font = '500 11px ' + FONT_UI; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(157, 190, 222, 0.62)';
    ctx.fillText(isTouch ? '点航道切换目标 · 使用下方战术键盘拼写 · 护盾满能量后点击护盾' : '↑↓ / 1–5 换航道 · 字母开火 · Space 重听 · Shift / Tab 护盾 · Esc 暂停', W / 2, H - 13);
    ctx.textAlign = 'left';
  }

  function drawAmbientMenu() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(72,223,255,0.06)'; ctx.lineWidth = 1.2; ctx.beginPath();
    for (var i = 0; i < 12; i++) {
      var x = W - ((G.time * (36 + i * 5) + i * 193) % (W + 240)), y = ((i * 83.7) % H);
      ctx.moveTo(x, y); ctx.lineTo(x + 70, y - 2);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 受击 / 失误：红色边缘暗角（替代全屏平铺红闪）
  function edgeVignette(col, a) {
    if (a <= 0.002) return;
    var key = col + '|' + Math.round(W) + '|' + Math.round(H) + '|' + PIX.toFixed(2), c = vigCanvases[key];
    if (!c) {
      vigCanvases = {}; // 视口变化时只保留当前尺寸暗角，避免旧位图累积
      c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * PIX)); c.height = Math.max(1, Math.round(H * PIX));
      var g = c.getContext('2d'); g.setTransform(PIX, 0, 0, PIX, 0, 0);
      var gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.72);
      gr.addColorStop(0, 'rgba(' + col + ',0)'); gr.addColorStop(1, 'rgba(' + col + ',1)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      vigCanvases[key] = c;
    }
    ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.drawImage(c, 0, 0, W, H); ctx.restore();
  }

  function draw() {
    ctx.setTransform(PIX, 0, 0, PIX, 0, 0);
    drawBg();
    drawStars();
    if (G.state === 'menu') { drawAmbientMenu(); return; }
    ctx.save();
    if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    drawLanes();
    drawTargetingLink();
    drawEdgeDanger();
    drawEnemies();
    drawTracers();
    drawImpacts();
    drawPlayer();
    drawParticles();
    drawFloats();
    ctx.restore();
    drawField();
    if (G.damageFlash > 0) edgeVignette('255,107,94', 0.42 * G.damageFlash);
    if (G.whiteFlash > 0) {
      ctx.fillStyle = 'rgba(255,244,220,' + (0.10 * G.whiteFlash).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    if (G.wrongFlash > 0) edgeVignette('255,107,94', 0.16 * (G.wrongFlash / 0.25));
    drawBanner();
    if (G.state === 'playing') drawHint();
  }

  /* =====================================================================
     HUD 与流程
     ===================================================================== */
  var elHud = $('hud'), elScore = $('score'), elComboWrap = $('comboWrap'), elComboText = $('comboText');
  var elMult = $('multText'), elComboFill = $('comboFill'), elGoalBox = $('goalBox'), elHudStage = $('hudStage');
  var elGoalText = $('goalText'), elGoalFill = $('goalFill'), elLives = $('lives');
  var elOd = $('odBadge'), elOdFill = $('odFill');
  var elFieldChip = $('fieldChip');
  var kbd = $('kbd');
  var isTouch = false;
  try { isTouch = window.matchMedia('(pointer: coarse)').matches; } catch (e) {}
  var touchPadOn = isTouch && window.innerHeight >= 540;

  var dispScore = 0, lastCombo = -1, lastMult = -1, lastLives = -1, lastKills = -1, lastStage = -1, lastBoss = null, lastGoal = -1, lastDestroyed = -1, lastWave = -1;
  var elSlots = $('wordSlots'), elMeaning = $('hudMeaning'), elMeaningText = $('hudMeaningText'), slotErr = false;

  // 底部输入槽：显示当前锁定单词的字母进度（已拼 / 待拼 / 未拼）+ 中文释义条
  function updateSlots() {
    if (!elSlots) return;
    var e = G.target;
    if (!e || G.state !== 'playing') {
      elSlots.classList.add('hidden');
      if (elMeaning) elMeaning.classList.add('hidden');
      slotErr = false;
      return;
    }
    var html = '', w = e.word;
    for (var i = 0; i < w.length; i++) {
      var cls = 'ws', ch = w.charAt(i);
      if (i < e.typed) cls += ' done';
      else if (i === e.typed) cls += (e.errT > 0 ? ' next err' : ' next');
      if (G.listenMode && i >= e.typed) ch = '·';
      html += '<span class="' + cls + '">' + ch + '</span>';
    }
    elSlots.innerHTML = html;
    elSlots.classList.remove('hidden');
    elSlots.classList.toggle('boss', !!e.boss);
    elSlots.classList.toggle('long', w.length >= 10);
    elSlots.classList.toggle('xlong', w.length >= 12);
    if (elMeaning && elMeaningText) {
      if (e.meaning && P.settings.mode !== 'listen') { elMeaningText.textContent = e.meaning; elMeaning.classList.remove('hidden'); }
      else elMeaning.classList.add('hidden');
    }
    slotErr = e.errT > 0;
  }

  function updateHUD(comboChanged) {
    var m = mult();
    if (G.combo !== lastCombo || m !== lastMult) {
      elComboText.textContent = G.combo > 0 ? '连击 ' + G.combo : '连击 —';
      elComboWrap.classList.toggle('idle', G.combo <= 0);
      elMult.textContent = '×' + m;
      elMult.classList.toggle('hot', m > 1);
      elComboFill.style.width = (G.combo % 10) * 10 + '%';
      if (comboChanged && G.combo > lastCombo && G.combo >= 2) {
        elComboWrap.classList.remove('pop');
        void elComboWrap.offsetWidth;
        elComboWrap.classList.add('pop');
      }
      lastCombo = G.combo; lastMult = m;
    }
    if (G.stage !== lastStage || G.loop || G.god || G.endless) {
      elHudStage.textContent = G.god ? 'GOD MODE' : (G.weekly ? 'WEEKLY · ' + weekKey() : (G.endless ? 'ENDLESS · W' + G.endlessWave : (G.loop ? 'STAGE ' + G.stage + ' · R' + G.round : 'STAGE ' + G.stage)));
      lastStage = G.stage;
    }
    var bossOn = G.bossPhase !== 'none';
    if (bossOn !== lastBoss || G.kills !== lastKills || G.goal !== lastGoal || G.destroyed !== lastDestroyed || G.endlessWave !== lastWave) {
      elGoalBox.classList.toggle('boss', bossOn);
      if (G.god) {
        elGoalText.textContent = '沙盒 · ' + G.destroyed + ' 词';
        elGoalFill.style.width = '100%';
      } else if (G.endless) {
        elGoalText.textContent = 'W' + G.endlessWave + ' · ' + G.destroyed + ' 词';
        elGoalFill.style.width = (G.destroyed % 15) / 15 * 100 + '%';
      } else if (bossOn) {
        elGoalText.textContent = G.bossPhase === 'pending' ? '旗舰来袭…' : (G.bossPhase === 'active' ? '击毁旗舰' : '旗舰击毁');
        elGoalFill.style.width = '100%';
      } else {
        elGoalText.textContent = G.kills + ' / ' + G.goal;
        elGoalFill.style.width = Math.min(100, G.kills / G.goal * 100) + '%';
      }
      lastBoss = bossOn; lastKills = G.kills; lastGoal = G.goal; lastDestroyed = G.destroyed; lastWave = G.endlessWave;
    }
    if (G.lives !== lastLives) {
      var h = '', i;
      for (i = 0; i < CFG.lives; i++) h += '<span class="' + (i < G.lives ? 'heart' : 'heart off') + '">♥</span>';
      elLives.innerHTML = h;
      lastLives = G.lives;
    }
    updateSlots();
  }

  var lastBossPipSig = '', lastSkillPctW = -1, lastSkillModeW = '', lastBossFillW = -1, lastBossWordW = '';
  var elSkillBtnW = null, elSkillDialW = null, elSkillPctW = null, elSkillLabelW = null, elBossHudW = null, elBossWordW = null, elBossFillW = null, elBossPipsW = null;
  function syncCombatWidgets() {
    if (!elSkillBtnW) {
      elSkillBtnW = $('skillBtn'); elSkillDialW = $('skillDial'); elSkillPctW = $('skillPct'); elSkillLabelW = $('skillLabel');
      elBossHudW = $('bossHud'); elBossWordW = $('bossWordLabel'); elBossFillW = $('bossHudFill'); elBossPipsW = $('bossShieldPips');
    }
    var skillBtn = elSkillBtnW, dial = elSkillDialW;
    if (!skillBtn || !dial) return;
    var ch = clamp(G.skillCharge || 0, 0, 100), pct = Math.floor(ch);
    if (pct !== lastSkillPctW) {
      lastSkillPctW = pct;
      dial.style.setProperty('--p', (pct * 3.6) + 'deg');
      elSkillPctW.textContent = pct + '%';
    }
    var ready = ch >= 99.9, shieldOn = (G.aegisHits || 0) > 0 && (G.aegisTime || 0) > 0;
    var modeKey = (ready ? 'r' : '') + (shieldOn ? 'a' : '');
    if (modeKey !== lastSkillModeW) {
      lastSkillModeW = modeKey;
      skillBtn.classList.toggle('ready', ready);
      skillBtn.classList.toggle('active-shield', shieldOn);
      elSkillLabelW.textContent = shieldOn ? '护盾守护中' : (ready ? '护盾就绪' : '护盾充能');
    }

    var boss = null, bh = $('bossHud');
    for (var i = 0; i < G.enemies.length; i++) if (G.enemies[i].boss) { boss = G.enemies[i]; break; }
    if (G.state === 'playing' && boss && bh) {
      if (bh.classList.contains('hidden')) bh.classList.remove('hidden');
      if (boss.word !== lastBossWordW) { lastBossWordW = boss.word; elBossWordW.textContent = boss.word; }
      var bpct = Math.round(clamp(boss.typed / Math.max(1, boss.word.length) * 100, 0, 100));
      if (bpct !== lastBossFillW) { lastBossFillW = bpct; elBossFillW.style.width = bpct + '%'; }
      var maxS = Math.max(boss.shield || 0, G.mechs.enhanced ? 3 : CFG.bossShield), sig = (boss.shield || 0) + '/' + maxS;
      if (sig !== lastBossPipSig) {
        var ph = '';
        for (var s = 0; s < maxS; s++) ph += '<i class="' + (s < (boss.shield || 0) ? 'on' : '') + '"></i>';
        elBossPipsW.innerHTML = ph; lastBossPipSig = sig;
      }
    } else if (bh && !bh.classList.contains('hidden')) { bh.classList.add('hidden'); lastBossWordW = ''; }
  }

  function focusKbd() {
    if (!isTouch || touchPadOn) {
      try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
      return;
    }
    try { kbd.focus({ preventScroll: true }); } catch (e) { try { kbd.focus(); } catch (e2) {} }
  }

  function setTouchPad(on, userInitiated) {
    touchPadOn = !!on;
    if (touchPadOn && document.activeElement && document.activeElement.blur) document.activeElement.blur();
    syncTouchPadVisibility();
    if (userInitiated) {
      AudioSys.sfx('ui');
      if (!touchPadOn && isTouch) setTimeout(function () { if (G.state === 'playing' && !touchPadOn) { try { kbd.focus(); } catch (e) {} } }, 40);
      else if (G.state === 'playing') focusKbd();
    }
  }

  function syncTouchPadVisibility() {
    var tp = $('touchPad');
    if (!tp || !elSlots || !elMeaning) return;
    var on = !!(touchPadOn && G.state === 'playing');
    var wasOn = tp.getAttribute('data-active') === '1';
    tp.classList.toggle('hidden', !on);
    tp.setAttribute('data-active', on ? '1' : '0');
    document.body.classList.toggle('pad-open', on);
    positionCombatDock();
    if (wasOn !== on && G.state !== 'menu') layout();
  }

  function positionCombatDock() {
    var tp = $('touchPad');
    if (!tp || !elSlots || !elMeaning) return;
    var on = !tp.classList.contains('hidden'), compact = compactField;
    var cw = $('stage').clientWidth || window.innerWidth;
    if (on) {
      var ph = tp.offsetHeight || 140, base = ph + 7;
      elSlots.style.setProperty('bottom', base + 'px', 'important');
      var sh = Math.max(elSlots.offsetHeight || 0, compact ? 32 : (cw <= 640 ? 42 : 51));
      elMeaning.style.setProperty('bottom', (ph + 7 + sh + 6) + 'px', 'important');
    } else if (compact) {
      elSlots.style.setProperty('bottom', '28px', 'important');
      var sh2 = Math.max(elSlots.offsetHeight || 0, 32);
      elMeaning.style.setProperty('bottom', (28 + sh2 + 5) + 'px', 'important');
    } else {
      elSlots.style.removeProperty('bottom');
      elMeaning.style.removeProperty('bottom');
    }
  }

  function initTouchPad() {
    var tp = $('touchPad');
    if (!tp) return;
    var rows = tp.querySelectorAll('.tp-row');
    for (var r = 0; r < rows.length; r++) {
      var ks = rows[r].getAttribute('data-keys') || '', html = '';
      for (var i = 0; i < ks.length; i++) html += '<button type="button" class="tp-key" data-tp-key="' + ks.charAt(i) + '">' + ks.charAt(i).toUpperCase() + '</button>';
      if (r === rows.length - 1) {
        html += '<button type="button" class="tp-key tp-special" data-tp-action="backspace">⌫</button>';
        html += '<button type="button" class="tp-key tp-special" data-tp-action="clear">重置</button>';
      }
      rows[r].innerHTML = html;
    }
    tp.addEventListener('pointerdown', function (ev) {
      var b = ev.target.closest ? ev.target.closest('button') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      b.classList.add('hit');
      setTimeout(function () { b.classList.remove('hit'); }, 110);
      var key = b.getAttribute('data-tp-key'), act = b.getAttribute('data-tp-action');
      if (key) { typeChar(key); return; }
      if (act === 'backspace' || act === 'clear') {
        if (G.state === 'playing' && G.target) { G.target.typed = 0; G.target.popIdx = -1; updateSlots(); }
        AudioSys.sfx('ui');
      } else if (act === 'skill') activateSkill();
      else if (act === 'speak') { if (G.target && G.voiceOn) restartSpeech(); }
      else if (act === 'system') setTouchPad(false, true);
    });
    $('touchPadToggle').addEventListener('click', function (ev) { ev.stopPropagation(); setTouchPad(!touchPadOn, true); });
    window.addEventListener('resize', function () { if (G.state === 'playing') syncTouchPadVisibility(); });
    syncTouchPadVisibility();
  }

  function startStage(stage) {
    var pool = buildPool(), mode = P.settings.playMode;
    G.meaningMode = P.settings.mode === 'meaning';
    G.listenMode = G.meaningMode || (P.settings.mode === 'listen' && SPEECH_OK);
    if ((!campaignStageWordCount(campaignBook(), stage) && !pool.length) ||
        ((mode === 'god' || mode === 'endless') && !pool.length)) {
      toast('请先在「词库与导入」中启用至少一个词库'); return;
    }
    AudioSys.sfx('ui');
    if (mode !== 'god') touchStreak();
    ensureDaily();
    G.reduceMotion = !!P.settings.reduceMotion;
    clearSpeechWarn(); zhSpeechWarned = false; lastSpeechStart = performance.now(); lastSpeechKick = 0;
    resetGame(stage, pool);
    G.god = mode === 'god'; G.endless = mode === 'endless'; G.weekly = mode === 'weekly';
    G.godInv = true; G.godFreeze = false; G.godSpeed = 1; G.endlessWave = 1;
    if (mode === 'loop') setupLoop();
    if (mode === 'god') setupGod();
    if (mode === 'endless') setupEndless();
    if (mode === 'weekly') setupWeekly();
    seedOpeningWave();
    show(overlays.home, false); show(overlays.lib, false); show(overlays.ach, false); show(overlays.how, false);
    show(overlays.pause, false); show(overlays.clear, false); show(overlays.over, false);
    show(overlays.round, false); show(overlays.word, false); show(overlays.words, false); show(overlays.set, false);
    show(overlays.map, false); show(overlays.cal, false); show(overlays.lv, false); stopPreviewRead(); show(overlays.preview, false);
    show(overlays.config, false); show(overlays.daily, false); show(overlays.about, false);
    show(overlays.hangar, false);
    show($('godPanel'), G.god);
    show(elHud, true);
    G.state = 'playing';
    dispScore = 0; elScore.textContent = '0';
    lastCombo = -1; lastMult = -1; lastLives = -1; lastKills = -1; lastStage = -1; lastBoss = null; lastGoal = -1; lastDestroyed = -1; lastWave = -1;
    AudioSys.init();
    AudioSys.musicTempo(104 + Math.round(Math.min(40, 26 * Math.log(1 + (G.stage - 1) / 4))));
    if (G.musicOn) AudioSys.musicStart();
    focusKbd();
    syncTouchPadVisibility();
    updateHUD(true);
  }

  function togglePause() {
    if (G.state === 'playing') {
      if (G.pendingClear > 0) return;
      G.state = 'paused';
      G.staticDirty = true;
      syncTouchPadVisibility();
      stopSpeech(); AudioSys.musicStop();
      var pi = $('pauseInfo');
      if (pi) {
        pi.innerHTML = '<div class="pi"><span class="k">关卡</span><span class="v">' + G.stage + '</span></div>' +
          '<div class="pi"><span class="k">得分</span><span class="v">' + fmtNum(G.score) + '</span></div>' +
          '<div class="pi"><span class="k">进度</span><span class="v">' + Math.min(G.kills, G.goal) + '/' + G.goal + '</span></div>' +
          '<div class="pi"><span class="k">生命</span><span class="v">' + G.lives + '</span></div>';
      }
      show(overlays.pause, true);
    } else if (G.state === 'paused') {
      show(overlays.pause, false);
      G.state = 'playing';
      syncTouchPadVisibility();
      AudioSys.init();
      if (G.musicOn) AudioSys.musicStart();
      focusKbd();
      restartSpeech();
    }
  }

  // 结算复盘：列出本关未掌握（待巩固）的词；title 可自定义（如「本轮新掌握」）
  function renderReview(elId, words, touchedN, title) {
    var el = $(elId);
    if (!el) return;
    if (!words.length) {
      if (touchedN > 0) {
        el.innerHTML = '<div class="rv-head"><span class="eyebrow">本关复盘</span><span class="rv-n ok">全部通过</span></div>' +
          '<div class="rv-list"><span class="rv-chip">本关词都拼对了，再对 1 次即掌握</span></div>';
        el.classList.remove('hidden');
      } else { el.classList.add('hidden'); el.innerHTML = ''; }
      return;
    }
    var html = title
      ? '<div class="rv-head"><span class="eyebrow">' + title + '</span><span class="rv-n ok">' + words.length + ' 词</span></div><div class="rv-list">'
      : '<div class="rv-head"><span class="eyebrow">待巩固</span><span class="rv-n">' + words.length + ' 词 · 漏过的排在前面</span></div><div class="rv-list">';
    for (var i = 0; i < words.length && i < 8; i++) {
      html += '<span class="rv-chip" data-w="' + esc(words[i][0]) + '" data-m="' + esc(words[i][1] || '') + '"><b>' + esc(words[i][0]) + '</b>' + (words[i][1] ? ' ' + esc(words[i][1]) : '') + '</span>';
    }
    if (words.length > 8) html += '<span class="rv-more">+' + (words.length - 8) + '</span>';
    html += '</div>';
    el.innerHTML = html;
    el.classList.remove('hidden');
  }

  // 本关待巩固：漏过线的，或本关只拼对 1 次且尚未掌握的（旗舰词只在其漏线时计入）
  function pendingWords() {
    var out = [], w;
    for (w in G.stageTouched) {
      if (!G.stageTouched.hasOwnProperty(w)) continue;
      var st = P.words[w], s = st ? (st.s || 0) : 0;
      var missed = (G.stageMiss[w] || 0) > 0;
      if (G.stageBoss[w] && !missed) continue;
      if (!isMastered(st) && (missed || s < 2)) out.push([w, G.stageTouched[w] || '', missed ? 0 : 1, s]);
    }
    out.sort(function (a, b) { return (a[2] - b[2]) || (a[3] - b[3]); });
    return out;
  }

  function stageClear() {
    stopSpeech(); AudioSys.musicStop();
    var total = G.lettersCorrect + G.lettersWrong;
    var acc = total ? Math.round(G.lettersCorrect / total * 100) : 0;
    var o2 = acc >= 85, o3 = G.lives === CFG.lives;
    var isLoop = !!G.loop, masteredN = isLoop ? loopMasteredCount() : 0, allMastered = isLoop && masteredN >= G.goal;
    var stars = isLoop && !allMastered ? 0 : (1 + (o2 ? 1 : 0) + (o3 ? 1 : 0));
    var loopRatio = isLoop && G.goal ? masteredN / G.goal : 0;
    var lvBefore = P.level, xpBefore = P.xp, bestBefore = P.bestScore, oldStars = P.stageStars[G.stage] || 0;
    var today = dateStr(), todayCheck = P.checkins[today] || (P.checkins[today] = { kills: 0, clears: 0, full: false });
    var firstWinBonus = !todayCheck.win && !G.god && (!isLoop || allMastered);
    if (firstWinBonus) todayCheck.win = true;
    var xpGain = isLoop && !allMastered
      ? Math.round(G.score * 0.1) + Math.round(masteredN * 8)
      : Math.round(G.score * 0.1) + 20 + G.stage * 10 + stars * 15 + (G.mechs.enhanced ? 30 : 0) + (firstWinBonus ? 80 : 0);
    if (allMastered) { xpGain += 40; P.loopClears++; }
    if (G.weekly) {
      xpGain += 60;
      var wk = weekKey(), rec = P.weekly[wk] || { bestScore: 0, bestTime: 0, bestCombo: 0, cleared: false };
      rec.bestScore = Math.max(rec.bestScore, G.score);
      rec.bestTime = Math.max(rec.bestTime, Math.round(G.time));
      rec.bestCombo = Math.max(rec.bestCombo, G.maxCombo);
      rec.cleared = true;
      P.weekly[wk] = rec;
      P.weeklyClears++;
      toast('周挑战完成 · 本周最佳 ' + rec.bestScore + ' 分');
    }
    if (G.listenMode) xpGain = Math.round(xpGain * 1.2);
    addXP(xpGain);

    var newStarGain = 0;
    if (!G.weekly && (!isLoop || allMastered)) {
      var cp = campaignState();
      if (G.stage > cp.stage) cp.stage = G.stage;
      if (stars > (cp.stars[G.stage] || 0)) cp.stars[G.stage] = stars;
      newStarGain = Math.max(0, stars - oldStars);
      P.cleared = cp.stage;
      P.stageStars = cp.stars;
      P.selStage = Math.min(campaignTotalStages(), G.stage + 1);
    }
    var settlementCores = isLoop && !allMastered ? masteredN * 2 : (15 + stars * 5 + newStarGain * 10 + (firstWinBonus ? 40 : 0));
    addCores(settlementCores);
    P.totalScore += G.score;
    P.plays++;
    if (G.score > P.bestScore) P.bestScore = G.score;
    if (G.maxCombo > P.bestCombo) P.bestCombo = G.maxCombo;
    if (G.destroyed >= 8 && acc > P.bestAcc) P.bestAcc = acc;
    if (G.listenMode) P.listenClears++;
    if (!G.weekly && (!isLoop || allMastered)) { if (stars === 3) P.threeStars++; }
    ensureDaily();
    if (!isLoop || allMastered) { P.daily.clears++; recordCheckin('clears', P.daily.clears); }
    dailyCheck();
    checkAch();
    var newSkins = [], allSk = allSkins();
    for (var si = 0; si < allSk.length; si++) {
      var sk = allSk[si];
      if (sk.lv > lvBefore && sk.lv <= P.level) { P.skins[sk.id] = true; newSkins.push(sk.name); }
    }
    persist();
    G.shareText = G.weekly
      ? '【拼词战机】' + weekKey() + ' 周挑战 · 得分 ' + G.score + ' · 用时 ' + Math.round(G.time) + 's · 正确率 ' + acc + '% · Lv.' + P.level + ' ' + rankName(P.level)
      : isLoop
      ? '【拼词战机】第 ' + G.stage + ' 关 循环精学 · 掌握 ' + masteredN + '/' + G.goal + ' 词 · 得分 ' + G.score + ' · 正确率 ' + acc + '% · Lv.' + P.level + ' ' + rankName(P.level)
      : '【拼词战机】第 ' + G.stage + ' 关通关 ' + '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars) +
        ' · 得分 ' + G.score + ' · 正确率 ' + acc + '% · 最高连击 ' + G.maxCombo + ' · Lv.' + P.level + ' ' + rankName(P.level);
    var leveled = P.level > lvBefore;
    G.nextClearStage = G.stage < campaignTotalStages() ? G.stage + 1 : 0;
    if (G.weekly) G.nextClearStage = G.stage;
    if (isLoop) G.nextClearStage = allMastered && G.stage < campaignTotalStages() ? G.stage + 1 : (allMastered ? 0 : G.stage);

    G.state = 'clear'; G.postFxTime = 1.2; G.staticDirty = true;
    $('clrStage').textContent = G.stage;
    $('clrSuffix').textContent = G.weekly ? '周挑战完成' : (isLoop ? (allMastered ? '全词掌握' : '阶段结算') : (stars === 3 ? '完美通关' : '完成'));
    $('clrScore').textContent = fmtNum(G.score);
    $('clrBestNote').textContent = G.score > bestBefore && bestBefore > 0 ? '★ 刷新个人最高分' : (G.score > bestBefore ? '★ 首次纪录已建立' : '距个人最佳还差 ' + fmtNum(Math.max(0, bestBefore - G.score)) + ' 分');
    $('clrKills').textContent = G.destroyed;
    $('clrCombo').textContent = G.maxCombo;
    $('clrAcc').textContent = acc + '%';
    $('clrLives').textContent = G.lives;
    $('clrTime').textContent = Math.round(G.time) + 's';
    $('clrCores').textContent = '+' + G.coresEarned;
    var grade = isLoop && !allMastered ? (loopRatio >= 0.5 ? 'B' : 'C') : (stars === 3 && acc >= 95 ? 'S' : (stars === 3 || (stars === 2 && acc >= 90) ? 'A' : (stars >= 2 ? 'B' : 'C')));
    $('clrGrade').querySelector('b').textContent = grade;
    $('clrObjs').innerHTML = isLoop
      ? objRow(allMastered, '掌握全部 ' + G.goal + ' 个单词', masteredN + ' / ' + G.goal) +
        objRow(o2, '拼写正确率达到 85%', acc + '%') +
        objRow(o3, '全程不掉装甲', G.lives + ' / ' + CFG.lives)
      : objRow(true, '击毁 ' + G.goal + ' 个单词并击落旗舰', '完成') +
        objRow(o2, '拼写正确率达到 85%', acc + '%') +
        objRow(o3, '全程不掉装甲', G.lives + ' / ' + CFG.lives);
    var lootHtml = '<span class="loot-chip gold">◆ 本局星核 +' + G.coresEarned + '</span>';
    if (G.roundMastered.length) lootHtml += '<span class="loot-chip green">新掌握 ' + G.roundMastered.length + ' 词</span>';
    if (firstWinBonus) lootHtml += '<span class="loot-chip gold">今日首胜已领取</span>';
    if (newStarGain) lootHtml += '<span class="loot-chip gold">新星 +' + newStarGain + '</span>';
    for (i = 0; i < newSkins.length; i++) lootHtml += '<span class="loot-chip green">解锁涂装 · ' + esc(newSkins[i]) + '</span>';
    for (i = 0; i < G.achUnlockedRun.length; i++) lootHtml += '<span class="loot-chip">成就 · ' + esc(G.achUnlockedRun[i].name) + '</span>';
    $('clrLoot').innerHTML = lootHtml;
    if (isLoop) {
      var pend = [], lw, ls;
      for (var li = 0; li < G.stageList.length; li++) {
        lw = G.stageList[li][0]; ls = P.words[lw];
        if (!isMastered(ls)) pend.push([lw, G.stageList[li][1] || '', 0, ls ? (ls.s || 0) : 0]);
      }
      renderReview('clrReview', pend, 0);
    } else {
      renderReview('clrReview', pendingWords(), Object.keys(G.stageTouched).length);
    }

    var starEls = $('clrStars').querySelectorAll('.star');
    for (var i = 0; i < starEls.length; i++) {
      var earned = i < stars;
      starEls[i].setAttribute('class', 'star' + (earned ? ' on show' : ' miss'));
      starEls[i].style.animationDelay = earned ? (0.28 + i * 0.22) + 's' : '';
    }
    for (i = 0; i < stars; i++) {
      (function (k) { setTimeout(function () { if (G.state === 'clear') AudioSys.sfx('star'); }, 300 + k * 220); })(i);
    }
    $('clrXp').textContent = '+' + xpGain + ' EXP';
    $('clrLv').textContent = 'Lv.' + P.level + ' · ' + rankName(P.level);
    $('clrXpText').textContent = P.xp + ' / ' + xpNeed(P.level);
    animateXpBar('clrXpFill', xpBefore, lvBefore, P.xp, P.level);
    var up = $('clrUp');
    if (leveled) {
      up.classList.add('show');
      up.textContent = '等级提升！Lv.' + lvBefore + ' → Lv.' + P.level + ' · ' + rankName(P.level);
      setTimeout(function () { if (G.state === 'clear') AudioSys.sfx('levelup'); }, 520);
    } else up.classList.remove('show');
    $('nextStageBtn').textContent = G.weekly ? '再冲一次本周最佳' : (G.nextClearStage === 0 ? '返回基地 · 本关已完成' : (isLoop && !allMastered ? '继续下一轮精学' : (isLoop ? '进入下一关精学' : '乘胜追击 · 第 ' + G.nextClearStage + ' 关')));
    $('clrNextHook').innerHTML = nextHookHtml(G.weekly ? 'weekly' : (isLoop ? 'loop' : 'stage'), G.stage, G.nextClearStage);
    clearToasts();
    show(elHud, false);
    show($('bossHud'), false);
    syncTouchPadVisibility();
    show(overlays.clear, true);
  }

  function animateXpBar(id, fromXp, fromLv, toXp, toLv) {
    var el = $(id);
    if (!el) return;
    var finalPct = clamp(toXp / xpNeed(toLv) * 100, 0, 100);
    el.style.width = '0%';
    if (toLv > fromLv) {
      setTimeout(function () { el.style.width = '100%'; }, 120);
      setTimeout(function () { el.style.width = finalPct + '%'; }, 820);
    } else {
      el.style.width = clamp(fromXp / xpNeed(fromLv) * 100, 0, 100) + '%';
      setTimeout(function () { el.style.width = finalPct + '%'; }, 120);
    }
  }

  function nextHookHtml(kind, stage, nextStage) {
    if (kind === 'weekly') return '本周词表固定不变，记住生词位置再冲一次更高分。';
    if (kind === 'loop' && nextStage === stage) return '还有生词未达成 <b>3 次连续拼对</b>，下一轮只练薄弱词。';
    if (nextStage > stage) {
      if (chapterOf(nextStage) !== chapterOf(stage)) return '下一站跃迁新空域 <b>' + chapterInfo(chapterOf(nextStage)).title + '</b>，视觉与音乐主题同步切换。';
      if (nextStage === 3) return '下一关新机制预告：<b>双机编队</b>，同航道可能连续出现两架敌机。';
      if (nextStage === 7) return '下一关新机制预告：<b>旗舰护航</b>，旗舰战期间普通敌机更密集。';
      if (nextStage === 9) return '下一关新机制预告：<b>干扰机</b>，在场时会周期性清空已拼字母。';
      if (nextStage === 11) return '下一关新机制预告：<b>静默航道</b>，部分航道会短暂停止发音。';
      if (nextStage % 5 === 0) return '下一关为星域终点战：<b>3 层护盾精英旗舰</b>，额外 +30 EXP 与更多星核。';
    }
    var all = allSkins(), ns = null;
    for (var i = 0; i < all.length; i++) if (!isSkinUnlocked(all[i]) && (!ns || all[i].cost < ns.cost)) ns = all[i];
    if (ns) {
      if ((P.cores || 0) >= ns.cost) return '星核已足够解锁新涂装 <b>' + ns.name + '</b>！返回基地进入「机库」即可换装（或 Lv.' + ns.lv + ' 免费解锁）。';
      return '距离下一款涂装 <b>' + ns.name + '</b> 还差 <b>' + (ns.cost - (P.cores || 0)) + ' 星核</b>（或 Lv.' + ns.lv + ' 免费解锁）。';
    }
    return '全部涂装已解锁 · 试试挑战更高正确率与三星航线。';
  }

  function gameOver() {
    G.state = 'over'; G.postFxTime = 1.2; G.staticDirty = true;
    stopSpeech(); AudioSys.musicStop();
    var total = G.lettersCorrect + G.lettersWrong;
    var acc = total ? Math.round(G.lettersCorrect / total * 100) : 0;
    var xpGain = G.god ? 0 : (Math.round(G.score * 0.08) + G.stage * 3);
    var lvBefore = P.level;
    var xpBeforeOver = P.xp;
    if (!G.god) addXP(xpGain);
    var nr = false;
    if (G.endless) {
      var e = P.endless;
      nr = G.score > e.bestScore || G.destroyed > e.bestKills;
      e.bestScore = Math.max(e.bestScore, G.score);
      e.bestTime = Math.max(e.bestTime, Math.round(G.time));
      e.bestKills = Math.max(e.bestKills, G.destroyed);
      e.bestCombo = Math.max(e.bestCombo, G.maxCombo);
    } else nr = G.score > P.bestScore;
    if (!G.god) {
      if (!G.endless && nr) P.bestScore = G.score;
      P.totalScore += G.score;
      P.plays++;
      if (G.maxCombo > P.bestCombo) P.bestCombo = G.maxCombo;
      if (G.destroyed >= 8 && acc > P.bestAcc) P.bestAcc = acc;
      persist();
      checkAch();
    }
    var leveled = P.level > lvBefore;

    $('stScore').textContent = fmtNum(G.score);
    $('stKills').textContent = G.destroyed;
    $('stCombo').textContent = G.maxCombo;
    $('stAcc').textContent = acc + '%';
    $('stLetters').textContent = G.lettersCorrect;
    $('overTitle').textContent = G.endless ? '无尽挑战结束' : (G.weekly ? '周挑战结束' : (G.god ? '沙盒结束' : '战机受损 · 紧急返航'));
    $('stGoal').textContent = G.endless ? Math.round(G.time) + ' 秒' : (G.god ? '沙盒' : Math.min(G.kills, G.goal) + ' / ' + G.goal);
    $('rankTitle').textContent = rankName(P.level);
    show($('newRecord'), nr);
    var sub = nr ? '刷新了个人最佳，下一局守住它。' : '再来一次，把没拼完的词拿下。';
    if (G.endless) sub = nr ? '刷新了无尽模式最佳记录！' : '坚持了 ' + Math.round(G.time) + ' 秒 · 击毁 ' + G.destroyed + ' 词，再来一局！';
    else if (G.weekly) sub = '本周固定 30 词 · 击毁 ' + G.destroyed + ' 次 · 再试一次冲击本周最佳！';
    else if (G.god) sub = '沙盒模式不写入战绩，切换玩法即可正常记录进度。';
    else if (!nr) {
      if (G.bossPhase === 'active' || G.bossPhase === 'pending' || G.bossPhase === 'done') sub = '距离通关只差击落关卡旗舰，再来一次！';
      else if (G.kills < G.goal) sub = '还差 ' + (G.goal - G.kills) + ' 个单词就达成目标，再来一次！';
      if (acc >= 78 && acc < 85) sub += ' 正确率再高 ' + (85 - acc) + '% 即可多拿 1 星。';
      else if (acc >= 85 && G.lives < CFG.lives) sub += ' 全程不掉命即可拿满 3 星。';
    }
    $('overSub').textContent = sub;
    var progKills = G.loop ? loopMasteredCount() : G.kills;
    var progPct = G.endless ? Math.min(100, Math.round(G.time / 120 * 100)) : (G.goal ? Math.min(100, Math.round(Math.min(progKills, G.goal) / G.goal * 100)) : 0);
    $('overProgressPct').textContent = progPct + '%';
    $('overProgressFill').style.width = progPct + '%';
    $('overCores').textContent = '+' + G.coresEarned;
    var olb = $('overLoopBtn');
    if (G.endless || G.weekly || G.god) { olb.textContent = '调整出击配置'; olb.setAttribute('data-act', 'config'); }
    else { olb.textContent = '生词专项精学'; olb.setAttribute('data-act', 'loop'); }
    $('overNextHook').innerHTML = G.bossPhase === 'active' || G.bossPhase === 'pending'
      ? '旗舰已经进入射程！注意保留 <b>护盾脉冲</b> 拦截漏线，必要时用空格重听。'
      : nextHookHtml(G.settings && G.settings.playMode || 'stage', G.stage, G.stage);
    renderReview('overReview', pendingWords(), Object.keys(G.stageTouched).length);
    G.shareText = G.endless
      ? '【拼词战机】无尽模式 · 得分 ' + G.score + ' · 击毁 ' + G.destroyed + ' 词 · 存活 ' + Math.round(G.time) +
        ' 秒 · 最高连击 ' + G.maxCombo + ' · Lv.' + P.level + ' ' + rankName(P.level)
      : '【拼词战机】第 ' + G.stage + ' 关 · 得分 ' + G.score + ' · 正确率 ' + acc + '% · 最高连击 ' + G.maxCombo +
        ' · 进度 ' + Math.min(G.kills, G.goal) + '/' + G.goal + ' · Lv.' + P.level + ' ' + rankName(P.level);
    $('overXp').textContent = '+' + xpGain + ' EXP';
    $('overLv').textContent = 'Lv.' + P.level + ' · ' + rankName(P.level);
    $('overXpText').textContent = P.xp + ' / ' + xpNeed(P.level);
    $('overXpFill').style.width = '0%';
    animateXpBar('overXpFill', xpBeforeOver, lvBefore, P.xp, P.level);
    var up = $('overUp');
    if (leveled) {
      up.classList.add('show');
      up.textContent = '等级提升！Lv.' + lvBefore + ' → Lv.' + P.level + ' · ' + rankName(P.level);
      setTimeout(function () { if (G.state === 'over') AudioSys.sfx('levelup'); }, 520);
    } else up.classList.remove('show');

    clearToasts();
    show(elHud, false);
    show($('bossHud'), false);
    syncTouchPadVisibility();
    AudioSys.sfx('gameover');
    show(overlays.over, true);
  }

  function backHome() {
    stopSpeech(); AudioSys.musicStop();
    G.state = 'menu';
    resetDemo();
    show(overlays.pause, false); show(overlays.clear, false); show(overlays.over, false);
    show(overlays.lib, false); show(overlays.ach, false); show(overlays.how, false);
    show(elHud, false);
    show(elOd, false);
    show($('godPanel'), false);
    show($('bossHud'), false);
    syncTouchPadVisibility();
    show(overlays.home, true);
    renderHome();
    updateHUD(true);
  }

  /* =====================================================================
     输入与事件
     ===================================================================== */
  window.addEventListener('keydown', function (ev) {
    var k = ev.key;
    var tag = ev.target && ev.target.tagName;
    if (tag === 'TEXTAREA' && k !== 'Escape') return;
    if (tag === 'BUTTON' && (k === 'Enter' || k === ' ')) return;

    if (k === 'Escape') {
      ev.preventDefault();
      if (typeof openSelUI !== 'undefined' && openSelUI) { closeSelUI(); return; }
      // 统一按「最上层可见弹层」关闭，避免不同弹层 Esc 行为不一致
      var vis = [].filter.call(document.querySelectorAll('.overlay'), function (e) { return !e.classList.contains('hidden'); });
      vis.sort(function (a, b) {
        var za = parseInt(a.style.zIndex, 10) || parseInt(getComputedStyle(a).zIndex, 10) || 10;
        var zb = parseInt(b.style.zIndex, 10) || parseInt(getComputedStyle(b).zIndex, 10) || 10;
        return zb - za;
      });
      var top = vis[0];
      if (top && top.id !== 'homeScreen' && top.id !== 'clearScreen' && top.id !== 'overScreen' && top.id !== 'roundScreen') {
        if (top.id === 'pauseScreen') { togglePause(); return; }
        if (top.id === 'previewScreen') stopPreviewRead();
        if (top.id === 'libScreen') renderHome();
        show(top, false);
        AudioSys.sfx('ui');
        return;
      }
      if (G.state === 'playing' || G.state === 'paused') togglePause();
      return;
    }
    if (G.state === 'menu' && !overlays.preview.classList.contains('hidden')) {
      if (k === 'Enter') { ev.preventDefault(); $('pvGo').click(); }
      else if (k === 'ArrowLeft' || k === 'ArrowRight') {
        ev.preventDefault();
        var ns = previewState.stage + (k === 'ArrowRight' ? 1 : -1);
        if (ns >= 1 && ns <= maxUnlockedStage()) {
          stopPreviewRead(); previewState.stage = ns; renderPreview(); AudioSys.sfx('ui');
        }
      }
      return;
    }
    if (G.state === 'menu' && !overlays.map.classList.contains('hidden')) {
      if (k === 'ArrowLeft') { ev.preventDefault(); mapStep(-1); }
      else if (k === 'ArrowRight') { ev.preventDefault(); mapStep(1); }
      else if (k === 'Enter') { ev.preventDefault(); mapLaunch(mapState.stage); }
      return;
    }
    if (G.state === 'menu') {
      var otherOpen = [overlays.config, overlays.daily, overlays.map, overlays.lib, overlays.ach, overlays.how, overlays.set, overlays.words, overlays.cal, overlays.lv, overlays.preview, overlays.hangar, overlays.about].some(function (el) { return el && !el.classList.contains('hidden'); });
      if (k === 'Enter' && !otherOpen && overlays.home.classList.contains('hidden') === false && !$('startBtn').disabled) { ev.preventDefault(); startStage(P.selStage); }
      return;
    }
    if (G.state === 'over') {
      if (k === 'Enter') { ev.preventDefault(); startStage(G.stage); }
      return;
    }
    if (G.state === 'clear') {
      if (k === 'Enter') { ev.preventDefault(); $('nextStageBtn').click(); }
      return;
    }
    if (G.state !== 'playing') return;

    if (k === 'ArrowUp') { ev.preventDefault(); moveLane(-1); return; }
    if (k === 'ArrowDown') { ev.preventDefault(); moveLane(1); return; }
    if (k === 'Shift' || k === 'Tab') { ev.preventDefault(); if (!ev.repeat) activateSkill(); return; }
    if (/^[1-5]$/.test(k)) { ev.preventDefault(); setLane(parseInt(k, 10) - 1, false); return; }
    if (k === ' ') {
      ev.preventDefault();
      if (G.target && G.voiceOn && !G.meaningMode) restartSpeech();
      return;
    }
    if (k === 'Backspace') {
      ev.preventDefault();
      if (G.target) { G.target.typed = 0; G.target.popIdx = -1; }
      return;
    }
    if (k === 'Tab') { ev.preventDefault(); return; }
    if (/^[a-zA-Z]$/.test(k)) { ev.preventDefault(); typeChar(k.toLowerCase()); }
  });

  kbd.addEventListener('input', function () {
    var v = kbd.value;
    kbd.value = '';
    if (G.state !== 'playing') return;
    for (var i = 0; i < v.length; i++) {
      if (/[a-zA-Z]/.test(v.charAt(i))) typeChar(v.charAt(i).toLowerCase());
    }
  });

  canvas.addEventListener('pointerdown', function (ev) {
    if (G.state !== 'playing') return;
    var r = canvas.getBoundingClientRect();
    var y = (ev.clientY - r.top) / r.height * H;
    setLane(clamp(Math.floor((y - TOP) / LANE_H), 0, LANES - 1), false);
    focusKbd();
  });

  var voiceBtn = $('voiceBtn'), sfxBtn = $('sfxBtn'), musicBtn = $('musicBtn');

  $('startBtn').addEventListener('click', function () { startStage(P.selStage); });
  // v4.0 Launchpad 轻量入口 ↔ 配置/每日弹层
  $('openConfig').addEventListener('click', function () { AudioSys.sfx('ui'); show(overlays.config, true); });
  $('configClose').addEventListener('click', function () { show(overlays.config, false); AudioSys.sfx('ui'); });
  $('configDone').addEventListener('click', function () { show(overlays.config, false); AudioSys.sfx('ui'); });
  $('heroMapBtn').addEventListener('click', openMap);
  $('openDaily').addEventListener('click', function () { AudioSys.sfx('ui'); show(overlays.daily, true); });
  $('dailyClose').addEventListener('click', function () { show(overlays.daily, false); AudioSys.sfx('ui'); });
  $('stagePrev').addEventListener('click', function () { if (P.selStage > 1) { P.selStage--; persist(); AudioSys.sfx('ui'); renderHome(); } });
  $('stageNext').addEventListener('click', function () { if (P.selStage < P.cleared + 1) { P.selStage++; persist(); AudioSys.sfx('ui'); renderHome(); } });
  $('campaignBook').addEventListener('change', function () {
    var bk = this.value;
    if (!BOOK_STOCK[bk] && bk !== 'custom') return;
    P.campaignBook = bk;
    syncCampaign();
    persist();
    AudioSys.sfx('ui');
    renderHome();
    if (!overlays.map.classList.contains('hidden')) renderMap();
    toast('已切换战役词书：' + BANKS[bk].name + ' · 共 ' + campaignTotalStages(bk) + ' 关');
  });
  $('homeModeGrid').addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('[data-home-play]') : null;
    if (b) setPlayMode(b.getAttribute('data-home-play'));
  });
  $('sectorNodes').addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('[data-home-stage]') : null;
    if (!b) return;
    var s = +b.getAttribute('data-home-stage');
    if (s > maxUnlockedStage()) { toast('通关第 <b>' + (s - 1) + ' 关</b> 后即可解锁此航段'); AudioSys.sfx('ui'); return; }
    P.selStage = s;
    if (P.settings.playMode !== 'loop') P.settings.playMode = 'stage';
    persist(); AudioSys.sfx('ui'); renderHome();
  });
  $('claimStarChest').addEventListener('click', claimNextSectorChest);
  $('openConfigMode').addEventListener('click', function (ev) { ev.stopPropagation(); AudioSys.sfx('ui'); show(overlays.config, true); });
  $('calNavBtn').addEventListener('click', openCalendar);
  $('openDaily').addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); this.click(); } });
  $('streakBox').addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openCalendar(); } });
  $('pilotBox').addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openLevel(); } });
  $('openMap').addEventListener('click', openMap);
  $('streakBox').addEventListener('click', openCalendar);
  $('pilotBox').addEventListener('click', openLevel);
  $('lvClose').addEventListener('click', function () { show(overlays.lv, false); AudioSys.sfx('ui'); });
  $('calClose').addEventListener('click', function () { show(overlays.cal, false); AudioSys.sfx('ui'); });
  $('calPrev').addEventListener('click', function () {
    calState.m--; if (calState.m < 0) { calState.m = 11; calState.y--; }
    renderCalendar(); AudioSys.sfx('ui');
  });
  $('calNext').addEventListener('click', function () {
    calState.m++; if (calState.m > 11) { calState.m = 0; calState.y++; }
    renderCalendar(); AudioSys.sfx('ui');
  });
  $('calGrid').addEventListener('click', function (ev) {
    var cell = ev.target.closest ? ev.target.closest('.cal-cell.can-makeup') : null;
    if (cell) makeupCheckin(cell.getAttribute('data-key'));
  });
  $('calTabs').addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('button') : null;
    if (!b) return;
    reportState.tab = b.getAttribute('data-tab');
    var bs = this.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i] === b);
    $('calPane').classList.toggle('hidden', reportState.tab !== 'cal');
    $('reportPane').classList.toggle('hidden', reportState.tab !== 'report');
    if (reportState.tab === 'report') renderReport();
    AudioSys.sfx('ui');
  });
  $('rpRange').addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('button') : null;
    if (!b) return;
    reportState.range = b.getAttribute('data-r');
    var bs = this.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i] === b);
    renderReport(); AudioSys.sfx('ui');
  });
  $('mapClose').addEventListener('click', function () { show(overlays.map, false); AudioSys.sfx('ui'); });
  $('mapChapters').addEventListener('click', function (ev) {
    var nav = ev.target.closest ? ev.target.closest('[data-ch-nav]') : null;
    if (nav && !nav.disabled) {
      var nc = mapState.chapter + (+nav.getAttribute('data-ch-nav')) * 6;
      var maxChIdx = Math.max(0, chapterOf(campaignTotalStages()));
      mapState.chapter = clamp(nc, 0, maxChIdx);
      mapState.stage = Math.min(campaignTotalStages(), mapState.chapter * CHAPTER_SIZE + 1);
      AudioSys.sfx('ui'); renderMap(); return;
    }
    var b = ev.target.closest ? ev.target.closest('.ch-tab') : null;
    if (!b) return;
    mapState.chapter = +b.getAttribute('data-ch');
    mapState.stage = mapState.chapter * CHAPTER_SIZE + 1;
    AudioSys.sfx('ui'); renderMap();
  });
  $('mapCanvas').addEventListener('click', function (ev) {
    var cb = ev.target.closest ? ev.target.closest('[data-chest-th]') : null;
    if (cb) { claimSectorChest(mapState.chapter, +cb.getAttribute('data-chest-th')); return; }
    var b = ev.target.closest ? ev.target.closest('.map-node') : null;
    if (!b) return;
    var s = +b.getAttribute('data-stage');
    mapState.stage = s; AudioSys.sfx('ui'); renderMap();
  });
  $('mapCanvas').addEventListener('dblclick', function (ev) {
    var b = ev.target.closest ? ev.target.closest('.map-node') : null;
    if (b) mapLaunch(+b.getAttribute('data-stage'));
  });
  $('mapDetail').addEventListener('click', function (ev) {
    if (!ev.target) return;
    var t = ev.target.closest ? ev.target.closest('button') : ev.target;
    if (!t) return;
    if (t.hasAttribute('data-md-word')) { openWordDetail(t.getAttribute('data-md-word'), t.getAttribute('data-md-meaning') || ''); AudioSys.sfx('ui'); return; }
    if (t.id === 'mapGo') mapLaunch(mapState.stage);
    if (t.id === 'pvFromMap') openPreview(mapState.stage);
  });
  $('stageBest').addEventListener('click', function (ev) {
    if (!ev.target) return;
    var t = ev.target.closest ? ev.target.closest('#openPreview') : ev.target;
    if (t) openPreview(P.selStage);
  });
  $('pvClose').addEventListener('click', function () { stopPreviewRead(); show(overlays.preview, false); AudioSys.sfx('ui'); });
  $('pvPlayAll').addEventListener('click', function () {
    if (previewState.reading) { stopPreviewRead(); return; }
    if (!SPEECH_OK || !G.voiceOn) { toast('请先在 HUD 打开「发音」'); return; }
    previewState.reading = true; previewState.idx = -1;
    this.textContent = '■ 停止朗读'; this.classList.add('on');
    previewReadNext();
  });
  $('pvHide').addEventListener('click', function () {
    previewState.hide = !previewState.hide; renderPreview(); AudioSys.sfx('ui');
  });
  $('pvGo').addEventListener('click', function () {
    var st = previewState.stage;
    stopPreviewRead(); show(overlays.preview, false);
    P.selStage = st; persist();
    startStage(st);
  });
  $('pvList').addEventListener('click', function (ev) {
    var row = ev.target.closest ? ev.target.closest('.pv-row') : null;
    if (!row) return;
    var w = row.getAttribute('data-w');
    var actEl = ev.target.closest ? ev.target.closest('[data-act]') : null;
    var act = actEl && actEl.getAttribute('data-act');
    if (act === 'say') { speakPreview(w); return; }
    if (act === 'know') { markWord(w, !isMastered(P.words[w])); renderPreview(); return; }
    if (act === 'reveal' && previewState.hide) { row.classList.toggle('reveal'); return; }
    var list = campaignStageWords(campaignBook(), previewState.stage), i;
    for (i = 0; i < list.length; i++) if (list[i][0] === w) { openWordDetail(w, list[i][1]); return; }
    openWordDetail(w, '');
  });

  $('openLibFromHome').addEventListener('click', function () {
    AudioSys.sfx('ui'); renderLibrary(); show(overlays.lib, true);
  });
  $('libReviewSw').addEventListener('click', function () {
    if (!P.review && !countWrong()) { toast('错词本为空 · 先打一局，漏掉的词会收进这里'); return; }
    P.review = !P.review;
    persist(); AudioSys.sfx('ui'); renderLibrary(); renderHome();
  });

  $('modeSeg').addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('button') : null;
    if (!b || b.disabled) return;
    var mode = b.getAttribute('data-mode');
    if (mode === 'listen' && !SPEECH_OK) return;
    P.settings.mode = mode;
    G.listenMode = (mode === 'listen' || mode === 'meaning');
    G.meaningMode = (mode === 'meaning');
    persist();
    AudioSys.sfx('ui');
    renderHome();
  });

  $('openLib').addEventListener('click', function () { renderLibrary(); show(overlays.lib, true); });

  // 单词本 / 详情 / 设置 / 循环轮次
  $('openWords').addEventListener('click', function () { wordState.limit = 80; renderWords(); show(overlays.words, true); });
  $('wordsClose').addEventListener('click', function () { show(overlays.words, false); });
  $('wdTabs').addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('button') : null;
    if (!b) return;
    wordState.tab = b.getAttribute('data-tab'); wordState.limit = 80;
    AudioSys.sfx('ui'); renderWords();
  });
  $('wdSearch').addEventListener('input', function () {
    wordState.q = this.value || ''; wordState.limit = 80; renderWords();
  });
  $('wdMore').addEventListener('click', function () { wordState.limit += 120; renderWords(); });
  $('wdList').addEventListener('click', function (ev) {
    var r = ev.target.closest ? ev.target.closest('.wd-row') : null;
    if (!r) return;
    AudioSys.sfx('ui');
    openWordDetail(r.getAttribute('data-w'), r.getAttribute('data-m'));
  });
  $('wdClose').addEventListener('click', function () { show(overlays.word, false); });
  $('wdKnow').addEventListener('click', function () { markWord(curWord, true); show(overlays.word, false); });
  $('wdVague').addEventListener('click', function () { markWord(curWord, false); show(overlays.word, false); });
  $('wdSent').addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('[data-say]') : null;
    if (b) speakPreview(b.getAttribute('data-say'));
  });
  ['clrReview', 'overReview', 'rdNew'].forEach(function (id) {
    var el = $(id);
    if (!el) return;
    el.addEventListener('click', function (ev) {
      var c = ev.target.closest ? ev.target.closest('.rv-chip[data-w]') : null;
      if (!c) return;
      openWordDetail(c.getAttribute('data-w'), c.getAttribute('data-m') || '');
    });
  });

  $('openSet').addEventListener('click', function () { syncSetUI(); show(overlays.set, true); });
  $('setClose').addEventListener('click', function () { show(overlays.set, false); });
  $('volMusic').addEventListener('input', function () { P.settings.musicVol = this.value / 100; $('volMusicV').textContent = this.value; AudioSys.applyVolumes(); persist(); });
  $('volSfx').addEventListener('input', function () { P.settings.sfxVol = this.value / 100; $('volSfxV').textContent = this.value; AudioSys.applyVolumes(); persist(); });
  $('volVoice').addEventListener('input', function () { P.settings.voiceVol = this.value / 100; $('volVoiceV').textContent = this.value; persist(); });
  $('spdRate').addEventListener('input', function () {
    P.settings.rate = this.value / 100; $('spdRateV').textContent = this.value; persist();
    if (G.state === 'playing' && G.voiceOn && !G.meaningMode) restartSpeech();
  });
  $('speakMeaningSw').addEventListener('click', function () {
    P.settings.speakMeaning = !P.settings.speakMeaning;
    this.classList.toggle('on', !!P.settings.speakMeaning);
    zhSpeechWarned = false;
    persist(); syncSetUI();
    if (G.state === 'playing' && G.voiceOn && !G.meaningMode) restartSpeech();
  });
  $('speechRetryBtn').addEventListener('click', function () {
    clearSpeechWarn(); zhSpeechWarned = false;
    if (G.voiceOn && G.target && !G.meaningMode) startSpeechLoop(G.target.word);
    else toast('请先开启发音按钮后重试');
  });
  $('voiceAccent').addEventListener('change', function () { P.settings.accent = this.value; persist(); speakSample('hello'); });
  $('voicePick').addEventListener('change', function () {
    P.settings.voiceName = this.value;
    clearSpeechWarn(); persist();
    if (G.state === 'playing' && G.voiceOn && !G.meaningMode) restartSpeech();
  });
  var voiceTesting = false;
  $('voiceTestBtn').addEventListener('click', function () {
    if (voiceTesting || !SPEECH_OK) { toast('当前浏览器不支持语音合成'); return; }
    var vs = [];
    try { vs = window.speechSynthesis.getVoices() || []; } catch (e) {}
    if (!vs.length) { toast('未检测到系统语音包，请换 Edge 或安装语音包'); return; }
    voiceTesting = true;
    var wasPlaying = G.state === 'playing';
    stopSpeech();
    var idx = 0, found = null;
    var finishTest = function () {
      voiceTesting = false; clearSpeechWarn();
      if (found) {
        P.settings.voiceName = voiceKey(found); persist(); syncSetUI();
        toast('自检通过：已选用 <b>' + esc(found.name) + '</b>');
        if (wasPlaying && G.voiceOn) restartSpeech();
      } else toast('所有语音均无响应，建议使用 Edge 或修复系统语音包');
    };
    var next = function () {
      if (idx >= vs.length) { finishTest(); return; }
      var v = vs[idx++], ok = false, done = false;
      var u = new SpeechSynthesisUtterance('hello');
      u.voice = v; u.lang = v.lang; u.rate = 1;
      var finish = function (pass) {
        if (done) return; done = true;
        clearTimeout(timer);
        try { window.speechSynthesis.cancel(); } catch (e) {}
        if (pass && !found) found = v;
        if (found) finishTest(); else next();
      };
      u.onstart = function () { ok = true; finish(true); };
      u.onend = function () { finish(ok); };
      u.onerror = function () { finish(false); };
      var timer = setTimeout(function () { finish(false); }, 1800);
      try { unlockSpeech(); window.speechSynthesis.speak(u); } catch (e) { finish(false); }
    };
    toast('正在逐个检测语音包…');
    next();
  });
  $('tryVoice').addEventListener('click', function () { AudioSys.init(); speakSample('hello'); });
  $('setMotion').addEventListener('click', function () {
    P.settings.reduceMotion = !P.settings.reduceMotion;
    G.reduceMotion = !!P.settings.reduceMotion;
    persist(); syncMotionBtn(); syncSetUI();
  });
  $('skList').addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('[data-skin]') : null;
    if (!b || b.disabled) return;
    P.skin = b.getAttribute('data-skin');
    persist(); syncSetUI(); AudioSys.sfx('ui');
    toast('已装备涂装 <b>' + skinOf().name + '</b>');
  });
  $('openHangar').addEventListener('click', openHangar);
  $('coreWallet').addEventListener('click', openHangar);
  $('hangarClose').addEventListener('click', function () { show(overlays.hangar, false); AudioSys.sfx('ui'); renderHome(); });
  $('hangarGrid').addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('[data-paint-id]') : null;
    if (!b) return;
    hangarState.skin = b.getAttribute('data-paint-id');
    AudioSys.sfx('ui'); renderHangar();
  });
  $('hangarAction').addEventListener('click', function () {
    var sk = skinById(hangarState.skin), u = isSkinUnlocked(sk);
    if (!u) {
      if ((P.cores || 0) < sk.cost) return;
      P.cores -= sk.cost;
      P.skins[sk.id] = true;
      u = true;
      AudioSys.sfx('levelup');
      toast('新涂装解锁 · <b>' + sk.name + '</b> 已入库');
    } else AudioSys.sfx('star');
    if (u) {
      P.skin = sk.id;
      persist(); renderHangar(); renderHome(); syncSetUI();
      toast('已装备涂装 <b>' + sk.name + '</b>');
    }
  });
  $('thList').addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('.th-btn') : null;
    if (!b) return;
    applyUiTheme(b.getAttribute('data-theme'));
    persist(); syncSetUI(); AudioSys.sfx('ui');
    toast('界面主题 <b>' + b.textContent.trim() + '</b>');
  });
  $('expSave').addEventListener('click', exportSave);
  $('impSave').addEventListener('change', function () {
    var f = this.files && this.files[0];
    if (!f) return;
    var self = this;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var o = JSON.parse(String(reader.result || '{}'));
        if (!o || typeof o !== 'object' || typeof o.words !== 'object') throw new Error('不是有效的存档文件');
        window.localStorage.setItem(SAVE_KEY, JSON.stringify(o));
        toast('存档已导入，正在重载…');
        setTimeout(function () { location.reload(); }, 600);
      } catch (e) { toast('导入失败：' + (e && e.message ? e.message : e)); }
      self.value = '';
    };
    reader.readAsText(f, 'utf-8');
  });
  $('resetSave').addEventListener('click', function () {
    var b = this;
    if (resetArmed) {
      resetArmed = false; clearTimeout(resetTimer);
      try { window.localStorage.removeItem(SAVE_KEY); window.localStorage.removeItem(OLD_KEY); } catch (e) {}
      location.reload();
      return;
    }
    resetArmed = true;
    b.textContent = '再点一次确认重置';
    resetTimer = setTimeout(function () { resetArmed = false; b.textContent = '重置进度'; }, 2600);
  });

  $('playSeg').addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('button') : null;
    if (!b) return;
    setPlayMode(b.getAttribute('data-play'));
  });
  $('godHide').addEventListener('click', function () {
    var body = $('godBody'), hidden = body.classList.toggle('hidden');
    this.textContent = hidden ? '+' : '－';
  });
  $('godInv').addEventListener('click', function () { G.godInv = !G.godInv; syncGodUI(); AudioSys.sfx('ui'); });
  $('godFreezeBtn').addEventListener('click', function () { G.godFreeze = !G.godFreeze; syncGodUI(); AudioSys.sfx('ui'); });
  $('godSpeed').addEventListener('input', function () { G.godSpeed = this.value / 100; syncGodUI(); });
  $('godClear').addEventListener('click', function () {
    G.enemies.length = 0; G.target = null; stopSpeech(); refreshTarget();
    AudioSys.sfx('boom'); toast('已清空场上敌机');
  });
  $('godRefill').addEventListener('click', function () {
    G.lives = CFG.lives; updateHUD(true); AudioSys.sfx('star'); toast('生命已补满');
  });
  $('godSpawn').addEventListener('click', function () {
    var w = String($('godWord').value || '').trim().toLowerCase();
    if (!/^[a-z]{2,12}$/.test(w)) { toast('请输入 2–12 位英文字母'); return; }
    var pool = enabledPool(), meaning = '', i;
    for (i = 0; i < pool.length; i++) if (pool[i][0] === w) { meaning = pool[i][1]; break; }
    var lane = (Math.random() * LANES) | 0;
    G.enemies.push({ word: w, meaning: meaning, bank: 'custom', lane: lane, x: W + 34,
      w: enemyWidth(w, meaning, false), h: 56, typed: 0, slow: 0, hitFlash: 0,
      errs: 0, popT: 0, popIdx: -1, wob: 0, speed: stageSpeed(1) * G.godSpeed });
    if (!G.target) refreshTarget();
    $('godWord').value = '';
    AudioSys.sfx('ui'); toast('已刷出 <b>' + esc(w) + '</b>');
  });
  $('godJump').addEventListener('click', function () {
    var n = parseInt($('godStage').value, 10);
    if (!isFinite(n) || n < 1 || n > 999) { toast('请输入 1–999 的关号'); return; }
    G.stage = n; G.stageList = []; G.queue = []; G.goal = 999999; G.kills = 0;
    G.enemies.length = 0; G.target = null; G.bossPhase = 'none'; G.pendingClear = 0;
    G.spawnTimer = 0.4;
    G.banner = { text: 'STAGE ' + n, sub: '上帝模式 · 自由跳关', t: 0, kind: 'stage' };
    stopSpeech(); refreshTarget(); updateHUD(true);
    AudioSys.sfx('ui'); toast('已跳转至第 ' + n + ' 关');
  });
  $('godExit').addEventListener('click', function () {
    G.state = 'menu'; stopSpeech(); AudioSys.musicStop();
    show($('godPanel'), false); show(elHud, false);
    show(overlays.home, true); AudioSys.sfx('ui'); renderHome();
  });

  $('rdNext').addEventListener('click', function () {
    show(overlays.round, false);
    G.round++;
    G.roundMastered = [];
    G.queue = loopQueue();
    G.state = 'playing';
    syncTouchPadVisibility();
    G.spawnTimer = 0.8;
    AudioSys.init();
    AudioSys.musicTempo(104 + Math.min(40, (G.stage - 1) * 4) + (G.round - 1) * 3);
    if (G.musicOn) AudioSys.musicStart();
    focusKbd();
    updateHUD(true);
  });
  $('rdSettle').addEventListener('click', function () { show(overlays.round, false); finishLoop(true); });
  $('libClose').addEventListener('click', function () { show(overlays.lib, false); renderHome(); });
  $('openAch').addEventListener('click', function () { renderAch(); show(overlays.ach, true); });
  $('achClose').addEventListener('click', function () { show(overlays.ach, false); });
  $('openHow').addEventListener('click', function () { show(overlays.how, true); });
  $('howClose').addEventListener('click', function () { show(overlays.how, false); });
  $('howDone').addEventListener('click', function () { show(overlays.how, false); });

  $('resumeBtn').addEventListener('click', togglePause);
  $('restartBtn').addEventListener('click', function () { startStage(G.stage); });
  $('pauseHomeBtn').addEventListener('click', backHome);
  $('pauseBtn').addEventListener('click', function () { if (G.state === 'playing' || G.state === 'paused') togglePause(); });
  $('skillBtn').addEventListener('click', function () { activateSkill(); focusKbd(); });
  $('replayWordBtn').addEventListener('click', function (ev) {
    ev.stopPropagation();
    if (G.state === 'playing') {
      if (G.target) { if (G.voiceOn) restartSpeech(); else speakWord(G.target.word); }
      focusKbd();
    }
  });
  $('nextStageBtn').addEventListener('click', function () {
    if (!G.nextClearStage) { backHome(); return; }
    startStage(G.nextClearStage);
  });
  $('clrRetryBtn').addEventListener('click', function () { startStage(G.stage); });
  $('overLoopBtn').addEventListener('click', function () {
    var act = this.getAttribute('data-act');
    if (act === 'config') { backHome(); AudioSys.sfx('ui'); show(overlays.config, true); return; }
    P.settings.playMode = 'loop';
    persist();
    startStage(G.stage);
  });
  $('clrHomeBtn').addEventListener('click', backHome);
  $('againBtn').addEventListener('click', function () { startStage(G.stage); });
  $('homeBtn').addEventListener('click', backHome);

  // 词库卡片交互
  var pendingClear = { key: null, timer: 0 };
  $('bankGrid').addEventListener('click', function (ev) {
    var t = ev.target;
    var sel = t.closest ? t.closest('[data-select]') : null;
    if (sel) {
      var k = sel.getAttribute('data-select');
      if (k === 'custom' && !bankCount('custom')) return;
      P.campaignBook = k;
      syncCampaign();
      persist();
      AudioSys.sfx('ui');
      renderLibrary(); renderHome();
      toast('已切换词书：<b>' + BANKS[k].name + '</b> · 共 ' + campaignTotalStages(k) + ' 关');
      return;
    }
    var cl = t.closest ? t.closest('[data-clear]') : null;
    if (cl) {
      var key = cl.getAttribute('data-clear');
      if (pendingClear.key === key) {
        P.banks[key].words = [];
        campaignCache[key] = null;
        pendingClear.key = null;
        clearTimeout(pendingClear.timer);
        persist();
        renderLibrary(); renderHome();
        toast('已清空 ' + BANKS[key].name + (key === 'custom' ? '' : ' 的导入词'));
        return;
      }
      pendingClear.key = key;
      var oldText = cl.textContent;
      cl.textContent = '再点一次确认清空';
      clearTimeout(pendingClear.timer);
      pendingClear.timer = setTimeout(function () {
        pendingClear.key = null;
        if (cl.isConnected) cl.textContent = oldText;
      }, 2600);
    }
  });

  function doImport() {
    var rep = importInto($('impBank').value, $('impText').value);
    renderImportResult(rep);
    renderLibrary();
    renderHome();
    if (rep.ok > 0) {
      $('impText').value = '';
      AudioSys.init();
      AudioSys.sfx('waveup');
      toast('成功导入 <b>' + rep.ok + '</b> 个单词到 ' + BANKS[rep.bankKey].name);
    }
  }
  $('impBtn').addEventListener('click', doImport);
  $('impFile').addEventListener('change', function () {
    var f = this.files && this.files[0];
    if (!f) return;
    var self = this;
    var reader = new FileReader();
    reader.onload = function () {
      $('impText').value = String(reader.result || '');
      doImport();
      self.value = '';
    };
    reader.onerror = function () {
      toast('文件读取失败，请重试');
      self.value = '';
    };
    reader.readAsText(f, 'utf-8');
  });

  // 音频开关：HUD 与暂停面板两处按钮共用同一状态
  function syncAudioBtns() {
    var pairs = [[voiceBtn, G.voiceOn], [$('pVoiceBtn'), G.voiceOn], [sfxBtn, G.sfxOn], [$('pSfxBtn'), G.sfxOn], [musicBtn, G.musicOn], [$('pMusicBtn'), G.musicOn]];
    for (var i = 0; i < pairs.length; i++) if (pairs[i][0]) pairs[i][0].classList.toggle('off', !pairs[i][1]);
  }
  function toggleVoice() {
    G.voiceOn = !G.voiceOn; P.settings.voiceOn = G.voiceOn; persist();
    syncAudioBtns();
    if (G.voiceOn) clearSpeechWarn();
    if (G.state === 'playing') { if (G.voiceOn) restartSpeech(); else stopSpeech(); }
  }
  function toggleSfx() {
    G.sfxOn = !G.sfxOn; P.settings.sfxOn = G.sfxOn; persist();
    syncAudioBtns();
  }
  function toggleMusic() {
    G.musicOn = !G.musicOn; P.settings.musicOn = G.musicOn; persist();
    syncAudioBtns();
    AudioSys.init();
    if (G.state === 'playing') { if (G.musicOn) AudioSys.musicStart(); else AudioSys.musicStop(); }
  }
  voiceBtn.addEventListener('click', toggleVoice);
  sfxBtn.addEventListener('click', toggleSfx);
  musicBtn.addEventListener('click', toggleMusic);
  $('pVoiceBtn').addEventListener('click', toggleVoice);
  $('pSfxBtn').addEventListener('click', toggleSfx);
  $('pMusicBtn').addEventListener('click', toggleMusic);

  // 分享战报
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function copyReport() {
    var text = G.shareText || '';
    if (!text) return;
    var ok = function () { toast('战报已复制，快去分享吧'); };
    var fail = function () { toast('复制失败，可手动截图分享'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok, function () { if (fallbackCopy(text)) ok(); else fail(); });
    } else if (fallbackCopy(text)) ok(); else fail();
  }
  $('shareBtn').addEventListener('click', copyReport);
  $('shareBtn2').addEventListener('click', copyReport);
  $('imgBtn').addEventListener('click', function () { exportReport(false); });
  $('imgBtn2').addEventListener('click', function () { exportReport(true); });

  // 动效开关（可访问性：关闭震屏与顿帧）
  function syncMotionBtn() {
    var b = $('motionBtn');
    if (b) b.textContent = '动效：' + (P.settings.reduceMotion ? '减弱' : '标准');
  }
  $('motionBtn').addEventListener('click', function () {
    P.settings.reduceMotion = !P.settings.reduceMotion;
    G.reduceMotion = !!P.settings.reduceMotion;
    persist(); syncMotionBtn();
    if (G.reduceMotion) { G.shake = 0; G.hitstop = 0; }
    toast('动效已设为：' + (G.reduceMotion ? '减弱（关闭震屏与顿帧）' : '标准'));
  });

  // 点击遮罩空白处关闭弹窗
  ['libScreen', 'achScreen', 'howScreen', 'wordsScreen', 'setScreen', 'wordScreen', 'roundScreen', 'mapScreen', 'previewScreen', 'calScreen', 'levelScreen', 'hangarScreen'].forEach(function (id) {
    $(id).addEventListener('mousedown', function (ev) {
      if (ev.target === this) { show(this, false); if (id === 'libScreen') renderHome(); if (id === 'previewScreen') stopPreviewRead(); }
    });
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && G.state === 'playing') togglePause();
  });
  window.addEventListener('blur', function () {
    if (G.state === 'playing') togglePause();
  });

  /* =====================================================================
     初始化与主循环
     ===================================================================== */
  overlays = { home: $('homeScreen'), lib: $('libScreen'), ach: $('achScreen'), how: $('howScreen'),
    pause: $('pauseScreen'), clear: $('clearScreen'), over: $('overScreen'),
    round: $('roundScreen'), word: $('wordScreen'), words: $('wordsScreen'), set: $('setScreen'),
    map: $('mapScreen'), preview: $('previewScreen'), cal: $('calScreen'), lv: $('levelScreen'),
    config: $('configScreen'), daily: $('dailyScreen'), about: $('aboutScreen'), hangar: $('hangarScreen') };

  /* =====================================================================
     v4.1：本地安装（PWA）与版本号维护
     ===================================================================== */
  var APP_VERSION = window.__APP_VERSION || '4.1.0';
  var APP_BUILD = window.__APP_BUILD || '';
  var installPrompt = null, swReady = false;

  function installHint() {
    if (installPrompt) return '点击「安装到本机」即可添加到桌面/主屏幕，安装后断网也能游玩。';
    if (location.protocol === 'file:') return '当前为本地文件模式，本身已完全离线；若需「添加到本地/主屏幕」，请通过 localhost 或 https://wordstrike.2025521.xyz 打开。';
    if (/iPad|iPhone|iPod/.test(navigator.userAgent)) return '在 Safari 点「分享」→「添加到主屏幕」，即可作为离线应用打开。';
    if (!('serviceWorker' in navigator)) return '当前浏览器不支持离线安装；可直接保存 dist/index.html 单文件离线使用。';
    return '在浏览器菜单选择「安装应用 / 添加到桌面」，或直接保存 dist/index.html 单文件离线使用。';
  }
  function updateInstallUI() {
    var label = installPrompt ? '安装到本机' : '添加到本地';
    ['installBtn', 'aboutInstall'].forEach(function (id) { var e = $(id); if (e) e.textContent = label; });
    var tip = $('aboutTip'); if (tip) tip.textContent = installHint();
    var cache = $('aboutCache');
    if (cache) cache.textContent = swReady ? '已缓存（离线可用）' : (location.protocol === 'file:' ? '单文件离线' : '准备中');
  }
  function syncVersionUI() {
    var v = 'v' + APP_VERSION;
    if ($('appVersion')) $('appVersion').textContent = v;
    if ($('aboutVersion')) $('aboutVersion').textContent = v;
    if ($('aboutBuild')) $('aboutBuild').textContent = APP_BUILD || '—';
    updateInstallUI();
  }
  function initPWA() {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) swReady = true;
    syncVersionUI();
    var okOrigin = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if ('serviceWorker' in navigator && okOrigin) {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        swReady = true; updateInstallUI();
        reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function () {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              toast('新版本 ' + APP_VERSION + ' 已就绪，刷新页面即可更新');
            }
          });
        });
      }).catch(function () {});
    }
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); installPrompt = e; updateInstallUI();
    });
    window.addEventListener('appinstalled', function () {
      installPrompt = null; toast('已添加到本地，断网也能玩'); updateInstallUI();
    });
    $('installBtn').addEventListener('click', triggerInstall);
    $('aboutInstall').addEventListener('click', triggerInstall);
    $('appVersion').addEventListener('click', function () { AudioSys.sfx('ui'); show(overlays.about, true); });
    $('aboutClose').addEventListener('click', function () { show(overlays.about, false); AudioSys.sfx('ui'); });
  }
  function triggerInstall() {
    if (installPrompt) {
      var ev = installPrompt;
      installPrompt = null;
      try {
        var pr = ev.prompt();
        if (pr && pr.catch) pr.catch(function () {});
      } catch (e) {}
      if (ev.userChoice && ev.userChoice.then) ev.userChoice.then(updateInstallUI, updateInstallUI);
      else updateInstallUI();
    } else {
      show(overlays.about, true);
      AudioSys.sfx('ui');
      toast(installHint());
    }
  }
  initPWA();
  /* =====================================================================
     v4.2：自定义下拉增强（原生 select 仍作为数据源与事件源，兼容既有逻辑）
     ===================================================================== */
  var openSelUI = null;
  function closeSelUI() {
    if (!openSelUI) return;
    openSelUI.ui.classList.remove('open');
    openSelUI.menu.classList.add('hidden');
    openSelUI = null;
  }
  function enhanceSelect(sel, inline) {
    if (!sel || sel.dataset.enhanced) return;
    sel.dataset.enhanced = '1';
    sel.classList.add('native-hidden');
    var ui = document.createElement('div');
    ui.className = 'sel-ui' + (inline ? ' inline' : '');
    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'sel-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.innerHTML = '<span class="sel-val"></span>' +
      '<svg class="sel-caret" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var menu = document.createElement('div');
    menu.className = 'sel-menu hidden';
    menu.setAttribute('role', 'listbox');
    sel.parentNode.insertBefore(ui, sel);
    ui.appendChild(trigger);
    ui.appendChild(menu);

    function sync() {
      var opts = sel.options, i, html = '', cur = sel.value;
      trigger.querySelector('.sel-val').textContent = (sel.selectedIndex >= 0 && opts[sel.selectedIndex]) ? opts[sel.selectedIndex].textContent : '';
      for (i = 0; i < opts.length; i++) {
        html += '<button type="button" class="sel-opt' + (opts[i].value === cur ? ' on' : '') + '" data-val="' +
          esc(opts[i].value) + '" role="option">' + esc(opts[i].textContent) +
          (opts[i].value === cur ? '<span class="tick">✓</span>' : '') + '</button>';
      }
      menu.innerHTML = html;
    }
    function toggle() {
      if (openSelUI && openSelUI.ui === ui) { closeSelUI(); return; }
      closeSelUI();
      sync();
      ui.classList.add('open');
      menu.classList.remove('hidden');
      openSelUI = { ui: ui, menu: menu };
      var cur = menu.querySelector('.sel-opt.on');
      if (cur) cur.classList.add('active');
    }
    trigger.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
    menu.addEventListener('click', function (e) {
      e.stopPropagation();
      var opt = e.target.closest ? e.target.closest('.sel-opt') : null;
      if (!opt) return;
      sel.value = opt.getAttribute('data-val');
      closeSelUI();
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      AudioSys.sfx('ui');
    });
    menu.addEventListener('mousemove', function (e) {
      var opt = e.target.closest ? e.target.closest('.sel-opt') : null;
      if (!opt) return;
      var prev = menu.querySelector('.sel-opt.active');
      if (prev) prev.classList.remove('active');
      opt.classList.add('active');
    });
    sel.addEventListener('change', sync);
    if (window.MutationObserver) {
      new MutationObserver(sync).observe(sel, { childList: true, subtree: true });
    }
    sync();
  }
  function initCustomSelects() {
    enhanceSelect($('campaignBook'), false);
    enhanceSelect($('impBank'), false);
    enhanceSelect($('voiceAccent'), true);
    document.addEventListener('click', function (e) {
      if (openSelUI && !openSelUI.ui.contains(e.target)) closeSelUI();
    });
    document.addEventListener('keydown', function (e) {
      if (!openSelUI) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSelUI(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); e.stopPropagation();
        var opts = openSelUI.menu.querySelectorAll('.sel-opt'), idx = -1, i;
        for (i = 0; i < opts.length; i++) if (opts[i].classList.contains('active')) idx = i;
        idx = (idx + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
        var prev = openSelUI.menu.querySelector('.sel-opt.active');
        if (prev) prev.classList.remove('active');
        opts[idx].classList.add('active');
        opts[idx].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        e.preventDefault(); e.stopPropagation();
        var act = openSelUI.menu.querySelector('.sel-opt.active');
        if (act) act.click();
      }
    }, true);
  }
  initCustomSelects();


  loadProfile();
  applyUiTheme(P.settings.uiTheme || 'amber');
  syncCampaign();
  G.voiceOn = P.settings.voiceOn; G.sfxOn = P.settings.sfxOn; G.musicOn = P.settings.musicOn;
  G.meaningMode = P.settings.mode === 'meaning';
  G.listenMode = G.meaningMode || (P.settings.mode === 'listen' && SPEECH_OK);
  G.reduceMotion = !!P.settings.reduceMotion;
  ensureDaily();
  syncMotionBtn();
  syncAudioBtns();
  if (!SPEECH_OK) {
    voiceBtn.classList.add('off');
    $('pVoiceBtn').classList.add('off');
    voiceBtn.title = '当前浏览器不支持语音合成';
    G.listenMode = false;
    G.meaningMode = false;
    P.settings.mode = 'word';
    $('voiceNote').textContent = '当前浏览器不支持语音合成，已切换为“显示单词”模式；建议用 Chrome / Edge 打开。';
  } else {
    try { window.speechSynthesis.getVoices(); } catch (e) {}
    try {
      window.speechSynthesis.addEventListener('voiceschanged', function () {
        syncSetUI();
        if (speechWarned && G.state === 'playing') clearSpeechWarn();
      });
    } catch (e) {}
  }
  layout();
  initTouchPad();
  resetDemo();
  renderHome();
  updateHUD(true);

  // 视口变化（缩放窗口 / 旋转设备 / 手机地址栏显隐 / 软键盘弹出）时重排
  var rzTimer = 0;
  function syncVvh() {
    var vv = window.visualViewport;
    if (!vv) return;
    try { document.documentElement.style.setProperty('--vvh', Math.round(vv.height) + 'px'); } catch (e) {}
  }
  function scheduleLayout() {
    syncVvh();
    clearTimeout(rzTimer);
    rzTimer = setTimeout(function () { layout(); }, 70);
  }
  syncVvh();
  window.addEventListener('resize', scheduleLayout);
  window.addEventListener('orientationchange', function () { setTimeout(layout, 200); });
  if (window.visualViewport) {
    try { window.visualViewport.addEventListener('resize', scheduleLayout); } catch (e) {}
  }

  var lastTick = 0, lastSimTime = 0, prevLoopState = G.state;
  var frameAccum = 16.67, FRAME_TARGET_MS = 1000 / 60;
  var lastMenuDraw = 0, lastMenuSim = 0, lastHangarDraw = 0, lastBigHangarDraw = 0, lastPostDraw = 0, lastHeroFxDraw = 0, heroFxDirty = true;
  var lastHangarKey = '', lastBigHangarKey = '';
  // 主视觉氛围动效画在独立小 Canvas（20fps 节流），替代触发每帧样式重算的 DOM CSS 动画
  function drawHeroFx(t) {
    var c = $('heroFxCanvas');
    if (!c) return;
    var host = c.parentElement || $('stage'), cw = Math.max(1, Math.round(host.clientWidth || 600)), ch = Math.max(1, Math.round(host.clientHeight || 360));
    var dpr = Math.min(1.25, window.devicePixelRatio || 1), bw = Math.max(1, Math.round(cw * dpr)), bh = Math.max(1, Math.round(ch * dpr));
    if (c.width !== bw || c.height !== bh) { c.width = bw; c.height = bh; }
    var g = c.getContext('2d');
    g.setTransform(bw / cw, 0, 0, bh / ch, 0, 0);
    g.clearRect(0, 0, cw, ch);
    heroFxDirty = false;
    if (P.settings.reduceMotion) t = 1.4;
    var narrow = cw < 560;
    g.save(); g.globalCompositeOperation = 'lighter';
    if (window.WS_SPRITES) {
      if (narrow) {
        WS_SPRITES.fillGlow(g, cw * 0.585, ch * 0.27, ch * 0.085, ch * 0.038, '255,176,72', 0.15 + 0.05 * Math.sin(t * 4.8));
        WS_SPRITES.fillGlow(g, cw * 0.64, ch * 0.335, ch * 0.08, ch * 0.034, '255,166,60', 0.14 + 0.05 * Math.sin(t * 4.8 + 1.7));
        WS_SPRITES.fillGlow(g, cw * 0.8, ch * 0.185, ch * 0.06, ch * 0.025, '72,225,255', 0.07 + 0.03 * Math.sin(t * 2.3));
      } else {
        WS_SPRITES.fillGlow(g, cw * 0.635, ch * 0.52, ch * 0.11, ch * 0.05, '255,176,72', 0.17 + 0.05 * Math.sin(t * 4.8));
        WS_SPRITES.fillGlow(g, cw * 0.69, ch * 0.6, ch * 0.1, ch * 0.045, '255,166,60', 0.15 + 0.05 * Math.sin(t * 4.8 + 1.7));
        WS_SPRITES.fillGlow(g, cw * 0.825, ch * 0.33, ch * 0.07, ch * 0.028, '72,225,255', 0.08 + 0.03 * Math.sin(t * 2.3));
      }
    }
    var rcx = narrow ? cw * 0.63 : cw * 0.655, rcy = narrow ? ch * 0.28 : ch * 0.46, rr = narrow ? ch * 0.215 : ch * 0.43;
    g.strokeStyle = 'rgba(110,236,255,0.17)'; g.lineWidth = 1.6; g.lineCap = 'round';
    g.beginPath(); g.arc(rcx, rcy, rr, t * 0.28, t * 0.28 + 1.15); g.stroke();
    g.strokeStyle = 'rgba(255,205,110,0.15)'; g.lineWidth = 1.2;
    g.beginPath(); g.arc(rcx, rcy, rr + 7, -t * 0.18 + 2.2, -t * 0.18 + 2.85); g.stroke();
    g.strokeStyle = 'rgba(155,232,255,0.2)'; g.lineWidth = 1.1; g.beginPath();
    for (var i = 0; i < 6; i++) {
      var span = cw * 0.55, mx = cw * 0.45 + (((i * 173.3 - t * (26 + i * 5)) % span) + span) % span, my = ch * (0.1 + ((i * 37) % 17) / 100);
      g.moveTo(mx, my); g.lineTo(mx + 22 + i * 3, my - 2);
    }
    g.stroke(); g.restore();
  }
  function frame(now) {
    requestAnimationFrame(frame);
    var stepMs = lastTick ? now - lastTick : 16.67;
    lastTick = now;
    if (stepMs < 0 || stepMs > 250) stepMs = 16.67;
    if (G.state !== prevLoopState) {
      prevLoopState = G.state; frameAccum = FRAME_TARGET_MS;
      lastSimTime = now - FRAME_TARGET_MS; G.staticDirty = true;
    }

    // 机库大图弹层在首页、暂停或设置内均可打开：统一节流绘制，被完全遮挡的背景画面暂停重绘
    var bigHangarOn = overlays.hangar && !overlays.hangar.classList.contains('hidden');
    if (bigHangarOn) {
      G.staticDirty = false;
      var reduceMotionH = !!P.settings.reduceMotion;
      var bsk = skinById(hangarState.skin), bk2 = bsk.id + '|' + reduceMotionH;
      if (window.WS_SPRITES && ((!reduceMotionH && now - lastBigHangarDraw >= 33) || (reduceMotionH && bk2 !== lastBigHangarKey))) {
        WS_SPRITES.drawHangar($('hangarBigCanvas'), now / 1000, bsk);
        lastBigHangarDraw = now; lastBigHangarKey = bk2;
      }
      return;
    }

    if (G.state === 'menu') {
      var reduceMotion = !!P.settings.reduceMotion;
      // 其它弹层盖住首页时，被毛玻璃模糊的背景无需继续重绘
      if (openModalCount > 0) { G.staticDirty = false; return; }
      if (G.staticDirty || (!reduceMotion && now - lastMenuDraw >= 66)) {
        var mdt = lastMenuSim ? Math.min(0.1, (now - lastMenuSim) / 1000) : 0.016;
        lastMenuSim = now; lastMenuDraw = now;
        if (!reduceMotion) { G.time += mdt; updateStars(mdt); }
        draw();
        G.staticDirty = false;
      }
      if ((!reduceMotion && now - lastHeroFxDraw >= 50) || (reduceMotion && heroFxDirty)) {
        drawHeroFx(now / 1000);
        lastHeroFxDraw = now;
      }
      if (window.WS_SPRITES && overlays.home && !overlays.home.classList.contains('hidden')) {
        var hsk = skinOf(), hk = hsk.id + '|' + reduceMotion;
        if ((!reduceMotion && now - lastHangarDraw >= 40) || (reduceMotion && hk !== lastHangarKey)) {
          WS_SPRITES.drawHangar($('hangarCanvas'), now / 1000, hsk);
          lastHangarDraw = now; lastHangarKey = hk;
        }
      }
      return;
    }

    if (G.state === 'paused' || G.state === 'round') {
      if (G.staticDirty) { updateStars(0); draw(); G.staticDirty = false; }
      return;
    }

    if (G.state === 'over' || G.state === 'clear') {
      if (G.postFxTime > 0 && now - lastPostDraw >= 50) {
        var pdt = lastSimTime ? Math.min(0.05, (now - lastSimTime) / 1000) : 0.016;
        lastSimTime = now; lastPostDraw = now;
        G.postFxTime = Math.max(0, G.postFxTime - pdt);
        decayFx(pdt); draw(); G.staticDirty = false;
      } else if (G.postFxTime <= 0 && G.staticDirty) {
        draw(); G.staticDirty = false;
      }
      return;
    }

    if (G.state !== 'playing') return;
    // 余量累加器锁 60fps：在 90/120/144/165Hz 屏幕上稳定每秒 60 帧，而不是阈值量化掉到 40/48fps
    frameAccum = Math.min(66.7, frameAccum + stepMs);
    if (frameAccum < 15.5) return;
    frameAccum = Math.max(0, frameAccum - FRAME_TARGET_MS);
    var dt = Math.min(0.05, Math.max(0.001, (now - lastSimTime) / 1000));
    lastSimTime = now;
    if (G.hitstop > 0) {
      G.hitstop = Math.max(0, G.hitstop - dt);
      if (!G.reduceMotion) dt *= 0.22;
    }
    updateStars(dt);
    // 语音自愈：Chrome 长时间运行后 speechSynthesis 可能卡住不回调，9 秒无 onstart 才重启循环
    if (G.state === 'playing' && G.voiceOn && G.target && !G.meaningMode && !speechWarned && SPEECH_OK) {
      if (lastSpeechStart && now - lastSpeechStart > 9000 && now - lastSpeechKick > 9000) {
        lastSpeechKick = now;
        lastSpeechStart = now;
        stopSpeech();
        setTimeout(function () { if (G.state === 'playing' && G.voiceOn) restartSpeech(); }, 150);
      }
    }
    if (G.state === 'playing') {
      update(dt);
      syncCombatWidgets();
      dispScore += (G.score - dispScore) * Math.min(1, dt * 12);
      if (Math.abs(G.score - dispScore) < 1) dispScore = G.score;
      var shown = Math.round(dispScore);
      if (elScore.textContent !== String(shown)) elScore.textContent = shown;
      if (G.target) {
        if (G.target.errT > 0) slotErr = true;
        else if (slotErr) { slotErr = false; updateSlots(); }
      }
    }
    if (G.overdrive > 0 && G.state === 'playing') {
      elOd.classList.remove('hidden');
      var odPct = Math.round(Math.min(100, G.overdrive / CFG.odTime * 100));
      if (elOdFill.getAttribute('data-p') !== String(odPct)) { elOdFill.setAttribute('data-p', String(odPct)); elOdFill.style.width = odPct + '%'; }
    } else if (!elOd.classList.contains('hidden')) {
      elOd.classList.add('hidden');
    }
    if (elFieldChip) {
      var fieldOn = G.fieldSlow > 0 && G.state === 'playing';
      if (fieldOn) {
        var fm = G.combo >= CFG.fieldComboAt ? CFG.fieldSlowHi : CFG.fieldSlow;
        if (elFieldChip.getAttribute('data-m') !== String(fm)) {
          elFieldChip.setAttribute('data-m', String(fm));
          elFieldChip.innerHTML = '压制场 <b>×' + fm.toFixed(2) + '</b>';
        }
        elFieldChip.classList.remove('hidden');
      } else if (!elFieldChip.classList.contains('hidden')) {
        elFieldChip.classList.add('hidden');
      }
    }
    draw();
  }
  requestAnimationFrame(frame);
})();
