import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  hasCompletedTour,
  isChecklistDismissed,
  markTourCompleted,
  readOnboardingActions,
  recordOnboardingAction,
  setChecklistDismissed,
  subscribeOnboardingUpdates,
} from '../src/lib/onboarding'

function stubWindowStorage() {
  const store = new Map<string, string>()
  const bus = new EventTarget()
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    },
    addEventListener: (type: string, cb: EventListenerOrEventListenerObject) => bus.addEventListener(type, cb),
    removeEventListener: (type: string, cb: EventListenerOrEventListenerObject) => bus.removeEventListener(type, cb),
    dispatchEvent: (event: Event) => bus.dispatchEvent(event),
  })
  return store
}

describe('onboarding helpers', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('tracks tour completion independently per user', () => {
    stubWindowStorage()

    expect(hasCompletedTour('user-a')).toBe(false)
    expect(hasCompletedTour('user-b')).toBe(false)

    markTourCompleted('user-a')
    expect(hasCompletedTour('user-a')).toBe(true)
    expect(hasCompletedTour('user-b')).toBe(false)
  })

  it('persists checklist dismissal and restoration per user', () => {
    stubWindowStorage()

    expect(isChecklistDismissed('user-a')).toBe(false)
    setChecklistDismissed('user-a', true)
    expect(isChecklistDismissed('user-a')).toBe(true)

    setChecklistDismissed('user-a', false)
    expect(isChecklistDismissed('user-a')).toBe(false)
  })

  it('records onboarding actions and notifies subscribers', () => {
    stubWindowStorage()
    const onChange = vi.fn()
    const unsubscribe = subscribeOnboardingUpdates(onChange)

    recordOnboardingAction('user-a', 'usedQuickJump')
    recordOnboardingAction('user-a', 'visitedChat')
    recordOnboardingAction('user-a', 'usedQuickJump')

    expect(onChange).toHaveBeenCalledTimes(2)
    expect(readOnboardingActions('user-a')).toEqual({
      usedQuickJump: true,
      visitedChat: true,
    })

    unsubscribe()
  })
})
