# AHA My Life Check - Playwright Test Suite

Comprehensive automated testing suite for the American Heart Association's "My Life Check" health assessment application at https://aha-sepia.vercel.app/

## Overview

This test suite is designed to handle the complexities of the SPA including:
- Custom styled form inputs with dynamic IDs
- Hidden screen-reader-only elements
- Multi-step form workflow with 8 health categories
- Radio buttons with label-based interaction
- Form validation and state persistence

## Project Structure

```
.
├── tests/
│   ├── complete-flow.spec.js      # End-to-end complete flow tests
│   ├── individual-steps.spec.js   # Tests for each form step
│   └── validation.spec.js         # Validation and edge case tests
├── helpers/
│   └── form-helpers.js            # Reusable form interaction utilities
├── playwright.config.js           # Playwright configuration
└── package.json                   # Dependencies and scripts
```

## Installation

```bash
npm install
npx playwright install
```

## Running Tests

### Run all tests (headless)
```bash
npm test
```

### Run tests with visible browser
```bash
npm run test:headed
```

### Run specific test suites
```bash
npm run test:complete      # Complete flow tests
npm run test:individual    # Individual step tests
npm run test:validation    # Validation tests
```

### Debug mode
```bash
npm run test:debug
```

### Interactive UI mode
```bash
npm run test:ui
```

### View test report
```bash
npm run report
```

## Test Categories

### 1. Complete Flow Tests (`complete-flow.spec.js`)

Tests the entire health assessment from start to finish:
- **Complete Assessment**: Full flow through all 8 health categories with valid data
- **Back Navigation**: Tests navigating backward through completed steps
- **Data Persistence**: Verifies form values persist when navigating back

### 2. Individual Step Tests (`individual-steps.spec.js`)

Tests each health category step individually:

**Step 1: Be More Active**
- Moderate and vigorous physical activity inputs
- Accepts zero values (0 is OK)
- Handles large values
- Field validation

**Step 2: Get Healthy Sleep**
- Hours of sleep input
- Accepts range of values (low to high)
- Input validation

**Step 3: Quit Tobacco**
- Tobacco usage radio buttons (Current User, Former User, Never Used)
- Living with smokers radio buttons (Yes/No)
- Label visibility and interaction

### 3. Validation Tests (`validation.spec.js`)

Comprehensive validation and edge case testing:

**Required Field Validation**
- Prevents progression without required fields
- Handles partial form completion

**Number Input Validation**
- Negative numbers
- Decimal numbers
- Very large numbers
- Boundary conditions

**Radio Button Validation**
- Requires selection before progression
- Single selection enforcement
- Label-based interaction

**Browser Navigation**
- Page reload behavior
- Browser back button handling
- Form state management

**Accessibility**
- ARIA labels
- Screen reader support
- Keyboard navigation

**Performance & Reliability**
- Rapid clicking protection
- Slow network handling
- Race condition prevention

## Helper Functions

The `helpers/form-helpers.js` module provides robust utilities:

### Form Interaction
- `fillNumberInput(page, inputName, value)` - Fill number inputs with retry logic
- `clickRadioByLabel(page, radioId)` - Click custom styled radio buttons via labels
- `clickRadioByValue(page, name, value)` - Select radio by name and value
- `clickContinueButton(page)` - Click the visible Continue button (bypasses sr-only buttons)
- `clickSubmitButton(page)` - Click Submit on final step

### Navigation & Waiting
- `waitForStep(page, expectedInputName)` - Wait for specific form step to load
- `isOnResultsPage(page)` - Check if assessment is complete
- `getCurrentStepNumber(page)` - Get current progress through assessment

### Pre-built Step Functions
- `fillBeMoreActiveStep(page, moderate, vigorous)` - Complete activity step
- `fillSleepStep(page, hours)` - Complete sleep step
- `fillTobaccoStep(page, status, liveWithSmokers)` - Complete tobacco step

### Debugging
- `debugScreenshot(page, name)` - Take timestamped screenshots for debugging

## Key Implementation Details

### Handling Custom Styled Inputs

The application uses custom styled radio buttons where the actual input is hidden and labels provide the clickable interface:

```javascript
// Instead of clicking the radio directly:
await page.locator('#radioButton').click(); // Won't work!

// Click the associated label:
await page.locator('label[for="radioButton"]').click(); // Works!
```

### Handling Hidden Screen-Reader Elements

Some buttons are duplicated - one visible, one for screen readers:

```javascript
// Select only visible Continue button:
await page.locator('button.CvhButton:has-text("Continue")').click();

// Not: button:has-text("Continue") - might find sr-only button
```

### Dynamic Form Flow

The application is a single-page app with dynamic content:

```javascript
// Always wait after navigation:
await clickContinueButton(page);
await page.waitForTimeout(2000); // Allow transition to complete

// Verify you're on expected step:
await expect(page.locator('input[name="expectedField"]')).toBeVisible();
```

## Configuration

The `playwright.config.js` includes:
- Single worker to prevent race conditions
- Retry logic for flaky tests
- Video and screenshot capture on failure
- Trace retention for debugging
- 15s action timeout, 30s navigation timeout

## Continuous Integration

Recommended CI configuration:

```yaml
- name: Install dependencies
  run: npm ci

- name: Install Playwright Browsers
  run: npx playwright install --with-deps

- name: Run tests
  run: npm test

- name: Upload test report
  uses: actions/upload-artifact@v3
  if: always()
  with:
    name: playwright-report
    path: playwright-report/
```

## Known Issues & Workarounds

### Issue: Radio buttons not clickable
**Workaround**: Click the label element instead using `clickRadioByLabel()` helper

### Issue: Continue button timeout
**Workaround**: Use `{ force: true }` option and ensure form validation is satisfied

### Issue: Form validation preventing progression
**Workaround**: Ensure all required fields are filled; use `fillNumberInput()` which includes blur events

### Issue: Dynamic IDs changing between sessions
**Workaround**: Use name attributes and semantic selectors instead of IDs

## Maintenance

### Adding Tests for New Steps

1. Identify the step's unique form fields
2. Create helper function in `form-helpers.js`:
   ```javascript
   async function fillNewStep(page, param1, param2) {
     await waitForStep(page, 'uniqueFieldName');
     await fillNumberInput(page, 'field1', param1);
     await clickRadioByValue(page, 'field2', param2);
   }
   ```

3. Add tests in appropriate spec file
4. Export and use the helper in tests

### Debugging Failing Tests

1. Run in headed mode: `npm run test:headed`
2. Run in debug mode: `npm run test:debug`
3. Check screenshots in `test-results/`
4. Review traces with `npx playwright show-trace trace.zip`
5. Add `debugScreenshot()` calls in test code

## Support

For issues or questions:
1. Check test output and screenshots
2. Review helper function implementations
3. Verify application hasn't changed structure
4. Use Playwright Inspector for step-by-step debugging

## License

ISC
