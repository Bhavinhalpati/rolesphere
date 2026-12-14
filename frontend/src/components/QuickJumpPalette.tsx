import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  LayoutDashboard,
  MessageCircle,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  type LucideIcon,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getRoleName, hasPermission, normalizeRole } from '../lib/permissions'
import { fetchSupabaseAuditEvents, readSecurityAuditEvents, type SecurityAuditEvent } from '../lib/securityAudit'
import { supabase } from '../lib/supabase'
import { listChatCandidates, type ChatCandidate } from '../services/chatService'
import type { Profile, ProjectStatus, TaskStatus } from '../types'

export interface QuickJumpPageItem {
  to: string
  label: string
  category: string
  icon: LucideIcon
}

interface QuickJumpProject {
  id: string
  project_name: string
  description: string | null
  status: ProjectStatus
  deadline: string | null
}

interface QuickJumpTask {
  id: string
  title: string
  status: TaskStatus
  priority: string
  due_date: string | null
  project_id: string
  project?: { id: string; project_name: string }[] | { id: string; project_name: string } | null
  assignee?: { id: string; full_name: string }[] | { id: string; full_name: string } | null
  assigned_role?: { id: string; name: string }[] | { id: string; name: string } | null
}

interface QuickJumpCalendarEvent {
  id: string
  title: string
  date: string
  subtitle: string
  kind: 'task' | 'project'
}

interface QuickJumpEntry {
  id: string
  group: 'Pages' | 'Members' | 'Projects' | 'Tasks' | 'Calendar' | 'Activity / Audit Logs' | 'AI Assistant'
  to: string
}

function unwrapRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null
  return Array.isArray(value) ? (value[0] ?? null) : value
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

function formatRoleLabel(rawRole: string) {
  const normalized = rawRole.trim().toLowerCase()
  if (normalized === 'admin' || normalized === 'administrator') return 'Administrator'
  if (normalized === 'manager' || normalized === 'project_manager' || normalized === 'project manager') return 'Manager'
  if (normalized === 'developer' || normalized === 'teammate') return 'Developer'
  return rawRole
}

