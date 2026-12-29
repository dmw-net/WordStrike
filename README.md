# 拼词战机 · Word Strike

![logo](assets/logo.svg) **简体中文** | [English](README_EN.md)　·　[**在线试玩 →**](https://wordstrike.2025521.xyz)

[![100% 本地运行](assets/badges/local.svg)](#数据与隐私) [![33,266 词 · 7 词书](assets/badges/words.svg)](#核心能力) [![零依赖 · 离线可玩](assets/badges/zero.svg)](#双击出击) [![v4.2.0 · 可安装](assets/badges/ver-41.svg)](#添加到本地与版本号) [![GitHub stars](https://img.shields.io/github/stars/dmw-net/WordStrike?style=social)](https://github.com/dmw-net/WordStrike/stargazers)


作者 [@dmw-net](https://github.com/dmw-net/WordStrike) · 开源仓库 [dmw-net/WordStrike](https://github.com/dmw-net/WordStrike) · 喜欢的话点个 ★ Star 支持一下。

把「听音拼写」变成一场空战：单词敌机沿 5 条航道逼近，战机所在航道循环朗读该词，拼对一个字母就打一发减速弹，拼完整词直接击落。

> **不止是套了层皮的背词软件。** 用「听 → 辨 → 拼 → 击落 → 复习」的闭环，把单词打进肌肉记忆。

<p align="center">
  <img src="assets/screenshots/home-desktop.png" width="620" alt="桌面启动页" />
  <img src="assets/screenshots/home-mobile.png" width="210" alt="手机竖屏首页" />
</p>
<p align="center">宽屏雷达战术台 · 窄屏底部出击栏 · <a href="assets/screenshots/gameplay.png">实战界面</a> · <a href="assets/screenshots/star-chart.png">航线星图</a></p>

### 45 秒宣传片

<p align="center">
  <video src="https://github.com/dmw-net/WordStrike/releases/download/v4.2.0/wordstrike-launch-film-45s-1080p60.mp4" controls width="720" poster="assets/promo-cover.jpg"></video>
</p>
<p align="center">45 秒 · 1080p60 · <a href="https://github.com/dmw-net/WordStrike/releases/download/v4.2.0/wordstrike-launch-film-45s-1080p60.mp4">下载视频</a> · <a href="https://github.com/dmw-net/WordStrike/releases/tag/v4.2.0">Release 页</a></p>

---

## 添加到本地与版本号 <img src="assets/rails/p-launch.svg" width="28" height="28" alt="" />

在 `https://wordstrike.2025521.xyz` 或 `localhost` 打开时，首页「添加到本地」按钮可把应用**安装到桌面 / 主屏幕**（PWA），Service Worker 会预缓存 7 本词书与全部代码，装完后断网也能玩；点击首页右下角版本号可查看构建日期、离线缓存状态与新版本提示。

版本号由 `src/version.js` 统一管理，与 `manifest.webmanifest`、`sw.js` 同步：发版执行 `node tools/build.js --bump`，详见 [CHANGELOG](CHANGELOG.md)。单文件 `dist/index.html` 本身就是离线版，无需安装。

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

服务零依赖，只白名单开放 `index.html / src / data / docs`；终端会打印本机与局域网访问地址。端口 `37621` 特意避开常见服务端口。

## 核心能力 <img src="assets/rails/p-core.svg" width="28" height="28" alt="" />
**界面主题**　设置页提供 6 套星域预设（训练空域琥珀 / 磁暴带紫 / 冰晶星云青 / 熔核战区橙红 / 深空回廊玫红 / 星门边界蓝），一键切换 UI 配色并随存档保存；战斗画布按关卡独立换色，互不影响。

**章节主题**　每 5 关进入新空域，依次经历训练空域、磁暴带、冰晶星云、熔核战区、深空回廊、星门边界 6 套配色，战斗背景、航道、雷达与配乐调性随之变化，循环推进。

**航道交火**　锁定目标每拼对 1 字母降到 0.28× 速，其余在场敌机也吃 ×0.78 压制场；12 连击触发 4 秒超频，全场减速 45%、得分翻倍。旗舰带护盾，第 3 / 7 / 9 / 11 关逐步引入双词同航道、护航、干扰、静默航道。

**词书战役**　7 本词书（初中 / 高中 / 四级 / 六级 / 考研 / 托福 / SAT）共 **33,266 词**，按 BNC / COCA 词频从高到低每 20 词切一关（默认六级 195 关），各书进度独立；自定义词表导入后自动并入主线末尾。

**真正记住**　连续击毁 3 次且期间不漏线才算掌握；SM-2 简化遗忘曲线安排到期复习，漏词更高频回归。支持显示单词 / 听力挑战 / 看义拼词三种答题模式。

**五种玩法**　闯关 · 循环精学 · 上帝模式（沙盒，无敌/冻结/调速/刷词/跳关）· 无尽模式（速度渐近封顶）· 周挑战（固定种子 30 词）。

**学习闭环**　航线星图 · 关卡预习（连续朗读 / 遮词自测）· 单词本（音标 / 词形 / 英中例句）· 错词本复习 · 打卡日历与补签 · 未来 7 天复习量 · 学习报告 · 等级称号 · 13 项成就 · 每日挑战。

[数据重建](data/README.md)　·　[贡献指南](CONTRIBUTING.md)　·　[键位速查](#键位速查)

[贡献指南](CONTRIBUTING.md)　·　[MIT 许可证](LICENSE)　·　[第三方数据署名](NOTICE.md)

## 数据与隐私 <img src="assets/rails/p-shield.svg" width="28" height="28" alt="" />
**纯本地运行，不联网、不上传、不 tracking。** 浏览器打开即用，没有账号、没有服务器、没有埋点。

- 进度保存在 `localStorage['wordstrike.v2']`，只存关卡星级、掌握与复习状态、打卡、成就与设置；词书正文不进存档。
- 局域网服务只提供静态文件，不写日志、不收集任何数据；各设备存档**各自独立**，不会自动同步。
- 发音依赖浏览器与系统语音包，听感因设备而异；**云端自动同步未启用**，跨设备请用「设置 → 导出存档 / 导入存档」搬运 JSON。
- 导入的自定义词、导出的存档都在你自己的设备上，请自行备份。

## 键位速查 <img src="assets/rails/p-keys.svg" width="28" height="28" alt="" />
| 按键                       | 功能                    |
| ------------------------ | --------------------- |
| `↑` `↓` / `1`–`5` / 点击航道 | 切换战机航道，切换后循环朗读该航道敌机单词 |
| 直接键入字母                   | 拼写锁定目标；拼对减速，拼完整词击毁    |
| `Space`                  | 重听当前单词                |
| `Backspace`              | 清空当前单词已拼进度            |
| `Enter`                  | 首页出击 / 结算页继续          |
| `Esc`                    | 关闭最上层弹层；游戏中暂停 / 恢复    |

## 开发与自查 <img src="assets/rails/p-tool.svg" width="28" height="28" alt="" />
源码分层清晰，零第三方运行时依赖；改完执行下面两条即可确认无回归：

```bash
node tools/build.js --verify     # 内联 src/* 生成 dist/index.html 并校验
node tools/smoke.js --quick      # 无头 Chrome 跑 13 项快速冒烟
node tools/smoke.js              # 含「完整通关」的全量回归
```

- 界面与样式：`index.html` + `src/style.css`（v4.0 Launchpad，设置收敛进出击配置弹层；窄屏主 CTA 吸底）
- 逻辑与数据：`src/app.js` + `src/books.js` / `order.js` / `dict.js` / `sent.js`
- 数据重建脚本与原始语料说明见 [`data/README.md`](data/README.md)

## 数据来源与许可 <img src="assets/rails/p-license.svg" width="28" height="28" alt="" />
| 数据                           | 来源                                                                            | 许可           |
| ---------------------------- | ----------------------------------------------------------------------------- | ------------ |
| 7 本词书（33,266 词）              | [KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary) | BSD-3-Clause |
| 音标 / 考试标签 / 词形 / BNC·COCA 词频 | [skywind3000/ECDICT](https://github.com/skywind3000/ECDICT)                   | MIT          |
| 英中例句（11,133 句对）              | [Tatoeba](https://tatoeba.org/)                                               | CC-BY 2.0 FR |

原始大文件（`_ecdict.csv` 约 66MB、Tatoeba 句对约 135MB）不纳入版本库，可按 [`data/README.md`](data/README.md) 自行下载重建。

## 版本航迹 <img src="assets/rails/p-star.svg" width="28" height="28" alt="" />
- **v4.1**　PWA 本地安装 + 全量离线缓存；统一版本号与更新提示、版本维护工具
- **v4.0**　Launchpad 重构：主视觉优先，设置收敛进出击配置弹层；弹层动态置顶、Esc 统一按最上层关闭
- **v3.1**　移动优先：窄屏「开始战斗」改为底部吸底出击栏，适配安全区
- **v2.3**　词书与词库合一为单一选择维度；ECDICT 音标 / 词性 / 例句全覆盖
- **v2.0–v2.2**　P0 渲染预算优化、章节主题、HUD 图标化、涂装、战报图片、周挑战
- **v1.9**　上帝模式 / 无尽模式；速度渐近封顶 210、刷新平滑趋近 0.8s
- **v1.0–v1.8**　词频战役、关卡地图、预习、日历打卡、遗忘曲线、等级预览、局域网服务
