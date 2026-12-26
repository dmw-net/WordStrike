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
| `build_books.js` | 清洗 + 构建脚本：`node build_books.js` 只重生成文本；`node build_books.js --apply` 同时把 7 本词书内嵌进 `../index.html`（`window.__BOOKS`） |
| `summary.json` | 最近一次构建的统计结果 |

## 清洗规则（build_books.js）

1. 按单词去重（保留首次出现的释义）。
2. 只保留纯英文字母、长度 2–12 的词：剔除含连字符/空格的词，剔除超过 12 位的长词，剔除单字母。
3. 释义清洗：去掉 `n. / v. / vt. / adj. / modalverb.` 等词性标记并转为分号分隔；去掉 〔…〕（…）〈…〉 等括号注释；统一标点；取前两个义项；超过 12 字时优先在标点处截断。
4. 各词书之间**不互相去重**：游戏中启用多本词书时，`enabledPool()` 会按启用顺序自动去重（同名词只出一次）。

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
node build_books.js --apply    # 同时写回 ../index.html（替换 window.__BOOKS）
```

## 存档与迁移

- 词书内容内嵌在 `index.html`，存档 `localStorage['wordstrike.v2']` 只保存「是否启用」和**用户自行导入的补充词**，不复制整本词库。
- 旧存档（`dataVer` 2 及更早）首次加载时自动迁移：把存档里的整本词库副本替换为内嵌词书，只保留不在词书里的用户自导入词（`migrateBankData`）。
