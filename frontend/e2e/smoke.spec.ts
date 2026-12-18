import { expect, test } from '@playwright/test'

test.describe('RoleSphere public & auth E2E smoke suite', () => {
  test('renders landing Hero, interactive role switcher, and keeps 360px mobile overflow-free', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')

    await expect(page).toHaveTitle(/RoleSphere/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Role-based project management')
    await expect(page.getByRole('link', { name: 'Sign in' }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /Explore live roles/i })).toBeVisible()

    // Interactive workspace role preview tabs
    const showcaseTabs = page.getByRole('tablist', { name: /Preview workspace role visibility/i })
    await showcaseTabs.getByRole('tab', { name: /Developer/i }).click()
    await expect(showcaseTabs.getByRole('tab', { name: /Developer/i })).toHaveAttribute('aria-selected', 'true')

    const desktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(desktopOverflow).toBe(false)

    // Verify 360px mobile responsiveness with zero horizontal scroll
    await page.setViewportSize({ width: 360, height: 780 })
    const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(mobileOverflow).toBe(false)
  })

  test('navigates public trust, policy, status, changelog, and docs pages cleanly', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })

    for (const [route, expectedHeading] of [
      ['/security', 'Security & Architecture Trust Center'],
      ['/ai-policy', 'AI Governance & Acceptable Use Policy'],
      ['/privacy', 'Privacy Policy'],
      ['/terms', 'Terms of Service'],
      ['/status', 'System Status & Uptime'],
      ['/docs', 'RBAC & Workspace Guide'],
    ] as const) {
      await page.goto(route)
      await expect(page.getByRole('heading', { level: 1 })).toContainText(expectedHeading)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
      expect(overflow, `Expected zero horizontal overflow on ${route}`).toBe(false)
    }

    // Changelog interactive filtering
    await page.goto('/changelog')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Changelog')
    await page.getByRole('button', { name: 'Security' }).click()
    await expect(page.getByRole('button', { name: 'Security' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('Sprint Workload Balancing')).toBeVisible()
  })

  test('handles expired OTP links gracefully on /reset-password and guards private routes', async ({ page }) => {
    await page.goto('/reset-password#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired')

    await expect(
      page.getByRole('alert').filter({
        hasText: 'This password reset link has expired or was already used. Please request a new reset link below.',
      }),
    ).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Reset your password')
    await expect(page).not.toHaveURL(/#error=/)

    // Unauthenticated visits to private routes redirect cleanly or block access
    await page.goto('/audit-logs')
    await expect(page).toHaveURL(/\/(login)?$/)
  })

  test('renders branded 404 screen for unknown routes', async ({ page }) => {
    await page.goto('/this-page-does-not-exist-404')
    await expect(page.getByRole('heading', { level: 1 })).toContainText("This workspace page doesn’t exist.")
    await expect(page.getByRole('link', { name: 'Return to Home' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Go to Dashboard' })).toBeVisible()
  })
})
