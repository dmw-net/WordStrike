# 词书数据说明

## 来源

- 主来源：[KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary)（BSD-3-Clause，Copyright (c) 2022-2026 KyleBing）
- 原始文件：`1 初中-乱序.txt` ~ `7 SAT-乱序.txt`（制表符分隔：`word\t释义`），已下载到 `kb/` 并按序号重命名
- 备选来源（未内嵌，可自行导入）：[RealKai42/qwerty-learner](https://github.com/RealKai42/qwerty-learner)（GPL-3.0）的 `public/dicts/`，共 577 本词书，含红宝书、雅思王陆 807、刘洪波 538、新概念、各版教材、日语 N1–N5 等

## 本目录文件

| 文件 | 说明 |
|---|---|
| `kb/1_junior.txt` … `kb/7_sat.txt` | 下载的原始词表（未处理） |
| `books/*.txt` | 清洗后的 7 本词书，`word 释义` 每行一个，可直接在游戏「词库与导入」里导入 |
| `build_books.js` | 清洗 + 构建脚本：`node build_books.js` 只重生成文本；`node build_books.js --apply` 同时把 7 本词书写进 `../src/books.js`（`window.__BOOKS`） |
| `summary.json` | 最近一次构建的统计结果 |

## 清洗规则（build_books.js）

1. 按单词去重（保留首次出现的释义）。
2. 只保留纯英文字母、长度 2–12 的词：剔除含连字符/空格的词，剔除超过 12 位的长词，剔除单字母。
3. 释义清洗：解析并保留词性，输出 `n. 小船；轮船 v. 划船`（最多两个不同词性；vt/vi→v、interj→int、pl→n）；去掉 〔…〕（…）〈…〉 等括号注释；统一标点；每个词性下取前两个义项，首义项总长 ≤14 字、整条 ≤18 字。
4. 各词书之间**不互相去重**：游戏中启用多本词书时，`enabledPool()` 会按启用顺序自动去重（同名词只出一次）。
5. 词性覆盖率：7 本词书约 99.9% 的词带词性；无词性的词退化为纯释义。

## 构建结果

| 词书 | 原始去重 | 入库 | 剔除：非法词形 | 剔除：超 12 位 |
|---|---|---|---|---|
| 初中 junior | 1987 | **1973** | 5 | 9 |
| 高中 senior | 3743 | **3699** | 9 | 35 |
| 四级 cet4 | 4543 | **4463** | 7 | 73 |
| 六级 cet6 | 3991 | **3891** | 2 | 98 |
| 考研 kaoyan | 5047 | **4990** | 8 | 49 |
| 托福 toefl | 10367 | **9934** | 10 | 423 |
| SAT sat | 4464 | **4316** | 33 | 115 |
| 合计 | | **33266** | 74 | 802 |

## 重新构建

```bash
cd data
node build_books.js            # 重新生成 books/*.txt / summary.json
node build_books.js --apply    # 同时写回 ../src/books.js（替换 window.__BOOKS）
```

## 存档与迁移

- 词书内容以内嵌脚本 `src/books.js` 形式随页面加载，存档 `localStorage['wordstrike.v2']` 只保存「是否启用」和**用户自行导入的补充词**，不复制整本词库。
- 旧存档（`dataVer` 2 及更早）首次加载时自动迁移：把存档里的整本词库副本替换为内嵌词书，只保留不在词书里的用户自导入词（`migrateBankData`）。

## 词典数据（音标 / 考试标签 / 词形变化）

- 来源：[skywind3000/ECDICT](https://github.com/skywind3000/ECDICT)（MIT），原始文件 `kb/_ecdict.csv`（66,009,548 字节 / 770,612 行，未纳入 git，下载后务必核对大小，截断会丢失 t–z 段），可用 `curl -o data/kb/_ecdict.csv https://raw.githubusercontent.com/skywind3000/ECDICT/master/ecdict.csv` 重新下载）
- `build_dict.js`：扫描 ECDICT，按 7 本词书顺序抽取 `音标|考试标签|词形变化`，写入 `src/dict.js` 并挂到 `window.__DICT`（与 `window.__BOOKS` 平行数组，不重复存单词）
  - 考试标签压缩：z 中考 / g 高考 / 4 四级 / 6 六级 / k 考研 / t 托福 / i 雅思 / e GRE
  - 词形变化保留 s 复数 / p 过去式 / d 过去分词 / i 现在分词 / 3 三单 / r 比较级 / t 最高级，最多 4 项、总长 ≤40
- 覆盖率（33,266 条词条）：音标 32,947（99.0%）、标签 29,840（89.7%）、词形 25,646（77.1%）；仅 166 条无词典数据
- 用法：`node build_dict.js`（统计） / `node build_dict.js --apply`（写回 src/dict.js）；随后可运行 `node tools/build.js` 生成单文件发布版 `dist/index.html`

## 词频排序（战役数据）

- `build_rank.js`：扫描 `kb/_ecdict.csv`，取 `bnc`（BNC 语料库排名）优先、缺失时用 `frq`（COCA 排名）补位，生成 `src/order.js`（`window.__RANK`，与 `window.__BOOKS` 平行数组，数字越小越常用）。
- 覆盖率：初中 97.1% / 高中 96.9% / 四级 98.4% / 六级 99.4% / 考研 99.2% / 托福 94.6% / SAT 95.4%；无词频的词按字母序排在该书末尾。
- 用法：`node build_rank.js`（统计） / `node build_rank.js --apply`（写回 `src/order.js`）。

## 例句数据（英中对照）

- 来源：[Tatoeba](https://tatoeba.org/)（CC-BY 2.0 FR），下载 `eng_sentences.tsv.bz2`、`cmn_sentences.tsv.bz2`、`eng-cmn_links.tsv.bz2` 到 `data/kb/tatoeba/` 并解压（原始文件约 135MB，已加入 `.gitignore`）
- `build_sent.js`：按词库唯一词（14,031 词）匹配英中句对，过滤长度与质量，每词保留最多 2 句；输出 `src/sent.js`（`window.__SENT`）
- 覆盖率：**6,449 / 14,031 词（46.0%）**，11,133 句对，约 0.77MB；无例句的词在详情卡自动隐藏例句区块，改为展示词形变化与考试标签
- 用法：`node build_sent.js`（统计） / `node build_sent.js --apply`（写回 `src/sent.js`）
