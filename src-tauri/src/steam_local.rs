use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};

#[cfg(target_os = "windows")]
use winreg::enums::HKEY_CURRENT_USER;
#[cfg(target_os = "windows")]
use winreg::RegKey;

use crate::models::Game;
use crate::vdf::parse_vdf;

#[cfg(target_os = "windows")]
pub fn detect_steam_path() -> Option<PathBuf> {
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let key = hkcu.open_subkey("Software\\Valve\\Steam").ok()?;
    let raw: String = key.get_value("SteamPath").ok()?;
    let path = PathBuf::from(raw.replace('/', "\\"));
    path.exists().then_some(path)
}

#[cfg(not(target_os = "windows"))]
pub fn detect_steam_path() -> Option<PathBuf> {
    let home = std::env::var_os("HOME").map(PathBuf::from)?;

    #[cfg(target_os = "macos")]
    let candidates = [home.join("Library/Application Support/Steam")];

    #[cfg(not(target_os = "macos"))]
    let candidates = [
        home.join(".local/share/Steam"),
        home.join(".steam/steam"),
        home.join(".steam/root"),
        home.join(".var/app/com.valvesoftware.Steam/.local/share/Steam"),
    ];

    candidates.into_iter().find(|path| path.exists())
}

fn get_library_folders(steam_path: &Path) -> Vec<PathBuf> {
    let mut libraries = Vec::new();
    let mut seen = HashSet::new();

    let mut add_library = |path: PathBuf| {
        #[cfg(target_os = "windows")]
        let key = path.to_string_lossy().to_ascii_lowercase();
        #[cfg(not(target_os = "windows"))]
        let key = path.to_string_lossy().to_string();

        if path.exists() && seen.insert(key) {
            libraries.push(path);
        }
    };

    add_library(steam_path.to_path_buf());

    let folders_file = steam_path.join("steamapps").join("libraryfolders.vdf");
    if let Ok(contents) = fs::read_to_string(folders_file) {
        if let Ok(parsed) = parse_vdf(&contents) {
            if let Some(entries) = parsed
                .get_ci("libraryfolders")
                .and_then(|value| value.as_map())
            {
                for entry in entries.values() {
                    if let Some(path) = entry.get_str_ci("path") {
                        #[cfg(target_os = "windows")]
                        let path = path.replace('/', "\\");
                        #[cfg(not(target_os = "windows"))]
                        let path = path.to_string();
                        add_library(PathBuf::from(path));
                    }
                }
            }
        }
    }

    libraries
}

fn normalize_title(title: &str) -> String {
    title
        .chars()
        .filter(|character| character.is_ascii_alphanumeric())
        .map(|character| character.to_ascii_lowercase())
        .collect()
}

pub fn find_red_life_game() -> Option<Game> {
    let steam_path = detect_steam_path()?;

    for library in get_library_folders(&steam_path) {
        let steamapps = library.join("steamapps");
        let Ok(entries) = fs::read_dir(steamapps) else {
            continue;
        };

        for entry in entries.flatten() {
            let file_name = entry.file_name();
            let file_name = file_name.to_string_lossy();
            if !file_name.starts_with("appmanifest_") || !file_name.ends_with(".acf") {
                continue;
            }

            let Ok(contents) = fs::read_to_string(entry.path()) else {
                continue;
            };
            let Ok(parsed) = parse_vdf(&contents) else {
                continue;
            };
            let Some(app_state) = parsed.get_ci("AppState") else {
                continue;
            };
            let Some(name) = app_state.get_str_ci("name").map(str::trim) else {
                continue;
            };
            if normalize_title(name) != "redlife" {
                continue;
            }

            let Some(app_id) = app_state
                .get_str_ci("appid")
                .map(str::trim)
                .filter(|value| !value.is_empty())
            else {
                continue;
            };
            let install_dir = app_state
                .get_str_ci("installdir")
                .map(str::trim)
                .filter(|value| !value.is_empty())
                .map(|directory| {
                    library
                        .join("steamapps")
                        .join("common")
                        .join(directory)
                        .to_string_lossy()
                        .to_string()
                });

            return Some(Game {
                id: app_id.to_string(),
                appid: Some(app_id.to_string()),
                name: name.to_string(),
                install_dir,
            });
        }
    }

    None
}
