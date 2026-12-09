<div align="center">
  <img src="website/public/sway-logo.png" alt="Sway logo" width="168" />
  <h1>Sway Launcher</h1>
  <p><strong>Your games. One place.</strong></p>
  <p>A black and violet desktop launcher for your PC game library, capture tools, and playtime stats.</p>
</div>

---

Sway is a rebrand of the Kuro Launcher v0.1.5 source. The upstream project and its original author are credited in [UPSTREAM.md](UPSTREAM.md). The v0.1.5 repository snapshot did not include a license file; confirm redistribution rights with the upstream author before publishing builds or source. Feature screenshots still show the upstream app, and should be recaptured after running Sway.

## Features

- Unified library for Steam, Epic, Riot, Battle.net, Ubisoft Connect, EA, GOG, Xbox, and local games.
- Windows performance profiles and launch-time optimizations.
- GPU replay, clips, screenshots, and a built-in capture gallery.
- Playtime history, activity charts, Steam friends, and Discord Rich Presence.
- French, English, Spanish, and German interface.
- Black surfaces with a violet Sway identity, including the desktop and website icons.

## Build the desktop app

The desktop application targets Windows 10 and 11. Build it on Windows with Node.js 18+, Rust, WebView2, and the MSVC C++ build tools installed.

```bash
npm ci
npm run tauri dev
npm run tauri build
```

## Build the website

```bash
cd website
npm ci
npm run build
```

The site output is written to `website/dist`. Its Vite base path is configured for the `matulodev/Sway-Launcher` GitHub Pages repository.

## Project source

- Sway repository: <https://github.com/matulodev/Sway-Launcher>
- Upstream Kuro v0.1.5: <https://github.com/blasteur1916/kuro-launcher/tree/v0.1.5>
- Upstream project credit and license note: [UPSTREAM.md](UPSTREAM.md)
