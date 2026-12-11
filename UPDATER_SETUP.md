# RLML update feed setup

RLML uses Tauri's signed updater. The startup check is enabled by setting
`VITE_RLML_UPDATER_ENABLED=true`; keep it disabled until the updater endpoint
and its private access method are configured.

## Signing

- `src-tauri/tauri.conf.json` contains the updater public key and enables signed
  updater artifacts.
- The local private key is in `src-tauri/keys/rlml-updater.key`. That directory
  is ignored by Git. Keep the key private and provide it to release builds as
  `TAURI_SIGNING_PRIVATE_KEY` or as a CI secret.
- The existing local key has no passphrase. Rotate it with a protected key
  before storing it in CI.
- Set `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` when signing with a passphrase.

## Feed

Add the private feed URL to the updater `endpoints` array in
`src-tauri/tauri.conf.json`. It must return Tauri's signed update manifest for
the current target and architecture, plus an installer URL and signature. Keep
private download authorization outside the source and app bundle.

Once the feed and authentication are ready, set
`VITE_RLML_UPDATER_ENABLED=true` in the release build environment. RLML checks
at startup, shows the update notice when a newer signed version exists, then
downloads, verifies, installs, and relaunches after **Download here**.
