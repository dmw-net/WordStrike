# Word Strike · 拼词战机

![logo](assets/logo.svg) English | [简体中文](README.md)　·　[**Play Online →**](https://wordstrike.2025521.xyz)

[![100% Local](assets/badges/local-en.svg)](#data-and-privacy) [![33,266 Words · 7 Books](assets/badges/words-en.svg)](#core-features) [![Zero Dependencies](assets/badges/zero-en.svg)](#launch-in-one-click) [![v4.2.0 · Installable](assets/badges/ver-41.svg)](#install-locally-and-versioning) [![GitHub stars](https://img.shields.io/github/stars/dmw-net/WordStrike?style=social)](https://github.com/dmw-net/WordStrike/stargazers)


By [@dmw-net](https://github.com/dmw-net/WordStrike) · Open source at [dmw-net/WordStrike](https://github.com/dmw-net/WordStrike) · ★ Star the repo if you like it.

Turn "listen and spell" into an air battle: word enemies fly in along 5 lanes, your fighter loops the pronunciation of the word in its lane, every correct letter lands a slowing hit, and finishing the word destroys it.

> **More than a vocabulary app with a skin.** A closed loop of *listen → distinguish → spell → shoot down → review* drives words into muscle memory.

<p align="center">
  <img src="assets/screenshots/home-desktop.png" width="620" alt="Desktop launchpad" />
  <img src="assets/screenshots/home-mobile.png" width="210" alt="Mobile launchpad" />
</p>
<p align="center">Radar launchpad · bottom-docked CTA on mobile · <a href="assets/screenshots/gameplay.png">In-game view</a> · <a href="assets/screenshots/star-chart.png">Star chart</a></p>

### 45s Launch Film

<p align="center">
  <video src="https://github.com/dmw-net/WordStrike/releases/download/v4.2.0/wordstrike-launch-film-45s-1080p60.mp4" controls width="720" poster="assets/promo-cover.jpg"></video>
</p>
<p align="center">45s · 1080p60 · <a href="https://github.com/dmw-net/WordStrike/releases/download/v4.2.0/wordstrike-launch-film-45s-1080p60.mp4">Download MP4</a> · <a href="https://github.com/dmw-net/WordStrike/releases/tag/v4.2.0">Release page</a></p>

---

## Install Locally and Versioning <img src="assets/rails/p-launch.svg" width="28" height="28" alt="" />

On `https://wordstrike.2025521.xyz` or `localhost`, the **Add to Local** button installs Word Strike to your desktop / home screen (PWA). A Service Worker precaches all 7 wordbooks and the code so it runs fully offline. Tap the version number on the home screen for build date, cache status and update notices.

The version lives in `src/version.js` and stays in sync with `manifest.webmanifest` and `sw.js`; release with `node tools/build.js --bump`. See [CHANGELOG](CHANGELOG.md). The single-file `dist/index.html` is already offline without installation.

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

Zero-dependency static server, whitelisted to `index.html / src / data / docs` only. It prints both local and LAN URLs. Port `37621` was chosen to avoid common service ports.

## Core Features <img src="assets/rails/p-core.svg" width="28" height="28" alt="" />
**UI Themes**　Settings offers 6 sector presets (amber / violet / cryo / molten / rose / star) that recolor the UI shell and persist in your save; combat chapters change independently by stage.

**Chapter Themes**　Every 5 stages enters a new sector — Training, Magnetic, Cryo Nebula, Molten Core, Deep Corridor, Star Gate — rotating background, lanes, radar hues and music key.

**Lane Combat**　Each correct letter on the locked target drops it to 0.28× speed, while all other enemies catch a ×0.78 suppression field; every 12 combos triggers a 4-second Overdrive (45% global slow, 2× score). Flagships carry shields, and stages 3 / 7 / 9 / 11 progressively introduce dual-word lanes, escorts, jammers, and silent lanes.

**Wordbook Campaigns**　7 built-in books (Junior / Senior / CET-4 / CET-6 / Postgraduate / TOEFL / SAT), **33,266 words** sorted by BNC / COCA frequency, one stage per 20 words (195 stages for CET-6 by default). Progress is per-book; your imported word lists append to the end of the active campaign.

**Actually Remember Words**　A word is mastered only after 3 consecutive clean kills with no leaks. A simplified SM-2 curve schedules due reviews, and previously missed words return more often. Three answer modes: show word / listening challenge / meaning-to-spelling.

**Five Play Modes**　Campaign · Loop Mastery · God Mode (sandbox: invincibility / freeze / speed / spawn / jump) · Endless (asymptotic speed cap) · Weekly Challenge (fixed-seed 30 words).

**Study Loop**　Star chart · stage preview (continuous read-aloud / hide-and-recall) · word notebook (phonetics / inflections / bilingual examples) · wrong-word review · check-in calendar with makeup cards · 7-day review forecast · study report · pilot ranks · 13 achievements · daily missions.

[Data rebuild](data/README.md)　·　[Contributing](CONTRIBUTING.md)　·　[Controls](#controls)

[Contributing](CONTRIBUTING.md)　·　[MIT License](LICENSE)　·　[Third-party Notices](NOTICE.md)

## Data and Privacy <img src="assets/rails/p-shield.svg" width="28" height="28" alt="" />
**Runs locally, never phones home, no tracking.** No account, no server, no telemetry.

- Progress is stored in `localStorage['wordstrike.v2']` — stage stars, mastery/SRS state, check-ins, achievements and settings. Wordbook contents are not duplicated in the save.
- The LAN server only serves static files, writes no logs and collects nothing; **each device keeps its own save** with no automatic sync.
- Pronunciation depends on the browser and system voice pack, so audio quality varies by device. **Cloud sync is not enabled**; use *Settings → Export Save / Import Save* to move a JSON save between devices.
- Imported words and exported saves stay on your machine — back them up yourself.

## Controls <img src="assets/rails/p-keys.svg" width="28" height="28" alt="" />
| Key | Action |
|---|---|
| `↑` `↓` / `1`–`5` / click lane | Move fighter; the new lane's enemy word loops aloud |
| Type letters | Spell the locked target; correct letters slow it, completing the word destroys it |
| `Space` | Replay the current word |
| `Backspace` | Clear typed progress on the current word |
| `Enter` | Launch from home / continue from results |
| `Esc` | Close the topmost overlay; pause / resume in game |

## Development and Checks <img src="assets/rails/p-tool.svg" width="28" height="28" alt="" />
Layered source, zero third-party runtime dependencies. After editing, run:

```bash
node tools/build.js --verify     # inline src/* into dist/index.html and verify
node tools/smoke.js --quick      # 13 headless Chrome smoke checks
node tools/smoke.js              # full suite including a complete stage clear
```

- UI & styling: `index.html` + `src/style.css` (v4.0 Launchpad; settings tucked into the Mission Setup overlay; bottom-docked CTA on narrow screens)
- Logic & data: `src/app.js` + `src/books.js` / `order.js` / `dict.js` / `sent.js`
- Data pipeline and raw corpus notes: [`data/README.md`](data/README.md)

## Data Sources and Licenses <img src="assets/rails/p-license.svg" width="28" height="28" alt="" />
| Data | Source | License |
|---|---|---|
| 7 wordbooks (33,266 words) | [KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary) | BSD-3-Clause |
| Phonetics / exam tags / inflections / BNC·COCA ranks | [skywind3000/ECDICT](https://github.com/skywind3000/ECDICT) | MIT |
| Bilingual examples (11,133 pairs) | [Tatoeba](https://tatoeba.org/) | CC-BY 2.0 FR |

Large raw corpora (`_ecdict.csv` ~66 MB, Tatoeba pairs ~135 MB) are not committed; see [`data/README.md`](data/README.md) to download and rebuild.

## Changelog <img src="assets/rails/p-star.svg" width="28" height="28" alt="" />
- **v4.1**　PWA local install with full offline cache; unified versioning and update notices
- **v4.0**　Launchpad rebuild: hero-first home, settings moved to Mission Setup; dynamic overlay stacking and unified topmost-overlay Esc handling
- **v3.1**　Mobile-first layout: bottom-docked "Start Battle" bar with safe-area support on narrow screens
- **v2.3**　Merged wordbook and word bank into one dimension; full ECDICT phonetics / POS / bilingual examples
- **v2.0–v2.2**　P0 render budget, chapter themes, icon HUD, ship skins, image battle reports, weekly challenge
- **v1.9**　God Mode / Endless Mode; asymptotic speed cap 210 and smooth spawn interval approaching 0.8s
- **v1.0–v1.8**　Frequency-based campaigns, star chart, stage preview, check-in calendar, forgetting curve, rank preview, LAN server
