import { lazy, Suspense, useEffect, useState } from 'react'
import { ShieldAlert } from 'lucide-react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Button, ErrorBanner, Loading } from './components/ui'
import { useAuth } from './contexts/useAuth'
import { clearAuthErrorFromLocation, parseAuthRecoveryUrlError } from './lib/authRecovery'
import { canInviteUsers, hasPermission, normalizeRole } from './lib/permissions'
import { AppLayout } from './layouts/AppLayout'
import { DashboardPage, DashboardSkeleton } from './pages/DashboardPage'
import { HomePage } from './pages/HomePage'
import type { CustomPermission } from './types'

const LoginPage = lazy(() => import('./pages/AuthPages').then((module) => ({ default: module.LoginPage })))
const RegisterPage = lazy(() => import('./pages/AuthPages').then((module) => ({ default: module.RegisterPage })))
const ForgotPasswordPage = lazy(() => import('./pages/AuthPages').then((module) => ({ default: module.ForgotPasswordPage })))
const ResetPasswordPage = lazy(() => import('./pages/AuthPages').then((module) => ({ default: module.ResetPasswordPage })))
const ProjectsPage = lazy(() => import('./pages/ProjectsPage').then((module) => ({ default: module.ProjectsPage })))
const TasksPage = lazy(() => import('./pages/TasksPage').then((module) => ({ default: module.TasksPage })))
const CalendarPage = lazy(() => import('./pages/CalendarPage').then((module) => ({ default: module.CalendarPage })))
const WorkloadPage = lazy(() => import('./pages/WorkloadPage').then((module) => ({ default: module.WorkloadPage })))
const AiAssistantPage = lazy(() => import('./pages/AiAssistantPage').then((module) => ({ default: module.AiAssistantPage })))
const ChatPage = lazy(() => import('./pages/ChatPage').then((module) => ({ default: module.ChatPage })))
const UsersPage = lazy(() => import('./pages/UsersPage').then((module) => ({ default: module.UsersPage })))
const RolesPage = lazy(() => import('./pages/RolesPage').then((module) => ({ default: module.RolesPage })))
const AuditLogsPage = lazy(() => import('./pages/AuditLogsPage').then((module) => ({ default: module.AuditLogsPage })))
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((module) => ({ default: module.ProfilePage })))
const SecurityPolicyPage = lazy(() => import('./pages/PolicyPages').then((module) => ({ default: module.SecurityPolicyPage })))
const AiPolicyPage = lazy(() => import('./pages/PolicyPages').then((module) => ({ default: module.AiPolicyPage })))
const PrivacyPolicyPage = lazy(() => import('./pages/PolicyPages').then((module) => ({ default: module.PrivacyPolicyPage })))
const TermsPolicyPage = lazy(() => import('./pages/PolicyPages').then((module) => ({ default: module.TermsPolicyPage })))
const StatusPage = lazy(() => import('./pages/TrustAndDocsPages').then((module) => ({ default: module.StatusPage })))
const ChangelogPage = lazy(() => import('./pages/TrustAndDocsPages').then((module) => ({ default: module.ChangelogPage })))
const DocsPage = lazy(() => import('./pages/TrustAndDocsPages').then((module) => ({ default: module.DocsPage })))
const NotFoundPage = lazy(() => import('./pages/TrustAndDocsPages').then((module) => ({ default: module.NotFoundPage })))

const SITE_ORIGIN = 'https://rolesphere-jet.vercel.app'

interface RouteSeoEntry {
  title: string
  description: string
  robots: 'index, follow' | 'noindex, nofollow'
}

const DEFAULT_PUBLIC_SEO: RouteSeoEntry = {
  title: 'RoleSphere — AI Role-Based Workspace & RBAC',
  description:
    'Governed AI project workspace with granular role-based access control, sprint telemetry, and live security audit logs.',
  robots: 'index, follow',
}

