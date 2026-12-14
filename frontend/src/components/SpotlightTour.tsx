import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Compass, ShieldCheck, Sparkles, X } from 'lucide-react'
import { getRoleName, normalizeRole } from '../lib/permissions'
import type { Profile } from '../types'

interface TourStep {
  id: string
  targetSelector: string
  title: string
  description: string
  badge: string
}

interface TargetRect {
  top: number
  left: number
  width: number
  height: number
}

function getRoleTourSteps(profile: Profile | null): TourStep[] {
  const role = normalizeRole(profile?.role)
  const roleLabel = getRoleName(profile) || 'Member'

  const sidebarDescription =
    role === 'admin'
      ? `You are signed in as ${roleLabel}. Your sidebar unlocks full workspace administration, including Projects, Tasks, Team Workload, Team Members, and Roles & Permissions.`
      : role === 'manager'
        ? `You are signed in as ${roleLabel}. Your sidebar scopes navigation to Overview, managed Projects, Tasks, Team Chat, Calendar, Team Workload, and AI Assistant.`
        : `You are signed in as ${roleLabel}. Your sidebar keeps focus on Overview, accessible Projects, assigned/claimable Tasks, Team Chat, Calendar, and AI Assistant.`

  const projectsTasksDescription =
    role === 'admin'
      ? 'Create and oversee organization-wide projects, assign managers and developers, and track every sprint milestone across Kanban and List views.'
      : role === 'manager'
        ? 'Coordinate sprint delivery in your managed projects, assign tasks to developers or custom roles, and monitor deadlines.'
        : 'Pick up assigned deliverables or claim role-eligible tasks, update progress via drag-and-drop, and collaborate with task comments and attachments.'

  const guardrailDescription =
    role === 'admin'
      ? 'Your AI Assistant has full read-only workspace visibility while enforcing prompt-injection protection and logging security audit events.'
      : role === 'manager'
        ? 'AI responses are automatically scoped to your managed projects and team bandwidth—restricted admin settings and private chats stay masked.'
        : 'AI responses are strictly scoped to your assigned tasks and projects. Sensitive org-wide permissions and teammate private queues are never exposed.'

  return [
    {
      id: 'sidebar',
      targetSelector: '[data-tour="sidebar-nav"]',
      title: 'Workspace Sidebar & Role Scope',
      description: sidebarDescription,
      badge: roleLabel,
    },
    {
      id: 'quick-jump',
      targetSelector: '[data-tour="quick-jump"]',
      title: 'Quick Jump Search (Ctrl/Cmd + K)',
      description:
        'Press Ctrl/Cmd + K anytime to search across pages, teammates (instant Direct Chat), projects, tasks, calendar dates, and AI prompts in one place.',
      badge: 'Global Search',
    },
    {
      id: 'projects-tasks',
      targetSelector: '[data-tour="nav-projects-tasks"]',
      title: 'Projects & Tasks Workflow',
      description: projectsTasksDescription,
      badge: 'Delivery',
    },
    {
      id: 'chat',
      targetSelector: '[data-tour="nav-chat"]',
      title: 'Team Chat & Direct Messaging',
      description:
        'Discuss work in real-time project channels or 1-on-1 direct messages with @mentions, replies, emoji reactions, and private file attachments.',
      badge: 'Collaboration',
    },
    {
      id: 'ai-guardrail',
      targetSelector: '[data-tour="ai-guardrail"]',
      title: 'AI Guardrail: Enforced',
      description: guardrailDescription,
      badge: 'Zero-Leakage RBAC',
    },
  ]
}

function measureVisibleTarget(selector: string): TargetRect | null {
  if (typeof document === 'undefined') return null
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(selector))
  for (const el of nodes) {
    const rect = el.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) {
      return {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      }
    }
  }
  return null
}

export function SpotlightTour({
  open,
  profile,
  onComplete,
  onSkip,
}: {
  open: boolean
  profile: Profile | null
  onComplete: () => void
  onSkip: () => void
}) {
  if (!open) return null
  return <SpotlightTourOverlay profile={profile} onComplete={onComplete} onSkip={onSkip} />
}

