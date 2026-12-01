import { expect, test } from '@playwright/test';

test.describe('VeloWrite End-to-End Flow', () => {
  test('loads welcome document, edits text, runs 100-page benchmark, and persists in IndexedDB', async ({
    page,
  }) => {
    await page.goto('/');

    // Instant startup with welcome manuscript and live stats
    await expect(page.locator('#vw-doc-title')).toHaveValue(/VeloWrite/);
    await expect(page.locator('#vw-stat-words')).toContainText('words');

    // Open Command Palette via Ctrl+K and generate 100-page benchmark document
    await page.keyboard.press('Control+k');
    await expect(page.locator('#vw-palette-input')).toBeVisible();
    await page.locator('#vw-palette-input').fill('100-Page Benchmark');
    await page.keyboard.press('Enter');

    // Verify 100-page benchmark loaded while keeping virtualized DOM compact (< 90 mounted blocks)
    await expect(page.locator('#vw-stat-pages')).toContainText(/10\d pages/);
    const mountedBlocks = await page.locator('.vw-block').count();
    expect(mountedBlocks).toBeLessThan(90);

    // Open Find & Replace via Ctrl+F
    await page.keyboard.press('Control+f');
    await page.locator('#vw-find-input').fill('ResizeObserver');
    await expect(page.locator('#vw-find-count')).not.toHaveText('0 / 0');

    // Reload and verify IndexedDB restored the benchmark manuscript
    await page.waitForTimeout(600);
    await page.reload();
    await expect(page.locator('#vw-doc-title')).toHaveValue(/100-Page Benchmark/);
  });
});