const ROUTE_SEO_MAP: Record<string, RouteSeoEntry> = {
  '/': DEFAULT_PUBLIC_SEO,
  '/login': {
    title: 'Sign In — RoleSphere',
    description:
      'Sign in to your RoleSphere workspace to manage projects, assign tasks, collaborate with teammates, and access role-scoped AI assistance.',
    robots: 'index, follow',
  },
  '/register': {
    title: 'Invite-Only Workspace Access — RoleSphere',
    description:
      'RoleSphere workspaces are invite-only. Request an invitation email from your workspace administrator or authorized team inviter.',
    robots: 'index, follow',
  },
  '/forgot-password': {
    title: 'Forgot Password — RoleSphere',
    description: 'Request a secure password reset link for your RoleSphere workspace account.',
    robots: 'index, follow',
  },
  '/reset-password': {
    title: 'Reset Password — RoleSphere',
    description: 'Set a new password for your RoleSphere workspace account.',
    robots: 'noindex, nofollow',
  },
  '/projects': {
    title: 'Projects — RoleSphere',
    description: 'Manage active projects, team assignments, and milestone progress inside RoleSphere.',
    robots: 'noindex, nofollow',
  },
  '/tasks': {
    title: 'Tasks — RoleSphere',
    description: 'Track, assign, and update sprint tasks within your RoleSphere workspace.',
    robots: 'noindex, nofollow',
  },
  '/assistant': {
    title: 'AI Assistant — RoleSphere',
    description: 'Query the role-scoped RoleSphere AI assistant with enforced RBAC intent guardrails.',
    robots: 'noindex, nofollow',
  },
  '/chat': {
    title: 'Team Chat — RoleSphere',
    description: 'Collaborate in real time with your RoleSphere project teammates.',
    robots: 'noindex, nofollow',
  },
  '/calendar': {
    title: 'Calendar — RoleSphere',
    description: 'View project deadlines, milestones, and sprint schedules in RoleSphere.',
    robots: 'noindex, nofollow',
  },
  '/workload': {
    title: 'Team Workload — RoleSphere',
    description: 'Monitor task distribution and team capacity across active RoleSphere sprints.',
    robots: 'noindex, nofollow',
  },
  '/profile': {
    title: 'Profile Settings — RoleSphere',
    description: 'Manage your RoleSphere account preferences and profile information.',
    robots: 'noindex, nofollow',
  },
  '/users': {
    title: 'Team Members — RoleSphere',
    description: 'Manage RoleSphere workspace members and account statuses.',
    robots: 'noindex, nofollow',
  },
  '/roles': {
    title: 'Roles & Permissions — RoleSphere',
    description: 'Configure granular RBAC roles, permissions, and AI guardrail policies in RoleSphere.',
    robots: 'noindex, nofollow',
  },
  '/audit-logs': {
    title: 'Audit Logs — RoleSphere',
    description: 'Inspect and export immutable RBAC role transitions and AI guardrail audit logs in RoleSphere.',
    robots: 'noindex, nofollow',
  },
  '/security': {
    title: 'Security & Architecture Trust Center — RoleSphere',
    description:
      'Review RoleSphere Row-Level Security (RLS), role isolation, AES-256/TLS encryption, and RBAC access-boundary guarantees.',
    robots: 'index, follow',
  },
  '/ai-policy': {
    title: 'AI Governance & Acceptable Use Policy — RoleSphere',
    description:
      'Understand how RoleSphere enforces role-scoped prompt context, read-only workspace access, and zero cross-tenant training.',
    robots: 'index, follow',
  },
  '/privacy': {
    title: 'Privacy Policy — RoleSphere',
    description:
      'Learn what workspace metadata RoleSphere collects, how PostgreSQL retention works, and how local preferences are stored.',
    robots: 'index, follow',
  },
  '/terms': {
    title: 'Terms of Service — RoleSphere',
    description:
      'Terms governing RoleSphere workspaces, administrator RBAC governance responsibilities, intellectual property, and service targets.',
    robots: 'index, follow',
  },
  '/status': {
    title: 'System Status & Uptime — RoleSphere',
    description:
      'Check live operational status, latency telemetry, and 90-day reliability history across all RoleSphere workspace services.',
    robots: 'index, follow',
  },
  '/changelog': {
    title: 'Product Changelog & Release Notes — RoleSphere',
    description:
      'Explore recent RoleSphere releases across RBAC security, zero-leakage AI guardrails, team chat, and responsive UI.',
    robots: 'index, follow',
  },
  '/docs': {
    title: 'Documentation & RBAC Reference — RoleSphere',
    description:
      'RoleSphere technical documentation covering permission matrices, Ctrl/Cmd + K Quick Jump shortcuts, and AI guardrails.',
    robots: 'index, follow',
  },
}

const NOT_FOUND_SEO: RouteSeoEntry = {
  title: 'Page Not Found — RoleSphere',
  description: 'The requested RoleSphere page could not be found.',
  robots: 'noindex, nofollow',
}

const AUTHENTICATED_HOME_SEO: RouteSeoEntry = {
  title: 'Dashboard — RoleSphere',
  description: 'Role-based workspace overview, sprint telemetry, and live project activity in RoleSphere.',
  robots: 'noindex, nofollow',
}

function upsertMetaTag(attribute: 'name' | 'property', key: string, content: string) {
  let meta = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!meta) {
    meta = document.createElement('meta')
    meta.setAttribute(attribute, key)
    document.head.appendChild(meta)
  }
  meta.setAttribute('content', content)
}

