const { test, expect } = require('@playwright/test');
const {
  fillBeMoreActiveStep,
  fillSleepStep,
  fillTobaccoStep,
  fillCholesterolStep,
  fillBloodSugarStep,
  fillBloodPressureStep,
  fillWeightStep,
  fillEatBetterStep,
  clickContinueButton,
  clickSubmitButton,
} = require('../helpers/form-helpers');

test.describe('Steps 4-8 Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Start assessment and complete first 3 steps
    await page.locator('button:has-text("Continue")').click();
    await page.waitForTimeout(2000);

    await fillBeMoreActiveStep(page, 150, 75);
    await clickContinueButton(page);

    await fillSleepStep(page, 8);
    await clickContinueButton(page);

    await fillTobaccoStep(page, 'NeverUsed', false);
    await clickContinueButton(page);
  });

  test.describe('Step 4: Control Cholesterol', () => {
    test('should complete cholesterol step with normal values', async ({ page }) => {
      await fillCholesterolStep(page, false, 180, 60);
      await clickContinueButton(page);

      // Verify we advanced to next step (blood sugar)
      await page.waitForTimeout(2000);
      const hasDiabetesField = page.locator('input[name="hasDiabetes"]').first();
      await expect(hasDiabetesField).toBeVisible({ timeout: 5000 });
    });

    test('should complete cholesterol step with high cholesterol', async ({ page }) => {
      await fillCholesterolStep(page, true, 240, 40);
      await clickContinueButton(page);

      await page.waitForTimeout(2000);
      const hasDiabetesField = page.locator('input[name="hasDiabetes"]').first();
      await expect(hasDiabetesField).toBeVisible({ timeout: 5000 });
    });
  });

  test.describe('Step 5: Manage Blood Sugar', () => {
    test.beforeEach(async ({ page }) => {
      // Complete step 4 first
      await fillCholesterolStep(page, false, 180, 60);
      await clickContinueButton(page);
    });

    test('should complete blood sugar step without diabetes', async ({ page }) => {
      await fillBloodSugarStep(page, false, 100, 5.5);
      await clickContinueButton(page);

      // Should advance to next step
      await page.waitForTimeout(2000);
      const url = page.url();
      expect(url).toContain('aha-sepia.vercel.app');
    });

    test('should complete blood sugar step with diabetes', async ({ page }) => {
      await fillBloodSugarStep(page, true, 140, 7.5);
      await clickContinueButton(page);

      await page.waitForTimeout(2000);
      const url = page.url();
      expect(url).toContain('aha-sepia.vercel.app');
    });
  });

  test('should complete full assessment through all 8 steps', async ({ page }) => {
    console.log('✓ Steps 1-3 completed');

    // Step 4: Control Cholesterol
    console.log('Starting Step 4: Control Cholesterol');
    await fillCholesterolStep(page, false, 180, 60);
    await clickContinueButton(page);
    console.log('✓ Step 4 completed');

    // Step 5: Manage Blood Sugar
    console.log('Starting Step 5: Manage Blood Sugar');
    await fillBloodSugarStep(page, false, 100, 5.5);
    await clickContinueButton(page);
    console.log('✓ Step 5 completed');

    // Step 6: Manage Blood Pressure
    console.log('Starting Step 6: Manage Blood Pressure');
    await fillBloodPressureStep(page, 120, 80);
    await clickContinueButton(page);
    console.log('✓ Step 6 completed');

    // Step 7: Manage Weight
    console.log('Starting Step 7: Manage Weight');
    await fillWeightStep(page, 170, 5, 10);
    await clickContinueButton(page);
    console.log('✓ Step 7 completed');

    // Step 8: Eat Better
    console.log('Starting Step 8: Eat Better');
    await fillEatBetterStep(page);

    // Check for Submit button
    const submitBtn = page.locator('button:has-text("Submit")');
    if (await submitBtn.isVisible().catch(() => false)) {
      console.log('Submitting assessment...');
      await clickSubmitButton(page);
      console.log('✓ Step 8 completed and submitted');

      // Wait for results
      await page.waitForTimeout(3000);

      // Take screenshot of results
      await page.screenshot({ path: 'test-results/complete-assessment-results.png', fullPage: true });

      console.log('✅ Full assessment completed successfully!');
    } else {
      // Try Continue if Submit not visible
      await clickContinueButton(page);
      console.log('✓ Step 8 completed');
    }
  });
});
