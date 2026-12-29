# Nova 视觉资产与生成提示词清单

本目录的 5 张正式美术资产均通过 Codex 内置图像生成工具（`image_gen`，built-in tool mode，非 CLI 回退）为本项目生成，未使用第三方图库素材。生成原图保存在工作区之外的默认生成目录；项目内最终交付物为下方列出的 WebP 文件。

为兼容根目录 `file://` 双击直开和单文件离线包，Canvas 实际绘制使用 `src/art-data.js` 中的同源 `data:` 图像（由 `node tools/build-art-data.js` 生成，`node tools/build.js` 会自动同步），避免本地图片跨域污染 Canvas 导致涂装换色或战报导出失败。CSS 背景使用本目录 WebP，并在打包 `dist/index.html` 时自动内联。

## 最终文件

| 文件 | 用途 | 尺寸 / 处理 |
| --- | --- | --- |
| `assets/art/hero-keyart.webp` | 首页 Nova 出击主视觉背景 | 1920×1080，WebP |
| `assets/art/battle-sector.webp` | 战斗深空背景、星图氛围底图与战报底图 | 1920×822，WebP |
| `assets/art/ship-player.webp` | 玩家拦截机（含 8 款换色涂装与矢量拉花） | 透明 Alpha，裁切后宽 640，WebP |
| `assets/art/ship-enemy.webp` | 敌方拦截机（运行时缓存原色 / 干扰紫等变体） | 透明 Alpha，裁切后宽 640，WebP |
| `assets/art/ship-boss.webp` | 关卡旗舰无畏舰 | 透明 Alpha，裁切后宽 960，WebP |

## 最终提示词

### 1. 首页主视觉 `hero-keyart.webp`

```text
Use case: stylized-concept
Asset type: widescreen game lobby key art background
Primary request: A premium sci-fi arcade starfighter launching through an orbital hangar gate into deep space, cinematic AAA shoot-em-up key art.
Scene/backdrop: Deep midnight navy space, colossal ring-shaped orbital launch gate glowing with cyan energy, a curved planetary horizon and subtle amber nebula clouds in the far distance. Left 48 percent of the image must be dark, calm, atmospheric negative space suitable for UI typography overlay.
Subject: One sleek futuristic interceptor starfighter with pearl-white ceramic armor, gunmetal mechanical detail, luminous cyan cockpit canopy and twin warm amber ion thrusters, banking dynamically toward the right side of the frame. Place the fighter prominently in the right 50 percent, three-quarter rear-side view, crisp heroic silhouette, glowing engine trails sweeping diagonally.
Style/medium: High-end 3D game concept art, realistic metallic and ceramic materials, cinematic lighting, subtle film grain, refined industrial design, not cartoonish.
Lighting/mood: Dramatic rim light, cyan and amber contrast against deep navy, exciting, fast, premium, aspirational.
Color palette: #060b18 deep navy, #16243b steel blue, #46e6ff electric cyan, #ffb84d solar amber, #f2f5f7 ceramic white.
Constraints: No text, no letters, no numbers, no logos, no UI, no watermark. Avoid purple-heavy synthwave palettes and avoid cluttered bright backgrounds behind the left half.
```

### 2. 深空战场背景 `battle-sector.webp`

```text
Use case: stylized-concept
Asset type: side-scrolling arcade shooter battlefield background
Primary request: A deep-space combat sector matte painting designed as a dark, uncluttered background for a fast word-shooting arcade game.
Scene/backdrop: Vast deep midnight navy cosmos with very subtle layered nebula wisps in cyan, teal and warm amber near the far right and outer corners, a distant small ringed planet near the upper-right horizon, faint orbital ring megastructure arcs, sparse tiny stars, delicate parallax dust. The central horizontal band must remain very dark and low contrast so bright projectiles, ships and word labels stay ultra-legible.
Style/medium: Premium hand-painted sci-fi game environment concept art, cinematic depth, realistic lighting, high detail only in peripheral atmosphere, restrained and clean in the center.
Lighting/mood: Moody deep-space scale, cinematic, immersive, high contrast rim glow at edges, never busy.
Color palette: #050914, #0b1528, #132740, subtle #1d6d82 cyan haze and #8a5428 amber haze.
Constraints: No spaceships, no projectiles, no text, no letters, no numbers, no HUD elements, no logos, no watermark. No bright clouds or stars in the central band. Avoid flat solid black.
```

