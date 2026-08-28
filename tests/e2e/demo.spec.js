import { test, expect } from '@playwright/test';

test('runs the baseline replay and exposes evidence', async ({ page }) => {
  await page.goto('/demo');
  await page.getByRole('button', { name: 'PLAY RECORDING' }).click();
  await expect(page.getByText('ORCHESTRATOR · FINAL DIRECTIVE')).toBeVisible({ timeout: 20000 });
  await page.getByText('Full Stage 1 reasoning trace').first().click();
  await expect(page.locator('.reasoning-trace').filter({ hasText: 'STAGE 1 ANALYSIS' }).first()).toBeVisible();
});

test('editing a preset forces live mode', async ({ page }) => {
  await page.goto('/demo');
  const budget = page.getByLabel('Budget');
  await budget.fill('46');
  await expect(page.getByText('Custom inputs switched this run to Live mode.')).toBeVisible();
  await expect(page.getByRole('button', { name: '▶ Replay' })).toBeDisabled();
});

test('all replay presets produce a directive', async ({ page }) => {
  for (const preset of ['Growth Push', 'Capital Discipline']) {
    await page.goto('/demo');
    await page.getByLabel('SCENARIO PRESET').selectOption({ label: preset });
    await page.getByRole('button', { name: 'PLAY RECORDING' }).click();
    await expect(page.getByText('A sequenced operating decision.')).toBeVisible({ timeout: 20000 });
  }
});
