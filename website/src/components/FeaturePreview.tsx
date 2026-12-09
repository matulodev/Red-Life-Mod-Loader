import {
  Activity,
  Gamepad2,
  Library,
  Radio,
  Settings2,
  Zap,
} from "lucide-react";
import { BrandLogo } from "./BrandIcons";

export type FeaturePreviewKind = "library" | "boost" | "replay" | "stats" | "social";

const previews: Record<FeaturePreviewKind, { eyebrow: string; title: string; status: string }> = {
  library: { eyebrow: "GAME LIBRARY", title: "Your games, together", status: "12 games ready" },
  boost: { eyebrow: "PERFORMANCE", title: "Sway Boost", status: "Ready for your next game" },
  replay: { eyebrow: "CAPTURE", title: "Instant Replay", status: "Waiting for a moment worth saving" },
  stats: { eyebrow: "ACTIVITY", title: "Your playtime", status: "This month" },
  social: { eyebrow: "SOCIAL", title: "Friends", status: "3 online" },
};

function LibraryPreview() {
  const games = [
    ["Elden Ring", "ER"],
    ["Cyberpunk 2077", "CP"],
    ["Hades II", "H2"],
  ];

  return (
    <div className="grid grid-cols-3 gap-3">
      {games.map(([name, initials], index) => (
        <div
          key={name}
          className={`flex aspect-[1.35] flex-col justify-between rounded-xl border border-white/10 p-3 ${
            index === 0 ? "bg-gradient-to-br from-violet-500/35 to-[#17151d]" : "bg-white/[0.035]"
          }`}
        >
          <span className="text-[22px] font-semibold tracking-tight text-white/75">{initials}</span>
          <span className="text-xs font-medium text-white/80">{name}</span>
        </div>
      ))}
    </div>
  );
}

function BoostPreview() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {[
        ["Power plan", "High performance"],
        ["Game priority", "Enabled"],
        ["Focus mode", "Ready"],
        ["Memory cleanup", "On launch"],
      ].map(([label, value]) => (
        <div key={label} className="rounded-xl border border-white/10 bg-white/[0.035] p-3">
          <p className="text-[11px] text-white/45">{label}</p>
          <p className="mt-1 text-xs font-medium text-white/85">{value}</p>
        </div>
      ))}
    </div>
  );
}

function ReplayPreview() {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.035] p-4">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-2 text-sm font-medium text-white/85">
          <span className="h-2 w-2 rounded-full bg-violet-400" /> Replay buffer
        </span>
        <span className="font-mono text-xs text-white/45">00:30</span>
      </div>
      <div className="mt-4 flex h-10 items-end gap-1.5" aria-hidden="true">
        {[30, 48, 36, 74, 52, 88, 42, 64, 34, 76, 50, 92, 48, 68, 38, 58, 84, 44, 72, 54].map(
          (height, index) => (
            <span
              key={index}
              className="flex-1 rounded-t-sm bg-violet-400/70"
              style={{ height: `${height}%` }}
            />
          ),
        )}
      </div>
      <p className="mt-2 text-[11px] text-white/45">Save a clip whenever you like</p>
    </div>
  );
}

function StatsPreview() {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.035] p-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[11px] text-white/45">Total playtime</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-white">28h 16m</p>
        </div>
        <Activity className="mb-1 h-5 w-5 text-violet-300" />
      </div>
      <div className="mt-4 flex h-12 items-end gap-1.5" aria-hidden="true">
        {[22, 38, 30, 56, 44, 70, 50, 84, 42, 64, 36, 76, 54, 92].map((height, index) => (
          <span
            key={index}
            className="flex-1 rounded-t-sm bg-gradient-to-t from-violet-700/80 to-violet-300/80"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    </div>
  );
}

function SocialPreview() {
  return (
    <div className="space-y-2">
      {[
        ["AJ", "Alex", "Playing a game"],
        ["MK", "Morgan", "Online"],
        ["SJ", "Sam", "Online"],
      ].map(([initials, name, status]) => (
        <div key={name} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-400/20 text-[11px] font-semibold text-violet-200">
            {initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-medium text-white/85">{name}</span>
            <span className="block text-[10px] text-white/45">{status}</span>
          </span>
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        </div>
      ))}
    </div>
  );
}

export function FeaturePreview({
  kind,
  className = "",
}: {
  kind: FeaturePreviewKind;
  className?: string;
}) {
  const preview = previews[kind];
  const content = {
    library: <LibraryPreview />,
    boost: <BoostPreview />,
    replay: <ReplayPreview />,
    stats: <StatsPreview />,
    social: <SocialPreview />,
  }[kind];

  return (
    <div
      role="img"
      aria-label={`${preview.title} product preview`}
      className={`w-full overflow-hidden rounded-[18px] border border-white/10 bg-[#09080c] text-left shadow-[0_24px_70px_rgba(0,0,0,0.5)] ${className}`}
    >
      <div className="flex h-11 items-center gap-4 border-b border-white/[0.07] px-4">
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-white/85">
          <BrandLogo className="h-4 w-4" /> Sway
        </span>
        <span className="hidden items-center gap-3 text-[10px] text-white/35 sm:inline-flex">
          <Library className="h-3 w-3" />
          <span>Library</span>
          <Settings2 className="ml-1 h-3 w-3" />
          <span>Settings</span>
        </span>
        <span className="ml-auto flex items-center gap-1.5 text-[10px] text-white/45">
          <Gamepad2 className="h-3 w-3" /> {preview.status}
        </span>
      </div>
      <div className="p-4 sm:p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[9px] font-semibold tracking-[0.16em] text-violet-300/80">{preview.eyebrow}</p>
            <h3 className="mt-1 text-base font-semibold tracking-tight text-white sm:text-lg">{preview.title}</h3>
          </div>
          {kind === "boost" ? (
            <Zap className="mt-1 h-4 w-4 shrink-0 text-violet-300" />
          ) : kind === "replay" ? (
            <Radio className="mt-1 h-4 w-4 shrink-0 text-violet-300" />
          ) : null}
        </div>
        {content}
      </div>
    </div>
  );
}
