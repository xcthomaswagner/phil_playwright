/**
 * Helper utilities for interacting with the AHA My Life Check SPA
 * Handles dynamic IDs, custom styled inputs, and form validation
 */

/**
 * Fill a number input by name with retry logic
 * @param {import('@playwright/test').Page} page
 * @param {string} inputName - The name attribute of the input
 * @param {string|number} value - The value to fill
 */
async function fillNumberInput(page, inputName, value) {
  const input = page.locator(`input[name="${inputName}"]`);

  // Wait for input to be visible and enabled
  await input.waitFor({ state: 'visible', timeout: 10000 });

  // Clear and fill
  await input.clear();
  await input.fill(String(value));

  // Verify the value was set
  const actualValue = await input.inputValue();
  if (actualValue !== String(value)) {
    // Retry once
    await input.clear();
    await input.fill(String(value));
  }

  // Trigger blur event to ensure validation
  await input.blur();

  await page.waitForTimeout(300);
}

/**
 * Click a radio button by selecting its label
 * Handles custom styled radio buttons where the actual input is hidden
 * @param {import('@playwright/test').Page} page
 * @param {string} radioId - The ID of the radio input
 */
async function clickRadioByLabel(page, radioId) {
  // Try clicking the label first (most reliable for custom styled radios)
  const label = page.locator(`label[for="${radioId}"]`);

  if (await label.isVisible().catch(() => false)) {
    await label.click();
    await page.waitForTimeout(300);
    return;
  }

  // Fallback: try clicking the radio input directly with force
  const radio = page.locator(`#${radioId}`);
  await radio.click({ force: true });
  await page.waitForTimeout(300);
}

/**
 * Click a radio button by name and value
 * @param {import('@playwright/test').Page} page
 * @param {string} name - The name attribute
 * @param {string} value - The value to select
 */
async function clickRadioByValue(page, name, value) {
  const radioId = await page.locator(`input[name="${name}"][value="${value}"]`).getAttribute('id');
  if (radioId) {
    await clickRadioByLabel(page, radioId);
  }
}

/**
 * Click the visible Continue button (not the screen-reader-only one)
 * @param {import('@playwright/test').Page} page
 */
async function clickContinueButton(page) {
  // Target the visible Continue button
  const continueBtn = page.locator('button.CvhButton:has-text("Continue")');

  // Wait for it to be visible
  await continueBtn.waitFor({ state: 'visible', timeout: 10000 });

  // Click with force to bypass any overlays
  await continueBtn.click({ force: true });

  // Wait for navigation/transition
  await page.waitForTimeout(2000);
}

/**
 * Click the Submit button on the final step
 * @param {import('@playwright/test').Page} page
 */
async function clickSubmitButton(page) {
  const submitBtn = page.locator('button:has-text("Submit"):visible');
  await submitBtn.waitFor({ state: 'visible', timeout: 10000 });
  await submitBtn.click({ force: true });
  await page.waitForTimeout(3000);
}

/**
 * Wait for a specific step to load by checking for unique form elements
 * @param {import('@playwright/test').Page} page
 * @param {string} expectedInputName - Name of an input expected on this step
 */
async function waitForStep(page, expectedInputName) {
  // Use .first() to avoid strict mode violations for radio button groups
  await page.locator(`input[name="${expectedInputName}"]`).first().waitFor({
    state: 'visible',
    timeout: 15000
  });
  await page.waitForTimeout(1000);
}

/**
 * Check if we're on the results/completion page
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<boolean>}
 */
async function isOnResultsPage(page) {
  // Results page typically has different content - check for common indicators
  const hasResults = await page.locator('text=/score|result|recommendation/i').isVisible().catch(() => false);
  const noContinueButton = !(await page.locator('button:has-text("Continue")').isVisible().catch(() => false));

  return hasResults || noContinueButton;
}

/**
 * Get the current step number from the progress indicator
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<number>}
 */
async function getCurrentStepNumber(page) {
  // Count the number of active/completed progress indicators
  const activeSteps = await page.locator('[data-step-active="true"], [aria-current="step"]').count();
  return activeSteps > 0 ? activeSteps : 1;
}

