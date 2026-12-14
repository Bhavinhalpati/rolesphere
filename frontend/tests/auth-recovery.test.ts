import { describe, expect, it } from 'vitest'
import { EXPIRED_RESET_LINK_MESSAGE, parseAuthRecoveryUrlError } from '../src/lib/authRecovery'

describe('parseAuthRecoveryUrlError', () => {
  it('detects otp_expired and access_denied errors from URL hash', () => {
    const result = parseAuthRecoveryUrlError(
      '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired',
      '',
    )
    expect(result.hasError).toBe(true)
    expect(result.hadHashError).toBe(true)
    expect(result.isOtpOrAccessDenied).toBe(true)
    expect(result.message).toBe(EXPIRED_RESET_LINK_MESSAGE)
  })

  it('detects error_code=otp_expired from URL query string', () => {
    const result = parseAuthRecoveryUrlError('', '?error=access_denied&error_code=otp_expired')
    expect(result.hasError).toBe(true)
    expect(result.hadHashError).toBe(false)
    expect(result.isOtpOrAccessDenied).toBe(true)
    expect(result.message).toBe(EXPIRED_RESET_LINK_MESSAGE)
  })

  it('returns empty error state when URL contains valid recovery hash or no errors', () => {
    const validRecovery = parseAuthRecoveryUrlError('#access_token=abc&type=recovery', '')
    expect(validRecovery.hasError).toBe(false)
    expect(validRecovery.isOtpOrAccessDenied).toBe(false)
    expect(validRecovery.message).toBe('')
  })
})