function upsertCanonicalLink(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

/** Synchronizes document title, meta tags, and canonical URL with the active route. */
function RouteSeo() {
  const { pathname } = useLocation()
  const { user, profile } = useAuth()
  const normalizedPath = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname

  useEffect(() => {
    const isAuthenticatedHome = normalizedPath === '/' && Boolean(user && profile)
    const baseSeo = ROUTE_SEO_MAP[normalizedPath] ?? (normalizedPath === '/' ? DEFAULT_PUBLIC_SEO : NOT_FOUND_SEO)
    const seo: RouteSeoEntry = isAuthenticatedHome
      ? { ...AUTHENTICATED_HOME_SEO, robots: 'index, follow' }
      : baseSeo
    const activeOrigin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : SITE_ORIGIN
    const canonicalUrl = `${activeOrigin}${normalizedPath === '/' ? '/' : normalizedPath}`

    document.title = seo.title
    upsertMetaTag('name', 'description', seo.description)
    upsertMetaTag('name', 'robots', seo.robots)
    upsertMetaTag('property', 'og:title', seo.title)
    upsertMetaTag('property', 'og:description', seo.description)
    upsertMetaTag('property', 'og:url', canonicalUrl)
    upsertMetaTag('name', 'twitter:title', seo.title)
    upsertMetaTag('name', 'twitter:description', seo.description)
    upsertCanonicalLink(canonicalUrl)
  }, [normalizedPath, profile, user])

  return null
}

function SuspendedAccountView({ email, onSignOut }: { email: string; onSignOut: () => Promise<void> }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
      <div className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm dark:border-rose-900/60 dark:bg-[#0A0A0D]">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
          <ShieldAlert aria-hidden="true" size={20} />
        </span>
        <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900 dark:text-white">Account suspended</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
          Workspace access for <strong>{email}</strong> has been suspended by an administrator. Contact your workspace administrator to restore your access.
        </p>
        <div className="mt-5">
          <Button variant="secondary" onClick={() => void onSignOut()}>
            Sign out
          </Button>
        </div>
      </div>
    </div>
  )
}

function Protected({ children, adminOnly = false, allowInvite = false, permissions = [] }: { children: React.ReactNode; adminOnly?: boolean; allowInvite?: boolean; permissions?: CustomPermission[] }) {
  const { user, profile, loading, signOut } = useAuth()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace />
  if (!profile) return <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6"><ErrorBanner message="Your account is signed in, but its RoleSphere profile could not be loaded. Confirm the database migration is installed, then contact your administrator." /><Button variant="secondary" onClick={signOut}>Sign out</Button></div>
  if (profile.status === 'suspended') return <SuspendedAccountView email={profile.email} onSignOut={signOut} />
  if (adminOnly && normalizeRole(profile.role) !== 'admin') return <Navigate to="/" replace />
  if (allowInvite && !canInviteUsers(profile)) return <Navigate to="/" replace />
  if (permissions.some((permission) => !hasPermission(profile, permission))) return <Navigate to="/" replace />
  return children
}

function hasStoredAuthSession() {
  if (typeof window === 'undefined') return false
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i)
      if (key && /^sb-.*-auth-token$/.test(key) && window.localStorage.getItem(key)) {
        return true
      }
    }
  } catch {
    return false
  }
  return false
}

function HomeRoute() {
  const { user, profile, loading, signOut } = useAuth()
  const [recoveryError] = useState(() => parseAuthRecoveryUrlError())
  const [isInviteHash] = useState(
    () => typeof window !== 'undefined' && /(?:^#|&)type=invite(?:&|$)/i.test(window.location.hash),
  )

  useEffect(() => {
    if (recoveryError.hasError) {
      clearAuthErrorFromLocation()
    }
  }, [recoveryError.hasError])

  if (recoveryError.hasError) {
    return <Navigate to="/forgot-password" state={{ recoveryError: recoveryError.message }} replace />
  }
  if (isInviteHash) {
    const preservedHash = typeof window !== 'undefined' ? window.location.hash : ''
    return <Navigate to={`/reset-password?invited=1${preservedHash}`} replace />
  }
  if (loading) {
    return hasStoredAuthSession() ? <AppLayout><DashboardSkeleton /></AppLayout> : <Loading />
  }
  if (!user) return <HomePage />
  if (!profile) return <Protected><AppLayout><DashboardPage /></AppLayout></Protected>
  if (profile.status === 'suspended') return <SuspendedAccountView email={profile.email} onSignOut={signOut} />
  return <AppLayout><DashboardPage /></AppLayout>
}

function App() {
  return <>
    <RouteSeo />
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/security" element={<SecurityPolicyPage />} />
        <Route path="/ai-policy" element={<AiPolicyPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsPolicyPage />} />
        <Route path="/status" element={<StatusPage />} />
        <Route path="/changelog" element={<ChangelogPage />} />
        <Route path="/docs" element={<DocsPage />} />
        <Route index element={<HomeRoute />} />
        <Route element={<Protected><AppLayout /></Protected>}>
          <Route path="projects" element={<Protected permissions={['projects.view']}><ProjectsPage /></Protected>} />
          <Route path="tasks" element={<Protected permissions={['tasks.view']}><TasksPage /></Protected>} />
          <Route path="assistant" element={<AiAssistantPage />} />
          <Route path="chat" element={<ChatPage />} />
          <Route path="calendar" element={<Protected permissions={['projects.view']}><CalendarPage /></Protected>} />
          <Route path="workload" element={<Protected permissions={['tasks.manage', 'team.view']}><WorkloadPage /></Protected>} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="users" element={<Protected allowInvite><UsersPage /></Protected>} />
          <Route path="roles" element={<Protected adminOnly><RolesPage /></Protected>} />
          <Route path="audit-logs" element={<Protected adminOnly><AuditLogsPage /></Protected>} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  </>
}

export default App
