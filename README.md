# 拼词战机 · Word Strike

|                                         |                                                                        |
| --------------------------------------- | ---------------------------------------------------------------------- |
| ![logo](assets/logo.svg)<br /> **简体中文** | [English](README_EN.md)　·　[**在线试玩 →**](https://wordstrike.2025521.xyz) |

<img src="assets/badges/local.svg" height="20" alt="100% 本地运行" /> <img src="assets/badges/words.svg" height="20" alt="33,266 词 · 7 词书" /> <img src="assets/badges/zero.svg" height="20" alt="零依赖 · 离线可玩" /> <img src="assets/badges/ver-41.svg" height="20" alt="v5.0.0 · 可安装" /> <img src="https://img.shields.io/github/stars/dmw-net/WordStrike?style=social" height="20" alt="GitHub stars" />

作者 [@dmw-net](https://github.com/dmw-net/WordStrike) · 开源仓库 [dmw-net/WordStrike](https://github.com/dmw-net/WordStrike) · 喜欢的话点个 ★ Star 支持一下。

把「听音拼写」变成一场空战：单词敌机沿 5 条航道逼近，战机所在航道循环朗读该词，每拼对一个字母就射出字母弹，拼完整词直接击落。

<p align="center">  
  <img src="assets/screenshots/home-desktop.png" width="620" alt="桌面启动页" />  
  <img src="assets/screenshots/home-mobile.png" width="210" alt="手机竖屏首页" />  
</p>  
<p align="center">Nova 深空指挥舱 · 手机首屏出击与战术键盘 · [实战画面](assets/screenshots/gameplay.png) · [航线星图](assets/screenshots/star-chart.png) · [战机机库](assets/screenshots/hangar.png)</p>

### 把单词，打下来

<https://github.com/user-attachments/assets/0ead834c-b369-4623-9f14-a27974c6df73>

<p align="center">1080p60</p>

---

## 添加到本地与版本号 <img src="assets/rails/p-launch.svg" width="28" height="28" alt="" />

首页「添加到本地」可把应用装到桌面 / 主屏幕（PWA），装完断网也能玩；右下角版本号可看构建日期与离线缓存状态。发版执行 `node tools/build.js --bump`，详见 [CHANGELOG](CHANGELOG.md)。

## 双击出击 <img src="assets/rails/p-launch.svg" width="28" height="28" alt="" />

**不想装任何东西？** 三条路径，挑一条起飞。

- **Windows 双击启动**　双击 [`start-lan.bat`](start-lan.bat)，自动起本地服务并打印局域网地址；浏览器打开 `http://localhost:37621` 即可，同 Wi-Fi 的手机、平板可直接访问。
- **单文件版**　直接打开 [`dist/index.html`](dist/index.html)。所有代码、词书、音标、例句全部内联在一个 HTML 里，发给别人、拷进 U 盘都能玩。
- **源码直开**　用浏览器打开 [`index.html`](index.html)，无需 Node、无需服务器、无需联网，适合改代码边调边玩。

> 发音由浏览器 `speechSynthesis` 调用系统语音包，推荐 Chrome / Edge；首次交互后即可循环朗读。

## 局域网同玩 <img src="assets/rails/p-lan.svg" width="28" height="28" alt="" />

同一 Wi-Fi 下，手机横屏、平板、电脑各玩各的，进度互不干扰。

```bash
node tools/serve.js              # 默认端口 37621
node tools/serve.js 9000         # 端口被占用时自定义
```

服务零依赖，只白名单开放 `index.html / src / data / assets / icons`；终端会打印本机与局域网访问地址。

## 核心能力 <img src="assets/rails/p-core.svg" width="28" height="28" alt="" />

**Nova 空战与护盾脉冲**　原创星环主视觉与高精度机体立绘；开局编队即刻接敌、字母等离子弹、锁定光束与连击超频。拼对字母积蓄「护盾脉冲」（`Shift` / `Tab`，不占用任何拼写字母），击退减速敌机并拦截下一次漏线、保留连击；朗读时背景音乐自动压低，听音更清楚。

**星核与涂装收集**　击毁、连击、破旗、每日任务、首胜与星域补给都会产出星核；机库 8 款涂装可实时预览，支持等级免费解锁或星核提前解锁。每日满勤箱、首胜奖励与星数补给箱构成短中长期目标。

**词书战役**　7 本词书 33,266 词按词频分关，默认六级，支持导入自定义词表。

**记得住**　掌握判定与遗忘曲线安排复习，提供显示单词 / 听力挑战 / 看义拼词三种模式。

**玩法与工具**　闯关 · 循环精学 · 上帝模式 · 无尽 · 周挑战，配可预览未来星域的星图、补给领取、预习、单词本、日历与学习报告；手机竖屏内置可切换系统键盘的战术键盘。

[数据重建](data/README.md)　·　[贡献指南](CONTRIBUTING.md)　·　[MIT 许可证](LICENSE)　·　[第三方数据署名](NOTICE.md)

## 数据与隐私 <img src="assets/rails/p-shield.svg" width="28" height="28" alt="" />

**纯本地运行，不联网、不上传、不 tracking。** 浏览器打开即用，没有账号、没有服务器、没有埋点。

- 进度保存在 `localStorage['wordstrike.v2']`，只存关卡星级、掌握与复习状态、打卡、星核与涂装解锁、补给领取、成就与设置；词书正文不进存档。
- 局域网服务只提供静态文件，不写日志、不收集任何数据；各设备存档**各自独立**，不会自动同步。
- 发音依赖浏览器与系统语音包，听感因设备而异；**云端自动同步未启用**，跨设备请用「设置 → 导出存档 / 导入存档」搬运 JSON。
- 导入的自定义词、导出的存档都在你自己的设备上，请自行备份。

## 键位速查 <img src="assets/rails/p-keys.svg" width="28" height="28" alt="" />

| 按键                       | 功能                        |
| ------------------------ | ------------------------- |
| `↑` `↓` / `1`–`5` / 点击航道 | 换道（`↑` `↓` 首尾循环）          |
| 键入字母                     | 拼写并射出字母弹                  |
| `Shift` / `Tab` / 点击右上护盾 | 能量满时释放护盾脉冲（击退减速 + 抵挡一次漏线） |
| `Space` / `Backspace`    | 重听 / 清空当前单词               |
| `Enter` / `Esc`          | 出击 / 暂停或关闭弹层              |

触屏设备竖屏默认显示底部战术键盘；点顶部 `ABC` 可在「战术键盘」与「系统键盘」间切换，点航道区域直接换道。

## 开发与自查 <img src="assets/rails/p-tool.svg" width="28" height="28" alt="" />

源码分层清晰，零第三方运行时依赖；改完执行下面两条即可确认无回归：

```bash
node tools/build.js --verify     # 同步内嵌美术数据，内联生成 dist/index.html 并校验
node tools/smoke.js --quick      # 无头 Chrome 跑 20 项快速冒烟
node tools/smoke.js              # 含「完整通关」的全量回归
node tools/perf.js --budget      # 4× CPU 降速无头基准 + 确定性性能预算门禁（需本机 Chrome/Edge）
```

- 性能基准与预算：`node tools/perf.js` 在临时目录注入探针并用独立 Chrome Profile 测量，不触碰日常浏览器数据；支持 `--cpu-rate=1`（不降速）、`--json=report.json`（导出报告）、`--root=<dir>`（指定被测目录，便于旧版与新版 A/B 对比）。`--budget` 校验：启动同步排序词书数为 0、稳态战斗每帧 `measureText ≤ 2` 且新建渐变 `≤ 4`、整屏/精灵 blit `≤ 20`、首页后台每秒重绘 `≤ 25` 且同步布局 `≤ 5ms` 且运行中的 CSS 动画为 0、弹层反复开关后常驻 DOM 增长 `≤ 150`。
- 界面与样式：`index.html` + `src/style.css`（基础组件）+ `src/nova.css`（Nova v5 视觉与响应式覆盖层）
- 视觉与精灵：`src/sprites.js`（机体渲染、座舱保色换色、矢量拉花与机库动画）+ `src/art-data.js`（由 `node tools/build-art-data.js` 自动生成，构建脚本会自动同步）；原始美术、提示词见 [`assets/art/PROMPTS.md`](assets/art/PROMPTS.md)
- 逻辑与数据：`src/app.js` + `src/books.js` / `order.js` / `dict.js` / `sent.js`；内嵌字体许可见 [`NOTICE.md`](NOTICE.md)
- 数据重建脚本与原始语料说明见 [`data/README.md`](data/README.md)

## 数据来源与许可 <img src="assets/rails/p-license.svg" width="28" height="28" alt="" />

| 数据                                   | 来源                                                                            | 许可           |
| ------------------------------------ | ----------------------------------------------------------------------------- | ------------ |
| 7 本词书（33,266 词）                      | [KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary) | BSD-3-Clause |
| 音标 / 考试标签 / 词形 / BNC·COCA 词频         | [skywind3000/ECDICT](https://github.com/skywind3000/ECDICT)                   | MIT          |
| 英中例句（11,133 句对）                      | [Tatoeba](https://tatoeba.org/)                                               | CC-BY 2.0 FR |
| 显示字体 Barlow Condensed / Chakra Petch | Google Fonts（本地 Latin 子集，OFL 全文见 `assets/fonts/`）                             | SIL OFL 1.1  |

原始大文件（`_ecdict.csv` 约 66MB、Tatoeba 句对约 135MB）不纳入版本库，可按 [`data/README.md`](data/README.md) 自行下载重建。

## 版本航迹 <img src="assets/rails/p-star.svg" width="28" height="28" alt="" />

- **v5.0.1**　启动与渲染性能优化：词书免排序懒加载、稳态战斗每帧 `measureText`/新建渐变清零、首页挂机功耗减半、重型弹层关闭释放 DOM；新增 `tools/perf.js` 基准与预算门禁
- **v5.0**　Nova 视觉与机体立绘重构；护盾脉冲主动技能；星核、8 款涂装、星域补给与首胜闭环；结算/星图重做；触屏战术键盘与横屏专用布局
- **v4.3**　航道循环换道、发光字母弹、宣传片内嵌与 README 精简
- **v4.1**　PWA 本地安装 + 全量离线缓存；统一版本号与更新提示、版本维护工具
- **v4.0**　Launchpad 重构：主视觉优先，设置收敛进出击配置弹层；弹层动态置顶、Esc 统一按最上层关闭
- **v3.1**　移动优先：窄屏「开始战斗」改为底部吸底出击栏，适配安全区
- **v2.3**　词书与词库合一为单一选择维度；ECDICT 音标 / 词性 / 例句全覆盖
- **v2.0–v2.2**　P0 渲染预算优化、章节主题、HUD 图标化、涂装、战报图片、周挑战
- **v1.9**　上帝模式 / 无尽模式；速度渐近封顶 210、刷新平滑趋近 0.8s
- **v1.0–v1.8**　词频战役、关卡地图、预习、日历打卡、遗忘曲线、等级预览、局域网服务
