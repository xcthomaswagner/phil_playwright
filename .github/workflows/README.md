# CI/CD Workflows

This directory contains GitHub Actions workflows for automated testing of the AHA My Life Check test suite.

## Workflows

### 1. `playwright.yml` - Full Test Suite

**Trigger:** Push to main/master/develop, Pull Requests, Manual dispatch

**Jobs:**
- **test** - Runs all tests in parallel using sharding (4 shards)
- **test-individual-browsers** - Tests across Chromium, Firefox, and WebKit
- **visual-regression** - Validates visual regression tests
- **performance** - Runs performance benchmarks
- **merge-reports** - Combines all test reports and posts results to PR

**Features:**
- Parallel execution with test sharding for speed
- Cross-browser testing
- Visual regression validation
- Performance tracking
- Automated PR comments with results
- 30-day retention for reports
- 7-day retention for test artifacts

**Duration:** ~30-60 minutes (with parallelization)

### 2. `quick-check.yml` - Fast Feedback

**Trigger:** Push to feature branches, PR opened/updated

**Jobs:**
- **quick-test** - Runs only individual step tests on Chromium

**Features:**
- Fastest feedback (~5-15 minutes)
- Chromium-only for speed
- PR comment with quick results
- Minimal resource usage

**Duration:** ~5-15 minutes

## Workflow Strategy

```
Feature Branch Push
    ↓
Quick Check (Chromium only)
    ↓
PR Created
    ↓
Quick Check + Full Suite (all browsers)
    ↓
Merge to Main
    ↓
Full Suite + Visual Regression + Performance
```

## Configuration

### Timeout Settings
- Full test suite: 60 minutes
- Quick check: 15 minutes
- Performance tests: 30 minutes

### Parallel Execution
Tests are split into 4 shards for faster execution:
- Shard 1/4: ~25% of tests
- Shard 2/4: ~25% of tests
- Shard 3/4: ~25% of tests
- Shard 4/4: ~25% of tests

### Browsers
- **Quick Check:** Chromium only
- **Full Suite:** Chromium, Firefox, WebKit

### Artifacts
- **Test Reports:** 30 days retention
- **Test Results:** 7 days retention
- **Performance Benchmarks:** 30 days retention
- **Visual Diffs:** 7 days (only on failure)

## Local Testing Before Push

Run these commands locally to catch issues early:

```bash
# Fast check (matches quick-check.yml)
npm run test:individual

# Cross-browser check
npm run test:all-browsers

# Visual regression
npm run test:visual

# Performance
npm run test:performance

# Full suite
npm test
```

## Setting Up in Your Repository

1. **Add secrets (if needed):**
   - Go to Settings → Secrets and variables → Actions
   - Add any required secrets (not needed for this project)

2. **Enable Actions:**
   - Go to Actions tab
   - Enable workflows if prompted

3. **Configure branch protection (recommended):**
   ```
   Settings → Branches → Add rule

   Branch name pattern: main
   ☑ Require status checks to pass before merging
   ☑ Require branches to be up to date before merging

   Status checks:
   - test
   - test-individual-browsers
   - visual-regression
   - quick-test (optional)
   ```

4. **Merge strategy:**
   - Recommended: Squash and merge
   - This keeps the main branch history clean

## Viewing Results

### PR Comments
Workflows automatically post results to PRs:
- Quick check results appear within minutes
- Full test results appear after all jobs complete

### Actions Tab
- View detailed logs for each workflow run
- Download artifacts (reports, screenshots, videos)
- Re-run failed jobs if needed

### Artifacts
Download from the Actions run summary:
- `merged-playwright-report`: Combined HTML report
- `test-results-*`: Screenshots, videos, traces
- `performance-benchmarks`: Performance metrics JSON
- `visual-regression-diffs`: Visual differences (if any)

## Troubleshooting

### Tests fail in CI but pass locally
1. Check browser versions match
2. Verify network conditions (CI might be slower)
3. Check for timing issues (add waits if needed)
4. Review CI logs for specific errors

### Visual regression failures
1. Download the diff artifacts
2. Review the visual changes
3. If intentional, update snapshots:
   ```bash
   npm run test:visual:update
   git add tests/*-snapshots/
   git commit -m "Update visual snapshots"
   ```

### Performance test failures
1. Check if CI environment is slower
2. Adjust thresholds in `tests/performance.spec.js`
3. Consider CI environment limitations

### Timeout errors
1. Increase timeout in workflow file
2. Optimize slow tests
3. Add more shards for parallelization

## Cost Optimization

GitHub Actions provides 2,000 free minutes/month for public repos, 3,000 for Pro accounts.

**Current usage per run:**
- Quick check: ~5 minutes
- Full suite: ~60 minutes (divided across parallel jobs)

**Tips to reduce costs:**
- Use quick-check for feature branches
- Full suite only on main/PR to main
- Optimize test execution time
- Use caching effectively (already configured)

## Monitoring

Track workflow health:
1. **Success rate:** Check Actions tab
2. **Duration trends:** Monitor run times
3. **Flaky tests:** Tests that fail intermittently
4. **Performance:** Review benchmark trends

## Maintenance

**Weekly:**
- Review failed runs
- Update flaky tests
- Check artifact storage usage

**Monthly:**
- Review performance benchmarks
- Update dependencies if needed
- Prune old artifacts if needed

**Quarterly:**
- Update Playwright version
- Review and optimize workflows
- Update browser versions

## Security

- ✅ No secrets required for this project
- ✅ Workflows use official GitHub Actions
- ✅ Dependencies installed from npm (verified packages)
- ✅ No external service integrations
- ⚠️ Be cautious with workflow permissions if modified

## Support

For issues with workflows:
1. Check workflow logs in Actions tab
2. Review this documentation
3. Check Playwright documentation
4. GitHub Actions documentation

## Contributing

When modifying workflows:
1. Test changes on a feature branch first
2. Use `workflow_dispatch` for manual testing
3. Document any new jobs or steps
4. Update this README accordingly
