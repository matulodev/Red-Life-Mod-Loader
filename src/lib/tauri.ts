import { invoke } from "@tauri-apps/api/core";
import type { Game, ModPackage } from "../types";

export const api = {
  getSteamPath: () => invoke<string | null>("get_steam_path"),
  getRedLifeGame: () => invoke<Game | null>("get_red_life_game"),
  launchRedLife: () => invoke<void>("launch_red_life"),
  listRedLifeMods: () => invoke<ModPackage[]>("list_red_life_mods"),
  importRedLifeMod: (sourcePath: string) =>
    invoke<ModPackage>("import_red_life_mod", { sourcePath }),
  removeRedLifeMod: (id: string) =>
    invoke<void>("remove_red_life_mod", { id }),
};
