import { useMemo, useState } from 'react'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Database,
  KeyRound,
  LayoutDashboard,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { PublicDocumentLayout, PublicFooter, PublicHeader, type TocEntry } from '../components/PublicDocumentLayout'

export function StatusPage() {
  const services = [
    {
      name: 'Web App & Edge Delivery',
      region: 'Global Edge CDN',
      uptime: '99.99%',
      latency: '24ms',
      bars: 45,
    },
    {
      name: 'Auth & Session Engine',
      region: 'Primary Auth Cluster',
      uptime: '99.98%',
      latency: '38ms',
      bars: 45,
    },
    {
      name: 'Realtime Team Chat',
      region: 'WebSocket Mesh',
      uptime: '99.97%',
      latency: '31ms',
      bars: 45,
    },
    {
      name: 'AI Guardrail Service',
      region: 'RBAC Inference Gateway',
      uptime: '99.95%',
      latency: '46ms',
      bars: 45,
    },
    {
      name: 'PostgreSQL RLS Database',
      region: 'Managed Multi-AZ',
      uptime: '99.99%',
      latency: '18ms',
      bars: 45,
    },
  ]

  return (
    <PublicDocumentLayout
      badge="Live Reliability"
      title="System Status & Uptime"
      subtitle="Real-time operational health across RoleSphere web delivery, authentication, real-time messaging, RBAC AI guardrails, and Row-Level Security storage."
      lastUpdated="Live Telemetry · December 2026"
      version="99.98% 90-day SLA"
      headerExtra={
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 shadow-2xs">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 motion-safe:animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          All workspace services operational
        </div>
      }
    >
      {/* Top KPI Strip */}
      <section aria-label="Service reliability summary" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-600">90-Day Uptime</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#0F172A]">99.98%</p>
          <p className="mt-1 text-xs text-slate-600">Zero unplanned workspace outages</p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-600">Global API p95</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#0F172A]">31ms</p>
          <p className="mt-1 text-xs text-slate-600">Median RLS policy verification time</p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-600">Active Incidents</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700">0</p>
          <p className="mt-1 text-xs text-slate-600">All clusters healthy</p>
        </div>
      </section>

      {/* 5 Service Health Cards + 90-Day Bars */}
      <section aria-label="Core workspace services" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">Core Infrastructure Components</h2>
          <span className="text-xs font-medium text-slate-600">90-day daily availability window</span>
        </div>

        <div className="space-y-4">
          {services.map((service) => (
            <article key={service.name} className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">{service.name}</h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {service.region} · Latency {service.latency}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-semibold tabular-nums text-slate-700">{service.uptime}</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                    <CheckCircle2 aria-hidden="true" size={12} />
                    Operational
                  </span>
                </div>
              </div>

              {/* Responsive 45-bar 90-day visual uptime strip (2 days per bar) */}
              <div
                role="img"
                aria-label={`${service.name}: 90-day operational streak with ${service.uptime} availability`}
                className="mt-4 flex h-6 items-end gap-[2px] sm:gap-1"
              >
                {Array.from({ length: service.bars }, (_, idx) => (
                  <span
                    key={idx}
                    className={`h-full flex-1 rounded-[2px] transition-opacity hover:opacity-80 ${
                      idx === 29 && service.name === 'AI Guardrail Service'
                        ? 'bg-emerald-400'
                        : 'bg-emerald-500'
                    }`}
                  />
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-slate-600">
                <span>90 days ago</span>
                <span>Today</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Incident History */}
      <section aria-label="Recent incident history" className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
        <div className="flex items-center gap-2">
          <Activity aria-hidden="true" size={16} className="text-emerald-600" />
          <h2 className="text-lg font-bold text-[#0F172A]">Past Incidents</h2>
        </div>
        <div className="mt-4 rounded-xl border border-slate-200/80 bg-[#FAFAFC] p-5 text-center sm:text-left">
          <p className="text-sm font-semibold text-[#0F172A]">No incidents reported in the past 90 days.</p>
          <p className="mt-1 text-xs leading-5 text-slate-600">
            All production deployments, RBAC policy migrations, and AI gateway updates completed with zero downtime.
          </p>
        </div>
      </section>
    </PublicDocumentLayout>
  )
}

type ChangelogCategory = 'All' | 'Security' | 'AI' | 'UI'

interface ChangelogRelease {
  version: string
  date: string
  category: Exclude<ChangelogCategory, 'All'>
  title: string
  summary: string
  highlights: readonly string[]
}

const CHANGELOG_RELEASES: readonly ChangelogRelease[] = [
  {
    version: 'v2.4',
    date: 'December 2026',
    category: 'UI',
    title: 'Role-Aware Interactive Tour, Unified Quick Jump ⌘K & Mobile-First Shell',
    summary: 'Delivered a streamlined first-login onboarding experience, unified cross-module global search with deep linking, and a fully responsive mobile dashboard layout.',
    highlights: [
      'Launched 5-step role-tailored Spotlight Tour and dismissible Getting Started checklist on Overview.',
      'Connected Ctrl/Cmd + K Quick Jump to Projects, Tasks, Team Chat DMs, Calendar dates, Audit Logs, and AI Prompts.',
      'Upgraded sidebar drawer, collapsible AI History overlay, 2-column mobile KPI strip, and responsive modal bounds.',
    ],
  },
  {
    version: 'v2.3',
    date: 'November 2026',
    category: 'AI',
    title: 'Real-Time Team Chat & RBAC AI Guardrail Inspector',
    summary: 'Introduced live project channels, direct messaging, and verifiable read-only AI prompt scoping enforced per workspace role.',
    highlights: [
      'Added interactive "Guardrail Active" scope inspector explaining permitted vs. restricted entities for Admin, PM, and Developer roles.',
      'Rolled out Supabase Realtime WebSocket channels for instant team threads, replies, and member lookup.',
      'Enforced zero-leakage context filtering prior to prompt generation.',
    ],
  },
  {
    version: 'v2.2',
    date: 'October 2026',
    category: 'Security',
    title: 'Sprint Workload Balancing, Custom Roles Matrix & Audit Telemetry',
    summary: 'Expanded workspace governance with custom granular permissions, live capacity diagnostics, and traceable role security logs.',
    highlights: [
      'Added dynamic custom permission toggles across 10+ capability keys in the Roles & Permissions matrix.',
      'Launched Workload page with per-member active task counts and over-allocation alerts.',
      'Recorded immutable RBAC assignment and policy updates inside the Security Audit Trail.',
    ],
  },
  {
    version: 'v2.1',
    date: 'September 2026',
    category: 'UI',
    title: 'Light Editorial Landing Experience & Interactive Dotted Globe',
    summary: 'Redesigned public presence around a high-contrast light editorial theme, interactive role preview switcher, and technical SEO architecture.',
    highlights: [
      'Achieved 99–100 Google Lighthouse Performance, Accessibility, Best Practices, and SEO scores.',
      'Added interactive Admin / Manager / Developer live preview tabs directly on the home page.',
    ],
  },
]

export function ChangelogPage() {
  const [selectedFilter, setSelectedFilter] = useState<ChangelogCategory>('All')
  const categories: readonly ChangelogCategory[] = ['All', 'Security', 'AI', 'UI']

  const visibleReleases = useMemo(
    () =>
      selectedFilter === 'All'
        ? CHANGELOG_RELEASES
        : CHANGELOG_RELEASES.filter((release) => release.category === selectedFilter),
    [selectedFilter],
  )

  const badgeTone = (category: ChangelogRelease['category']) => {
    switch (category) {
      case 'Security':
        return 'border-emerald-200 bg-emerald-50 text-emerald-800'
      case 'AI':
        return 'border-indigo-200 bg-indigo-50 text-indigo-800'
      case 'UI':
        return 'border-slate-200 bg-slate-100 text-slate-800'
    }
  }

  return (
    <PublicDocumentLayout
      badge="Product Updates"
      title="Changelog & Release Notes"
      subtitle="Track every capability, security control, AI guardrail improvement, and UI milestone shipped to RoleSphere."
      lastUpdated="December 2026"
      version="Latest v2.4"
      headerExtra={
        <div role="group" aria-label="Filter releases by category" className="flex flex-wrap gap-1.5 rounded-full border border-slate-200 bg-white p-1 shadow-2xs">
          {categories.map((category) => {
            const active = selectedFilter === category
            return (
              <button
                key={category}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedFilter(category)}
                className={`min-h-[34px] rounded-full px-3.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#0F172A] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]'
                }`}
              >
                {category}
              </button>
            )
          })}
        </div>
      }
    >
      <div className="relative space-y-6 border-l border-slate-200 pl-5 sm:pl-7">
        {visibleReleases.map((release) => (
          <article key={release.version} className="relative rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
            <span
              aria-hidden="true"
              className="absolute -left-[27px] top-7 h-3 w-3 rounded-full border-2 border-white bg-indigo-600 shadow-xs sm:-left-[35px]"
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full bg-[#0F172A] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                {release.version}
              </span>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeTone(release.category)}`}>
                {release.category}
              </span>
              <span className="text-xs font-medium text-slate-600">{release.date}</span>
            </div>

            <h2 className="mt-3 text-lg font-bold tracking-tight text-[#0F172A] sm:text-xl">{release.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{release.summary}</p>

            <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-700 sm:text-sm">
              {release.highlights.map((point) => (
                <li key={point} className="flex items-start gap-2">
                  <CheckCircle2 aria-hidden="true" size={15} className="mt-0.5 shrink-0 text-indigo-600" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </PublicDocumentLayout>
  )
}

const DOCS_TOC: readonly TocEntry[] = [
  { id: 'quick-start', label: 'Quick Start Workflow' },
  { id: 'permission-matrix', label: 'Role Permission Matrix' },
  { id: 'keyboard-shortcuts', label: 'Quick Jump & Shortcuts' },
  { id: 'ai-guardrails', label: 'AI Guardrail Enforcement' },
]

export function DocsPage() {
  const permissionMatrix = [
    { permission: 'projects.view', desc: 'View assigned or organization projects and timelines', admin: 'Yes', pm: 'Yes', dev: 'Assigned' },
    { permission: 'projects.manage', desc: 'Create projects, set milestones, assign leads', admin: 'Yes', pm: 'Assigned', dev: 'No' },
    { permission: 'tasks.view', desc: 'Inspect task boards, priorities, and dependencies', admin: 'Yes', pm: 'Yes', dev: 'Yes' },
    { permission: 'tasks.manage', desc: 'Create tasks, assign developers, modify budgets', admin: 'Yes', pm: 'Yes', dev: 'Claim / Own' },
    { permission: 'team.view', desc: 'Access team workload & allocation breakdown', admin: 'Yes', pm: 'Yes', dev: 'No' },
    { permission: 'users.manage', desc: 'Activate/deactivate members and review directory', admin: 'Yes', pm: 'No', dev: 'No' },
    { permission: 'roles.manage', desc: 'Configure custom roles & audit logs', admin: 'Yes', pm: 'No', dev: 'No' },
  ]

  const shortcuts = [
    { keys: 'Ctrl / ⌘ + K', action: 'Open Quick Jump global search across projects, tasks, teammates, dates & AI prompts' },
    { keys: '↑ / ↓', action: 'Navigate grouped search results inside Quick Jump' },
    { keys: 'Enter', action: 'Open highlighted deep-link target directly in its module' },
    { keys: 'Esc', action: 'Dismiss Quick Jump, modals, mobile sidebar drawer, or spotlight tour' },
  ]

  return (
    <PublicDocumentLayout
      badge="Documentation"
      title="RBAC & Workspace Guide"
      subtitle="Technical reference for RoleSphere's role permissions, Quick Jump navigation, keyboard shortcuts, and AI Guardrail enforcement."
      lastUpdated="December 2026"
      version="Docs v2.4"
      toc={DOCS_TOC}
    >
      <section id="quick-start" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">Quick Start Workflow</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, step: '01 · Provision Roles', copy: 'Administrators invite teammates, review permissions, and lock down custom RBAC bundles.' },
            { icon: Compass, step: '02 · Launch Sprints', copy: 'Project Managers establish project tracks, schedule deadlines, and monitor team workload.' },
            { icon: MessageCircle, step: '03 · Ship with Guardrails', copy: 'Developers claim sprint tasks, collaborate in Team Chat, and query role-scoped AI.' },
          ].map((item) => {
            const Icon = item.icon
            return (
              <div key={item.step} className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-[#0F172A]">
                  <Icon aria-hidden="true" size={16} />
                </span>
                <h3 className="mt-3 text-sm font-bold text-[#0F172A]">{item.step}</h3>
                <p className="mt-1.5 text-xs leading-5 text-slate-600">{item.copy}</p>
              </div>
            )
          })}
        </div>
      </section>

      <section id="permission-matrix" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">Role Permission Matrix</h2>
        <p className="text-sm leading-6 text-slate-600">
          Built-in role capabilities enforced consistently across navigation, Quick Jump indexing, API guards, and database RLS:
        </p>
        <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          <table className="w-full min-w-[660px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold uppercase tracking-[0.08em] text-[#0F172A]">
              <tr>
                <th scope="col" className="px-4 py-3.5">Permission Key</th>
                <th scope="col" className="px-4 py-3.5">Capability</th>
                <th scope="col" className="px-4 py-3.5">Admin</th>
                <th scope="col" className="px-4 py-3.5">PM</th>
                <th scope="col" className="px-4 py-3.5">Developer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 text-slate-600">
              {permissionMatrix.map((row) => (
                <tr key={row.permission} className="transition hover:bg-slate-50/70">
                  <th scope="row" className="px-4 py-3 font-mono font-semibold text-[#0F172A]">{row.permission}</th>
                  <td className="px-4 py-3">{row.desc}</td>
                  <td className="px-4 py-3 font-semibold text-emerald-700">{row.admin}</td>
                  <td className="px-4 py-3 font-medium text-indigo-700">{row.pm}</td>
                  <td className="px-4 py-3">{row.dev}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="keyboard-shortcuts" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">Quick Jump &amp; Keyboard Shortcuts</h2>
        <p className="text-sm leading-6 text-slate-600">
          Use <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0F172A]">Ctrl / ⌘ + K</code> anywhere inside the workspace to deep-link directly to permitted pages, teammates, projects, tasks, calendar dates, or pre-filled AI prompts.
        </p>
        <div className="divide-y divide-slate-200/80 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          {shortcuts.map((shortcut) => (
            <div key={shortcut.keys} className="flex flex-col justify-between gap-2 px-4 py-3.5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-xs text-slate-700">
                <Search aria-hidden="true" size={14} className="shrink-0 text-indigo-600" />
                <span>{shortcut.action}</span>
              </div>
              <kbd className="self-start rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0F172A] sm:self-auto">
                {shortcut.keys}
              </kbd>
            </div>
          ))}
        </div>
      </section>

      <section id="ai-guardrails" className="scroll-mt-24 space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">AI Guardrail Enforcement Guide</h2>
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 text-sm leading-6 text-slate-700">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-indigo-700">
            <Sparkles aria-hidden="true" size={14} />
            Zero-Leakage Grounding Rules
          </p>
          <p className="mt-2">
            Every workspace session displays an <strong>AI Guardrail: Enforced</strong> badge in the top bar. Before a prompt is dispatched, RoleSphere compiles permitted context from your active project scope only—never leaking cross-role records. Read the full <Link to="/ai-policy" className="font-semibold text-indigo-700 underline underline-offset-2">AI Governance Policy</Link>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <Terminal aria-hidden="true" size={18} className="text-slate-700" />
          <p className="flex-1 text-xs leading-5 text-slate-600">
            Looking for infrastructure-level isolation details? Inspect our PostgreSQL RLS controls on the Trust Center.
          </p>
          <Link
            to="/security"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#0F172A] px-4 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            Security Trust Center <ArrowRight aria-hidden="true" size={13} />
          </Link>
        </div>
      </section>
    </PublicDocumentLayout>
  )
}

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#FAFAFC] text-[#0F172A] antialiased">
      <PublicHeader />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 font-mono text-xs font-semibold text-slate-700 shadow-2xs">
          <KeyRound aria-hidden="true" size={13} className="text-indigo-600" />
          404 · Route not found
        </span>

        <h1 className="mt-6 text-3xl font-bold tracking-tight text-[#0F172A] sm:text-5xl">
          This workspace page doesn&rsquo;t exist.
        </h1>

        <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
          The URL you entered may have moved or requires an active workspace session. Return to RoleSphere or jump straight to your workspace.
        </p>

        <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
          <Link
            to="/"
            className="inline-flex min-h-10 w-full max-w-[220px] items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2 text-xs font-semibold text-[#0F172A] shadow-xs transition hover:border-slate-300 hover:bg-slate-50 sm:w-auto"
          >
            <ArrowLeft aria-hidden="true" size={13} />
            Return to Home
          </Link>
          <Link
            to="/projects"
            className="inline-flex min-h-10 w-full max-w-[220px] items-center justify-center gap-2 rounded-full bg-[#0F172A] px-5 py-2 text-xs font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800 sm:w-auto"
          >
            <LayoutDashboard aria-hidden="true" size={13} />
            Go to Dashboard
          </Link>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600">
          <Link to="/docs" className="inline-flex items-center gap-1 font-medium hover:text-[#0F172A]">
            <Database aria-hidden="true" size={12} /> Documentation
          </Link>
          <span aria-hidden="true">·</span>
          <Link to="/security" className="font-medium hover:text-[#0F172A]">Security Center</Link>
          <span aria-hidden="true">·</span>
          <Link to="/status" className="font-medium hover:text-[#0F172A]">System Status</Link>
        </div>
      </main>

      <PublicFooter />
    </div>
  )
}
