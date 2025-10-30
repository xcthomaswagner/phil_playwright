const { test, expect } = require('@playwright/test');
const {
  fillBeMoreActiveStep,
  fillSleepStep,
  fillTobaccoStep,
  fillCholesterolStep,
  clickContinueButton,
} = require('../helpers/form-helpers');

test.describe('Visual Regression Tests', () => {
  test('should match screenshot of landing page', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Wait for content to load
    await expect(page.locator('text=Directions')).toBeVisible();

    // Take screenshot and compare
    await expect(page).toHaveScreenshot('landing-page.png', {
      fullPage: true,
      maxDiffPixels: 100, // Allow small differences
    });
  });

  test('should match screenshot of Step 1: Be More Active', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.locator('button:has-text("Continue")').click();
    await page.waitForTimeout(2000);

    // Verify we're on step 1
    await expect(page.locator('input[name="moderatePhysicalActivity"]')).toBeVisible();

    await expect(page).toHaveScreenshot('step-1-be-more-active.png', {
      fullPage: true,
      maxDiffPixels: 100,
    });
  });

  test('should match screenshot of Step 2: Get Healthy Sleep', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.locator('button:has-text("Continue")').click();
    await page.waitForTimeout(2000);

    await fillBeMoreActiveStep(page, 150, 75);
    await clickContinueButton(page);

    await expect(page.locator('input[name="hoursOfSleep"]')).toBeVisible();

    await expect(page).toHaveScreenshot('step-2-get-healthy-sleep.png', {
      fullPage: true,
      maxDiffPixels: 100,
    });
  });

  test('should match screenshot of Step 3: Quit Tobacco', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.locator('button:has-text("Continue")').click();
    await page.waitForTimeout(2000);

    await fillBeMoreActiveStep(page, 150, 75);
    await clickContinueButton(page);

    await fillSleepStep(page, 8);
    await clickContinueButton(page);

    await expect(page.locator('input[name="tobaccoUsage"]').first()).toBeVisible();

    await expect(page).toHaveScreenshot('step-3-quit-tobacco.png', {
      fullPage: true,
      maxDiffPixels: 100,
    });
  });

  test('should match screenshot of Step 4: Control Cholesterol', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.locator('button:has-text("Continue")').click();
    await page.waitForTimeout(2000);

    await fillBeMoreActiveStep(page, 150, 75);
    await clickContinueButton(page);

    await fillSleepStep(page, 8);
    await clickContinueButton(page);

    await fillTobaccoStep(page, 'NeverUsed', false);
    await clickContinueButton(page);

    await expect(page.locator('input[name="hasHighCholesterol"]').first()).toBeVisible();

    await expect(page).toHaveScreenshot('step-4-control-cholesterol.png', {
      fullPage: true,
      maxDiffPixels: 100,
    });
  });

  test.describe('Filled Form States', () => {
    test('should match filled Step 1', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await page.locator('button:has-text("Continue")').click();
      await page.waitForTimeout(2000);

      await fillBeMoreActiveStep(page, 150, 75);

      await expect(page).toHaveScreenshot('step-1-filled.png', {
        fullPage: true,
        maxDiffPixels: 100,
      });
    });

    test('should match filled Step 2', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await page.locator('button:has-text("Continue")').click();
      await page.waitForTimeout(2000);

      await fillBeMoreActiveStep(page, 150, 75);
      await clickContinueButton(page);

      await fillSleepStep(page, 8);

      await expect(page).toHaveScreenshot('step-2-filled.png', {
        fullPage: true,
        maxDiffPixels: 100,
      });
    });
  });

  test.describe('Progress Bar Visual Tests', () => {
    test('should show correct progress indicator at each step', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await page.locator('button:has-text("Continue")').click();
      await page.waitForTimeout(2000);

      // Step 1 progress
      const progressBar1 = page.locator('[role="progressbar"], .progress, [class*="progress"]').first();
      await expect(progressBar1).toBeVisible();

      await fillBeMoreActiveStep(page, 150, 75);
      await clickContinueButton(page);

      // Step 2 progress
      await page.waitForTimeout(1000);
      await expect(page.locator('input[name="hoursOfSleep"]')).toBeVisible();

      await fillSleepStep(page, 8);
      await clickContinueButton(page);

      // Step 3 progress
      await page.waitForTimeout(1000);
      await expect(page.locator('input[name="tobaccoUsage"]').first()).toBeVisible();

      await fillTobaccoStep(page, 'NeverUsed', false);
      await clickContinueButton(page);

      // Step 4 progress
      await page.waitForTimeout(1000);
      await expect(page.locator('input[name="hasHighCholesterol"]').first()).toBeVisible();

      // Take screenshot of progress at step 4
      await expect(page).toHaveScreenshot('progress-step-4.png', {
        fullPage: false,
        clip: { x: 0, y: 0, width: 1280, height: 200 }, // Just the top portion with progress
        maxDiffPixels: 100,
      });
    });
  });
});
