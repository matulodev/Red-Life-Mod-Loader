# Private update feed setup

Sway uses Tauri's signed updater. The startup notification is enabled by setting `VITE_SWAY_UPDATER_ENABLED=true`; keep it disabled until the updater endpoint and its private access method are configured.

## Signing

- `src-tauri/tauri.conf.json` contains the updater public key and enables signed updater artifacts.
- The corresponding private key is in `src-tauri/keys/sway-updater.key`. That directory is ignored by Git. Keep the key private and provide it to release builds as `TAURI_SIGNING_PRIVATE_KEY` (or as a CI secret). This generated key currently has no passphrase; rotate it with a passphrase before storing it in CI if you prefer a protected signing key.
- Set `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` when signing with a passphrase-protected key.

## Feed

Add the private feed URL to the updater `endpoints` array in `src-tauri/tauri.conf.json`. The feed must return Tauri's signed update manifest for the current target and architecture, and provide the installer URL and signature. Keep the private download authorization outside the source and app bundle; do not embed a GitHub token.

Once the feed and its authentication are ready, set `VITE_SWAY_UPDATER_ENABLED=true` in the release build environment. The app checks at startup, shows the blue update notice when a newer signed version exists, downloads and verifies the installer after **Download here**, installs it, and relaunches Sway.
