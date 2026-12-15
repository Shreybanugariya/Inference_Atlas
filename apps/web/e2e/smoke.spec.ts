import { expect, test } from '@playwright/test'

const ROUTES = ['/', '/journey', '/inference', '/inference/memory-math', '/inference/kv-cache', '/hardware', '/ddia', '/does-not-exist']

for (const route of ROUTES) {
  test(`renders ${route} without console errors or horizontal overflow`, async ({ page }) => {
    const errors: string[] = []
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(route)
    await expect(page.locator('h1').first()).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    expect(errors).toEqual([])
  })
}

test('memory-math walkthrough steps to the total and planner reacts', async ({ page }) => {
  await page.goto('/inference/memory-math')
  const player = page.getByRole('region', { name: /Counting the parameters/ })
  for (let i = 0; i < 6; i++) await player.getByRole('button', { name: 'Next step' }).click()
  await expect(player).toContainText('8,030,261,248')
  await page.getByLabel('Weight precision').selectOption('int4')
  await expect(page.getByText('4.02 GB').first()).toBeVisible()
})

test('marking complete persists across reloads', async ({ page }) => {
  await page.goto('/inference/memory-math')
  await page.getByRole('button', { name: 'Mark lesson complete' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: /Completed/ })).toBeVisible()
})
