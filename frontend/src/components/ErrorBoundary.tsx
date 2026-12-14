import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Home, RotateCcw, ShieldAlert } from 'lucide-react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  errorMessage: string
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled RoleSphere UI error:', error, info.componentStack)
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' })
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <main
        role="alert"
        className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-12 text-[#0F172A] dark:bg-[#050507] dark:text-white"
      >
        <div className="w-full max-w-lg rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.12)] sm:p-8 dark:border-white/[0.08] dark:bg-[#0A0A0D]">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300">
            <ShieldAlert aria-hidden="true" size={20} />
          </span>

          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-rose-600 dark:text-rose-300">
            Application Recovery
          </p>
          <h1 className="mt-1.5 text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl dark:text-white">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
            RoleSphere encountered an unexpected UI error. Your workspace data remains safe in PostgreSQL.
          </p>

          {this.state.errorMessage && (
            <p className="mt-4 break-words rounded-xl border border-slate-200/90 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-700 dark:border-white/[0.08] dark:bg-[#0E0E12] dark:text-slate-300">
              {this.state.errorMessage}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-white dark:text-[#050507] dark:hover:bg-slate-200"
            >
              <RotateCcw aria-hidden="true" size={14} />
              Try again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/[0.1] dark:bg-[#0E0E12] dark:text-slate-200 dark:hover:bg-white/[0.06]"
            >
              Reload page
            </button>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/[0.1] dark:bg-[#0E0E12] dark:text-slate-200 dark:hover:bg-white/[0.06]"
            >
              <Home aria-hidden="true" size={14} />
              Return home
            </button>
          </div>
        </div>
      </main>
    )
  }
}
