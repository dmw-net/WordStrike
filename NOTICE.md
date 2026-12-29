# 第三方数据与许可声明

本项目的程序代码采用 [MIT License](LICENSE)。以下内嵌与随附的数据来自第三方，分别遵循各自的许可证；使用、再分发或基于本项目二次开发时，请保留对应署名与许可声明。

## 1. 词书（7 本，33,266 词）

- **来源**：[KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary)
- **版权**：Copyright (c) 2022-2026 KyleBing
- **许可**：BSD-3-Clause
- **使用方式**：`src/books.js`（`window.__BOOKS`）、`data/books/*.txt`、`data/kb/1_junior.txt`–`7_sat.txt`
- **改动说明**：按纯英文字母 2–12 位过滤、去重、清洗释义并压缩词性；按 BNC/COCA 词频重排关卡顺序，未改写原始英文词条。

BSD-3-Clause 全文：

```
Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors
   may be used to endorse or promote products derived from this software
   without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## 2. 音标、考试标签、词形变化与词频排名

- **来源**：[skywind3000/ECDICT](https://github.com/skywind3000/ECDICT)
- **许可**：MIT
- **使用方式**：`src/dict.js`（`window.__DICT`，音标 / 考试标签 / 词形变化）与 `src/order.js`（`window.__RANK`，`bnc` 优先、`frq` 补位）
- **改动说明**：按词书词表抽取并压缩字段；考试标签简写为 `z/g/4/6/k/t/i/e`，词形变化最多保留 4 项、总长 ≤40。

MIT 全文：

```
MIT License

Copyright (c) 2016-2026 skywind3000

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 3. 英中例句（11,133 句对）

- **来源**：[Tatoeba](https://tatoeba.org/)，英语与汉语语料及 `eng-cmn_links.tsv`
- **许可**：CC-BY 2.0 FR（[许可全文](https://creativecommons.org/licenses/by/2.0/fr/legalcode)）
- **使用方式**：`src/sent.js`（`window.__SENT`），覆盖 6,449 个词条
- **署名与改动说明**：Tatoeba 项目与语料贡献者；按词表筛选英中句对，过滤长度与质量后每词保留最多 2 句，未改写原句文本。

> 原始语料（ECDICT CSV、Tatoeba TSV）体积较大，未纳入版本库；如需重建，请按 [`data/README.md`](data/README.md) 下载。

## 4. 内嵌拉丁显示字体

- **Barlow Condensed**
  - 版权：Copyright 2017 The Barlow Project Authors（https://github.com/jpt/barlow）
  - 许可：SIL Open Font License 1.1；完整许可文本随附于 [`assets/fonts/OFL-BarlowCondensed.txt`](assets/fonts/OFL-BarlowCondensed.txt)
  - 使用方式：本地 `woff2` 子集（600 / 700 / 800），经 `src/art-data.js` 以同源 data URI 内嵌，用于关卡数字、HUD 分数、英文单词和英文标题。
- **Chakra Petch**
  - 版权：Copyright 2018 The Chakra Petch Project Authors（https://github.com/m4rc1e/Chakra-Petch）
  - 许可：SIL Open Font License 1.1；完整许可文本随附于 [`assets/fonts/OFL-ChakraPetch.txt`](assets/fonts/OFL-ChakraPetch.txt)
  - 使用方式：本地 `woff2` 子集（600 / 700），用于英文徽标与技术标注；不包含中文字形，中文回退到系统字体。

两款字体均保留原始字体名称与未修改的字体文件子集（仅按 Latin 子集分发），不单独收费售卖字体本身。

## 5. 原创视觉资产

`assets/art/*.webp` 是本项目专门生成的原创科幻主视觉与机体立绘，不含第三方商标或文字；生成提示词与后期处理记录见 [`assets/art/PROMPTS.md`](assets/art/PROMPTS.md)。后续换色、拉花与缓存变体在运行时本地生成。