/**
 * Take a debug screenshot with a descriptive name
 * @param {import('@playwright/test').Page} page
 * @param {string} name - Description for the screenshot
 */
async function debugScreenshot(page, name) {
  const timestamp = Date.now();
  const fileName = `debug-${name}-${timestamp}.png`;
  await page.screenshot({ path: fileName, fullPage: true });
  console.log(`Debug screenshot saved: ${fileName}`);
}

/**
 * Fill the "Be More Active" step (Step 1)
 * @param {import('@playwright/test').Page} page
 * @param {number} moderateMinutes
 * @param {number} vigorousMinutes
 */
async function fillBeMoreActiveStep(page, moderateMinutes = 150, vigorousMinutes = 75) {
  await waitForStep(page, 'moderatePhysicalActivity');
  await fillNumberInput(page, 'moderatePhysicalActivity', moderateMinutes);
  await fillNumberInput(page, 'vigorousPhysicalActivity', vigorousMinutes);
}

/**
 * Fill the "Get Healthy Sleep" step (Step 2)
 * @param {import('@playwright/test').Page} page
 * @param {number} hours
 */
async function fillSleepStep(page, hours = 8) {
  await waitForStep(page, 'hoursOfSleep');
  await fillNumberInput(page, 'hoursOfSleep', hours);
}

/**
 * Fill the "Quit Tobacco" step (Step 3)
 * @param {import('@playwright/test').Page} page
 * @param {string} tobaccoStatus - 'NeverUsed' | 'CurrentUser' | 'FormerUser'
 * @param {boolean} liveWithSmokers
 */
async function fillTobaccoStep(page, tobaccoStatus = 'NeverUsed', liveWithSmokers = false) {
  await waitForStep(page, 'tobaccoUsage');
  await clickRadioByValue(page, 'tobaccoUsage', tobaccoStatus);
  await clickRadioByValue(page, 'liveWithSmokers', liveWithSmokers ? 'Yes' : 'No');
}

/**
 * Fill the "Control Cholesterol" step (Step 4)
 * @param {import('@playwright/test').Page} page
 * @param {boolean} hasHighCholesterol
 * @param {number} totalCholesterol
 * @param {number} hdlCholesterol
 */
async function fillCholesterolStep(page, hasHighCholesterol = false, totalCholesterol = 180, hdlCholesterol = 60) {
  await waitForStep(page, 'hasHighCholesterol');
  await clickRadioByValue(page, 'hasHighCholesterol', hasHighCholesterol ? 'Yes' : 'No');

  // If has high cholesterol, there's a follow-up question about controlling it
  if (hasHighCholesterol) {
    await page.waitForTimeout(500);

    // Need to check at least one checkbox about controlling cholesterol
    // Try to find and check the first checkbox (likely medication or lifestyle changes)
    const checkboxes = await page.locator('input[type="checkbox"]').all();
    if (checkboxes.length > 0) {
      // Check the first checkbox option
      const firstCheckbox = checkboxes[0];
      const checkboxId = await firstCheckbox.getAttribute('id');
      if (checkboxId) {
        const label = page.locator(`label[for="${checkboxId}"]`);
        if (await label.isVisible().catch(() => false)) {
          await label.click({ force: true });
          await page.waitForTimeout(300);
        }
      }
    }
  }

  await fillNumberInput(page, 'totalCholesterol', totalCholesterol);
  await fillNumberInput(page, 'hdlCholesterol', hdlCholesterol);
}

/**
 * Fill the "Manage Blood Sugar" step (Step 5)
 * @param {import('@playwright/test').Page} page
 * @param {boolean} hasDiabetes
 * @param {number} fastingBloodGlucose
 * @param {number} a1c
 */
async function fillBloodSugarStep(page, hasDiabetes = false, fastingBloodGlucose = 100, a1c = 5.5) {
  await waitForStep(page, 'hasDiabetes');
  await clickRadioByValue(page, 'hasDiabetes', hasDiabetes ? 'Yes' : 'No');
  await fillNumberInput(page, 'fastingBloodGlucose', fastingBloodGlucose);
  await fillNumberInput(page, 'a1c', a1c);
}

/**
 * Fill the "Manage Blood Pressure" step (Step 6)
 * @param {import('@playwright/test').Page} page
 * @param {number} systolic
 * @param {number} diastolic
 */
