export interface Game {
  id: string;
  appid: string | null;
  name: string;
  source: string;
  size_on_disk: number;
  last_played: number;
  playtime_minutes: number;
  playtime_2weeks_minutes: number;
  exe_path: string | null;
  install_dir: string | null;
  hero_url: string;
  logo_url: string;
  cover_url: string;
  icon_url: string;
  is_favorite: boolean;
  tag: string;
}

export interface ModPackage {
  id: string;
  name: string;
  fileName: string;
  storedFile: string;
  sizeBytes: number;
  importedAt: number;
}