### 3. 玩家拦截机 `ship-player.webp`（`transparent_background: true`）

生成时附第 1 张主视觉作为材质与风格参考图（明确不要求包含星门或背景）。

```text
Use case: stylized-concept
Asset type: 2D side-scrolling shoot-em-up player fighter sprite
Input images: Image 1 is a STYLE AND MATERIAL reference for the pearl-white starfighter's industrial design and cyan/amber palette only; do not include its ring gate, nebula, or background.
Primary request: Design one sleek player interceptor starfighter matching that design language, in strict horizontal side profile, nose pointing directly to the RIGHT, tail pointing directly to the LEFT.
Subject: Pearl-white ceramic armor plates, dark gunmetal frame, swept wings visible from side view, glowing cyan canopy, twin rear engines with compact cyan and amber thruster flames, orange accents. Full fighter centered and completely inside frame with generous transparent margin.
Style/medium: High-end 3D-rendered arcade game sprite, sharp clean silhouette, studio rim lighting, crisp material separation, readable at 120 px wide.
Constraints: Genuine transparent alpha background everywhere around the ship. No backdrop, no gate, no ground shadow, no outer glow field, no text, no logos, no watermark. Nose points right, not front-facing.
```

### 4. 敌方拦截机 `ship-enemy.webp`（`transparent_background: true`）

生成时附第 1 张主视觉作为渲染品质参考图（要求完全不同的暗色敌方机体，不包含星门或太空背景）。

```text
Use case: stylized-concept
Asset type: 2D side-scrolling shoot-em-up enemy interceptor sprite
Input images: Image 1 is a STYLE AND RENDER-QUALITY reference for cinematic sci-fi materials only; create a completely different dark enemy faction ship and do not include its ring gate or space background.
Primary request: One angular alien enemy interceptor starfighter in strict horizontal side profile, nose and forward cannons pointing directly to the LEFT, engines on the RIGHT.
Subject: Dark gunmetal and obsidian segmented armor, aggressive forward-swept angular fins, glowing crimson cockpit slit and crimson engine cores, compact warm red thruster flames on the right, intimidating sleek silhouette.
Style/medium: High-end 3D-rendered arcade game sprite, sharp clean silhouette, studio rim lighting, readable when scaled to 110 px wide.
Constraints: Genuine transparent alpha background everywhere around the ship. No backdrop, no ground shadow, no outer glow field, no text, no numbers, no logos, no watermark. Nose points LEFT. Full ship fully inside frame with padding. Not front-facing.
```

### 5. 关卡旗舰 `ship-boss.webp`（`transparent_background: true`）

生成时附第 1 张主视觉作为材质参考图（要求大型暗色旗舰，不包含星门或星云背景）。

```text
Use case: stylized-concept
Asset type: 2D side-scrolling shoot-em-up boss dreadnought sprite
Input images: Image 1 is a STYLE AND MATERIAL reference only; design a huge dark enemy capital ship and do not include its ring gate, nebula or background.
Primary request: One massive imposing boss battlecruiser in strict horizontal side profile, heavily armored prow and railgun barrels pointing directly to the LEFT, large engine array on the RIGHT.
Subject: Layered obsidian and dark titanium hull, heavy angular armor plates, twin forward cannons on the left, crimson reactor vents, metallic solar-gold geometric trim (no symbols), four powerful thrusters emitting orange-crimson flames on the right, command spires. Wide heavy silhouette distinct from a fighter.
Style/medium: High-end 3D-rendered arcade game boss sprite, crisp edges, industrial sci-fi detail, cinematic rim lighting, readable at 240 px wide.
Constraints: Genuine transparent alpha background everywhere around the ship. No backdrop, no ground shadow, no outer glow field, no text, no letters, no numbers, no logos, no watermark. Nose points LEFT. Entire ship fully inside frame with padding.
```

## 后期工程处理

- 使用 Pillow 将三张 RGBA 机体按 Alpha 阈值 10 裁切透明边并保留 6px 边距，转换为带 Alpha 的 WebP（quality 90）。
- 座舱换色严格限制在座舱玻璃多边形内并保留原亮度；其他涂装机身底色和明暗面板不做染色，识别色通过透明裁切的矢量机翼拉花实现。
- “苍穹蓝”跳过全部像素换色与拉花叠加，保持原始精灵图不变；“王牌白”使用珍珠银白座舱、金色拉花和香槟金尾焰。
