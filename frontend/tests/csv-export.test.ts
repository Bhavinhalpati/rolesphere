import { describe, expect, it } from 'vitest'
import { buildAuditLogsCsv, escapeCsvCell } from '../src/lib/csvExport'
import type { SecurityAuditEvent } from '../src/lib/securityAudit'

describe('csvExport', () => {
  it('escapes quotes, commas, newlines, and neutralizes spreadsheet formula prefixes', () => {
    expect(escapeCsvCell('Normal message')).toBe('Normal message')
    expect(escapeCsvCell('Role "Lead", Updated')).toBe('"Role ""Lead"", Updated"')
    expect(escapeCsvCell('Line1\nLine2')).toBe('"Line1\nLine2"')
    expect(escapeCsvCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`)
    expect(escapeCsvCell('+1-555-0100')).toBe("'+1-555-0100")
    expect(escapeCsvCell('@admin')).toBe("'@admin")
  })

  it('builds valid RFC-4180 CSV rows from security audit events', () => {
    const sample: SecurityAuditEvent[] = [
      {
        id: 'evt-1',
        category: 'role_change',
        status: 'Verified',
        actor_name: 'Bhavin Halpati',
        actor_role: 'Administrator',
        message: 'Assigned Krishna Nayka to Project Manager role',
        created_at: '2026-12-14T12:00:00.000Z',
      },
    ]

    const csv = buildAuditLogsCsv(sample)
    const lines = csv.split('\r\n')
    expect(lines).toHaveLength(2)
    expect(lines[0]).toBe('ID,Timestamp (ISO),Category,Status,Actor Name,Actor Role,Event Message')
    expect(lines[1]).toBe(
      'evt-1,2026-12-14T12:00:00.000Z,role_change,Verified,Bhavin Halpati,Administrator,Assigned Krishna Nayka to Project Manager role',
    )
  })
})
