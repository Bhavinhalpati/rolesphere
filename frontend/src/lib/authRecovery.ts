export const EXPIRED_RESET_LINK_MESSAGE =
  'This password reset link has expired or was already used. Please request a new reset link below.'

export interface RecoveryUrlError {
  hasError: boolean
  hadHashError: boolean
  isOtpOrAccessDenied: boolean
  message: string
}

export function parseAuthRecoveryUrlError(
  hash: string = typeof window !== 'undefined' ? window.location.hash : '',
  search: string = typeof window !== 'undefined' ? window.location.search : '',
): RecoveryUrlError {
  const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash)
  const searchParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)

  const error = (hashParams.get('error') ?? searchParams.get('error') ?? '').trim()
  const errorCode = (hashParams.get('error_code') ?? searchParams.get('error_code') ?? '').trim()
  const errorDescription = (hashParams.get('error_description') ?? searchParams.get('error_description') ?? '').trim()

  const normalizedError = error.toLowerCase()
  const normalizedCode = errorCode.toLowerCase()
  const hadHashError = Boolean(hashParams.get('error') || hashParams.get('error_code'))
  const hasError = Boolean(error || errorCode)

  const isOtpOrAccessDenied =
    normalizedError === 'access_denied' ||
    normalizedCode === 'otp_expired' ||
    normalizedCode === 'otp_disabled' ||
    (hasError && /expired|invalid|already used/i.test(errorDescription))

  let message = ''
  if (isOtpOrAccessDenied) {
    message = EXPIRED_RESET_LINK_MESSAGE
  } else if (hasError) {
    message = errorDescription || EXPIRED_RESET_LINK_MESSAGE
  }

  return {
    hasError,
    hadHashError,
    isOtpOrAccessDenied,
    message,
  }
}

export function clearAuthErrorFromLocation() {
  if (typeof window === 'undefined') return
  const cleanSearch = new URLSearchParams(window.location.search)
  cleanSearch.delete('error')
  cleanSearch.delete('error_code')
  cleanSearch.delete('error_description')
  const remainingQuery = cleanSearch.toString()
  const nextUrl = `${window.location.pathname}${remainingQuery ? `?${remainingQuery}` : ''}`
  window.history.replaceState(null, '', nextUrl)
}
