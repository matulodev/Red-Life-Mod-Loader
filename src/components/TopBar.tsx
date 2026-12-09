import { useEffect, useMemo, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { open } from "@tauri-apps/plugin-dialog";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  Check,
  Gamepad2,
  Image as ImageIcon,
  LayoutGrid,
  Minus,
  RefreshCw,
  RotateCcw,
  User,
  X,
} from "lucide-react";
import type {
  Game,
  ProfileAccentRing,
  ProfileCustomization,
  ProfileStatusMode,
  SteamProfile,
  ViewMode,
} from "../types";
import { personaStateLabel, resolveImageSrc } from "../lib/tauri";
import { getActiveLanguage, pickText, useI18n } from "../lib/i18n";

interface TopBarProps {
  activeView: ViewMode;
  quickGames: Game[];
  selectedGameId: string | null;
  profile: SteamProfile | null;
  profileCustom?: ProfileCustomization;
  socialLoading: boolean;
  showGameAndProfile?: boolean;
  showFavorites?: boolean;
  showProfile?: boolean;
  onSelectGame: (game: Game) => void;
  onOpenLibrary: () => void;
  onRefreshSocial: () => void;
  onUpdateProfileCustom: (next: ProfileCustomization) => Promise<void>;
}

type PickFn = (fr: string, en: string, es?: string, de?: string) => string;

const DEFAULT_PROFILE_CUSTOM: ProfileCustomization = {
  display_name: "",
  avatar_path: "",
  banner_path: "",
  status_mode: "auto",
  status_text: "",
  accent_ring: "none",
};

const RING_CLASSES: Record<ProfileAccentRing, string> = {
  none: "",
  white: "ring-2 ring-white/90",
  emerald: "ring-2 ring-emerald-400",
  sky: "ring-2 ring-sky-400",
  amber: "ring-2 ring-amber-400",
  violet: "ring-2 ring-violet-400",
};

const RING_SWATCHES: { id: ProfileAccentRing; label: string; bg: string }[] = [
  { id: "none", label: "None", bg: "bg-zinc-800 border border-white/20" },
  { id: "white", label: "White", bg: "bg-white" },
  { id: "emerald", label: "Green", bg: "bg-emerald-400" },
  { id: "sky", label: "Blue", bg: "bg-sky-400" },
  { id: "amber", label: "Amber", bg: "bg-amber-400" },
  { id: "violet", label: "Violet", bg: "bg-violet-400" },
];

const STATUS_MODES: { id: ProfileStatusMode; label: string; dot: string }[] = [
  { id: "auto", label: "Auto", dot: "bg-zinc-400" },
  { id: "online", label: "Online", dot: "bg-emerald-400" },
  { id: "busy", label: "Busy", dot: "bg-rose-400" },
  { id: "away", label: "Away", dot: "bg-amber-400" },
  { id: "offline", label: "Offline", dot: "bg-zinc-500" },
];

function ringLabel(id: ProfileAccentRing, pick: PickFn): string {
  switch (id) {
    case "white":
      return pick("Blanc", "White", "Blanco", "Weiß");
    case "emerald":
      return pick("Vert", "Green", "Verde", "Grün");
    case "sky":
      return pick("Bleu", "Blue", "Azul", "Blau");
    case "amber":
      return pick("Ambre", "Amber", "Ámbar", "Bernstein");
    case "violet":
      return pick("Violet", "Violet", "Violeta", "Violett");
    default:
      return pick("Aucun", "None", "Ninguno", "Keiner");
  }
}

function modeLabel(id: ProfileStatusMode, pick: PickFn): string {
  switch (id) {
    case "online":
      return pick("En ligne", "Online", "En línea", "Online");
    case "busy":
      return pick("Occupé", "Busy", "Ocupado", "Beschäftigt");
    case "away":
      return pick("Absent", "Away", "Ausente", "Abwesend");
    case "offline":
      return pick("Hors ligne", "Offline", "Desconectado", "Offline");
    default:
      return "Auto";
  }
}