function SpotlightTourOverlay({
  profile,
  onComplete,
  onSkip,
}: {
  profile: Profile | null
  onComplete: () => void
  onSkip: () => void
}) {
  const steps = useMemo(() => getRoleTourSteps(profile), [profile])
  const [stepIndex, setStepIndex] = useState(0)
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null)
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }))

  const activeStep = steps[stepIndex] ?? steps[0]
  const isFirst = stepIndex === 0
  const isLast = stepIndex === steps.length - 1

  useLayoutEffect(() => {
    const syncRect = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight })
      setTargetRect(measureVisibleTarget(activeStep.targetSelector))
    }

    syncRect()
    window.addEventListener('resize', syncRect, { passive: true })
    window.addEventListener('scroll', syncRect, { passive: true })
    return () => {
      window.removeEventListener('resize', syncRect)
      window.removeEventListener('scroll', syncRect)
    }
  }, [activeStep.targetSelector])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onSkip()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        if (isLast) onComplete()
        else setStepIndex((prev) => Math.min(steps.length - 1, prev + 1))
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        setStepIndex((prev) => Math.max(0, prev - 1))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isLast, onComplete, onSkip, steps.length])

  const cardWidth = Math.min(360, Math.max(260, viewport.width - 24))
  const estimatedCardHeight = Math.min(260, Math.max(180, viewport.height - 24))
  const padding = 8

  const popoverStyle = useMemo(() => {
    const safeLeft = (rawLeft: number) =>
      Math.min(Math.max(12, rawLeft), Math.max(12, viewport.width - cardWidth - 12))
    const safeTop = (rawTop: number) =>
      Math.min(Math.max(12, rawTop), Math.max(12, viewport.height - estimatedCardHeight - 12))

    if (!targetRect) {
      return {
        top: safeTop((viewport.height - estimatedCardHeight) / 2),
        left: safeLeft((viewport.width - cardWidth) / 2),
        width: cardWidth,
      }
    }

    const canPlaceRight = targetRect.left + targetRect.width + 18 + cardWidth <= viewport.width - 12
    const canPlaceBelow = targetRect.top + targetRect.height + 16 + estimatedCardHeight <= viewport.height - 12

    let top: number
    let left: number

    if (canPlaceRight && targetRect.left < viewport.width * 0.45) {
      left = targetRect.left + targetRect.width + 18
      top = targetRect.top
    } else if (canPlaceBelow) {
      top = targetRect.top + targetRect.height + 16
      left = targetRect.left
    } else {
      top = targetRect.top - estimatedCardHeight - 16
      left = targetRect.left
    }

    return { top: safeTop(top), left: safeLeft(left), width: cardWidth }
  }, [cardWidth, estimatedCardHeight, targetRect, viewport.height, viewport.width])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Workspace interactive tour: ${activeStep.title}`}
      className="fixed inset-0 z-[70]"
    >
      {/* Dimmed Backdrop / Spotlight Cutout */}
      {targetRect ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-xl ring-2 ring-indigo-500 transition-all duration-300 ease-out"
          style={{
            top: Math.max(4, targetRect.top - padding),
            left: Math.max(4, targetRect.left - padding),
            width: Math.min(targetRect.width + padding * 2, Math.max(0, viewport.width - 8)),
            height: targetRect.height + padding * 2,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.62)',
          }}
        />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]" />
      )}

      {/* Click-blocker behind card so users stay in tour until Skip/Complete */}
      <div className="fixed inset-0" onClick={onSkip} aria-hidden="true" />

      {/* Tour Step Popover */}
      <div
        style={popoverStyle}
        className="fixed z-10 max-h-[80dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.28)] transition-all duration-300 ease-out sm:p-5 dark:border-white/[0.12] dark:bg-[#0A0A0D] dark:text-white"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
              <Compass aria-hidden="true" size={11} />
              Step {stepIndex + 1} of {steps.length}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-white/[0.1] dark:bg-[#0E0E12] dark:text-slate-300">
              {activeStep.id === 'ai-guardrail' ? (
                <ShieldCheck aria-hidden="true" size={10} className="text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Sparkles aria-hidden="true" size={10} className="text-indigo-600 dark:text-indigo-400" />
              )}
              {activeStep.badge}
            </span>
          </div>

          <button
            type="button"
            onClick={onSkip}
            aria-label="Skip interactive tour"
            className="grid h-7 w-7 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
          >
            <X aria-hidden="true" size={15} />
          </button>
        </div>

        <h3 className="mt-3 text-base font-bold tracking-tight text-slate-900 dark:text-white">{activeStep.title}</h3>
        <p className="mt-1.5 text-xs leading-5 text-slate-600 dark:text-slate-300">{activeStep.description}</p>

        {/* Progress Dots */}
        <div className="mt-4 flex items-center gap-1.5" aria-hidden="true">
          {steps.map((step, idx) => (
            <span
              key={step.id}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === stepIndex
                  ? 'w-5 bg-[#0F172A] dark:bg-indigo-400'
                  : idx < stepIndex
                    ? 'w-1.5 bg-indigo-400'
                    : 'w-1.5 bg-slate-300 dark:bg-white/[0.18]'
              }`}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={onSkip}
            className="rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
          >
            Skip Tour
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.1] dark:bg-[#0E0E12] dark:text-slate-200 dark:hover:bg-white/[0.06]"
              >
                <ArrowLeft aria-hidden="true" size={12} />
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) onComplete()
                else setStepIndex((prev) => Math.min(steps.length - 1, prev + 1))
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 dark:bg-white dark:text-[#050507] dark:hover:bg-slate-200"
            >
              <span>{isLast ? 'Finish Tour' : 'Next'}</span>
              {!isLast && <ArrowRight aria-hidden="true" size={12} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
