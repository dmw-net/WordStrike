# 版本航迹 · Changelog

版本号唯一来源为 [`src/version.js`](../src/version.js)，与 [`manifest.webmanifest`](../manifest.webmanifest)、[`sw.js`](../sw.js) 同步；发版时执行 `node tools/build.js --bump` 递增补丁版本号。

## v4.1.1 · 2026-12-28
- 首页脚注与「关于 / 版本」面板新增作者署名（@dmw-net）与 GitHub 仓库 / Star 入口；README 增加 Star 徽章。

## v4.1.0 · 2026-12-28
- 新增「添加到本地」：PWA 安装到桌面 / 主屏幕，Service Worker 预缓存全部词库与代码，安装后完全离线可玩。
- 新增统一版本号与「关于 / 版本」面板：显示当前版本、构建日期、离线缓存状态与新版本提示。
- 新增 `docs/CHANGELOG.md` 与 `tools/build.js --bump` 版本维护工具。

## v4.0 · 2026-12-26
- Launchpad 重构：主视觉优先，词书/玩法/模式收敛进出击配置弹层。
- 弹层动态置顶，Esc 统一按最上层关闭；修复星图「预习本关词表」遮挡。
- 补齐 MIT LICENSE、NOTICE 第三方署名、CONTRIBUTING、CI、issue/PR 模板与中英 README。

## v3.1 · 2026-12-26
- 移动优先：窄屏「开始战斗」固定为底部吸底出击栏，适配安全区。

## v2.3 · 2026-12-26
- 词书与词库合一为单一选择维度；ECDICT 音标 / 词性 / 例句全覆盖。

## v2.0–v2.2
- P0 渲染预算整改、章节主题、HUD 图标化、战机涂装、战报图片、周挑战。

## v1.9
- 上帝模式 / 无尽模式；速度渐近封顶 210、刷新平滑趋近 0.8s。

## v1.0–v1.8
- 词频战役、关卡地图、关卡预习、打卡日历、遗忘曲线、等级预览、局域网服务。
