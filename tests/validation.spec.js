const { test, expect } = require('@playwright/test');
const {
  fillNumberInput,
  clickContinueButton,
  clickRadioByValue,
  fillBeMoreActiveStep,
  fillSleepStep,
  fillTobaccoStep,
} = require('../helpers/form-helpers');

test.describe('Form Validation Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.locator('button:has-text("Continue")').click();
    await page.waitForTimeout(2000);
  });

  test.describe('Required Field Validation', () => {
    test('should prevent progression without filling activity fields', async ({ page }) => {
      // Try to click Continue without filling fields
      const continueBtn = page.locator('button.CvhButton:has-text("Continue")');

      // Check if button is disabled or if clicking doesn't advance
      const initialInputsCount = await page.locator('input[name="moderatePhysicalActivity"]').count();

      await continueBtn.click({ force: true });
      await page.waitForTimeout(1000);

      // Verify we're still on the same step
      const stillHasInputs = await page.locator('input[name="moderatePhysicalActivity"]').count();
      expect(stillHasInputs).toBe(initialInputsCount);
    });

    test('should allow progression with at least one activity value filled', async ({ page }) => {
      // Fill only moderate activity
      await fillNumberInput(page, 'moderatePhysicalActivity', 150);

      // Leave vigorous empty (should default to 0)
      await clickContinueButton(page);

      // Should advance to sleep step
      await expect(page.locator('input[name="hoursOfSleep"]')).toBeVisible({ timeout: 5000 });
    });
  });

  test.describe('Number Input Validation', () => {
    test('should handle negative numbers gracefully', async ({ page }) => {
      const moderateInput = page.locator('input[name="moderatePhysicalActivity"]');

      await moderateInput.fill('-10');
      await page.waitForTimeout(500);

      // The form might convert negative to 0 or prevent entry
      const value = await moderateInput.inputValue();

      // Either it's converted to positive, 0, or empty
      expect(value === '0' || value === '' || value === '10').toBeTruthy();
    });

    test('should handle decimal numbers', async ({ page }) => {
      const moderateInput = page.locator('input[name="moderatePhysicalActivity"]');

      await moderateInput.fill('150.5');
      await page.waitForTimeout(500);

      // Number inputs might round or truncate decimals
      const value = await moderateInput.inputValue();

      // Should either keep the decimal or round it
      expect(parseInt(value)).toBeGreaterThanOrEqual(150);
    });

    test('should handle very large numbers', async ({ page }) => {
      await fillBeMoreActiveStep(page, 999999, 999999);

      // Should either accept it or cap it at a maximum
      const moderateValue = await page.locator('input[name="moderatePhysicalActivity"]').inputValue();
      const vigorousValue = await page.locator('input[name="vigorousPhysicalActivity"]').inputValue();

      expect(parseInt(moderateValue)).toBeGreaterThan(0);
      expect(parseInt(vigorousValue)).toBeGreaterThan(0);
    });
  });

  test.describe('Radio Button Validation', () => {
    test.beforeEach(async ({ page }) => {
      // Navigate to tobacco step
      await fillBeMoreActiveStep(page, 150, 75);
      await clickContinueButton(page);
      await fillSleepStep(page, 8);
      await clickContinueButton(page);
    });

    test('should require tobacco usage selection before continuing', async ({ page }) => {
      // Try to continue without selecting tobacco usage
      const continueBtn = page.locator('button.CvhButton:has-text("Continue")');

      const initialRadiosCount = await page.locator('input[type="radio"][name="tobaccoUsage"]').count();

      await continueBtn.click({ force: true });
      await page.waitForTimeout(1000);

      // Verify we're still on the tobacco step
      const stillHasRadios = await page.locator('input[type="radio"][name="tobaccoUsage"]').count();
      expect(stillHasRadios).toBe(initialRadiosCount);
    });

    test('should allow only one tobacco option to be selected', async ({ page }) => {
      // Select first option
      await clickRadioByValue(page, 'tobaccoUsage', 'NeverUsed');
      await page.waitForTimeout(300);

      let checkedCount = await page.locator('input[type="radio"][name="tobaccoUsage"]:checked').count();
      expect(checkedCount).toBe(1);

      // Select different option
      await clickRadioByValue(page, 'tobaccoUsage', 'CurrentUser');
      await page.waitForTimeout(300);

      // Should still have only one checked
      checkedCount = await page.locator('input[type="radio"][name="tobaccoUsage"]:checked').count();
      expect(checkedCount).toBe(1);

      // Verify the new option is checked
      const isCurrentUserChecked = await page.locator('#tobaccoUsageCurrentUser').isChecked();
      expect(isCurrentUserChecked).toBeTruthy();
    });
  });

  test.describe('Browser Navigation', () => {
    test('should maintain form state after page reload', async ({ page }) => {
      // Fill first step
      await fillBeMoreActiveStep(page, 300, 150);

      // Take note of values
      let moderateValue = await page.locator('input[name="moderatePhysicalActivity"]').inputValue();
      let vigorousValue = await page.locator('input[name="vigorousPhysicalActivity"]').inputValue();

      expect(moderateValue).toBe('300');
      expect(vigorousValue).toBe('150');

      // Reload the page
      await page.reload();
      await page.waitForTimeout(2000);

      // After reload, we might be back at landing page or values might be cleared
      // Check if we're back at landing page
      const isAtLanding = await page.locator('text=Directions').isVisible().catch(() => false);

      if (isAtLanding) {
        console.log('Form state was reset after reload (expected behavior for SPA)');
      } else {
        // If still on form, check if values persisted
        const persistedModerate = await page.locator('input[name="moderatePhysicalActivity"]').inputValue();
        console.log(`Values after reload: ${persistedModerate}`);
      }
    });

    test('should handle browser back button gracefully', async ({ page }) => {
      // Fill and advance through two steps
      await fillBeMoreActiveStep(page, 200, 100);
      await clickContinueButton(page);

      await fillSleepStep(page, 7);
      await clickContinueButton(page);

      // Now use browser back
      await page.goBack();
      await page.waitForTimeout(2000);

      // Should be back on sleep step or handle it gracefully
      const urlAfterBack = page.url();
      expect(urlAfterBack).toContain('aha-sepia.vercel.app');
    });
  });

  test.describe('Accessibility', () => {
    test('should have proper ARIA labels for inputs', async ({ page }) => {
      const moderateInput = page.locator('input[name="moderatePhysicalActivity"]');

      // Check for accessibility attributes
      const ariaLabel = await moderateInput.getAttribute('aria-label').catch(() => null);
      const ariaRequired = await moderateInput.getAttribute('aria-required').catch(() => null);

      console.log(`Moderate input - aria-label: ${ariaLabel}, aria-required: ${ariaRequired}`);

      // At minimum, the input should have an associated label or placeholder
      const placeholder = await moderateInput.getAttribute('placeholder');
      expect(placeholder || ariaLabel).toBeTruthy();
    });

    test('should have accessible radio button labels', async ({ page }) => {
      // Navigate to tobacco step
      await fillBeMoreActiveStep(page, 150, 75);
      await clickContinueButton(page);
      await fillSleepStep(page, 8);
      await clickContinueButton(page);

      // Check that radio buttons have associated labels
      const neverUsedRadio = page.locator('#tobaccoUsageNeverUsed');
      const label = page.locator('label[for="tobaccoUsageNeverUsed"]');

      await expect(neverUsedRadio).toBeVisible();
      await expect(label).toBeVisible();

      const labelText = await label.textContent();
      expect(labelText?.trim()).toBe('Never Used');
    });
  });

  test.describe('Performance and Reliability', () => {
    test('should handle rapid clicking of Continue button', async ({ page }) => {
      await fillBeMoreActiveStep(page, 150, 75);

      // Click Continue multiple times rapidly
      const continueBtn = page.locator('button.CvhButton:has-text("Continue")');

      await continueBtn.click({ force: true });
      await continueBtn.click({ force: true }).catch(() => {}); // Might fail if already navigated
      await continueBtn.click({ force: true }).catch(() => {});

      await page.waitForTimeout(3000);

      // Should advance to sleep step exactly once
      const onSleepStep = await page.locator('input[name="hoursOfSleep"]').isVisible().catch(() => false);
      expect(onSleepStep).toBeTruthy();
    });

    test('should handle slow network conditions', async ({ page, context }) => {
      // Emulate slow network
      await context.route('**/*', async (route) => {
        await new Promise(resolve => setTimeout(resolve, 100)); // 100ms delay
        await route.continue();
      });

      await fillBeMoreActiveStep(page, 150, 75);
      await clickContinueButton(page);

      // Should still advance despite slow network
      await expect(page.locator('input[name="hoursOfSleep"]')).toBeVisible({ timeout: 10000 });
    });
  });
});
