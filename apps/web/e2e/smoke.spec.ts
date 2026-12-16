import { expect, test } from '@playwright/test'

const ROUTES = ['/', '/journey', '/review', '/glossary', '/inference', '/inference/memory-math', '/inference/nn-basics', '/inference/kv-cache', '/hardware', '/ddia', '/does-not-exist']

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

test('theme toggle switches to light and persists', async ({ page }) => {
  await page.goto('/')
  const menu = page.getByRole('button', { name: 'Toggle navigation' })
  if (await menu.isVisible()) await menu.click()
  await page.getByRole('radio', { name: 'Light theme' }).first().click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('search opens with Ctrl+K and finds a glossary term', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1').first()).toBeVisible()
  await expect(async () => {
    await page.keyboard.press('Control+k')
    await expect(page.getByRole('dialog', { name: 'Search' })).toBeVisible({ timeout: 500 })
  }).toPass()
  await page.getByRole('textbox', { name: 'Search lessons and terms' }).fill('ttft')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/glossary#ttft/)
})

test('guided tour steps through chapters and animates decode', async ({ page }) => {
  await page.goto('/journey')
  await page.getByRole('button', { name: /Continue/ }).click()
  await expect(page.getByText('Chapter:').locator('..')).toContainText('Tokens')
  await page.getByText('Map and all chapters').click()
  const nav = page.getByRole('navigation', { name: 'Tour chapters' })
  await nav.getByRole('button', { name: 'Decode in motion' }).click()
  // Hardware overlay is off before the hardware chapter, on from it onward.
  await expect(page.getByLabel('Hardware overlay')).not.toBeChecked()
  const player = page.getByRole('region', { name: 'Decode in motion' })
  for (let i = 0; i < 6; i++) await player.getByRole('button', { name: 'Next step' }).click()
  await expect(player).toContainText('memory-bound')
  await nav.getByRole('button', { name: 'On the hardware' }).click()
  await expect(page.getByLabel('Hardware overlay')).toBeChecked()
})

test('nn-basics lesson: backprop stepper reaches the lower loss', async ({ page }) => {
  await page.goto('/inference/nn-basics')
  const player = page.getByRole('region', { name: /One training step/ })
  for (let i = 0; i < 4; i++) await player.getByRole('button', { name: 'Next step' }).click()
  await expect(player).toContainText('0.0022')
})

test('first visit hides empty stats, review offers practice', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Due for review')).toHaveCount(0)
  await page.goto('/review')
  await page.getByRole('button', { name: /Practise: How much GPU memory/ }).click()
  await expect(page.getByText('Practice 1 of 4')).toBeVisible()
})

test('journey tokenizes your own prompt', async ({ page }) => {
  await page.goto('/journey')
  await page.getByRole('tab', { name: 'All nine panels' }).click()
  await expect(page.getByText('6 tokens, 20 characters', { exact: false })).toBeVisible()
  await page.getByLabel('Your prompt').fill('Hello world')
  await expect(page.getByText('2 tokens, 11 characters', { exact: false })).toBeVisible()
})

test('predict then reveal shows how far off the guess was', async ({ page }) => {
  await page.goto('/inference/memory-math')
  const box = page.getByText('Predict first').first().locator('..')
  await box.getByPlaceholder('Your guess').fill('8')
  await box.getByRole('button', { name: 'Reveal' }).click()
  await expect(box).toContainText('2.0x too low')
})

test('quiz answers feed the review queue', async ({ page }) => {
  await page.goto('/inference/memory-math')
  await page.getByRole('button', { name: 'It stays the same' }).first().click()
  // A first correct answer is due in 2 days, so nothing is due yet.
  await page.goto('/review')
  await expect(page.getByText('1 cards in rotation', { exact: false })).toBeVisible()
})
