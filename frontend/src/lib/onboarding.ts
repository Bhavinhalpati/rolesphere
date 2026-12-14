export type OnboardingActionKey =
  | 'usedQuickJump'
  | 'visitedProjects'
  | 'visitedTasks'
  | 'visitedChat'
  | 'visitedAssistant'
  | 'visitedUsers'
  | 'visitedRoles'

export type OnboardingActionsState = Partial<Record<OnboardingActionKey, boolean>>

export const ONBOARDING_UPDATED_EVENT = 'rolesphere-onboarding-updated'
export const OPEN_QUICK_JUMP_EVENT = 'rolesphere-open-quick-jump'

function tourKey(userId: string) {
  return `rolesphere_tour_completed_${userId}`
}

function checklistKey(userId: string) {
  return `rolesphere_checklist_dismissed_${userId}`
}

function actionsKey(userId: string) {
  return `rolesphere_onboarding_actions_${userId}`
}

function emitOnboardingUpdated() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(ONBOARDING_UPDATED_EVENT))
}

export function triggerQuickJumpOpen() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(OPEN_QUICK_JUMP_EVENT))
}

export function hasCompletedTour(userId: string | undefined): boolean {
  if (!userId || typeof window === 'undefined') return true
  try {
    return window.localStorage.getItem(tourKey(userId)) === 'true'
  } catch {
    return true
  }
}

export function markTourCompleted(userId: string | undefined) {
  if (!userId || typeof window === 'undefined') return
  try {
    window.localStorage.setItem(tourKey(userId), 'true')
    emitOnboardingUpdated()
  } catch {
    // Ignore restricted storage errors gracefully.
  }
}

export function isChecklistDismissed(userId: string | undefined): boolean {
  if (!userId || typeof window === 'undefined') return true
  try {
    return window.localStorage.getItem(checklistKey(userId)) === 'true'
  } catch {
    return false
  }
}

export function setChecklistDismissed(userId: string | undefined, dismissed: boolean) {
  if (!userId || typeof window === 'undefined') return
  try {
    if (dismissed) {
      window.localStorage.setItem(checklistKey(userId), 'true')
    } else {
      window.localStorage.removeItem(checklistKey(userId))
    }
    emitOnboardingUpdated()
  } catch {
    // Ignore restricted storage errors gracefully.
  }
}

export function readOnboardingActions(userId: string | undefined): OnboardingActionsState {
  if (!userId || typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(actionsKey(userId))
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return {}
    return parsed as OnboardingActionsState
  } catch {
    return {}
  }
}

export function recordOnboardingAction(userId: string | undefined, action: OnboardingActionKey) {
  if (!userId || typeof window === 'undefined') return
  try {
    const current = readOnboardingActions(userId)
    if (current[action]) return
    const next: OnboardingActionsState = { ...current, [action]: true }
    window.localStorage.setItem(actionsKey(userId), JSON.stringify(next))
    emitOnboardingUpdated()
  } catch {
    // Ignore restricted storage errors gracefully.
  }
}

export function subscribeOnboardingUpdates(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith('rolesphere_')) {
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(ONBOARDING_UPDATED_EVENT, listener)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(ONBOARDING_UPDATED_EVENT, listener)
  }
}
