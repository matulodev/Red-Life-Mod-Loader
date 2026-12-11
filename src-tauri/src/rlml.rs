use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};

use crate::models::Game;
use crate::platform::open_uri;
use crate::steam_local::{detect_steam_path, scan_steam_games};

const MAX_PACKAGE_SIZE_BYTES: u64 = 1_073_741_824;
static PACKAGE_ID_SEQUENCE: AtomicU64 = AtomicU64::new(1);

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModPackage {
    pub id: String,
    pub name: String,
    pub file_name: String,
    pub stored_file: String,
    pub size_bytes: u64,
    pub imported_at: u64,
}

#[derive(Debug, Default, Serialize, Deserialize)]
struct ModManifest {
    packages: Vec<ModPackage>,
}

fn normalize_title(name: &str) -> String {
    name.chars()
        .filter(|character| character.is_ascii_alphanumeric())
        .map(|character| character.to_ascii_lowercase())
        .collect()
}

fn find_red_life() -> Option<Game> {
    scan_steam_games()
        .into_iter()
        .find(|game| normalize_title(&game.name) == "redlife")
}

#[tauri::command]
pub fn get_steam_path() -> Option<String> {
    detect_steam_path().map(|path| path.to_string_lossy().to_string())
}

#[tauri::command]
pub fn get_red_life_game() -> Option<Game> {
    find_red_life()
}

#[tauri::command]
pub fn launch_red_life() -> Result<(), String> {
    let game = find_red_life()
        .ok_or_else(|| "Red Life was not found in the installed Steam library.".to_string())?;
    let app_id = game.appid.unwrap_or(game.id);
    if app_id.is_empty() || !app_id.chars().all(|character| character.is_ascii_digit()) {
        return Err("Steam returned an invalid Red Life app ID.".to_string());
    }

    open_uri(&format!("steam://rungameid/{app_id}"))
}

fn mods_directory(app: &AppHandle) -> Result<PathBuf, String> {
    let directory = app
        .path()
        .app_data_dir()
        .map_err(|error| format!("Could not find RLML's data folder: {error}"))?
        .join("mods");
    fs::create_dir_all(&directory)
        .map_err(|error| format!("Could not create RLML's mod folder: {error}"))?;
    Ok(directory)
}

fn manifest_path(directory: &Path) -> PathBuf {
    directory.join("manifest.json")
}

fn load_manifest(directory: &Path) -> Result<ModManifest, String> {
    let path = manifest_path(directory);
    match fs::read(&path) {
        Ok(bytes) => serde_json::from_slice(&bytes)
            .map_err(|error| format!("RLML's mod list could not be read: {error}")),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(ModManifest::default()),
        Err(error) => Err(format!("RLML's mod list could not be read: {error}")),
    }
}

fn save_manifest(directory: &Path, manifest: &ModManifest) -> Result<(), String> {
    let bytes = serde_json::to_vec_pretty(manifest)
        .map_err(|error| format!("RLML's mod list could not be saved: {error}"))?;
    fs::write(manifest_path(directory), bytes)
        .map_err(|error| format!("RLML's mod list could not be saved: {error}"))
}

fn safe_file_component(input: &str) -> String {
    let sanitized = input
        .chars()
        .map(|character| {
            if character.is_ascii_alphanumeric() || matches!(character, '.' | '-' | '_') {
                character
            } else {
                '_'
            }
        })
        .collect::<String>();
    let trimmed = sanitized.trim_matches('.');
    if trimmed.is_empty() {
        "mod-package".to_string()
    } else {
        trimmed.to_string()
    }
}

#[tauri::command]
pub fn list_red_life_mods(app: AppHandle) -> Result<Vec<ModPackage>, String> {
    let directory = mods_directory(&app)?;
    Ok(load_manifest(&directory)?.packages)
}

#[tauri::command]
pub fn import_red_life_mod(app: AppHandle, source_path: String) -> Result<ModPackage, String> {
    let source = PathBuf::from(&source_path)
        .canonicalize()
        .map_err(|error| format!("Could not open the selected mod package: {error}"))?;
    let metadata = fs::metadata(&source)
        .map_err(|error| format!("Could not inspect the selected mod package: {error}"))?;
    if !metadata.is_file() {
        return Err("Choose a mod package file.".to_string());
    }

    let extension = source
        .extension()
        .and_then(|value| value.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase();
    if extension != "zip" && extension != "rlmlmod" {
        return Err("RLML packages must be .zip or .rlmlmod files.".to_string());
    }
    if metadata.len() > MAX_PACKAGE_SIZE_BYTES {
        return Err("RLML mod packages must be smaller than 1 GB.".to_string());
    }

    let directory = mods_directory(&app)?;
    let mut manifest = load_manifest(&directory)?;
    let file_name = source
        .file_name()
        .map(|value| value.to_string_lossy().to_string())
        .ok_or_else(|| "The selected file has no name.".to_string())?;
    let name = source
        .file_stem()
        .map(|value| value.to_string_lossy().trim().to_string())
        .filter(|value| !value.is_empty())
        .unwrap_or_else(|| "Untitled mod".to_string());
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default();
    let now = timestamp.as_secs();
    let sequence = PACKAGE_ID_SEQUENCE.fetch_add(1, Ordering::Relaxed);
    let id = format!("{:x}-{:x}", timestamp.as_nanos(), sequence);
    let stored_file = format!("{}-{}", id, safe_file_component(&file_name));
    let destination = directory.join(&stored_file);
    fs::copy(&source, &destination)
        .map_err(|error| format!("Could not copy the mod into RLML: {error}"))?;

    let package = ModPackage {
        id,
        name,
        file_name,
        stored_file,
        size_bytes: metadata.len(),
        imported_at: now,
    };
    manifest.packages.insert(0, package.clone());
    if let Err(error) = save_manifest(&directory, &manifest) {
        let _ = fs::remove_file(destination);
        return Err(error);
    }

    Ok(package)
}

#[tauri::command]
pub fn remove_red_life_mod(app: AppHandle, id: String) -> Result<(), String> {
    let directory = mods_directory(&app)?;
    let mut manifest = load_manifest(&directory)?;
    let index = manifest
        .packages
        .iter()
        .position(|package| package.id == id)
        .ok_or_else(|| "That mod package is no longer in RLML.".to_string())?;
    let package = manifest.packages.remove(index);
    let stored_name = Path::new(&package.stored_file)
        .file_name()
        .and_then(|value| value.to_str())
        .ok_or_else(|| "RLML found an invalid package path.".to_string())?;
    let package_path = directory.join(stored_name);
    match fs::remove_file(&package_path) {
        Ok(()) => {}
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => {}
        Err(error) => return Err(format!("Could not remove the mod package: {error}")),
    }
    save_manifest(&directory, &manifest)
}