function formatShortDate(value: string) {
  const parsed = new Date(value.includes('T') ? value : `${value}T00:00:00`)
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const PROJECT_STATUS_META: Record<ProjectStatus, { label: string; className: string }> = {
  planning: {
    label: 'Planning',
    className: 'border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-200',
  },
  active: {
    label: 'In Progress',
    className: 'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-200',
  },
  completed: {
    label: 'Completed',
    className: 'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-200',
  },
  on_hold: {
    label: 'On Hold',
    className: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-white/[0.08] dark:bg-[#0E0E12] dark:text-slate-300',
  },
}

const MAX_ITEMS_PER_GROUP = 5

export function QuickJumpPalette({
  open,
  onClose,
  profile,
  pageItems,
}: {
  open: boolean
  onClose: () => void
  profile: Profile | null
  pageItems: QuickJumpPageItem[]
}) {
  if (!open) return null
  return <QuickJumpPaletteModal onClose={onClose} profile={profile} pageItems={pageItems} />
}

function QuickJumpPaletteModal({
  onClose,
  profile,
  pageItems,
}: {
  onClose: () => void
  profile: Profile | null
  pageItems: QuickJumpPageItem[]
}) {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const normalizedRole = normalizeRole(profile?.role)
  const isAdmin = normalizedRole === 'admin'
  const canViewProjects = hasPermission(profile, 'projects.view')
  const canViewTasks = hasPermission(profile, 'tasks.view')
  const canViewTeamEmails = isAdmin || hasPermission(profile, 'team.view')

  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [loadingIndex, setLoadingIndex] = useState(true)
  const [members, setMembers] = useState<(ChatCandidate & { email?: string })[]>([])
  const [projects, setProjects] = useState<QuickJumpProject[]>([])
  const [tasks, setTasks] = useState<QuickJumpTask[]>([])
  const [auditLogs, setAuditLogs] = useState<SecurityAuditEvent[]>(() => (isAdmin ? readSecurityAuditEvents().slice(0, 25) : []))

  const allPages = useMemo<QuickJumpPageItem[]>(() => {
    const items = [...pageItems]
    if (isAdmin && !items.some((item) => item.to === '/audit-logs')) {
      items.push({
        to: '/audit-logs',
        label: 'Audit Logs',
        category: 'Administration',
        icon: ShieldAlert,
      })
    }
    return items
  }, [isAdmin, pageItems])

  useEffect(() => {
    window.requestAnimationFrame(() => inputRef.current?.focus())

    let active = true

    const loadIndex = async () => {
      const [candidateResult, emailResult, projectResult, taskResult, remoteAuditResult] = await Promise.all([
        listChatCandidates().catch(() => [] as ChatCandidate[]),
        canViewTeamEmails
          ? supabase.from('profiles').select('id, email').limit(100)
          : Promise.resolve({ data: [], error: null }),
        canViewProjects
          ? supabase
              .from('projects')
              .select('id, project_name, description, status, deadline')
              .order('created_at', { ascending: false })
              .limit(50)
          : Promise.resolve({ data: [], error: null }),
        canViewTasks
          ? supabase
              .from('tasks')
              .select(
                'id, title, status, priority, due_date, project_id, project:projects(id, project_name), assignee:profiles!tasks_assigned_to_fkey(id, full_name), assigned_role:custom_roles!tasks_assigned_role_id_fkey(id, name)',
              )
              .order('updated_at', { ascending: false })
              .limit(80)
          : Promise.resolve({ data: [], error: null }),
        isAdmin ? fetchSupabaseAuditEvents().catch(() => [] as SecurityAuditEvent[]) : Promise.resolve([] as SecurityAuditEvent[]),
      ])

      if (!active) return

      const emailMap = new Map<string, string>()
      if (!emailResult.error && emailResult.data) {
        for (const row of emailResult.data as { id: string; email: string }[]) {
          emailMap.set(row.id, row.email)
        }
      }

      setMembers(
        candidateResult
          .filter((member) => member.user_id !== profile?.id)
          .map((member) => ({ ...member, email: emailMap.get(member.user_id) })),
      )
      setProjects(!projectResult.error && projectResult.data ? (projectResult.data as QuickJumpProject[]) : [])
      setTasks(!taskResult.error && taskResult.data ? (taskResult.data as QuickJumpTask[]) : [])
      if (isAdmin && remoteAuditResult.length > 0) {
        setAuditLogs((prev) => {
          const byId = new Map<string, SecurityAuditEvent>()
          for (const entry of [...prev, ...remoteAuditResult]) {
            if (!byId.has(entry.id)) byId.set(entry.id, entry)
          }
          return [...byId.values()].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 25)
        })
      }
      setLoadingIndex(false)
    }

    void loadIndex()
    return () => {
      active = false
    }
  }, [canViewProjects, canViewTasks, canViewTeamEmails, isAdmin, profile?.id])

  const trimmedQuery = query.trim()
  const lowerQuery = trimmedQuery.toLowerCase()

  const matchedPages = useMemo(() => {
    if (!lowerQuery) return allPages.slice(0, MAX_ITEMS_PER_GROUP)
    return allPages
      .filter((item) => item.label.toLowerCase().includes(lowerQuery) || item.category.toLowerCase().includes(lowerQuery))
      .slice(0, MAX_ITEMS_PER_GROUP)
  }, [allPages, lowerQuery])

  const matchedMembers = useMemo(() => {
    const filtered = !lowerQuery
      ? members
      : members.filter((member) =>
          `${member.full_name} ${formatRoleLabel(member.role)} ${member.email ?? ''}`.toLowerCase().includes(lowerQuery),
        )
    return filtered.slice(0, MAX_ITEMS_PER_GROUP)
  }, [lowerQuery, members])

  const matchedProjects = useMemo(() => {
    const filtered = !lowerQuery
      ? projects
      : projects.filter((project) =>
          `${project.project_name} ${project.description ?? ''} ${project.status}`.toLowerCase().includes(lowerQuery),
        )
    return filtered.slice(0, MAX_ITEMS_PER_GROUP)
  }, [lowerQuery, projects])

  const matchedTasks = useMemo(() => {
    const filtered = !lowerQuery
      ? tasks
      : tasks.filter((task) => {
          const projectName = unwrapRelation(task.project)?.project_name ?? ''
          const assigneeName = unwrapRelation(task.assignee)?.full_name ?? ''
          const roleName = unwrapRelation(task.assigned_role)?.name ?? ''
          return `${task.title} ${task.priority} ${task.status} ${projectName} ${assigneeName} ${roleName}`
            .toLowerCase()
            .includes(lowerQuery)
        })
    return filtered.slice(0, MAX_ITEMS_PER_GROUP)
  }, [lowerQuery, tasks])

  const calendarEvents = useMemo<QuickJumpCalendarEvent[]>(() => {
    if (!canViewProjects) return []
    const taskEvents: QuickJumpCalendarEvent[] = tasks
      .filter((task) => Boolean(task.due_date))
      .map((task) => ({
        id: `task-${task.id}`,
        title: task.title,
        date: task.due_date as string,
        subtitle: unwrapRelation(task.project)?.project_name ?? 'Task due date',
        kind: 'task',
      }))
    const projectEvents: QuickJumpCalendarEvent[] = projects
      .filter((project) => Boolean(project.deadline))
      .map((project) => ({
        id: `project-${project.id}`,
        title: project.project_name,
        date: project.deadline as string,
        subtitle: 'Project deadline',
        kind: 'project',
      }))
    return [...taskEvents, ...projectEvents].sort((a, b) => a.date.localeCompare(b.date))
  }, [canViewProjects, projects, tasks])

  const matchedCalendar = useMemo(() => {
    if (!lowerQuery) return calendarEvents.slice(0, 3)
    return calendarEvents
      .filter((event) => `${event.title} ${event.subtitle} ${event.date}`.toLowerCase().includes(lowerQuery))
      .slice(0, MAX_ITEMS_PER_GROUP)
  }, [calendarEvents, lowerQuery])

  const matchedAuditLogs = useMemo(() => {
    if (!isAdmin) return []
    const filtered = !lowerQuery
      ? auditLogs.slice(0, 3)
      : auditLogs.filter((entry) =>
          `${entry.actor_name} ${entry.actor_role} ${entry.message} ${entry.status}`.toLowerCase().includes(lowerQuery),
        )
    return filtered.slice(0, MAX_ITEMS_PER_GROUP)
  }, [auditLogs, isAdmin, lowerQuery])

  const flatEntries = useMemo<QuickJumpEntry[]>(() => {
    const entries: QuickJumpEntry[] = []
    for (const page of matchedPages) {
      entries.push({ id: `page-${page.to}`, group: 'Pages', to: page.to })
    }
    for (const member of matchedMembers) {
      entries.push({ id: `member-${member.user_id}`, group: 'Members', to: `/chat?dm=${encodeURIComponent(member.user_id)}` })
    }
    for (const project of matchedProjects) {
      entries.push({ id: `project-${project.id}`, group: 'Projects', to: `/projects?projectId=${encodeURIComponent(project.id)}` })
    }
    for (const task of matchedTasks) {
      entries.push({ id: `task-${task.id}`, group: 'Tasks', to: `/tasks?taskId=${encodeURIComponent(task.id)}` })
    }
    for (const event of matchedCalendar) {
      entries.push({
        id: `calendar-${event.id}`,
        group: 'Calendar',
        to: `/calendar?date=${encodeURIComponent(event.date)}&eventId=${encodeURIComponent(event.id)}`,
      })
    }
    for (const log of matchedAuditLogs) {
      entries.push({ id: `audit-${log.id}`, group: 'Activity / Audit Logs', to: `/audit-logs?logId=${encodeURIComponent(log.id)}` })
    }
    if (trimmedQuery) {
      entries.push({
        id: 'ai-ask',
        group: 'AI Assistant',
        to: `/assistant?prompt=${encodeURIComponent(trimmedQuery)}`,
      })
    }
    return entries
  }, [matchedAuditLogs, matchedCalendar, matchedMembers, matchedPages, matchedProjects, matchedTasks, trimmedQuery])

  useEffect(() => {
    if (!listRef.current) return
    const activeEl = listRef.current.querySelector<HTMLElement>('[data-active="true"]')
    activeEl?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const selectEntry = (to: string) => {
    onClose()
    navigate(to)
  }

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }
    if (!flatEntries.length) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((prev) => (prev + 1) % flatEntries.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((prev) => (prev - 1 + flatEntries.length) % flatEntries.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const target = flatEntries[activeIndex] ?? flatEntries[0]
      if (target) selectEntry(target.to)
    }
  }

  const indexById = new Map(flatEntries.map((entry, idx) => [entry.id, idx]))
  const hasRecordMatches =
    matchedPages.length > 0 ||
    matchedMembers.length > 0 ||
    matchedProjects.length > 0 ||
    matchedTasks.length > 0 ||
    matchedCalendar.length > 0 ||
    matchedAuditLogs.length > 0

  const rowClass = (isActive: boolean) =>
    `flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition focus-visible:outline-none ${
      isActive
        ? 'bg-indigo-50/90 text-slate-900 ring-1 ring-inset ring-indigo-200/80 dark:bg-white/[0.08] dark:text-white dark:ring-white/[0.14]'
        : 'text-slate-900 hover:bg-[#F1F5F9] dark:text-white dark:hover:bg-white/[0.05]'
    }`

  const renderSectionHeading = (title: string) => (
    <p className="px-3 pb-1 pt-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400">
      {title}
    </p>
  )

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick workspace navigation"
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/55 px-3 pt-10 backdrop-blur-sm sm:px-4 sm:pt-20"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="mx-auto flex max-h-[80dvh] w-[92vw] max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-[0_24px_80px_-15px_rgba(15,23,42,0.22)] dark:border-white/[0.1] dark:bg-[#0A0A0D] dark:text-white dark:shadow-[0_24px_80px_-15px_rgba(0,0,0,0.9)]">
        {/* Search Header */}
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-white/[0.08]">
          <Search aria-hidden="true" size={16} className="shrink-0 text-slate-600 dark:text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            onKeyDown={handleInputKeyDown}
            aria-label="Global workspace search"
            placeholder="Jump to projects, tasks, members, or AI assistant..."
            className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500 dark:text-white dark:placeholder:text-slate-400"
          />
          {loadingIndex && (
            <span className="shrink-0 font-mono text-[10px] font-medium text-slate-500 dark:text-slate-400">Syncing…</span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick search"
            className="rounded-lg border border-slate-200 bg-[#F1F5F9] px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 hover:text-slate-900 dark:border-white/[0.1] dark:bg-[#050507] dark:text-slate-400 dark:hover:text-white"
          >
            ESC
          </button>
        </div>

        {/* Categorized Results */}
        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto p-2">
          {matchedPages.length > 0 && (
            <div>
              {renderSectionHeading('Pages')}
              <div className="space-y-0.5">
                {matchedPages.map((item) => {
                  const Icon = item.icon ?? LayoutDashboard
                  const entryId = `page-${item.to}`
                  const idx = indexById.get(entryId) ?? -1
                  const isActive = idx === activeIndex
                  return (
                    <button
                      key={entryId}
                      type="button"
                      data-active={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectEntry(item.to)}
                      className={rowClass(isActive)}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-200/80 bg-slate-50 text-indigo-600 dark:border-white/[0.08] dark:bg-[#050507] dark:text-indigo-300">
                          <Icon aria-hidden="true" size={14} />
                        </span>
                        <span className="truncate font-medium">{item.label}</span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        {item.category}
                        <ArrowRight aria-hidden="true" size={12} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {matchedMembers.length > 0 && (
            <div className="mt-1">
              {renderSectionHeading('Members (Direct Chat)')}
              <div className="space-y-0.5">
                {matchedMembers.map((member) => {
                  const entryId = `member-${member.user_id}`
                  const idx = indexById.get(entryId) ?? -1
                  const isActive = idx === activeIndex
                  const roleLabel = formatRoleLabel(member.role)
                  return (
                    <button
                      key={entryId}
                      type="button"
                      data-active={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectEntry(`/chat?dm=${encodeURIComponent(member.user_id)}`)}
                      className={rowClass(isActive)}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-indigo-200/80 bg-indigo-50 text-[11px] font-bold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                          {getInitials(member.full_name)}
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <span className="truncate font-medium">{member.full_name}</span>
                            <span className="rounded-full border border-slate-200/90 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-white/[0.08] dark:bg-[#0E0E12] dark:text-slate-300">
                              {roleLabel}
                            </span>
                          </span>
                          {member.email && (
                            <span className="block truncate text-[11px] text-slate-600 dark:text-slate-400">{member.email}</span>
                          )}
                        </span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                        <MessageCircle aria-hidden="true" size={12} />
                        Message <ArrowRight aria-hidden="true" size={12} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {matchedProjects.length > 0 && (
            <div className="mt-1">
              {renderSectionHeading('Projects')}
              <div className="space-y-0.5">
                {matchedProjects.map((project) => {
                  const entryId = `project-${project.id}`
                  const idx = indexById.get(entryId) ?? -1
                  const isActive = idx === activeIndex
                  const badge = PROJECT_STATUS_META[project.status] ?? PROJECT_STATUS_META.planning
                  return (
                    <button
                      key={entryId}
                      type="button"
                      data-active={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectEntry(`/projects?projectId=${encodeURIComponent(project.id)}`)}
                      className={rowClass(isActive)}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                          <BriefcaseBusiness aria-hidden="true" size={14} />
                        </span>
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="truncate font-medium">{project.project_name}</span>
                          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}>
                            {badge.label}
                          </span>
                        </span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        Open Project <ArrowRight aria-hidden="true" size={12} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {matchedTasks.length > 0 && (
            <div className="mt-1">
              {renderSectionHeading('Tasks')}
              <div className="space-y-0.5">
                {matchedTasks.map((task) => {
                  const entryId = `task-${task.id}`
                  const idx = indexById.get(entryId) ?? -1
                  const isActive = idx === activeIndex
                  const projectName = unwrapRelation(task.project)?.project_name
                  const isDone = task.status === 'completed'
                  return (
                    <button
                      key={entryId}
                      type="button"
                      data-active={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectEntry(`/tasks?taskId=${encodeURIComponent(task.id)}`)}
                      className={rowClass(isActive)}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span
                          className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${
                            isDone
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'border-slate-200/80 bg-slate-50 text-indigo-600 dark:border-white/[0.08] dark:bg-[#050507] dark:text-indigo-300'
                          }`}
                        >
                          {isDone ? <CheckCircle2 aria-hidden="true" size={14} /> : <Clock3 aria-hidden="true" size={14} />}
                        </span>
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="truncate font-medium">{task.title}</span>
                          {projectName && (
                            <span className="hidden shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 sm:inline-block dark:border-white/[0.08] dark:bg-[#0E0E12] dark:text-slate-300">
                              {projectName}
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        View Task <ArrowRight aria-hidden="true" size={12} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {matchedCalendar.length > 0 && (
            <div className="mt-1">
              {renderSectionHeading('Calendar')}
              <div className="space-y-0.5">
                {matchedCalendar.map((event) => {
                  const entryId = `calendar-${event.id}`
                  const idx = indexById.get(entryId) ?? -1
                  const isActive = idx === activeIndex
                  return (
                    <button
                      key={entryId}
                      type="button"
                      data-active={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectEntry(`/calendar?date=${encodeURIComponent(event.date)}&eventId=${encodeURIComponent(event.id)}`)}
                      className={rowClass(isActive)}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/60 dark:text-sky-300">
                          <CalendarDays aria-hidden="true" size={14} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{event.title}</span>
                          <span className="block truncate text-[11px] text-slate-600 dark:text-slate-400">
                            {formatShortDate(event.date)} · {event.subtitle}
                          </span>
                        </span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        Go to Date <ArrowRight aria-hidden="true" size={12} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {matchedAuditLogs.length > 0 && (
            <div className="mt-1">
              {renderSectionHeading('Activity / Audit Logs')}
              <div className="space-y-0.5">
                {matchedAuditLogs.map((log) => {
                  const entryId = `audit-${log.id}`
                  const idx = indexById.get(entryId) ?? -1
                  const isActive = idx === activeIndex
                  const isBlocked = log.category === 'guardrail_block'
                  return (
                    <button
                      key={entryId}
                      type="button"
                      data-active={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectEntry(`/audit-logs?logId=${encodeURIComponent(log.id)}`)}
                      className={rowClass(isActive)}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span
                          className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${
                            isBlocked
                              ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300'
                          }`}
                        >
                          {isBlocked ? <ShieldAlert aria-hidden="true" size={14} /> : <UserCheck aria-hidden="true" size={14} />}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{log.message}</span>
                          <span className="block truncate text-[11px] text-slate-600 dark:text-slate-400">
                            {log.actor_name} · {log.actor_role} · {log.status}
                          </span>
                        </span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        Inspect <ArrowRight aria-hidden="true" size={12} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {!hasRecordMatches && (
            <p className="px-4 py-6 text-center text-xs text-slate-600 dark:text-slate-400">
              No matching pages, members, projects, tasks, or calendar events found.
            </p>
          )}

          {trimmedQuery && (
            <div className="mt-1 border-t border-slate-100 pt-1 dark:border-white/[0.06]">
              {renderSectionHeading('AI Assistant')}
              <button
                type="button"
                data-active={indexById.get('ai-ask') === activeIndex}
                onMouseEnter={() => setActiveIndex(indexById.get('ai-ask') ?? 0)}
                onClick={() => selectEntry(`/assistant?prompt=${encodeURIComponent(trimmedQuery)}`)}
                className={rowClass(indexById.get('ai-ask') === activeIndex)}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <BrainCircuit aria-hidden="true" size={14} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-slate-900 dark:text-white">
                      Ask AI Assistant: &ldquo;{trimmedQuery}&rdquo;
                    </span>
                    <span className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400">
                      <ShieldCheck aria-hidden="true" size={11} className="text-emerald-600 dark:text-emerald-400" />
                      Scoped to {getRoleName(profile) || 'your role'} with AI Guardrail enforced
                    </span>
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <Sparkles aria-hidden="true" size={12} />
                  Ask AI <ArrowRight aria-hidden="true" size={12} />
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50/80 px-4 py-2 text-[11px] text-slate-600 dark:border-white/[0.08] dark:bg-[#070709] dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-white/[0.1] dark:bg-[#0A0A0D]">
                ↑↓
              </kbd>{' '}
              Navigate
            </span>
            <span>
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-white/[0.1] dark:bg-[#0A0A0D]">
                ↵
              </kbd>{' '}
              Open
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Activity aria-hidden="true" size={11} className="text-indigo-600 dark:text-indigo-400" />
            RBAC-scoped search
          </span>
        </div>
      </div>
    </div>
  )
}