async function fillBloodPressureStep(page, systolic = 120, diastolic = 80) {
  // Blood pressure fields might vary - check for common field names
  const systolicFields = ['systolicBloodPressure', 'systolic', 'topNumber'];
  const diastolicFields = ['diastolicBloodPressure', 'diastolic', 'bottomNumber'];

  // Try to find and fill systolic
  for (const fieldName of systolicFields) {
    const field = page.locator(`input[name="${fieldName}"]`);
    if (await field.isVisible().catch(() => false)) {
      await fillNumberInput(page, fieldName, systolic);
      break;
    }
  }

  // Try to find and fill diastolic
  for (const fieldName of diastolicFields) {
    const field = page.locator(`input[name="${fieldName}"]`);
    if (await field.isVisible().catch(() => false)) {
      await fillNumberInput(page, fieldName, diastolic);
      break;
    }
  }

  // Check for radio buttons about high blood pressure
  const hasHighBPRadio = page.locator('input[name="hasHighBloodPressure"]').first();
  if (await hasHighBPRadio.isVisible().catch(() => false)) {
    await clickRadioByValue(page, 'hasHighBloodPressure', 'No');
  }
}

/**
 * Fill the "Manage Weight" step (Step 7)
 * @param {import('@playwright/test').Page} page
 * @param {number} weight - in pounds
 * @param {number} heightFeet
 * @param {number} heightInches
 */
async function fillWeightStep(page, weight = 170, heightFeet = 5, heightInches = 10) {
  await page.waitForTimeout(1000);

  // Fill weight
  const weightFields = ['weight', 'bodyWeight', 'currentWeight'];
  for (const fieldName of weightFields) {
    const field = page.locator(`input[name="${fieldName}"]`);
    if (await field.isVisible().catch(() => false)) {
      await fillNumberInput(page, fieldName, weight);
      break;
    }
  }

  // Fill height - could be feet/inches or total inches
  const feetFields = ['heightFeet', 'feet'];
  const inchFields = ['heightInches', 'inches'];

  for (const fieldName of feetFields) {
    const field = page.locator(`input[name="${fieldName}"]`);
    if (await field.isVisible().catch(() => false)) {
      await fillNumberInput(page, fieldName, heightFeet);
      break;
    }
  }

  for (const fieldName of inchFields) {
    const field = page.locator(`input[name="${fieldName}"]`);
    if (await field.isVisible().catch(() => false)) {
      await fillNumberInput(page, fieldName, heightInches);
      break;
    }
  }
}

/**
 * Fill the "Eat Better" step (Step 8)
 * @param {import('@playwright/test').Page} page
 */
async function fillEatBetterStep(page) {
  await page.waitForTimeout(1000);

  // This step might have multiple questions about food groups
  // Fill any number inputs with reasonable values
  const numberInputs = await page.locator('input[type="number"]').all();

  for (const input of numberInputs) {
    const name = await input.getAttribute('name');
    if (name && await input.isVisible().catch(() => false)) {
      await input.fill('3'); // 3 servings is reasonable default
      await page.waitForTimeout(200);
    }
  }

  // Click first option in any radio groups
  const radioGroups = await page.evaluate(() => {
    const groups = {};
    document.querySelectorAll('input[type="radio"]').forEach(r => {
      if (!groups[r.name]) groups[r.name] = r.id;
    });
    return Object.values(groups);
  });

  for (const firstRadioId of radioGroups) {
    const label = page.locator(`label[for="${firstRadioId}"]`);
    if (await label.isVisible().catch(() => false)) {
      await label.click();
      await page.waitForTimeout(300);
    }
  }
}

module.exports = {
  fillNumberInput,
  clickRadioByLabel,
  clickRadioByValue,
  clickContinueButton,
  clickSubmitButton,
  waitForStep,
  isOnResultsPage,
  getCurrentStepNumber,
  debugScreenshot,
  fillBeMoreActiveStep,
  fillSleepStep,
  fillTobaccoStep,
  fillCholesterolStep,
  fillBloodSugarStep,
  fillBloodPressureStep,
  fillWeightStep,
  fillEatBetterStep,
};
