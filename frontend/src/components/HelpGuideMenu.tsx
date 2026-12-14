import { useEffect, useRef, useState } from 'react'
import { BrainCircuit, Compass, HelpCircle, Keyboard, MessageCircle, ShieldCheck, Workflow, X } from 'lucide-react'
import { getRoleName } from '../lib/permissions'
import type { Profile } from '../types'

export function HelpGuideMenu({
  profile,
  onReplayTour,
  onShowChecklist,
}: {
  profile: Profile | null
  onReplayTour: () => void
  onShowChecklist: () => void
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const roleLabel = getRoleName(profile) || 'Member'

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label="Open help and workspace guide"
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Help & Guide"
        className="grid h-10 w-10 min-h-[40px] min-w-[40px] place-items-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-white/[0.16] dark:hover:text-white"
      >
        <HelpCircle aria-hidden="true" size={16} />
      </button>

      {open && (
        <section
          role="dialog"
          aria-label="Workspace help and quick guide"
          className="absolute right-0 top-11 z-50 w-[min(92vw,340px)] overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.18)] dark:border-white/[0.1] dark:bg-[#0A0A0D] dark:text-white dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)]"
        >
          <header className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 dark:border-white/[0.08]">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">RoleSphere Guide</h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">Active role: {roleLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close help guide"
              className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
            >
              <X aria-hidden="true" size={15} />
            </button>
          </header>

          <div className="space-y-3.5 p-4 text-xs">
            {/* Keyboard Shortcuts */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/[0.08] dark:bg-[#0E0E12]">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400">
                <Keyboard aria-hidden="true" size={12} />
                Shortcuts
              </p>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-700 dark:text-slate-300">Global Quick Jump</span>
                  <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:border-white/[0.1] dark:bg-[#050507] dark:text-slate-300">
                    Ctrl/⌘ K
                  </kbd>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-700 dark:text-slate-300">Close dialogs &amp; tour</span>
                  <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:border-white/[0.1] dark:bg-[#050507] dark:text-slate-300">
                    Esc
                  </kbd>
                </div>
              </div>
            </div>

            {/* Module Explanations */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400">
                Workspace Modules
              </p>
              <div className="flex items-start gap-2.5">
                <Workflow aria-hidden="true" size={14} className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <p className="text-[11.5px] leading-4 text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-white">Projects &amp; Tasks:</span> Role-scoped sprint boards, due dates, and task claiming.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <MessageCircle aria-hidden="true" size={14} className="mt-0.5 shrink-0 text-sky-600 dark:text-sky-400" />
                <p className="text-[11.5px] leading-4 text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-white">Team Chat:</span> Private direct messages and project channels with file sharing.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <BrainCircuit aria-hidden="true" size={14} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <p className="text-[11.5px] leading-4 text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-white">AI Guardrails:</span> Read-only assistant strictly filtered to your RBAC permissions.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onReplayTour()
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 dark:bg-white dark:text-[#050507] dark:hover:bg-slate-200"
              >
                <Compass aria-hidden="true" size={14} />
                Replay Interactive Tour
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onShowChecklist()
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11.5px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.1] dark:bg-[#0E0E12] dark:text-slate-200 dark:hover:bg-white/[0.06]"
              >
                <ShieldCheck aria-hidden="true" size={13} className="text-indigo-600 dark:text-indigo-400" />
                Show Quick Start Checklist
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
