import { useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, ChevronDown, ListFilter, Menu, Workflow, X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

export interface PublicFooterLink {
  label: string
  href: string
  isRoute: boolean
}

export interface PublicFooterColumn {
  heading: string
  links: readonly PublicFooterLink[]
}

const CURRENT_YEAR = new Date().getFullYear()

const PUBLIC_FOOTER_COLUMNS: readonly PublicFooterColumn[] = [
  {
    heading: 'Product',
    links: [
      { label: 'Workspace Showcase', href: '/#workspace-showcase', isRoute: false },
      { label: 'Documentation', href: '/docs', isRoute: true },
      { label: 'Changelog', href: '/changelog', isRoute: true },
      { label: 'System Status', href: '/status', isRoute: true },
    ],
  },
  {
    heading: 'Governance',
    links: [
      { label: 'Security Trust Center', href: '/security', isRoute: true },
      { label: 'AI Governance Policy', href: '/ai-policy', isRoute: true },
      { label: 'RBAC Reference', href: '/docs#permission-matrix', isRoute: false },
      { label: 'Team Telemetry', href: '/#telemetry', isRoute: false },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { label: 'Privacy Policy', href: '/privacy', isRoute: true },
      { label: 'Terms of Service', href: '/terms', isRoute: true },
      { label: 'Cookie & Storage Notice', href: '/privacy#client-storage', isRoute: false },
    ],
  },
  {
    heading: 'Workspace',
    links: [
      { label: 'Invite-Only Access', href: '/register', isRoute: true },
      { label: 'Sign In', href: '/login', isRoute: true },
      { label: 'Reset Password', href: '/forgot-password', isRoute: true },
    ],
  },
]

const HEADER_ROUTES = [
  { label: 'Security', to: '/security' },
  { label: 'AI Policy', to: '/ai-policy' },
  { label: 'Docs', to: '/docs' },
  { label: 'Changelog', to: '/changelog' },
  { label: 'Status', to: '/status' },
] as const

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Brand */}
          <div className="lg:col-span-4">
            <Link to="/" aria-label="RoleSphere home" className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#0F172A] text-white">
                <Workflow aria-hidden="true" size={14} />
              </span>
              RoleSphere
            </Link>
            <p className="mt-3 max-w-xs text-xs leading-5 text-slate-600">
              Role-based workspace governance, real-time sprints, and zero-leakage AI built for modern engineering teams.
            </p>
            <Link
              to="/status"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-200/90 bg-emerald-50/70 px-2.5 py-1 text-[11px] font-medium text-emerald-800 transition hover:border-emerald-300 hover:bg-emerald-50"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              All workspace services operational
            </Link>
          </div>

          {/* Columns 2–5 */}
          {PUBLIC_FOOTER_COLUMNS.map((col) => (
            <div key={col.heading} className="lg:col-span-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0F172A]">{col.heading}</p>
              <ul className="mt-3 space-y-1">
                {col.links.map((item) => (
                  <li key={item.label}>
                    {item.isRoute ? (
                      <Link to={item.href} className="inline-flex py-1 text-xs text-slate-600 transition hover:text-[#0F172A]">
                        {item.label}
                      </Link>
                    ) : (
                      <a href={item.href} className="inline-flex py-1 text-xs text-slate-600 transition hover:text-[#0F172A]">
                        {item.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 py-6 text-xs text-slate-600 sm:flex-row">
          <p>© {CURRENT_YEAR} RoleSphere. All rights reserved.</p>
          <span>AI-Powered RBAC &amp; Project Governance</span>
        </div>
      </div>
    </footer>
  )
}

export interface TocEntry {
  id: string
  label: string
}

export function PublicHeader() {
  const { pathname } = useLocation()
  const [isScrolled, setIsScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className="sticky top-0 z-50 px-4 pt-3 sm:px-6">
      <nav
        aria-label="Primary navigation"
        className={`mx-auto flex max-w-6xl items-center justify-between rounded-full border border-slate-200/80 bg-white/95 px-4 backdrop-blur-md transition-all duration-300 sm:px-5 ${
          isScrolled ? 'h-12 shadow-[0_8px_30px_rgba(15,23,42,0.08)]' : 'h-14 shadow-sm'
        }`}
      >
        <div className="flex items-center gap-3">
          <Link
            to="/"
            aria-label="RoleSphere home"
            className="inline-flex items-center gap-2 rounded-full text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
          >
            <span className="grid h-7 w-7 place-items-center rounded-full bg-[#0F172A] text-white">
              <Workflow aria-hidden="true" size={14} strokeWidth={2.2} />
            </span>
            <span className="text-sm font-semibold tracking-tight">RoleSphere</span>
          </Link>
          <span aria-hidden="true" className="hidden h-3.5 w-px bg-slate-200 sm:inline-block" />
          <Link
            to="/"
            className="hidden items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-[#0F172A] sm:inline-flex"
          >
            <ArrowLeft aria-hidden="true" size={12} />
            Back to Home
          </Link>
        </div>

        <div className="hidden items-center gap-4 md:flex">
          {HEADER_ROUTES.map((item) => {
            const active = pathname === item.to
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex items-center rounded-full px-2.5 py-1.5 text-xs font-medium transition ${
                  active ? 'bg-slate-100 font-semibold text-[#0F172A]' : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </Link>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/register"
            className="hidden rounded-full px-3 py-2 text-xs font-medium text-slate-600 transition hover:text-[#0F172A] sm:inline-flex"
          >
            Invite access
          </Link>
          <Link
            to="/login"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
          >
            Sign in
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="grid h-10 w-10 place-items-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] md:hidden"
          >
            {mobileMenuOpen ? <X aria-hidden="true" size={16} /> : <Menu aria-hidden="true" size={16} />}
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="mx-auto mt-2 max-w-6xl rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-lg backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-1">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]"
            >
              <ArrowLeft aria-hidden="true" size={14} />
              Back to Home
            </Link>
            {HEADER_ROUTES.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
                  pathname === item.to
                    ? 'bg-slate-100 font-semibold text-[#0F172A]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]"
            >
              Sign in
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}

export function PublicDocumentLayout({
  badge,
  title,
  subtitle,
  lastUpdated,
  version,
  toc = [],
  headerExtra,
  children,
}: {
  badge: string
  title: string
  subtitle: string
  lastUpdated?: string
  version?: string
  toc?: readonly TocEntry[]
  headerExtra?: ReactNode
  children: ReactNode
}) {
  const { pathname, hash } = useLocation()
  const [mobileTocOpen, setMobileTocOpen] = useState(false)

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1)
      const targetEl = document.getElementById(targetId)
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname, hash])

  const hasToc = toc.length > 0

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAFAFC] text-[#0F172A] antialiased selection:bg-indigo-100 selection:text-indigo-950">
      <PublicHeader />

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-8 sm:pt-14 lg:px-10">
        {/* Editorial Hero Header */}
        <section className="border-b border-slate-200/80 pb-8 sm:pb-10">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-indigo-700">
              {badge}
            </span>
            {version && (
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600">
                {version}
              </span>
            )}
            {lastUpdated && (
              <span className="text-xs font-medium text-slate-600">
                Updated {lastUpdated}
              </span>
            )}
          </div>

          <div className="mt-4 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
                {title}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base sm:leading-7">
                {subtitle}
              </p>
            </div>
            {headerExtra && <div className="shrink-0">{headerExtra}</div>}
          </div>
        </section>

        {/* Body Layout */}
        <div className={hasToc ? 'mt-8 grid gap-8 lg:mt-10 lg:grid-cols-[240px_1fr] lg:gap-12' : 'mt-8 lg:mt-10'}>
          {hasToc && (
            <div className="min-w-0">
              {/* Mobile Collapsible TOC */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-3 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileTocOpen((prev) => !prev)}
                  aria-expanded={mobileTocOpen}
                  className="flex w-full items-center justify-between gap-2 text-xs font-semibold text-[#0F172A]"
                >
                  <span className="inline-flex items-center gap-2">
                    <ListFilter aria-hidden="true" size={14} className="text-indigo-600" />
                    On this page
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    size={15}
                    className={`text-slate-500 transition-transform ${mobileTocOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {mobileTocOpen && (
                  <nav aria-label="Table of contents" className="mt-2.5 border-t border-slate-100 pt-2">
                    <ul className="space-y-1">
                      {toc.map((entry) => (
                        <li key={entry.id}>
                          <a
                            href={`#${entry.id}`}
                            onClick={() => setMobileTocOpen(false)}
                            className="block rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-[#0F172A]"
                          >
                            {entry.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </nav>
                )}
              </div>

              {/* Sticky Desktop TOC */}
              <div className="hidden lg:sticky lg:top-24 lg:block">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0F172A]">
                    On this page
                  </p>
                  <nav aria-label="Table of contents" className="mt-3">
                    <ul className="space-y-1 border-l border-slate-200 pl-3">
                      {toc.map((entry) => (
                        <li key={entry.id}>
                          <a
                            href={`#${entry.id}`}
                            className="block py-1 text-xs font-medium text-slate-600 transition hover:text-indigo-700"
                          >
                            {entry.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </nav>
                  {(version || lastUpdated) && (
                    <div className="mt-4 border-t border-slate-100 pt-3 text-[11px] text-slate-600">
                      {version && <p className="font-mono font-semibold text-[#0F172A]">{version}</p>}
                      {lastUpdated && <p className="mt-0.5">Effective: {lastUpdated}</p>}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="min-w-0 space-y-10">{children}</div>
        </div>
      </main>

      <PublicFooter />
    </div>
  )
}
