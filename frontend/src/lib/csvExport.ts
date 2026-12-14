import type { SecurityAuditEvent } from './securityAudit'

const FORMULA_INJECTION_PREFIX = /^[=+\-@\t\r]/

export function escapeCsvCell(value: unknown): string {
  let str = value == null ? '' : String(value)
  if (FORMULA_INJECTION_PREFIX.test(str)) {
    str = `'${str}`
  }
  const escaped = str.replace(/"/g, '""')
  return /[",\r\n]/.test(escaped) ? `"${escaped}"` : escaped
}

export function buildAuditLogsCsv(events: SecurityAuditEvent[]): string {
  const headers = ['ID', 'Timestamp (ISO)', 'Category', 'Status', 'Actor Name', 'Actor Role', 'Event Message']
  const rows = events.map((entry) =>
    [
      escapeCsvCell(entry.id),
      escapeCsvCell(entry.created_at),
      escapeCsvCell(entry.category),
      escapeCsvCell(entry.status),
      escapeCsvCell(entry.actor_name),
      escapeCsvCell(entry.actor_role),
      escapeCsvCell(entry.message),
    ].join(','),
  )
  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')
}

export function downloadCsvFile(filename: string, csvContent: string) {
  const blob = new Blob(['\uFEFF', csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
