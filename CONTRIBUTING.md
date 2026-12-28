# 贡献指南 · Contributing

欢迎提交 Issue、词表修正、界面改进与功能 PR。本项目坚持**零第三方运行时依赖、纯前端、离线可玩**，请一起守住这些边界。

## 本地运行

```bash
# 方式一：浏览器直接打开 index.html（无需 Node）
# 方式二：局域网服务，默认端口 37621
node tools/serve.js
```

## 提交前自查

```bash
node tools/build.js --verify     # 内联 src/* 生成 dist/index.html 并校验关键模块
node tools/smoke.js --quick      # 13 项无头 Chrome 冒烟（需本机安装 Chrome / Edge）
node tools/smoke.js              # 全量冒烟，包含完整通关
node tools/build.js --bump       # 发版时递增补丁版本号（同步 version.js / sw.js / manifest.webmanifest）
```

版本号唯一来源是 `src/version.js`，与 `manifest.webmanifest`、`sw.js` 保持一致；发版时先 `--bump` 再更新 `docs/CHANGELOG.md`。`dist/` 已加入 `.gitignore`，不必提交打包产物；维护者发版时再生成。

## 代码约定

- **技术栈**：原生 HTML / CSS / JavaScript（Canvas 2D），不引入构建工具、框架或 CDN 依赖。
- **分层**：`index.html` 放结构；`src/style.css` 放样式与设计令牌；`src/app.js` 放逻辑；`src/books.js` / `order.js` / `dict.js` / `sent.js` 是平行数据脚本，由 `data/build_*.js` 生成，请勿手改。
- **DOM 与事件**：弹层通过 `show(el, on)` 统一切换（自动维护置顶 z-index），Esc 关闭最上层弹层；新增弹层请沿用该机制。
- **渲染性能**：避免在逐帧循环里创建渐变或触发 `shadowBlur`；背景与星空沿用离屏烘焙。
- **文案**：界面以简体中文为主，保持简短、克制；README 中英双语同步更新。

## 数据与许可

新增或替换词库/词典/例句时，请确认来源许可兼容，并在 [`NOTICE.md`](NOTICE.md) 补充署名与改动说明；原始大文件不要提交到仓库。

## 提交 PR

1. 从 `main` 建分支，一次 PR 只做一件事。
2. 描述改动动机、验证方式与截图（界面改动建议附宽屏 + 窄屏截图）。
3. 确认自查命令通过，且未引入本地绝对路径或凭据。

## 报告 Bug

使用 Bug 报告模板，尽量提供：浏览器与系统版本、视口尺寸、复现步骤、期望与实际表现、控制台报错。
