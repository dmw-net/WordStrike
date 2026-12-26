# 四六级词库数据说明

## 来源

- 仓库：[KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary)（BSD-3-Clause，Copyright (c) 2022-2026 KyleBing）
- 原始文件：`3 四级-乱序.txt`、`4 六级-乱序.txt`（制表符分隔：`word\t释义`）
- 备选来源：[RealKai42/qwerty-learner](https://github.com/RealKai42/qwerty-learner)（GPL-3.0）的 `public/dicts/CET4_T.json`、`CET6_T.json`（四级 2607 / 六级 2345 词，格式更规整但词量少）

## 本目录文件

| 文件 | 说明 |
|---|---|
| `kb_cet4.txt` / `kb_cet6.txt` | 下载的原始词表（未处理） |
| `cet4.txt` / `cet6.txt` | 清洗后的词表，`word 释义` 每行一个，可直接在游戏「词库与导入」里导入 |
| `build_cet.js` | 清洗 + 构建脚本：`node build_cet.js` 只重生成文本；`node build_cet.js --apply` 同时把词库内嵌进 `../index.html` |
| `summary.json` | 最近一次构建的统计结果 |

## 清洗规则（build_cet.js）

1. 按单词去重（原始四级文件 7508 行，去重后 4543 个词；六级 5651 行，去重后 3991 个词）。
2. 只保留纯英文字母、长度 2–12 的词：剔除含连字符的 7 + 2 个（如 up-to-date、air-conditioning），剔除超过 12 位的 73 + 98 个（如 disappointing、psychological），剔除单字母 2 个。
3. 六级中与四级重复的 1842 个词剔除，避免两个词库重复计数。
4. 释义清洗：去掉 `n. / v. / vt. / adj. / modalverb.` 等词性标记并转为分号分隔；去掉 〔…〕（…）〈…〉 等括号注释；统一标点；取前两个义项；超过 12 字时优先在标点处截断。
5. 结果：**四级 4463 词、六级 2049 词**（合计 6512 词），平均释义长度约 5.9 字。

## 重新构建

```bash
cd data
node build_cet.js            # 重新生成 cet4.txt / cet6.txt / summary.json
node build_cet.js --apply    # 同时写回 ../index.html（替换内嵌词库）
```

游戏首次加载新版本时会自动把旧存档里的精简词库升级为完整词库，并保留用户自行导入的词（`migrateBankData`）。
