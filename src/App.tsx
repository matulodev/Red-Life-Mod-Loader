import { useCallback, useEffect, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { open } from "@tauri-apps/plugin-dialog";
import { check, type DownloadEvent, type Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Boxes,
  CircleDot,
  Gamepad2,
  LoaderCircle,
  Minus,
  Package,
  PackagePlus,
  Play,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import type { Game, ModPackage } from "./types";
import { api } from "./lib/tauri";
import { UpdateNotice } from "./components/UpdateNotice";

type View = "overview" | "mods";

function prettySize(bytes: number) {
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function prettyDate(unixSeconds: number) {
  if (!unixSeconds) return "Just added";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(unixSeconds * 1000));
}

function RlmlMark() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-300/25 bg-gradient-to-br from-red-500/25 to-red-950/30 text-[13px] font-black tracking-[-0.08em] text-red-100 shadow-[0_8px_28px_rgba(174,35,48,0.2)]">
      RL
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<View>("overview");
  const [steamPath, setSteamPath] = useState<string | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [mods, setMods] = useState<ModPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [launching, setLaunching] = useState(false);
  const [importing, setImporting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [availableUpdate, setAvailableUpdate] = useState<Update | null>(null);
  const [installingUpdate, setInstallingUpdate] = useState(false);
  const [updateProgress, setUpdateProgress] = useState<number | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const updaterCheckStarted = useRef(false);

  const refresh = useCallback(async (background = false) => {
    if (background) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [path, detectedGame, packages] = await Promise.all([
        api.getSteamPath(),
        api.getRedLifeGame(),
        api.listRedLifeMods(),
      ]);
      setSteamPath(path);
      setGame(detectedGame);
      setMods(packages);
    } catch (caught) {
      setError(String(caught));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (loading || updaterCheckStarted.current) return;
    updaterCheckStarted.current = true;
    if (import.meta.env.VITE_RLML_UPDATER_ENABLED !== "true") return;
    void check()
      .then(setAvailableUpdate)
      .catch(() => {
        // An unavailable or unauthorized feed must not prevent RLML from opening.
      });
  }, [loading]);

  const launch = async () => {
    setLaunching(true);
    setError(null);
    try {
      await api.launchRedLife();
      setNotice("Launching Red Life through Steam.");
    } catch (caught) {
      setError(String(caught));
    } finally {
      setLaunching(false);
    }
  };

  const importMod = async () => {
    setError(null);
    try {
      const selected = await open({
        multiple: false,
        title: "Add a Red Life mod package",
        filters: [
          { name: "RLML mod packages", extensions: ["rlmlmod", "zip"] },
        ],
      });
      if (typeof selected !== "string" || !selected) return;
      setImporting(true);
      const imported = await api.importRedLifeMod(selected);
      setMods((current) => [imported, ...current]);
      setNotice(imported.name + " was added to your mod library.");
    } catch (caught) {
      setError(String(caught));
    } finally {
      setImporting(false);
    }
  };

  const removeMod = async (item: ModPackage) => {
    setError(null);
    setRemovingId(item.id);
    try {
      await api.removeRedLifeMod(item.id);
      setMods((current) => current.filter((entry) => entry.id !== item.id));
      setNotice(item.name + " was removed from RLML.");
    } catch (caught) {
      setError(String(caught));
    } finally {
      setRemovingId(null);
    }
  };

  const installUpdate = async () => {
    if (!availableUpdate || installingUpdate) return;
    setInstallingUpdate(true);
    setUpdateError(null);
    setUpdateProgress(0);
    let downloadedBytes = 0;
    let contentLength: number | undefined;
    try {
      await availableUpdate.downloadAndInstall((event: DownloadEvent) => {
        if (event.event === "Started") {
          contentLength = event.data.contentLength;
          setUpdateProgress(0);
        } else if (event.event === "Progress") {
          downloadedBytes += event.data.chunkLength;
          if (contentLength && contentLength > 0) {
            setUpdateProgress(
              Math.min(99, Math.floor((downloadedBytes / contentLength) * 100))
            );
          }
        } else if (event.event === "Finished") {
          setUpdateProgress(100);
        }
      });
      await relaunch();
    } catch (caught) {
      setInstallingUpdate(false);
      setUpdateError(String(caught));
    }
  };

  const steamDetected = Boolean(steamPath);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#09080a] text-zinc-100 selection:bg-red-400/30">
      <aside className="fixed inset-y-0 left-0 z-40 flex w-[232px] flex-col border-r border-red-950/70 bg-[#0e0c0e] px-4 py-5">
        <div className="mb-10 flex items-center gap-3 px-1">
          <RlmlMark />
          <div className="min-w-0">
            <p className="text-[15px] font-black tracking-[0.12em] text-white">RLML</p>
            <p className="mt-0.5 truncate text-[9px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
              Red Life Mod Loader
            </p>
          </div>
        </div>

        <p className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-600">
          Workspace
        </p>
        <nav aria-label="RLML sections" className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setView("overview")}
            aria-current={view === "overview" ? "page" : undefined}
            className={[
              "flex h-11 items-center gap-3 rounded-xl px-3 text-left text-[12px] font-semibold transition",
              view === "overview"
                ? "bg-red-500/10 text-red-100 ring-1 ring-inset ring-red-400/15"
                : "text-zinc-500 hover:bg-white/[0.035] hover:text-zinc-200",
            ].join(" ")}
          >
            <Gamepad2 className="h-[17px] w-[17px]" strokeWidth={1.8} />
            Overview
          </button>
          <button
            type="button"
            onClick={() => setView("mods")}
            aria-current={view === "mods" ? "page" : undefined}
            className={[
              "flex h-11 items-center gap-3 rounded-xl px-3 text-left text-[12px] font-semibold transition",
              view === "mods"
                ? "bg-red-500/10 text-red-100 ring-1 ring-inset ring-red-400/15"
                : "text-zinc-500 hover:bg-white/[0.035] hover:text-zinc-200",
            ].join(" ")}
          >
            <Boxes className="h-[17px] w-[17px]" strokeWidth={1.8} />
            Mod library
            <span className="ml-auto rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[9px] tabular-nums text-zinc-400">
              {mods.length}
            </span>
          </button>
        </nav>

        <div className="mt-auto rounded-2xl border border-white/[0.07] bg-black/20 p-3.5">
          <div className="flex items-center gap-2">
            <span
              className={[
                "h-2 w-2 rounded-full",
                steamDetected
                  ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.45)]"
                  : "bg-zinc-600",
              ].join(" ")}
            />
            <span className="text-[11px] font-semibold text-zinc-300">
              Steam library
            </span>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-zinc-600">
            {steamDetected
              ? "Local library detected"
              : "Install Steam to scan for Red Life"}
          </p>
        </div>
        <p className="mt-4 px-1 text-[9px] font-medium uppercase tracking-[0.16em] text-zinc-700">
          RLML · Red Life only
        </p>
      </aside>

      <div className="ml-[232px] flex h-full min-w-0 flex-col">
        <div
          data-tauri-drag-region
          className="fixed left-[232px] right-0 top-0 z-10 h-[72px]"
        />
        <header className="relative z-20 flex h-[72px] shrink-0 items-center gap-4 border-b border-white/[0.06] bg-[#09080a]/95 px-7 backdrop-blur-xl">
          <div className="pointer-events-none absolute inset-0" data-tauri-drag-region />
          <div className="relative min-w-0 flex-1">
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-red-300/65">
              Red Life / Steam
            </p>
            <h1 className="mt-1 truncate text-[15px] font-semibold text-zinc-100">
              {view === "overview" ? "Game overview" : "Mod library"}
            </h1>
          </div>
          <div className="relative flex items-center gap-2">
            <div className="hidden h-9 items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 sm:flex">
              <span
                className={[
                  "h-1.5 w-1.5 rounded-full",
                  steamDetected ? "bg-emerald-400" : "bg-zinc-600",
                ].join(" ")}
              />
              <span className="text-[10px] font-medium text-zinc-400">
                {steamDetected ? "Steam detected" : "Steam not found"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void refresh(true)}
              title="Rescan Steam and mod packages"
              aria-label="Rescan Steam and mod packages"
              disabled={refreshing || loading}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.025] text-zinc-400 transition hover:border-white/15 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={["h-4 w-4", refreshing ? "animate-spin" : ""].join(" ")} />
            </button>
            <div className="mx-1 h-5 w-px bg-white/[0.08]" />
            <button
              type="button"
              onClick={() => void getCurrentWindow().minimize()}
              title="Minimize"
              aria-label="Minimize window"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/[0.05] hover:text-white"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => void getCurrentWindow().close()}
              title="Close"
              aria-label="Close window"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-red-500/10 hover:text-red-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto px-6 py-7 lg:px-9">
          <div className="mx-auto w-full max-w-[1320px]">
            <AnimatePresence mode="wait">
              {view === "overview" ? (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="flex flex-col gap-5"
                >
                  <section className="relative isolate min-h-[360px] overflow-hidden rounded-[26px] border border-red-950/70 bg-[#130c0e] p-6 sm:p-9">
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_75%_5%,rgba(190,36,49,0.2),transparent_35%),radial-gradient(ellipse_at_100%_100%,rgba(91,13,22,0.22),transparent_42%)]" />
                    <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[43%] border-l border-red-200/[0.04] lg:block">
                      <div className="absolute inset-0 bg-[linear-gradient(135deg,transparent_49.7%,rgba(248,113,113,0.09)_50%,transparent_50.3%),linear-gradient(45deg,transparent_49.7%,rgba(248,113,113,0.05)_50%,transparent_50.3%)] bg-[length:72px_72px]" />
                      <div className="absolute right-12 top-12 flex h-48 w-48 items-center justify-center rounded-full border border-red-200/[0.08]">
                        <div className="flex h-36 w-36 items-center justify-center rounded-full border border-red-200/[0.1]">
                          <Gamepad2 className="h-16 w-16 text-red-200/20" strokeWidth={1} />
                        </div>
                      </div>
                      <div className="absolute bottom-8 right-8 text-right">
                        <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-red-100/35">
                          Single game profile
                        </p>
                        <p className="mt-1 text-[11px] text-red-100/20">
                          STEAM · RED LIFE
                        </p>
                      </div>
                    </div>

                    <div className="relative z-10 flex min-h-[304px] max-w-[600px] flex-col items-start">
                      <div className="flex items-center gap-2 rounded-full border border-red-200/10 bg-black/20 px-3 py-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                        <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-red-100/70">
                          Target game
                        </span>
                      </div>
                      <div className="mt-auto pt-12">
                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-zinc-500">
                          Red Life Mod Loader
                        </p>
                        <h2 className="text-4xl font-black tracking-[-0.045em] text-white sm:text-5xl">
                          Red Life
                        </h2>
                        <p className="mt-3 max-w-md text-[13px] leading-relaxed text-zinc-400">
                          A dedicated home for Red Life and the mods you build for it.
                          RLML scans the local Steam library for this game only.
                        </p>
                        <div className="mt-6 flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => void launch()}
                            disabled={!game || launching || loading}
                            className="inline-flex h-11 items-center gap-2.5 rounded-xl bg-red-500 px-5 text-[12px] font-bold text-white shadow-[0_10px_28px_rgba(190,36,49,0.22)] transition hover:bg-red-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {launching ? (
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                            ) : (
                              <Play className="h-3.5 w-3.5 fill-current" />
                            )}
                            {launching ? "Launching..." : "Launch Red Life"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setView("mods")}
                            className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 text-[11px] font-semibold text-zinc-300 transition hover:border-red-200/20 hover:bg-red-400/[0.06] hover:text-white"
                          >
                            <PackagePlus className="h-4 w-4 text-red-200/80" />
                            Open mod library
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
                    <article className="rounded-2xl border border-white/[0.07] bg-[#100e10] p-5 sm:p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-600">
                            Steam library scan
                          </p>
                          <h3 className="mt-2 text-[16px] font-semibold text-zinc-100">
                            {loading
                              ? "Checking for Red Life..."
                              : game
                                ? "Red Life is installed"
                                : "Red Life wasn't found"}
                          </h3>
                          <p className="mt-1.5 break-all text-[11px] leading-relaxed text-zinc-500">
                            {loading
                              ? "Reading Steam's local library files."
                              : game
                                ? game.install_dir ?? "Detected in your Steam library."
                                : steamDetected
                                  ? "Install the game through Steam, then rescan."
                                  : "RLML reads the Steam library installed on this PC."}
                          </p>
                        </div>
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.06] bg-black/20 text-red-200/70">
                          {loading ? (
                            <LoaderCircle className="h-4 w-4 animate-spin" />
                          ) : (
                            <CircleDot className="h-4 w-4" />
                          )}
                        </span>
                      </div>
                      <div className="mt-5 flex flex-wrap gap-2">
                        <span
                          className={[
                            "rounded-lg border px-2.5 py-1.5 text-[10px] font-medium",
                            steamDetected
                              ? "border-emerald-300/10 bg-emerald-300/[0.04] text-emerald-200/75"
                              : "border-white/[0.06] bg-black/20 text-zinc-500",
                          ].join(" ")}
                        >
                          {steamDetected ? "Steam installed" : "Steam not detected"}
                        </span>
                        <span
                          className={[
                            "rounded-lg border px-2.5 py-1.5 text-[10px] font-medium",
                            game
                              ? "border-red-300/10 bg-red-300/[0.04] text-red-100/75"
                              : "border-white/[0.06] bg-black/20 text-zinc-500",
                          ].join(" ")}
                        >
                          {game ? "Red Life found" : "Red Life not installed"}
                        </span>
                      </div>
                    </article>

                    <article className="flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-[#100e10] p-5 sm:p-6">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-200/10 bg-red-500/[0.07] text-red-200/80">
                          <Boxes className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-600">
                            Mod library
                          </p>
                          <p className="mt-1 text-[13px] font-semibold text-zinc-100">
                            {mods.length} {mods.length === 1 ? "package" : "packages"}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setView("mods")}
                        className="mt-5 inline-flex items-center gap-1.5 self-start text-[10px] font-semibold text-red-200/75 transition hover:text-red-100"
                      >
                        Manage mod packages <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </article>
                  </section>
                </motion.div>
              ) : (
                <motion.div
                  key="mods"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="flex flex-col gap-5"
                >
                  <section className="flex flex-wrap items-end justify-between gap-5">
                    <div className="max-w-2xl">
                      <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-red-300/65">
                        Red Life / Packages
                      </p>
                      <h2 className="mt-2 text-3xl font-bold tracking-[-0.035em] text-white">
                        Mod library
                      </h2>
                      <p className="mt-2 text-[12px] leading-relaxed text-zinc-500">
                        Keep the packages you create together in one local collection.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void importMod()}
                      disabled={importing}
                      className="inline-flex h-10 items-center gap-2 rounded-xl bg-red-500 px-4 text-[11px] font-bold text-white transition hover:bg-red-400 disabled:opacity-50"
                    >
                      {importing ? (
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                      ) : (
                        <PackagePlus className="h-4 w-4" />
                      )}
                      {importing ? "Adding package..." : "Add mod package"}
                    </button>
                  </section>

                  <div className="flex items-start gap-3 rounded-2xl border border-amber-300/10 bg-amber-300/[0.035] p-4">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-200/70" />
                    <p className="text-[11px] leading-relaxed text-amber-100/55">
                      Packages are stored in RLML. Game deployment will be connected
                      once we define Red Life's compatible mod format and install method.
                    </p>
                  </div>

                  {error && (
                    <div role="alert" className="rounded-xl border border-red-300/15 bg-red-400/[0.06] px-4 py-3 text-[11px] text-red-100/80">
                      {error}
                    </div>
                  )}

                  {mods.length === 0 ? (
                    <div className="flex min-h-[280px] flex-col items-center justify-center rounded-[24px] border border-dashed border-white/[0.09] bg-[#100e10]/70 px-6 text-center">
                      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-red-200/10 bg-red-500/[0.06] text-red-200/70">
                        <Package className="h-6 w-6" />
                      </span>
                      <h3 className="mt-5 text-[15px] font-semibold text-zinc-200">
                        Your mod library is empty
                      </h3>
                      <p className="mt-2 max-w-sm text-[11px] leading-relaxed text-zinc-500">
                        Add a .zip or .rlmlmod package made for Red Life. RLML keeps a
                        local copy so the original file can be moved safely.
                      </p>
                      <button
                        type="button"
                        onClick={() => void importMod()}
                        disabled={importing}
                        className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.035] px-3.5 text-[10px] font-semibold text-zinc-200 transition hover:border-red-200/20 hover:bg-red-400/[0.06] disabled:opacity-50"
                      >
                        <PackagePlus className="h-3.5 w-3.5" />
                        Add your first package
                      </button>
                    </div>
                  ) : (
                    <section aria-label="Imported mod packages" className="grid gap-3">
                      {mods.map((item) => (
                        <article
                          key={item.id}
                          className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/[0.07] bg-[#100e10] p-4 sm:p-5"
                        >
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-200/10 bg-red-500/[0.06] text-red-200/75">
                            <Package className="h-5 w-5" />
                          </span>
                          <div className="min-w-[180px] flex-1">
                            <h3 className="truncate text-[12px] font-semibold text-zinc-100">
                              {item.name}
                            </h3>
                            <p className="mt-1 truncate text-[10px] text-zinc-600">
                              {item.fileName}
                            </p>
                          </div>
                          <div className="flex items-center gap-5 text-[10px] text-zinc-500">
                            <span>{prettySize(item.sizeBytes)}</span>
                            <span>{prettyDate(item.importedAt)}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void removeMod(item)}
                            disabled={removingId === item.id}
                            title={"Remove " + item.name}
                            aria-label={"Remove " + item.name}
                            className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg text-zinc-600 transition hover:bg-red-500/10 hover:text-red-200 disabled:opacity-50"
                          >
                            {removingId === item.id ? (
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
                        </article>
                      ))}
                    </section>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {view === "overview" && error && (
              <div role="alert" className="mt-5 rounded-xl border border-red-300/15 bg-red-400/[0.06] px-4 py-3 text-[11px] text-red-100/80">
                {error}
              </div>
            )}

            {notice && (
              <div
                role="status"
                className="fixed bottom-5 right-6 z-40 rounded-xl border border-white/[0.08] bg-[#181416] px-4 py-3 text-[11px] text-zinc-200 shadow-xl"
              >
                {notice}
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  aria-label="Dismiss notification"
                  className="ml-3 text-zinc-500 hover:text-white"
                >
                  ×
                </button>
              </div>
            )}
          </div>
        </main>
      </div>

      <UpdateNotice
        update={availableUpdate}
        installing={installingUpdate}
        progress={updateProgress}
        error={updateError}
        onInstall={() => void installUpdate()}
      />
    </div>
  );
}
