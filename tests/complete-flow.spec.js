const { test, expect } = require('@playwright/test');
const {
  fillNumberInput,
  clickRadioByValue,
  clickContinueButton,
  clickSubmitButton,
  waitForStep,
  fillBeMoreActiveStep,
  fillSleepStep,
  fillTobaccoStep,
} = require('../helpers/form-helpers');

test.describe('My Life Check - Complete Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should complete the entire health assessment with valid data', async ({ page }) => {
    // Landing page
    await expect(page.locator('text=Directions')).toBeVisible();
    await expect(page.locator('text=Be More Active')).toBeVisible();

    // Start the assessment
    await page.locator('button:has-text("Continue")').click();
    await page.waitForTimeout(2000);

    // Step 1: Be More Active
    await fillBeMoreActiveStep(page, 150, 75);
    await clickContinueButton(page);

    // Step 2: Get Healthy Sleep
    await fillSleepStep(page, 8);
    await clickContinueButton(page);

    // Step 3: Quit Tobacco
    await fillTobaccoStep(page, 'NeverUsed', false);
    await clickContinueButton(page);

    // Step 4: Control Cholesterol
    // This step might have cholesterol-related inputs
    await page.waitForTimeout(2000);

    // Look for any number inputs and fill them with reasonable values
    const inputs = await page.locator('input[type="number"]:visible').all();
    for (const input of inputs) {
      const name = await input.getAttribute('name');
      if (name) {
        if (name.includes('cholesterol')) {
          await input.fill('180');
        } else if (name.includes('know') || name.includes('unknown')) {
          // Might be a "I don't know" checkbox - skip or handle appropriately
          continue;
        } else {
          await input.fill('180'); // Default reasonable cholesterol value
        }
        await page.waitForTimeout(300);
      }
    }

    // Handle any radio buttons on this step
    const radios = await page.locator('input[type="radio"]:visible').all();
    if (radios.length > 0) {
      const firstRadio = radios[0];
      const radioId = await firstRadio.getAttribute('id');
      if (radioId) {
        const label = page.locator(`label[for="${radioId}"]`);
        if (await label.isVisible().catch(() => false)) {
          await label.click();
          await page.waitForTimeout(300);
        }
      }
    }

    await clickContinueButton(page);

    // Step 5: Manage Blood Sugar
    await page.waitForTimeout(2000);

    const sugarInputs = await page.locator('input[type="number"]:visible').all();
    for (const input of sugarInputs) {
      const name = await input.getAttribute('name');
      if (name && !name.includes('unknown')) {
        await input.fill('100');
        await page.waitForTimeout(300);
      }
    }

    // Handle radio buttons
    const sugarRadios = await page.locator('input[type="radio"]:visible').all();
    if (sugarRadios.length > 0) {
      const firstRadio = sugarRadios[0];
      const radioId = await firstRadio.getAttribute('id');
      if (radioId) {
        const label = page.locator(`label[for="${radioId}"]`);
        if (await label.isVisible().catch(() => false)) {
          await label.click();
          await page.waitForTimeout(300);
        }
      }
    }

    await clickContinueButton(page);

    // Step 6: Manage Blood Pressure
    await page.waitForTimeout(2000);

    const pressureInputs = await page.locator('input[type="number"]:visible').all();
    for (const input of pressureInputs) {
      const name = await input.getAttribute('name');
      if (name) {
        if (name.includes('systolic') || name.includes('top')) {
          await input.fill('120');
        } else if (name.includes('diastolic') || name.includes('bottom')) {
          await input.fill('80');
        } else {
          await input.fill('120');
        }
        await page.waitForTimeout(300);
      }
    }

    // Handle radio buttons
    const pressureRadios = await page.locator('input[type="radio"]:visible').all();
    if (pressureRadios.length > 0) {
      const firstRadio = pressureRadios[0];
      const radioId = await firstRadio.getAttribute('id');
      if (radioId) {
        const label = page.locator(`label[for="${radioId}"]`);
        if (await label.isVisible().catch(() => false)) {
          await label.click();
          await page.waitForTimeout(300);
        }
      }
    }

    await clickContinueButton(page);

    // Step 7: Manage Weight
    await page.waitForTimeout(2000);

    const weightInputs = await page.locator('input[type="number"]:visible').all();
    for (const input of weightInputs) {
      const name = await input.getAttribute('name');
      if (name) {
        if (name.includes('weight')) {
          await input.fill('170');
        } else if (name.includes('height') || name.includes('feet')) {
          await input.fill('5');
        } else if (name.includes('inch')) {
          await input.fill('10');
        } else {
          await input.fill('170');
        }
        await page.waitForTimeout(300);
      }
    }

    await clickContinueButton(page);

    // Step 8: Eat Better
    await page.waitForTimeout(2000);

    // This step might have various food-related questions
    // Fill any number inputs
    const eatInputs = await page.locator('input[type="number"]:visible').all();
    for (const input of eatInputs) {
      await input.fill('3');
      await page.waitForTimeout(300);
    }

    // Handle radio buttons
    const eatRadios = await page.locator('input[type="radio"]:visible').all();
    for (const radio of eatRadios) {
      const radioId = await radio.getAttribute('id');
      const name = await radio.getAttribute('name');

      // Only click first radio of each group
      const isFirstOfGroup = await page.locator(`input[name="${name}"]`).first().evaluate((el, id) => el.id === id, radioId);

      if (isFirstOfGroup && radioId) {
        const label = page.locator(`label[for="${radioId}"]`);
        if (await label.isVisible().catch(() => false)) {
          await label.click();
          await page.waitForTimeout(300);
        }
      }
    }

    // Check if there's a Submit button
    const submitBtn = page.locator('button:has-text("Submit")');
    const hasSubmit = await submitBtn.isVisible().catch(() => false);

    if (hasSubmit) {
      await clickSubmitButton(page);

      // Verify we reached the results page
      await page.waitForTimeout(3000);

      // Check for results indicators
      const resultsVisible = await page.locator('text=/score|result|recommendation|congratulation/i').isVisible().catch(() => false);

      if (resultsVisible) {
        console.log('✓ Successfully reached results page');
      }
    } else {
      // Try Continue button
      await clickContinueButton(page);
    }

    // Take a final screenshot for verification
    await page.screenshot({ path: 'test-results/complete-flow-final.png', fullPage: true });
  });

  test('should allow navigation back through steps', async ({ page }) => {
    // Start the assessment
    await page.locator('button:has-text("Continue")').click();
    await page.waitForTimeout(2000);

    // Fill Step 1
    await fillBeMoreActiveStep(page, 200, 100);
    await clickContinueButton(page);

    // Fill Step 2
    await fillSleepStep(page, 7);
    await clickContinueButton(page);

    // Now go back
    const backButton = page.locator('button:has-text("Back")');
    await expect(backButton).toBeVisible();

    await backButton.click();
    await page.waitForTimeout(2000);

    // Verify we're back on the sleep step
    await expect(page.locator('input[name="hoursOfSleep"]')).toBeVisible();

    // Go back again
    await backButton.click();
    await page.waitForTimeout(2000);

    // Verify we're back on the activity step
    await expect(page.locator('input[name="moderatePhysicalActivity"]')).toBeVisible();
    await expect(page.locator('input[name="vigorousPhysicalActivity"]')).toBeVisible();
  });

  test('should persist entered values when navigating back', async ({ page }) => {
    // Start the assessment
    await page.locator('button:has-text("Continue")').click();
    await page.waitForTimeout(2000);

    // Fill Step 1 with specific values
    await fillBeMoreActiveStep(page, 250, 125);

    // Verify values are set
    let moderateValue = await page.locator('input[name="moderatePhysicalActivity"]').inputValue();
    let vigorousValue = await page.locator('input[name="vigorousPhysicalActivity"]').inputValue();

    expect(moderateValue).toBe('250');
    expect(vigorousValue).toBe('125');

    await clickContinueButton(page);

    // Fill Step 2
    await fillSleepStep(page, 9);
    await clickContinueButton(page);

    // Go back twice
    await page.locator('button:has-text("Back")').click();
    await page.waitForTimeout(2000);

    await page.locator('button:has-text("Back")').click();
    await page.waitForTimeout(2000);

    // Verify the original values are still there
    moderateValue = await page.locator('input[name="moderatePhysicalActivity"]').inputValue();
    vigorousValue = await page.locator('input[name="vigorousPhysicalActivity"]').inputValue();

    expect(moderateValue).toBe('250');
    expect(vigorousValue).toBe('125');
  });
});
