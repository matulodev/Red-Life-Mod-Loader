mod models;
mod platform;
mod rlml;
mod steam_local;
mod vdf;

use rlml::{
    get_red_life_game, get_steam_path, import_red_life_mod, launch_red_life,
    list_red_life_mods, remove_red_life_mod,
};

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            get_steam_path,
            get_red_life_game,
            launch_red_life,
            list_red_life_mods,
            import_red_life_mod,
            remove_red_life_mod,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Red Life Mod Loader");
}
