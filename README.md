# Red Life Mod Loader (RLML)

RLML is a Steam-only desktop companion for Red Life. It detects the game in the
local Steam library, launches it through Steam, and keeps imported mod packages
in a local RLML library.

## Current scope

- Scans Steam's local library for the exact game title Red Life.
- Offers a direct Steam launch action when Red Life is installed.
- Imports and stores .zip and .rlmlmod packages in RLML's application data.
- Does not scan Epic, Riot, Battle.net, or other game libraries.

Imported packages are stored locally. Connecting package deployment to the game
requires choosing Red Life's compatible mod format and install method first.

## Build the desktop app

The desktop application targets Windows 10 and 11. Build it on Windows with
Node.js 18+, Rust, WebView2, and the MSVC C++ build tools installed.

~~~bash
npm ci
npm run tauri dev
npm run tauri build
~~~

## Source provenance

RLML reuses parts of third-party launcher source. See [SOURCE_NOTES.md](SOURCE_NOTES.md)
and retain the separate written permission and any conditions attached to it.
