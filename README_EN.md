# Word Strike · 拼词战机

<img src="assets/logo.svg" width="40" align="absmiddle" alt="logo" /> English | [简体中文](README.md)　·　[**Play Online →**](https://wordstrike.2025521.xyz)

<img src="assets/badges/local-en.svg" height="20" alt="100% Local" /> <img src="assets/badges/words-en.svg" height="20" alt="33,266 Words · 7 Books" /> <img src="assets/badges/zero-en.svg" height="20" alt="Zero Dependencies" /> <img src="assets/badges/ver-41.svg" height="20" alt="v5.0.0 · Installable" /> <img src="https://img.shields.io/github/stars/dmw-net/WordStrike?style=social" height="20" alt="GitHub stars" />

By [@dmw-net](https://github.com/dmw-net/WordStrike) · Open source at [dmw-net/WordStrike](https://github.com/dmw-net/WordStrike) · ★ Star the repo if you like it.

Turn "listen and spell" into an air battle: word enemies fly in along 5 lanes, your fighter loops the pronunciation of the word in its lane, and every letter you type fires back as a letter bullet.

<p align="center">
  <img src="assets/screenshots/home-desktop.png" width="620" alt="Desktop launchpad" />
  <img src="assets/screenshots/home-mobile.png" width="210" alt="Mobile launchpad" />
</p>
<p align="center">Nova orbital command deck · first-screen mobile launch & tactical keypad · <a href="assets/screenshots/gameplay.png">In-game view</a> · <a href="assets/screenshots/star-chart.png">Star chart</a> · <a href="assets/screenshots/hangar.png">Hangar</a></p>

### Shoot the Words Down

https://github.com/user-attachments/assets/fa2cf701-df6f-4d9d-9bb8-80e297bdb88d

<p align="center">45s · 1080p60 · <a href="https://github.com/dmw-net/WordStrike/releases/download/v4.2.0/wordstrike-launch-film-45s-1080p60.mp4">Download MP4</a></p>
<p align="center">Note: the linked film shows v4.2; see the v5.0 Nova screenshots above for the current UI.</p>

---

## Install Locally and Versioning <img src="assets/rails/p-launch.svg" width="28" height="28" alt="" />

**Add to Local** on the home screen installs Word Strike as a PWA with full offline caching. Tap the version number for build date and cache status. Release with `node tools/build.js --bump` — see [CHANGELOG](CHANGELOG.md).

## Launch in One Click <img src="assets/rails/p-launch.svg" width="28" height="28" alt="" />

**No install required.** Pick any of three ways to take off.

- **Windows double-click**　Double-click [`start-lan.bat`](start-lan.bat). It starts a local server and prints the LAN URL; open `http://localhost:37621` in your browser, and phones/tablets on the same Wi-Fi can join directly.
- **Single-file build**　Open [`dist/index.html`](dist/index.html). All code, wordbooks, phonetics and example sentences are inlined into one HTML file — send it to a friend or drop it on a USB stick and play.
- **Straight from source**　Open [`index.html`](index.html) in a browser. No Node, no server, no internet; ideal while tweaking code.

> Pronunciation uses the browser's `speechSynthesis` with the system voice pack. Chrome / Edge recommended; looping starts after the first interaction.

## Play over LAN <img src="assets/rails/p-lan.svg" width="28" height="28" alt="" />

Phones in landscape, tablets, and laptops on the same Wi-Fi each play independently without sharing progress.

```bash
node tools/serve.js              # default port 37621
node tools/serve.js 9000         # custom port if occupied
```

Zero-dependency static server, whitelisted to `index.html / src / data / assets / icons` only. It prints both local and LAN URLs.

## Core Features <img src="assets/rails/p-core.svg" width="28" height="28" alt="" />

**Nova Combat & Aegis Pulse**　Original orbital key art and high-detail fighter sprites, immediate opening formations, plasma letter tracers, lock-on beams and Overdrive. Correct letters charge **Aegis Pulse** (`Shift` / `Tab` — never competing with spelling keys): push back and slow enemies and absorb the next breach without losing a life or your combo. Music ducks automatically while pronunciation plays.

**Cores, Skins & Supply Drops**　Earn alloy cores from kills, combos, bosses, daily missions, first-win-of-day and sector supply chests. Preview 8 clean white-ceramic liveries live in the hangar and unlock them via pilot level or cores; star chests reward replaying for 3-star stages.

**Wordbook Campaigns**　7 books, 33,266 words sorted by frequency, CET-6 by default, plus custom word lists.

**Actually Remember Words**　Mastery tracking and a spaced-repetition curve schedule reviews across three modes: show word / listening / meaning-to-spelling.

**Modes & Tools**　Campaign · Loop Mastery · God Mode · Endless · Weekly Challenge, with star chart, preview, notebook, calendar and study reports.

[Data rebuild](data/README.md)　·　[Contributing](CONTRIBUTING.md)　·　[MIT License](LICENSE)　·　[Third-party Notices](NOTICE.md)

## Data and Privacy <img src="assets/rails/p-shield.svg" width="28" height="28" alt="" />

**Runs locally, never phones home, no tracking.** No account, no server, no telemetry.

- Progress is stored in `localStorage['wordstrike.v2']` — stage stars, mastery/SRS state, check-ins, cores and skin unlocks, chest claims, achievements and settings. Wordbook contents are not duplicated in the save.
- The LAN server only serves static files, writes no logs and collects nothing; **each device keeps its own save** with no automatic sync.
- Pronunciation depends on the browser and system voice pack, so audio quality varies by device. **Cloud sync is not enabled**; use *Settings → Export Save / Import Save* to move a JSON save between devices.
- Imported words and exported saves stay on your machine — back them up yourself.

## Controls <img src="assets/rails/p-keys.svg" width="28" height="28" alt="" />

| Key | Action |
| --- | --- |
| `↑` `↓` / `1`–`5` / click lane | Move fighter (`↑` `↓` wrap at top/bottom) |
| Type letters | Spell and fire letter bullets |
| `Shift` / `Tab` / shield button | Fire Aegis Pulse when fully charged |
| `Space` / `Backspace` | Replay / clear current word |
| `Enter` / `Esc` | Launch / pause or close overlay |

On touch devices in portrait, an on-screen tactical keypad avoids covering the battlefield with the OS keyboard; tap `ABC` to switch to the system keyboard.

## Development and Checks <img src="assets/rails/p-tool.svg" width="28" height="28" alt="" />

Layered source, zero third-party runtime dependencies. After editing, run:

```bash
node tools/build.js --verify     # sync embedded art/fonts and inline dist/index.html
node tools/smoke.js --quick      # 20 headless Chrome smoke checks
node tools/smoke.js              # full suite including a complete stage clear
node tools/perf.js --budget      # 4x CPU-throttled headless benchmark + perf budget gate (Chrome/Edge)
```

- Benchmark & budget: `node tools/perf.js` injects probes into a temp copy and runs an isolated Chrome profile (never touches your daily browser data). Options: `--cpu-rate=1` (no throttle), `--json=report.json` (write report), `--root=<dir>` (benchmark another source tree for A/B comparison). `--budget` enforces: zero wordbooks sorted synchronously at boot, `measureText <= 2` and new gradients `<= 4` per steady combat frame, `drawImage <= 20`, menu background redraws `<= 25/s` with `<= 5ms` layout and zero running CSS animations, and `<= 150` retained DOM nodes after repeated modal open/close cycles.
- UI & styling: `index.html` + `src/style.css` + `src/nova.css` (Nova v5 theme and responsive layer)
- Sprites & art: `src/sprites.js` + generated `src/art-data.js` (keeps `file://` canvases origin-clean); prompts and pipeline notes in `assets/art/PROMPTS.md`
- Logic & data: `src/app.js` + `src/books.js` / `order.js` / `dict.js` / `sent.js`
- Data pipeline and raw corpus notes: [`data/README.md`](data/README.md)

## Data Sources and Licenses <img src="assets/rails/p-license.svg" width="28" height="28" alt="" />

| Data                                                 | Source                                                                        | License      |
| ---------------------------------------------------- | ----------------------------------------------------------------------------- | ------------ |
| 7 wordbooks (33,266 words)                           | [KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary) | BSD-3-Clause |
| Phonetics / exam tags / inflections / BNC·COCA ranks | [skywind3000/ECDICT](https://github.com/skywind3000/ECDICT)                   | MIT          |
| Bilingual examples (11,133 pairs)                    | [Tatoeba](https://tatoeba.org/)                                               | CC-BY 2.0 FR |
| Display fonts Barlow Condensed / Chakra Petch        | Google Fonts (local Latin subsets, OFL texts in `assets/fonts/`)              | SIL OFL 1.1 |

Large raw corpora (`_ecdict.csv` ~66 MB, Tatoeba pairs ~135 MB) are not committed; see [`data/README.md`](data/README.md) to download and rebuild.

## Changelog <img src="assets/rails/p-star.svg" width="28" height="28" alt="" />

- **v5.0.1**　Startup and render performance overhaul: lazy, zero-sort boot; zero `measureText`/new gradients per steady combat frame; ~half menu idle CPU; modal DOM cleanup; new `tools/perf.js` benchmark + budget gate
- **v5.0**　Nova visual overhaul and ship sprites; Aegis Pulse skill; cores, 8-skin hangar, sector chests and first-win rewards; redesigned debrief and star chart; touch keypad and compact landscape layout
- **v4.3**　Wrap-around lanes, glowing letter bullets, embedded launch film and slimmer README
- **v4.1**　PWA local install with full offline cache; unified versioning and update notices
- **v4.0**　Launchpad rebuild: hero-first home, settings moved to Mission Setup; dynamic overlay stacking and unified topmost-overlay Esc handling
- **v3.1**　Mobile-first layout: bottom-docked "Start Battle" bar with safe-area support on narrow screens
- **v2.3**　Merged wordbook and word bank into one dimension; full ECDICT phonetics / POS / bilingual examples
- **v2.0–v2.2**　P0 render budget, chapter themes, icon HUD, ship skins, image battle reports, weekly challenge
- **v1.9**　God Mode / Endless Mode; asymptotic speed cap 210 and smooth spawn interval approaching 0.8s
- **v1.0–v1.8**　Frequency-based campaigns, star chart, stage preview, check-in calendar, forgetting curve, rank preview, LAN server
