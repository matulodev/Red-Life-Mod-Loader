import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownToLine, LoaderCircle, Sparkles } from "lucide-react";
import type { Update } from "@tauri-apps/plugin-updater";

interface UpdateNoticeProps {
  update: Update | null;
  installing: boolean;
  progress: number | null;
  error: string | null;
  onInstall: () => void;
}

export function UpdateNotice({
  update,
  installing,
  progress,
  error,
  onInstall,
}: UpdateNoticeProps) {
  return (
    <AnimatePresence>
      {update && (
        <motion.aside
          key="sway-update-notice"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, x: 28, scale: 0.94, y: -8 }}
          animate={{ opacity: 1, x: 0, scale: 1, y: 0 }}
          exit={{ opacity: 0, x: 20, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 420, damping: 30 }}
          className="fixed right-6 top-6 z-[115] w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-sky-300/25 bg-[#071b32]/95 p-4 text-sky-50 shadow-[0_20px_65px_rgba(0,90,210,0.28)] backdrop-blur-2xl"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_0%_0%,rgba(59,130,246,0.25),transparent_58%)]" />
          <div className="relative flex items-start gap-3.5">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-200/20 bg-blue-500/15 text-sky-300">
              {installing ? (
                <LoaderCircle className="h-5 w-5 animate-spin" />
              ) : (
                <Sparkles className="h-5 w-5" />
              )}
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold tracking-tight text-white">
                New version Available.
              </p>
              <p className="mt-1 text-xs text-sky-100/65">
                Sway {update.version} is ready to install.
              </p>

              {installing ? (
                <div className="mt-3">
                  <p className="text-xs font-medium text-sky-100/85">
                    {progress === null
                      ? "Downloading update…"
                      : progress >= 100
                        ? "Installing update…"
                        : `Downloading update… ${progress}%`}
                  </p>
                  {progress !== null && progress < 100 && (
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                      <motion.div
                        className="h-full rounded-full bg-sky-400"
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.2 }}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onInstall}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-sky-300 underline decoration-sky-300/65 underline-offset-4 transition hover:text-white hover:decoration-white focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300"
                >
                  <ArrowDownToLine className="h-3.5 w-3.5" />
                  Download here
                </button>
              )}

              {error && (
                <p role="alert" className="mt-2 text-xs leading-relaxed text-rose-300">
                  Update failed: {error}
                </p>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