function resolveStatusDisplay(
  profile: SteamProfile | null,
  custom: ProfileCustomization
): { dotClass: string; text: string } {
  const lang = getActiveLanguage();
  const pk: PickFn = (fr, en, es, de) => pickText(lang, fr, en, es, de);
  const manualText = custom.status_text.trim();
  if (custom.status_mode !== "auto") {
    switch (custom.status_mode) {
      case "online":
        return { dotClass: "bg-emerald-400", text: manualText || modeLabel("online", pk) };
      case "busy":
        return { dotClass: "bg-rose-400", text: manualText || modeLabel("busy", pk) };
      case "away":
        return { dotClass: "bg-amber-400", text: manualText || modeLabel("away", pk) };
      case "offline":
        return { dotClass: "bg-zinc-500", text: manualText || modeLabel("offline", pk) };
    }
  }

  const isInGame = Boolean(profile?.game_extra_info);
  const isOnline = (profile?.persona_state ?? 0) > 0;
  const dotClass = isInGame
    ? "bg-emerald-400"
    : isOnline
      ? "bg-sky-400"
      : "bg-zinc-500";
  const text =
    manualText ||
    (profile
      ? personaStateLabel(profile.persona_state, profile.game_extra_info)
      : pk("Détection...", "Detecting...", "Detectando...", "Erkennung..."));
  return { dotClass, text };
}

function GameDockIcon({
  game,
  isSelected,
  onClick,
}: {
  game: Game;
  isSelected: boolean;
  onClick: () => void;
}) {
  const [imgIdx, setImgIdx] = useState(0);

  const candidates = useMemo(() => {
    const raw: string[] = [];
    if (game.icon_url) raw.push(resolveImageSrc(game.icon_url));
    if (game.cover_url) raw.push(resolveImageSrc(game.cover_url));
    if (game.hero_url) raw.push(resolveImageSrc(game.hero_url));
    if (game.source === "steam" && game.appid) {
      raw.push(
        `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${game.appid}/capsule_231x87.jpg`
      );
      raw.push(
        `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${game.appid}/library_600x900.jpg`
      );
    }
    return Array.from(new Set(raw.filter(Boolean)));
  }, [game.id, game.icon_url, game.cover_url, game.hero_url, game.source, game.appid]);

  useEffect(() => {
    setImgIdx(0);
  }, [game.id, candidates]);

  const activeSrc = imgIdx < candidates.length ? candidates[imgIdx] : "";

  return (
    <div className="relative group/dockitem">
      <button
        type="button"
        onClick={onClick}
        aria-label={game.name}
        className={`relative w-8 h-8 rounded-lg overflow-hidden transition-all duration-150 flex items-center justify-center bg-zinc-900 border ${
          isSelected
            ? "border-violet-200/80 shadow-[0_0_16px_rgba(139,92,246,0.28)] opacity-100"
            : "border-white/10 opacity-70 hover:opacity-100 hover:border-white/30"
        }`}
      >
        {activeSrc ? (
          <img
            src={activeSrc}
            alt={game.name}
            onError={() => setImgIdx((prev) => prev + 1)}
            className="w-full h-full object-cover"
          />
        ) : (
          <Gamepad2 className="w-4 h-4 text-white/60" strokeWidth={1.75} />
        )}
      </button>

      {/* Stylized hover tooltip */}
      <div className="pointer-events-none opacity-0 group-hover/dockitem:opacity-100 transition-opacity duration-150 absolute top-11 left-1/2 -translate-x-1/2 z-50 whitespace-nowrap px-2.5 py-1 rounded-lg bg-black border border-white/10 text-[11px] font-medium text-white shadow-2xl">
        {game.name}
      </div>
    </div>
  );
}

