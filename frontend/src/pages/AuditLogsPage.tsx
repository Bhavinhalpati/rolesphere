import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Database,
  Download,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Button, EmptyState, inputClass, Loading } from '../components/ui'
import { buildAuditLogsCsv, downloadCsvFile } from '../lib/csvExport'
import {
  fetchSupabaseAuditEvents,
  formatAuditRelativeTime,
  readSecurityAuditEvents,
  subscribeRemoteAuditEvents,
  subscribeSecurityAuditEvents,
  type SecurityAuditEvent,
} from '../lib/securityAudit'

function mergeAuditLogs(primary: SecurityAuditEvent[], secondary: SecurityAuditEvent[]): SecurityAuditEvent[] {
  const byId = new Map<string, SecurityAuditEvent>()
  for (const item of [...primary, ...secondary]) {
    const prev = byId.get(item.id)
    if (!prev) {
      byId.set(item.id, item)
    } else if (!prev.isRealtime && item.isRealtime) {
      byId.set(item.id, { ...prev, isRealtime: true })
    }
  }
  return [...byId.values()].sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export function AuditLogsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [events, setEvents] = useState<SecurityAuditEvent[]>(() => readSecurityAuditEvents())
  const [remoteCount, setRemoteCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const [categoryFilter, setCategoryFilter] = useState<'all' | 'role_change' | 'guardrail_block'>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'Verified' | 'Blocked'>('all')
  const [query, setQuery] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [highlightedLogId, setHighlightedLogId] = useState<string | null>(null)
  const [exportNotice, setExportNotice] = useState('')

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      const [local, remote] = await Promise.all([
        Promise.resolve(readSecurityAuditEvents()),
        fetchSupabaseAuditEvents(),
      ])
      setRemoteCount(remote.length)
      setEvents((prev) => mergeAuditLogs(local, mergeAuditLogs(remote, prev)))
    } finally {
      setLoading(false)
      setRefreshing(false)
      setNowMs(Date.now())
    }
  }

  useEffect(() => {
    let active = true
    void fetchSupabaseAuditEvents()
      .then((remote) => {
        if (!active) return
        setRemoteCount(remote.length)
        setEvents((prev) => mergeAuditLogs(readSecurityAuditEvents(), mergeAuditLogs(remote, prev)))
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
        setNowMs(Date.now())
      })

    const unsubscribeLocal = subscribeSecurityAuditEvents(() => {
      const local = readSecurityAuditEvents()
      setEvents((prev) => mergeAuditLogs(local, prev))
      setNowMs(Date.now())
    })
    const unsubscribeRemote = subscribeRemoteAuditEvents((entry) => {
      setRemoteCount((prev) => prev + 1)
      setEvents((prev) => mergeAuditLogs([entry], prev))
      setNowMs(Date.now())
    })
    const interval = window.setInterval(() => setNowMs(Date.now()), 30_000)

    return () => {
      active = false
      unsubscribeLocal()
      unsubscribeRemote()
      window.clearInterval(interval)
    }
  }, [])

  const requestedLogId = searchParams.get('logId')
  useEffect(() => {
    if (!requestedLogId || loading) return
    const timer = window.setTimeout(() => {
      setCategoryFilter('all')
      setStatusFilter('all')
      setQuery('')
      setDateFrom('')
      setDateTo('')
      setHighlightedLogId(requestedLogId)
      window.requestAnimationFrame(() => {
        document.getElementById(`audit-record-${requestedLogId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
      setSearchParams({}, { replace: true })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [loading, requestedLogId, setSearchParams])

  useEffect(() => {
    if (!highlightedLogId) return
    const timer = window.setTimeout(() => setHighlightedLogId(null), 4500)
    return () => window.clearTimeout(timer)
  }, [highlightedLogId])

  useEffect(() => {
    if (!exportNotice) return
    const timer = window.setTimeout(() => setExportNotice(''), 3500)
    return () => window.clearTimeout(timer)
  }, [exportNotice])

  const filteredEvents = useMemo(() => {
    const trimmedQuery = query.trim().toLowerCase()
    const fromTime = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null
    const toTime = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null

    return events.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false
      if (statusFilter !== 'all' && entry.status !== statusFilter) return false
      if (fromTime !== null || toTime !== null) {
        const entryTime = new Date(entry.created_at).getTime()
        if (Number.isNaN(entryTime)) return false
        if (fromTime !== null && entryTime < fromTime) return false
        if (toTime !== null && entryTime > toTime) return false
      }
      if (!trimmedQuery) return true
      return `${entry.id} ${entry.actor_name} ${entry.actor_role} ${entry.message} ${entry.category} ${entry.status}`
        .toLowerCase()
        .includes(trimmedQuery)
    })
  }, [categoryFilter, dateFrom, dateTo, events, query, statusFilter])

  const roleChangeCount = useMemo(
    () => events.filter((entry) => entry.category === 'role_change').length,
    [events],
  )
  const guardrailBlockCount = useMemo(
    () => events.filter((entry) => entry.category === 'guardrail_block').length,
    [events],
  )
  const hasActiveFilters =
    categoryFilter !== 'all' || statusFilter !== 'all' || Boolean(query.trim() || dateFrom || dateTo)

  const handleExportCsv = () => {
    const csv = buildAuditLogsCsv(filteredEvents)
    const stamp = new Date().toISOString().slice(0, 10)
    const filename = `rolesphere-audit-logs-${stamp}.csv`
    downloadCsvFile(filename, csv)
    setExportNotice(`Exported ${filteredEvents.length} audit ${filteredEvents.length === 1 ? 'record' : 'records'} to ${filename}.`)
  }

  const resetFilters = () => {
    setCategoryFilter('all')
    setStatusFilter('all')
    setQuery('')
    setDateFrom('')
    setDateTo('')
  }

  if (loading) return <Loading label="Loading security audit trail…" />

  return (
    <div className="flex flex-col gap-5 sm:h-[calc(100dvh-7.5rem)] sm:overflow-hidden">
      {/* Page Header */}
      <div className="flex shrink-0 flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 motion-safe:animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              LIVE AUDIT LEDGER
            </span>
          </div>
          <h1 className="mt-2 text-[1.7rem] font-semibold leading-8 tracking-[-.03em] text-slate-900 dark:text-white">
            Security &amp; Audit Logs
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Immutable record of RBAC role transitions, member invitations, account suspensions, and AI Guardrail blocks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="secondary"
            disabled={refreshing}
            onClick={() => void handleRefresh()}
            aria-label="Refresh audit logs"
          >
            <RefreshCw aria-hidden="true" size={14} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </Button>
          <Button
            type="button"
            disabled={filteredEvents.length === 0}
            onClick={handleExportCsv}
            aria-label="Export filtered audit logs as CSV"
          >
            <Download aria-hidden="true" size={14} />
            Export CSV ({filteredEvents.length})
          </Button>
        </div>
      </div>

      {exportNotice && (
        <div
          role="status"
          className="flex shrink-0 items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <CheckCircle2 aria-hidden="true" size={15} className="shrink-0 text-emerald-600 dark:text-emerald-300" />
          <span>{exportNotice}</span>
        </div>
      )}

      {/* Summary KPI Strip */}
      <section aria-label="Audit metrics summary" className="grid shrink-0 grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs dark:border-white/[0.08] dark:bg-[#0A0A0D]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400">Total Events</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{events.length}</p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Merged local &amp; PostgreSQL logs</p>
        </div>
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs dark:border-white/[0.08] dark:bg-[#0A0A0D]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400">RBAC Changes</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-indigo-700 dark:text-indigo-300">{roleChangeCount}</p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Roles, invites &amp; seat status</p>
        </div>
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs dark:border-white/[0.08] dark:bg-[#0A0A0D]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400">AI Blocks</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-rose-700 dark:text-rose-300">{guardrailBlockCount}</p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Out-of-scope AI refusals</p>
        </div>
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs dark:border-white/[0.08] dark:bg-[#0A0A0D]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400">Storage Sync</p>
          <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
            <Database aria-hidden="true" size={15} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
            {remoteCount > 0 ? 'PostgreSQL Active' : 'Local + Ready'}
          </p>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            {remoteCount > 0 ? `${remoteCount} synced DB records` : 'Auto-syncs with audit_logs'}
          </p>
        </div>
      </section>

      {/* Filter Bar */}
      <section aria-label="Filter audit logs" className="shrink-0 space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#0A0A0D]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Audit category"
            className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50 p-1 dark:border-white/[0.08] dark:bg-[#0E0E12]"
          >
            {(
              [
                { id: 'all', label: 'All Events' },
                { id: 'role_change', label: 'Role Changes' },
                { id: 'guardrail_block', label: 'AI Guardrail Blocks' },
              ] as const
            ).map((tab) => {
              const active = categoryFilter === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#0F172A] text-white shadow-xs dark:bg-white dark:text-[#050507]'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#182230]'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by enforcement status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as 'all' | 'Verified' | 'Blocked')}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-500 dark:border-white/[0.08] dark:bg-[#0E0E12] dark:text-slate-200"
            >
              <option value="all">All statuses</option>
              <option value="Verified">Verified</option>
              <option value="Blocked">Blocked</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-white/[0.1] dark:bg-[#0E0E12] dark:text-slate-300"
              >
                <X aria-hidden="true" size={13} />
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_170px_170px]">
          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Search audit events by actor, role, or description"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search actor, role, event message, or ID…"
              className={`${inputClass} py-2 pl-9 text-xs`}
            />
          </div>

          <div>
            <label className="sr-only" htmlFor="audit-date-from">From date</label>
            <input
              id="audit-date-from"
              type="date"
              aria-label="From date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
              className={`${inputClass} py-2 text-xs`}
            />
          </div>

          <div>
            <label className="sr-only" htmlFor="audit-date-to">To date</label>
            <input
              id="audit-date-to"
              type="date"
              aria-label="To date"
              value={dateTo}
              onChange={(event) => setDateTo(event.target.value)}
              className={`${inputClass} py-2 text-xs`}
            />
          </div>
        </div>
      </section>

      {/* Audit Records List (Internal Scroll Section) */}
      <section
        aria-label="Security audit entries"
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/[0.08] dark:bg-[#0A0A0D]"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-slate-50/75 px-4 py-2.5 text-xs font-semibold text-slate-600 sm:px-5 dark:border-white/[0.06] dark:bg-[#0E0E12] dark:text-slate-300">
          <span>
            Showing <strong className="text-slate-900 dark:text-white">{filteredEvents.length}</strong> of {events.length} events
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Scroll ledger</span>
        </div>

        <div className="min-h-0 max-h-[60dvh] flex-1 overflow-y-auto overscroll-contain sm:max-h-none">
          {filteredEvents.length > 0 ? (
            <ul className="divide-y divide-slate-100 dark:divide-white/[0.06]">
            {filteredEvents.map((entry) => {
              const isGuardrail = entry.category === 'guardrail_block'
              const isBlocked = entry.status === 'Blocked'
              return (
                <li
                  key={entry.id}
                  id={`audit-record-${entry.id}`}
                  className={`flex flex-col justify-between gap-3 px-4 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:px-5 dark:hover:bg-white/[0.03] ${
                    highlightedLogId === entry.id
                      ? 'bg-indigo-50/70 ring-2 ring-inset ring-indigo-500/35 dark:bg-indigo-950/35'
                      : ''
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border ${
                        isGuardrail
                          ? 'border-rose-200/80 bg-rose-50 text-rose-600 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300'
                      }`}
                    >
                      {isGuardrail ? <ShieldAlert aria-hidden="true" size={16} /> : <UserCheck aria-hidden="true" size={16} />}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold text-slate-900 dark:text-white">
                        {entry.message}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                        <span className="font-medium text-slate-700 dark:text-slate-300">{entry.actor_name}</span>
                        <span aria-hidden="true">·</span>
                        <span>{entry.actor_role}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400" title={entry.created_at}>
                          {formatAuditRelativeTime(entry.created_at, nowMs)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 pl-12 sm:pl-0">
                    <span className="rounded-lg border border-slate-200/80 bg-slate-50 px-2 py-0.5 font-mono text-[10.5px] font-medium text-slate-600 dark:border-white/[0.08] dark:bg-[#0E0E12] dark:text-slate-300">
                      {isGuardrail ? 'AI Guardrail' : 'RBAC'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        isBlocked
                          ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-200'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-200'
                      }`}
                    >
                      {isBlocked ? (
                        <ShieldAlert aria-hidden="true" size={11} />
                      ) : (
                        <ShieldCheck aria-hidden="true" size={11} />
                      )}
                      {entry.status}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="p-8">
            <EmptyState
              title="No matching audit events"
              description={
                hasActiveFilters
                  ? 'Try clearing your search query or adjusting the category, status, or date filters.'
                  : 'Role updates, member invitations, account suspensions, and AI guardrail blocks will appear here automatically.'
              }
            />
          </div>
        )}
        </div>
      </section>
    </div>
  )
}
