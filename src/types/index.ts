export interface Game {
  id: string;
  appid: string | null;
  name: string;
  install_dir: string | null;
}

export interface ModPackage {
  id: string;
  name: string;
  fileName: string;
  storedFile: string;
  sizeBytes: number;
  importedAt: number;
}