export function TopBar({
  activeView,
  quickGames,
  selectedGameId,
  profile,
  profileCustom,
  socialLoading,
  showGameAndProfile = true,
  showFavorites = true,
  showProfile = true,
  onSelectGame,
  onOpenLibrary,
  onRefreshSocial,
  onUpdateProfileCustom,
}: TopBarProps) {
  const { pick } = useI18n();
  const [profileOpen, setProfileOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [draft, setDraft] = useState<ProfileCustomization>(
    profileCustom ?? DEFAULT_PROFILE_CUSTOM
  );
  const profileContainerRef = useRef<HTMLDivElement>(null);

  const activeCustom = profileCustom ?? DEFAULT_PROFILE_CUSTOM;

  useEffect(() => {
    setDraft(activeCustom);
  }, [
    activeCustom.display_name,
    activeCustom.avatar_path,
    activeCustom.banner_path,
    activeCustom.status_mode,
    activeCustom.status_text,
    activeCustom.accent_ring,
  ]);

  useEffect(() => {
    if (!profileOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        profileContainerRef.current &&
        !profileContainerRef.current.contains(e.target as Node)
      ) {
        setProfileOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProfileOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [profileOpen]);

  useEffect(() => {
    if (!showGameAndProfile) {
      setProfileOpen(false);
    }
  }, [showGameAndProfile]);

  const effectiveAvatar = resolveImageSrc(
    activeCustom.avatar_path || profile?.avatar_url
  );
  const effectiveName =
    activeCustom.display_name.trim() || profile?.persona_name || "Steam";
  const effectiveRingClass =
    RING_CLASSES[activeCustom.accent_ring] ?? RING_CLASSES.none;
  const effectiveStatus = resolveStatusDisplay(profile, activeCustom);
  const pageTitle =
    activeView === "hero"
      ? pick("Vue d'ensemble", "Overview", "Resumen", "Übersicht")
      : activeView === "library"
        ? pick("Bibliothèque de jeux", "Game library", "Biblioteca de juegos", "Spielebibliothek")
        : activeView === "captures"
          ? pick("Coffre de captures", "Capture vault", "Archivo de capturas", "Aufnahmen")
          : pick("Réglages et activité", "Settings and activity", "Ajustes y actividad", "Einstellungen und Aktivität");

  const draftAvatar = resolveImageSrc(draft.avatar_path || profile?.avatar_url);
  const draftBanner = resolveImageSrc(draft.banner_path);
  const draftName = draft.display_name.trim() || profile?.persona_name || "Steam";
  const draftRingClass = RING_CLASSES[draft.accent_ring] ?? RING_CLASSES.none;
  const draftStatus = resolveStatusDisplay(profile, draft);

  const handleBrowseImage = async (target: "avatar_path" | "banner_path") => {
    const selected = await open({
      multiple: false,
      title:
        target === "avatar_path"
          ? "Choose a custom avatar"
          : "Choose a profile banner",
      filters: [
        { name: "Images", extensions: ["png", "jpg", "jpeg", "webp", "gif"] },
      ],
    });
    if (typeof selected === "string" && selected) {
      setDraft((prev) => ({ ...prev, [target]: selected }));
    }
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      await onUpdateProfileCustom(draft);
      setProfileOpen(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResetProfile = async () => {
    setSavingProfile(true);
    try {
      setDraft(DEFAULT_PROFILE_CUSTOM);
      await onUpdateProfileCustom(DEFAULT_PROFILE_CUSTOM);
      setProfileOpen(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleMinimize = () => {
    void getCurrentWindow().minimize();
  };

  const handleClose = () => {
    void getCurrentWindow().close();
  };

  return (
    <>
      {/* Transparent Frameless Window Drag Strip */}
      <div
        data-tauri-drag-region
        className="fixed left-[76px] right-0 top-0 z-30 h-16 select-none lg:left-60"
      />

      {/* Sway workspace header and window controls */}
      <header className="pointer-events-none fixed left-[84px] right-3 top-2.5 z-40 flex h-11 items-center justify-between gap-2 sm:right-5 lg:left-[252px]">
        <div className="pointer-events-auto hidden min-w-0 flex-col leading-none xl:flex">
          <span className="text-[9px] font-semibold uppercase tracking-[0.22em] text-violet-200/55">
            SWAY / WORKSPACE
          </span>
          <span className="mt-1 truncate text-[13px] font-semibold text-white/90">
            {pageTitle}
          </span>
        </div>

        <div className="ml-auto flex min-w-0 items-center gap-2.5">
        {showGameAndProfile && showFavorites && quickGames.length > 0 && (
          <div className="pointer-events-auto hidden h-11 max-w-[26vw] items-center gap-2 rounded-2xl border border-white/[0.08] bg-[#09080f]/90 px-2.5 shadow-[0_12px_34px_rgba(0,0,0,0.42)] backdrop-blur-xl lg:flex">
            <div className="no-scrollbar flex min-w-0 items-center gap-1.5 overflow-x-auto">
              {quickGames.map((game) => (
                <GameDockIcon
                  key={game.id}
                  game={game}
                  isSelected={game.id === selectedGameId}
                  onClick={() => onSelectGame(game)}
                />
              ))}
            </div>

            <div className="h-5 border-l border-white/10 mx-0.5" />

            <button
              type="button"
              onClick={onOpenLibrary}
              title={pick("Voir toute la bibliothèque", "View full library", "Ver toda la biblioteca", "Gesamte Bibliothek anzeigen")}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/60 transition hover:bg-violet-300/10 hover:text-violet-100"
            >
              <LayoutGrid className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        )}

        {showGameAndProfile && showProfile && (
          <div ref={profileContainerRef} className="pointer-events-auto relative">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setProfileOpen((v) => !v)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setProfileOpen((v) => !v);
                }
              }}
              title={pick("Personnaliser le profil", "Customize profile", "Personalizar perfil", "Profil anpassen")}
              className="flex h-11 cursor-pointer items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-[#09080f]/90 pl-2.5 pr-3.5 shadow-[0_12px_34px_rgba(0,0,0,0.42)] backdrop-blur-xl transition-colors hover:bg-[#111019]"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRefreshSocial();
                }}
                title={pick("Actualiser le statut Steam", "Refresh Steam status", "Actualizar estado de Steam", "Steam-Status aktualisieren")}
                className="w-6 h-6 rounded-full flex items-center justify-center text-white/65 hover:text-white hover:bg-white/10 transition"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${socialLoading ? "animate-spin" : ""}`}
                />
              </button>

              <div className="flex items-center gap-2.5 text-left">
                <div className="relative w-7 h-7 rounded-full overflow-visible shrink-0">
                  <div
                    className={`w-7 h-7 rounded-full overflow-hidden bg-zinc-800 ${effectiveRingClass}`}
                  >
                    {effectiveAvatar ? (
                      <img
                        src={effectiveAvatar}
                        alt={effectiveName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/65">
                        <User className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                  {(profile || activeCustom.status_mode !== "auto") && (
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-black ${effectiveStatus.dotClass}`}
                    />
                  )}
                </div>

                <div className="flex flex-col leading-tight">
                  <span className="text-xs font-semibold text-white max-w-[130px] truncate">
                    {effectiveName}
                  </span>
                  <span className="text-[10px] text-white/65 flex items-center gap-1 max-w-[140px] truncate">
                    <span
                      className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${effectiveStatus.dotClass}`}
                    />
                    <span className="truncate">{effectiveStatus.text}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Profile Customization Popover */}
            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute right-0 top-[52px] z-50 w-[320px] rounded-2xl bg-black border border-white/10 shadow-[0_24px_64px_rgba(0,0,0,0.88)] overflow-hidden"
                >
                  {/* Live Banner Preview Header */}
                  <div className="relative h-16 bg-zinc-900 overflow-hidden">
                    {draftBanner ? (
                      <img
                        src={draftBanner}
                        alt="Profile banner"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-zinc-900 via-zinc-950 to-black" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

                    <div className="absolute top-2 right-2 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleBrowseImage("banner_path")}
                        title={pick("Changer la bannière", "Change banner", "Cambiar banner", "Banner ändern")}
                        className="w-7 h-7 rounded-full bg-black/70 hover:bg-black text-white/80 hover:text-white flex items-center justify-center transition"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                      </button>
                      {draft.banner_path && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, banner_path: "" }))
                          }
                          title={pick("Retirer la bannière", "Remove banner", "Quitar banner", "Banner entfernen")}
                          className="w-7 h-7 rounded-full bg-black/70 hover:bg-black text-white/80 hover:text-white flex items-center justify-center transition"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Avatar & Identity Preview */}
                  <div className="px-4 pb-4 -mt-7 relative flex flex-col gap-3.5">
                    <div className="flex items-end gap-3">
                      <button
                        type="button"
                        onClick={() => void handleBrowseImage("avatar_path")}
                        title={pick("Choisir un avatar local", "Choose a local avatar", "Elegir avatar local", "Lokalen Avatar wählen")}
                        className="relative group/av w-14 h-14 rounded-full shrink-0 focus:outline-none"
                      >
                        <div
                          className={`w-14 h-14 rounded-full overflow-hidden bg-zinc-900 border-2 border-black ${draftRingClass}`}
                        >
                          {draftAvatar ? (
                            <img
                              src={draftAvatar}
                              alt={draftName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-white/60">
                              <User className="w-6 h-6" />
                            </div>
                          )}
                        </div>
                        <span className="absolute inset-0 rounded-full bg-black/60 opacity-0 group-hover/av:opacity-100 transition-opacity flex items-center justify-center text-white">
                          <Camera className="w-4 h-4" />
                        </span>
                        <span
                          className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-black ${draftStatus.dotClass}`}
                        />
                      </button>

                      <div className="min-w-0 flex-1 pb-0.5">
                        <div className="text-sm font-semibold text-white truncate">
                          {draftName}
                        </div>
                        <div className="text-[11px] text-white/55 truncate">
                          {draftStatus.text}
                        </div>
                      </div>

                      {draft.avatar_path && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, avatar_path: "" }))
                          }
                          title={pick("Revenir à l'avatar Steam", "Back to Steam avatar", "Volver al avatar de Steam", "Zurück zum Steam-Avatar")}
                          className="mb-1 text-[10px] text-white/50 hover:text-white transition"
                        >
                          {pick("Avatar défaut", "Default avatar", "Avatar por defecto", "Standard-Avatar")}
                        </button>
                      )}
                    </div>

                    {/* Display Name Input */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-medium uppercase tracking-wider text-white/45">
                        {pick("Pseudo affiché", "Display name", "Nombre visible", "Anzeigename")}
                      </label>
                      <input
                        type="text"
                        value={draft.display_name}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            display_name: e.target.value,
                          }))
                        }
                        placeholder={profile?.persona_name ?? pick("Pseudo Steam", "Steam name", "Nombre de Steam", "Steam-Name")}
                        maxLength={32}
                        className="w-full h-8 px-3 rounded-lg bg-white/[0.06] border border-white/10 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-white/30 transition"
                      />
                    </div>

                    {/* Custom Status Text */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-medium uppercase tracking-wider text-white/45">
                        {pick("Statut personnalisé", "Custom status", "Estado personalizado", "Eigener Status")}
                      </label>
                      <input
                        type="text"
                        value={draft.status_text}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            status_text: e.target.value,
                          }))
                        }
                        placeholder={pick("Automatique (Steam / Jeu actif)", "Automatic (Steam / Active game)", "Automático (Steam / Juego activo)", "Automatisch (Steam / Aktives Spiel)")}
                        maxLength={48}
                        className="w-full h-8 px-3 rounded-lg bg-white/[0.06] border border-white/10 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-white/30 transition"
                      />
                    </div>

                    {/* Presence Mode Selector */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-medium uppercase tracking-wider text-white/45">
                        {pick("Présence", "Presence", "Presencia", "Präsenz")}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {STATUS_MODES.map((m) => {
                          const active = draft.status_mode === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  status_mode: m.id,
                                }))
                              }
                              className={`inline-flex items-center gap-1.5 px-2.5 h-6 rounded-full text-[11px] font-medium transition ${
                                active
                                  ? "bg-white text-zinc-950 font-semibold"
                                  : "bg-white/[0.06] text-white/65 hover:text-white hover:bg-white/[0.12]"
                              }`}
                            >
                              {m.id !== "auto" && (
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${m.dot}`}
                                />
                              )}
                              <span>{modeLabel(m.id, pick)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Accent Ring Selector */}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[10px] font-medium uppercase tracking-wider text-white/45">
                        {pick("Contour d'avatar", "Avatar ring", "Borde de avatar", "Avatar-Rahmen")}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {RING_SWATCHES.map((sw) => {
                          const active = draft.accent_ring === sw.id;
                          return (
                            <button
                              key={sw.id}
                              type="button"
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  accent_ring: sw.id,
                                }))
                              }
                              title={ringLabel(sw.id, pick)}
                              aria-label={ringLabel(sw.id, pick)}
                              className={`w-5 h-5 rounded-full ${sw.bg} transition-transform ${
                                active
                                  ? "ring-2 ring-white ring-offset-2 ring-offset-black scale-110"
                                  : "opacity-75 hover:opacity-100"
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                      <button
                        type="button"
                        disabled={savingProfile}
                        onClick={() => void handleResetProfile()}
                        className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[11px] font-medium text-white/75 hover:text-white transition disabled:opacity-50"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{pick("Réinitialiser", "Reset", "Restablecer", "Zurücksetzen")}</span>
                      </button>

                      <button
                        type="button"
                        disabled={savingProfile}
                        onClick={() => void handleSaveProfile()}
                        className="inline-flex items-center gap-1.5 px-4 h-8 rounded-full bg-white hover:bg-zinc-100 text-[11px] font-semibold text-zinc-950 transition disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>
                          {savingProfile
                            ? pick("Enregistrement...", "Saving...", "Guardando...", "Speichern...")
                            : pick("Enregistrer", "Save", "Guardar", "Speichern")}
                        </span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Discreet Frameless Window Controls */}
        <div className="pointer-events-auto flex h-11 items-center gap-0.5 rounded-2xl border border-white/[0.08] bg-[#09080f]/90 px-1.5 shadow-[0_12px_34px_rgba(0,0,0,0.42)] backdrop-blur-xl">
          <button
            type="button"
            onClick={handleMinimize}
            title={pick("Minimiser", "Minimize", "Minimizar", "Minimieren")}
            aria-label={pick("Minimiser la fenêtre", "Minimize window", "Minimizar ventana", "Fenster minimieren")}
            className="w-8 h-8 rounded-full flex items-center justify-center text-white/65 hover:text-white hover:bg-white/10 transition"
          >
            <Minus className="w-3.5 h-3.5" strokeWidth={1.85} />
          </button>
          <button
            type="button"
            onClick={handleClose}
            title={pick("Fermer", "Close", "Cerrar", "Schließen")}
            aria-label={pick("Fermer la fenêtre", "Close window", "Cerrar ventana", "Fenster schließen")}
            className="w-8 h-8 rounded-full flex items-center justify-center text-white/65 hover:text-white hover:bg-white/15 transition"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.85} />
          </button>
        </div>
        </div>
      </header>
    </>
  );
}
