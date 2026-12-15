import { describe, expect, it } from 'vitest'
import { extractEdgeFunctionErrorMessage } from '../src/lib/supabase'

describe('extractEdgeFunctionErrorMessage', () => {
  it('extracts structured JSON error message from Edge Function Response context', async () => {
    const err = {
      message: 'Edge Function returned a non-2xx status code',
      context: new Response(JSON.stringify({ error: 'A user with this email is already registered in the workspace.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    }

    const message = await extractEdgeFunctionErrorMessage(err, 'Fallback error')
    expect(message).toBe('A user with this email is already registered in the workspace.')
  })

  it('extracts plain text error bodies or falls back with HTTP status when body is empty', async () => {
    const textErr = {
      message: 'Edge Function returned a non-2xx status code',
      context: new Response('Function gateway timeout', { status: 504 }),
    }
    expect(await extractEdgeFunctionErrorMessage(textErr, 'Fallback')).toBe('Function gateway timeout')

    const emptyErr = {
      message: 'Edge Function returned a non-2xx status code',
      context: new Response('', { status: 500 }),
    }
    expect(await extractEdgeFunctionErrorMessage(emptyErr, 'Unable to invite')).toBe('Unable to invite (HTTP 500)')
  })
})
