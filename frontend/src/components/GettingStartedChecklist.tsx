import { useEffect, useState } from 'react'
import { ArrowRight, CheckCircle2, Circle, Sparkles, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  isChecklistDismissed,
  readOnboardingActions,
  setChecklistDismissed,
  subscribeOnboardingUpdates,
  triggerQuickJumpOpen,
  type OnboardingActionsState,
} from '../lib/onboarding'
import { getRoleName, normalizeRole } from '../lib/permissions'
import type { Profile } from '../types'

interface ChecklistTaskItem {
  id: string
  label: string
  hint: string
  completed: boolean
  to?: string
  onAction?: () => void
}

export function GettingStartedChecklist({
  profile,
  userCount,
  projectCount,
  completedTaskCount,
}: {
  profile: Profile | null
  userCount: number
  projectCount: number
  completedTaskCount: number
}) {
  const navigate = useNavigate()
  const userId = profile?.id
  const role = normalizeRole(profile?.role)
  const roleLabel = getRoleName(profile) || 'Member'

  const [dismissed, setDismissed] = useState(() => isChecklistDismissed(userId))
  const [actions, setActions] = useState<OnboardingActionsState>(() => readOnboardingActions(userId))

  useEffect(() => {
    const sync = () => {
      setDismissed(isChecklistDismissed(userId))
      setActions(readOnboardingActions(userId))
    }
    sync()
    return subscribeOnboardingUpdates(sync)
  }, [userId])

  if (!userId || dismissed) return null

  const items: ChecklistTaskItem[] =
    role === 'admin'
      ? [
          {
            id: 'invite',
            label: 'Invite a team member',
            hint: 'Add teammates & assign roles',
            completed: userCount > 1 || Boolean(actions.visitedUsers),
            to: '/users',
          },
          {
            id: 'project',
            label: 'Create a project',
            hint: 'Launch a tracked sprint',
            completed: projectCount > 0 || Boolean(actions.visitedProjects),
            to: '/projects',
          },
          {
            id: 'quick-jump',
            label: 'Try Quick Jump (Ctrl/⌘ + K)',
            hint: 'Search modules, people & AI',
            completed: Boolean(actions.usedQuickJump),
            onAction: triggerQuickJumpOpen,
          },
          {
            id: 'rbac',
            label: 'Review RBAC roles & audit logs',
            hint: 'Verify permissions & guardrails',
            completed: Boolean(actions.visitedRoles),
            to: '/roles',
          },
        ]
      : role === 'manager'
        ? [
            {
              id: 'tasks',
              label: 'Review managed sprint tasks',
              hint: 'Assign & prioritize team work',
              completed: Boolean(actions.visitedTasks) || completedTaskCount > 0,
              to: '/tasks',
            },
            {
              id: 'chat',
              label: 'Send a Team Chat DM',
              hint: 'Coordinate with your squad',
              completed: Boolean(actions.visitedChat),
              to: '/chat',
            },
            {
              id: 'quick-jump',
              label: 'Try Quick Jump (Ctrl/⌘ + K)',
              hint: 'Jump to projects & teammates',
              completed: Boolean(actions.usedQuickJump),
              onAction: triggerQuickJumpOpen,
            },
            {
              id: 'assistant',
              label: 'Use the AI Assistant',
              hint: 'Summarize managed sprint risks',
              completed: Boolean(actions.visitedAssistant),
              to: '/assistant',
            },
          ]
        : [
            {
              id: 'tasks',
              label: 'Open your assigned tasks',
              hint: 'Claim & update sprint progress',
              completed: Boolean(actions.visitedTasks) || completedTaskCount > 0,
              to: '/tasks',
            },
            {
              id: 'chat',
              label: 'Send a Team Chat DM',
              hint: 'Collaborate in real time',
              completed: Boolean(actions.visitedChat),
              to: '/chat',
            },
            {
              id: 'quick-jump',
              label: 'Try Quick Jump (Ctrl/⌘ + K)',
              hint: 'Search tasks, dates & AI',
              completed: Boolean(actions.usedQuickJump),
              onAction: triggerQuickJumpOpen,
            },
            {
              id: 'assistant',
              label: 'Use the AI Assistant',
              hint: 'Ask about your scoped queue',
              completed: Boolean(actions.visitedAssistant),
              to: '/assistant',
            },
          ]

  const completedCount = items.filter((item) => item.completed).length
  const percent = Math.round((completedCount / items.length) * 100)

  return (
    <section
      aria-label="Quick start checklist"
      className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs dark:border-white/[0.08] dark:bg-[#0A0A0D]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
            <Sparkles aria-hidden="true" size={14} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
                Quick Start Checklist
              </h2>
              <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2 py-0.5 text-[10.5px] font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                {completedCount} of {items.length} done
              </span>
              <span className="hidden text-[11px] font-medium text-slate-600 sm:inline dark:text-slate-400">
                · Tailored for {roleLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden w-24 overflow-hidden rounded-full bg-slate-100 sm:block dark:bg-white/[0.08]">
            <div
              className="h-1.5 rounded-full bg-indigo-600 transition-all duration-500 dark:bg-indigo-400"
              style={{ width: `${percent}%` }}
            />
          </div>
          <button
            type="button"
            onClick={() => setChecklistDismissed(userId, true)}
            aria-label="Dismiss quick start checklist"
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
          >
            <X aria-hidden="true" size={13} />
            <span className="hidden sm:inline">Dismiss</span>
          </button>
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              if (item.onAction) item.onAction()
              else if (item.to) navigate(item.to)
            }}
            className={`group flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
              item.completed
                ? 'border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/20'
                : 'border-slate-200/80 bg-slate-50/70 hover:border-indigo-200 hover:bg-indigo-50/40 dark:border-white/[0.08] dark:bg-[#070709] dark:hover:border-white/[0.16] dark:hover:bg-white/[0.03]'
            }`}
          >
            <span className="flex min-w-0 items-start gap-2.5">
              {item.completed ? (
                <CheckCircle2 aria-hidden="true" size={16} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Circle aria-hidden="true" size={16} className="mt-0.5 shrink-0 text-slate-400 group-hover:text-indigo-600 dark:text-slate-500 dark:group-hover:text-indigo-400" />
              )}
              <span className="min-w-0">
                <span
                  className={`block truncate text-xs font-semibold ${
                    item.completed
                      ? 'text-slate-600 line-through dark:text-slate-400'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {item.label}
                </span>
                <span className="block truncate text-[11px] text-slate-600 dark:text-slate-400">{item.hint}</span>
              </span>
            </span>
            <ArrowRight
              aria-hidden="true"
              size={13}
              className="shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-indigo-600 dark:text-slate-400 dark:group-hover:text-indigo-300"
            />
          </button>
        ))}
      </div>
    </section>
  )
}
