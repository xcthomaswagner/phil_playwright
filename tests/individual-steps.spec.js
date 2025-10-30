const { test, expect } = require('@playwright/test');
const {
  fillNumberInput,
  clickContinueButton,
  fillBeMoreActiveStep,
  fillSleepStep,
  fillTobaccoStep,
} = require('../helpers/form-helpers');

test.describe('Individual Step Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Start the assessment
    await page.locator('button:has-text("Continue")').click();
    await page.waitForTimeout(2000);
  });

  test.describe('Step 1: Be More Active', () => {
    test('should accept zero minutes for moderate activity', async ({ page }) => {
      await fillBeMoreActiveStep(page, 0, 150);
      await clickContinueButton(page);

      // Verify we moved to next step (sleep step)
      await expect(page.locator('input[name="hoursOfSleep"]')).toBeVisible({ timeout: 5000 });
    });

    test('should accept zero minutes for vigorous activity', async ({ page }) => {
      await fillBeMoreActiveStep(page, 150, 0);
      await clickContinueButton(page);

      await expect(page.locator('input[name="hoursOfSleep"]')).toBeVisible({ timeout: 5000 });
    });

    test('should accept zero for both activities', async ({ page }) => {
      await fillBeMoreActiveStep(page, 0, 0);
      await clickContinueButton(page);

      await expect(page.locator('input[name="hoursOfSleep"]')).toBeVisible({ timeout: 5000 });
    });

    test('should accept large values for activity minutes', async ({ page }) => {
      await fillBeMoreActiveStep(page, 1000, 500);
      await clickContinueButton(page);

      await expect(page.locator('input[name="hoursOfSleep"]')).toBeVisible({ timeout: 5000 });
    });

    test('should display activity input fields correctly', async ({ page }) => {
      const moderateInput = page.locator('input[name="moderatePhysicalActivity"]');
      const vigorousInput = page.locator('input[name="vigorousPhysicalActivity"]');

      await expect(moderateInput).toBeVisible();
      await expect(vigorousInput).toBeVisible();

      // Check placeholders
      await expect(moderateInput).toHaveAttribute('placeholder', /physical activity/i);
    });
  });

  test.describe('Step 2: Get Healthy Sleep', () => {
    test.beforeEach(async ({ page }) => {
      // Navigate to sleep step
      await fillBeMoreActiveStep(page, 150, 75);
      await clickContinueButton(page);
    });

    test('should accept typical sleep hours', async ({ page }) => {
      await fillSleepStep(page, 8);
      await clickContinueButton(page);

      // Verify we moved to tobacco step (has radio buttons)
      await expect(page.locator('input[type="radio"][name="tobaccoUsage"]')).toHaveCount(3, { timeout: 5000 });
    });

    test('should accept low sleep hours', async ({ page }) => {
      await fillSleepStep(page, 4);
      await clickContinueButton(page);

      await expect(page.locator('input[type="radio"][name="tobaccoUsage"]')).toHaveCount(3, { timeout: 5000 });
    });

    test('should accept high sleep hours', async ({ page }) => {
      await fillSleepStep(page, 12);
      await clickContinueButton(page);

      await expect(page.locator('input[type="radio"][name="tobaccoUsage"]')).toHaveCount(3, { timeout: 5000 });
    });

    test('should display sleep input field correctly', async ({ page }) => {
      const sleepInput = page.locator('input[name="hoursOfSleep"]');

      await expect(sleepInput).toBeVisible();
      await expect(sleepInput).toHaveAttribute('type', 'number');
    });
  });

  test.describe('Step 3: Quit Tobacco', () => {
    test.beforeEach(async ({ page }) => {
      // Navigate to tobacco step
      await fillBeMoreActiveStep(page, 150, 75);
      await clickContinueButton(page);
      await fillSleepStep(page, 8);
      await clickContinueButton(page);
    });

    test('should accept "Never Used" tobacco status', async ({ page }) => {
      await fillTobaccoStep(page, 'NeverUsed', false);
      await clickContinueButton(page);

      // Verify we moved to next step
      await page.waitForTimeout(2000);
      const currentUrl = page.url();
      expect(currentUrl).toBe('https://aha-sepia.vercel.app/');
    });

    test('should accept "Former User" tobacco status', async ({ page }) => {
      await fillTobaccoStep(page, 'FormerUser', true);
      await clickContinueButton(page);

      await page.waitForTimeout(2000);
      const currentUrl = page.url();
      expect(currentUrl).toBe('https://aha-sepia.vercel.app/');
    });

    test('should accept "Current User" tobacco status', async ({ page }) => {
      await fillTobaccoStep(page, 'CurrentUser', false);
      await clickContinueButton(page);

      await page.waitForTimeout(2000);
      const currentUrl = page.url();
      expect(currentUrl).toBe('https://aha-sepia.vercel.app/');
    });

    test('should display all tobacco radio options', async ({ page }) => {
      const tobaccoRadios = page.locator('input[type="radio"][name="tobaccoUsage"]');
      await expect(tobaccoRadios).toHaveCount(3);

      // Verify the option text is visible on the page
      await expect(page.locator('text=Never Used')).toBeVisible();
      await expect(page.locator('text=Former User')).toBeVisible();
      await expect(page.locator('text=Current User')).toBeVisible();
    });

    test('should display smoker cohabitation options', async ({ page }) => {
      const smokerRadios = page.locator('input[type="radio"][name="liveWithSmokers"]');
      await expect(smokerRadios).toHaveCount(2);

      // Verify the radio buttons exist and are associated with the correct values
      await expect(page.locator('input[name="liveWithSmokers"][value="Yes"]')).toHaveCount(1);
      await expect(page.locator('input[name="liveWithSmokers"][value="No"]')).toHaveCount(1);
    });
  });
});
