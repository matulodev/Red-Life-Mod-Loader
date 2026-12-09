import type { ComponentType } from "react";
import { motion } from "framer-motion";
import { Compass, LayoutGrid, RotateCw, SlidersHorizontal } from "lucide-react";
import type { ViewMode } from "../types";
import { useI18n } from "../lib/i18n";
import { BrandLogo, ClipIcon } from "./BrandLogo";

interface LeftDockProps {
  activeView: ViewMode;
  onSelectView: (view: ViewMode) => void;
  onRefresh: () => void;
  refreshing: boolean;
}

export function LeftDock({
  activeView,
  onSelectView,
  onRefresh,
  refreshing,
}: LeftDockProps) {
  const { pick } = useI18n();
  const navItems: {
    id: ViewMode;
    label: string;
    icon: ComponentType<{ className?: string; strokeWidth?: string | number }>;
  }[] = [
    {
      id: "hero",
      label: pick("Aperçu", "Overview", "Resumen", "Übersicht"),
      icon: Compass,
    },
    {
      id: "library",
      label: pick("Jeux", "Game library", "Juegos", "Spielebibliothek"),
      icon: LayoutGrid,
    },
    {
      id: "captures",
      label: pick("Captures", "Capture vault", "Capturas", "Aufnahmen"),
      icon: ClipIcon,
    },
    {
      id: "settings",
      label: pick("Réglages", "Settings", "Ajustes", "Einstellungen"),
      icon: SlidersHorizontal,
    },
  ];

  return (
    <aside className="fixed inset-y-0 left-0 z-50 flex w-[76px] flex-col border-r border-violet-300/10 bg-[#08070d] px-2.5 py-5 lg:w-60 lg:px-4">
      <button
        type="button"
        onClick={() => onSelectView("hero")}
        title="Sway overview"
        className="mb-9 flex h-12 items-center justify-center gap-3 rounded-2xl px-1 text-left transition hover:bg-white/[0.04] lg:justify-start lg:px-2"
      >
        <BrandLogo className="h-8 w-10 shrink-0" />
        <span className="hidden min-w-0 flex-col lg:flex">
          <span className="text-[15px] font-bold tracking-[0.18em] text-white">SWAY</span>
          <span className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.18em] text-violet-200/45">
            Game space
          </span>
        </span>
      </button>

      <div className="mb-3 hidden px-3 text-[9px] font-semibold uppercase tracking-[0.22em] text-white/30 lg:block">
        {pick("Navigation", "Navigate", "Navegar", "Navigation")}
      </div>
      <nav aria-label="Main navigation" className="flex flex-col gap-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              title={item.label}
              aria-current={isActive ? "page" : undefined}
              className={[
                "group relative flex h-11 w-full items-center justify-center gap-3 rounded-xl px-2 text-left transition-colors lg:justify-start lg:px-3",
                isActive
                  ? "bg-violet-400/10 text-violet-100"
                  : "text-white/55 hover:bg-white/[0.045] hover:text-white/90",
              ].join(" ")}
            >
              {isActive && (
                <motion.span
                  layoutId="sway-sidebar-indicator"
                  transition={{ type: "spring", stiffness: 440, damping: 34 }}
                  className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-violet-300"
                />
              )}
              <Icon
                className={[
                  "h-[18px] w-[18px] shrink-0",
                  isActive ? "text-violet-200" : "text-white/45 group-hover:text-white/80",
                ].join(" ")}
                strokeWidth={1.8}
              />
              <span className="hidden min-w-0 flex-1 truncate text-[12px] font-semibold lg:block">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-white/[0.07] pt-4">
        <div className="mb-2 hidden px-3 text-[9px] font-semibold uppercase tracking-[0.22em] text-white/30 lg:block">
          {pick("Bibliothèque", "Library tools", "Biblioteca", "Bibliothek")}
        </div>
        <button
          type="button"
          onClick={onRefresh}
          title={pick(
            "Actualiser la bibliothèque",
            "Rescan game library",
            "Actualizar biblioteca",
            "Bibliothek neu einlesen"
          )}
          className="flex h-11 w-full items-center justify-center gap-3 rounded-xl px-2 text-white/50 transition hover:bg-white/[0.045] hover:text-white/90 active:scale-[0.98] lg:justify-start lg:px-3"
        >
          <RotateCw
            className={["h-4 w-4 shrink-0", refreshing ? "animate-spin text-violet-200" : ""].join(" ")}
            strokeWidth={1.8}
          />
          <span className="hidden text-[12px] font-medium lg:block">
            {pick("Actualiser", "Rescan library", "Actualizar", "Neu einlesen")}
          </span>
        </button>
        <p className="mt-3 hidden px-3 text-[9px] tracking-wide text-white/20 lg:block">
          Organize. Play. Repeat.
        </p>
      </div>
    </aside>
  );
}
