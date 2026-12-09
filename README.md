<div align="center">
  <img src="website/public/sway-logo.png" alt="Sway logo" width="168" />
  <h1>Sway Launcher</h1>
  <p><strong>Your games. One place.</strong></p>
  <p>A black and violet desktop launcher for your PC game library, capture tools, and playtime stats.</p>
</div>

---

Sway is derived from third-party launcher source. The source snapshot did not include a license file, so confirm redistribution rights before publishing builds or source. The website uses English Sway-branded feature previews instead of legacy app screenshots.

## Features

- Unified library for Steam, Epic, Riot, Battle.net, Ubisoft Connect, EA, GOG, Xbox, and local games.
- Windows performance profiles and launch-time optimizations.
- Per-game performance presets, launch arguments, and Replay behavior.
- Signed Tauri updates; a private feed must be configured before release.
- GPU replay, clips, screenshots, and a built-in capture gallery.
- Playtime history, activity charts, Steam friends, and Discord Rich Presence.
- English by default, with French, Spanish, and German translations available.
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
- Source and licensing note: [SOURCE_NOTES.md](SOURCE_NOTES.md)
