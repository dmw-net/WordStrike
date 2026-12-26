# 拼词战机 · Word Strike

把「听音拼写」变成射击玩法的英语单词战机游戏。单词敌机沿 5 条航道逼近，战机所在航道**循环播放**该词发音；跟着读音拼写，每敲对一个字母敌机受击减速，拼完整词直接击毁。

零外部依赖、纯前端、离线可玩，内嵌 **7 本词书 33,266 词**、音标 / 考试标签 / 词形变化与 11,133 条英中例句。

---

## 快速开始

| 方式 | 操作 | 适用 |
|---|---|---|
| **双击启动（推荐）** | 双击 `start-lan.bat` | Windows 一键起局域网服务，手机/平板同 Wi-Fi 可直接玩 |
| **本地直开** | 浏览器打开 `index.html` | 单机，无需 Node、无需联网 |
| **单文件版** | 打开 `dist/index.html` | 发给别人、拷贝到 U 盘，单文件即完整游戏 |
| **命令行服务** | `node tools/serve.js`（默认端口 `37621`，可 `node tools/serve.js 9000` 指定） | 局域网调试；服务只白名单开放 `index.html / src / data / docs` |

> 发音使用浏览器 `speechSynthesis`，推荐 Chrome / Edge；首次进入/interaction 后即可循环朗读。

---

## 怎么玩

| 按键 | 功能 |
|---|---|
| `↑` `↓` / `1`–`5` / 点击航道 | 切换战机所在航道（切换后循环朗读该航道敌机单词） |
| 直接键入字母 | 拼写当前锁定目标；每对 1 字母敌机受击减速，拼完整词击毁 |
| `Space` | 重听当前单词 |
| `Backspace` | 清空当前单词的已拼进度 |
| `Enter` | 首页出击 / 结算页进入下一关 |
| `Esc` | 关闭最上层弹层；游戏中暂停 / 恢复 |

**核心机制**
- **锁定与压制场**：拼对字母时锁定目标降到 0.28× 速，其余在场敌机也会短暂减速（×0.78，12 连击后 ×0.70）；停手约 0.7 秒恢复。
- **连击与超频**：每 10 连击得分倍率 +1（最高 ×5）；每 12 连击触发 4 秒超频，全场减速 45%、得分翻倍。
- **关卡旗舰**：打完本关词表后出现重型词舰，词为本关最长词，带 2 层护盾；每 5 关出现 3 层护盾的章末强化旗舰。
- **机制阶梯**：第 3 关双词同航道、第 7 关护航旗舰、第 9 关干扰机、第 11 关静默航道，首次出现会提示。

---

## 功能一览

- **词书战役**：7 本词书（初中 / 高中 / 四级 / 六级 / 考研 / 托福 / SAT）按 BNC/COCA 词频从高到低排序，每 20 词为一关（如四级 224 关），各词书进度独立；支持导入自定义词表（自动追加到主线末尾）。
- **三种答题模式**：显示单词 / 听力挑战（隐藏字母只听音）/ 看义拼词（给释义与词性）。
- **五种玩法**：闯关、循环精学（本关词全部掌握才算完成）、上帝模式（沙盒，无敌/冻结/调速/刷词/跳关）、无尽模式（速度与密度渐近封顶）、周挑战（每周固定种子 30 词，不影响主线）。
- **真正记住单词**：连续击毁 3 次且期间不漏线才算掌握；SM-2 简化遗忘曲线安排到期复习，漏过的词更高频回归。
- **学习闭环**：航线星图、关卡预习（连续朗读 / 遮词自测 / 标记已掌握）、单词本（错词/未掌握/已掌握 + 音标/词形/例句）、错词本复习模式、打卡日历（连续天数、补签卡、未来 7 天复习量）、学习报告、等级称号、13 项成就、每日挑战。
- **界面**：v4.0 Launchpad 极简启动页，设置收敛进「出击配置」弹层；窄屏主 CTA 固定在屏幕底部拇指热区，宽屏/横屏自适应；支持 4 种战机涂装与动效强弱切换。

---

## 目录结构

```
index.html          入口与全部 UI 结构
src/
  style.css         设计令牌与全响应式样式
  app.js            游戏主逻辑、渲染、音频、存档与界面交互
  books.js          7 本词书（window.__BOOKS）
  order.js          词频排名（window.__RANK）
  dict.js           音标/标签/词形（window.__DICT）
  sent.js           英中例句（window.__SENT）
data/
  README.md         数据来源、清洗规则与重建步骤
  build_*.js        词书/词典/词频/例句构建脚本
  books/*.txt       清洗后的词表文本
tools/
  build.js          内联 src/* 生成 dist/index.html（--verify 校验）
  serve.js          零依赖局域网静态服务
  smoke.js          无头 Chrome 冒烟回归（--quick 跳过完整通关）
start-lan.bat       Windows 双击启动局域网服务
docs/
  design-plan-v2.md 详细设计与迭代方案
```

---

## 存档与跨设备

- 进度保存在浏览器 `localStorage['wordstrike.v2']`，包含关卡星级、掌握与 SRS 状态、每日打卡、成就、设置等；词书正文不进存档。
- **设置 → 导出存档 / 导入存档** 可在设备间搬运进度（JSON 文件）。
- 局域网模式下各设备存档**各自独立**，不会自动同步；跨设备请使用导入导出。

---

## 开发命令

```bash
node tools/build.js --verify     # 生成并校验单文件 dist/index.html
node tools/serve.js              # 启动局域网服务（默认 37621）
node tools/smoke.js --quick      # 13 项快速冒烟回归
node tools/smoke.js              # 含完整通关的全量回归
```

数据重建（仅在更新词库时执行，详见 `data/README.md`）：

```bash
cd data
node build_books.js --apply      # 重建 src/books.js
node build_dict.js --apply       # 重建 src/dict.js（需 data/kb/_ecdict.csv）
node build_rank.js --apply       # 重建 src/order.js（需 data/kb/_ecdict.csv）
node build_sent.js --apply       # 重建 src/sent.js（需 data/kb/tatoeba/）
```

---

## 数据来源与许可

| 数据 | 来源 | 许可 |
|---|---|---|
| 7 本词书 | [KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary) | BSD-3-Clause |
| 音标 / 考试标签 / 词形 / BNC·COCA 词频 | [skywind3000/ECDICT](https://github.com/skywind3000/ECDICT) | MIT |
| 英中例句 | [Tatoeba](https://tatoeba.org/) | CC-BY 2.0 FR |

原始大文件（`data/kb/_ecdict.csv` 约 66MB、Tatoeba 句对约 135MB）不纳入版本库，可按 `data/README.md` 自行下载重建。

---

## 已知限制

- 语音合成与音效听感依赖浏览器/系统语音包，需在实机确认；无头环境无法验证听感。
- 暂不提供云端自动同步，跨设备通过存档 JSON 导入导出。
- 词频排序对少量冷僻词缺失 BNC/COCA 排名，按字母序排在该词书末尾。
