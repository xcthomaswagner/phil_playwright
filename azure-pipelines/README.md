# Azure DevOps Pipeline Configuration

This directory contains Azure DevOps pipeline configurations for automated testing of the American Heart Association "My Life Check" SPA.

## Pipeline Overview

We provide two main pipelines:

1. **Full Test Suite** (`azure-pipelines.yml`) - Comprehensive testing with parallelization
2. **Quick Check** (`quick-check-pipeline.yml`) - Fast feedback for feature branches

## Pipeline Structure

### Full Test Suite (`azure-pipelines.yml`)

Multi-stage pipeline with parallel execution:

```
├── Test Stage (Parallel)
│   ├── TestShard1 (1/4)
│   ├── TestShard2 (2/4)
│   ├── TestShard3 (3/4)
│   └── TestShard4 (4/4)
│
├── CrossBrowser Stage (Parallel)
│   ├── Chromium
│   ├── Firefox
│   └── WebKit
│
├── VisualRegression Stage
│   └── Visual Tests
│
├── Performance Stage
│   └── Performance Benchmarks
│
└── Report Stage
    └── Merge & Publish Reports
```

**Triggers:**
- Pushes to `main`, `master`, `develop` branches
- Pull requests to `main`, `master`, `develop` branches
- Excludes: `*.md` files, `docs/*` directory

**Execution Time:** ~30-45 minutes (with parallelization)

### Quick Check Pipeline (`quick-check-pipeline.yml`)

Fast feedback loop for development:

```
└── QuickCheck Job
    ├── Install Node.js & Dependencies
    ├── Install Playwright (Chromium only)
    ├── Run Individual Step Tests
    └── Publish Results
```

**Triggers:**
- Feature branches (excludes `main`, `master`, `develop`)
- All pull requests

**Execution Time:** ~5-15 minutes

## Setup Instructions

### 1. Prerequisites

- Azure DevOps organization and project
- Repository connected to Azure DevOps
- Permissions to create pipelines

### 2. Import Pipelines

#### Option A: Azure DevOps UI

1. Navigate to **Pipelines** → **Create Pipeline**
2. Select your repository source (GitHub, Azure Repos, etc.)
3. Choose **Existing Azure Pipelines YAML file**
4. Select the pipeline file:
   - For full suite: `azure-pipelines/azure-pipelines.yml`
   - For quick check: `azure-pipelines/quick-check-pipeline.yml`
5. Click **Continue** → **Run**

#### Option B: Azure CLI

```bash
# Login to Azure DevOps
az login
az devops configure --defaults organization=https://dev.azure.com/YourOrg project=YourProject

# Create full test suite pipeline
az pipelines create \
  --name "Playwright Tests - Full Suite" \
  --repository YourRepo \
  --branch main \
  --yml-path azure-pipelines/azure-pipelines.yml

# Create quick check pipeline
az pipelines create \
  --name "Playwright Tests - Quick Check" \
  --repository YourRepo \
  --branch main \
  --yml-path azure-pipelines/quick-check-pipeline.yml
```

### 3. Configure Pipeline Variables

No secrets or variables are currently required. If you need to add environment-specific configuration:

1. Navigate to **Pipelines** → Select your pipeline → **Edit**
2. Click **Variables** (top right)
3. Add variables as needed:
   - `APP_URL` - Override default SPA URL
   - `TEST_TIMEOUT` - Override default timeout (120000ms)
   - `NODE_VERSION` - Override Node.js version (20.x)

### 4. Configure Branch Policies (Optional)

To require successful tests before merging:

1. Navigate to **Repos** → **Branches**
2. Click `...` next to your main branch → **Branch policies**
3. Under **Build Validation**, click **+** to add build policy
4. Select your pipeline
5. Configure policy:
   - **Path filter**: Leave empty or specify `**`
   - **Trigger**: Automatic
   - **Policy requirement**: Required
   - **Build expiration**: 12 hours

### 5. Service Connections (If Needed)

If your repository is on GitHub or external system:

1. Navigate to **Project Settings** → **Service connections**
2. Click **New service connection** → Select **GitHub** or appropriate type
3. Authorize access and name the connection
4. Update pipeline YAML if needed to reference the connection

## Reusable Templates

### `templates/test-steps.yml`

Parameterized template for test execution with sharding:

```yaml
parameters:
  - name: shard
    type: string
    default: '1/1'
  - name: artifactName
    type: string
    default: 'test-results'
```

**Usage:**
```yaml
steps:
  - template: templates/test-steps.yml
    parameters:
      shard: '1/4'
      artifactName: 'test-results-shard-1'
```

### `templates/browser-test-steps.yml`

Browser-specific testing template:

```yaml
parameters:
  - name: browser
    type: string
    values:
      - chromium
      - firefox
      - webkit
```

**Usage:**
```yaml
steps:
  - template: templates/browser-test-steps.yml
    parameters:
      browser: 'firefox'
```

## Pipeline Features

### Caching

Caches npm dependencies to speed up builds:

```yaml
- task: Cache@2
  displayName: 'Cache npm dependencies'
  inputs:
    key: 'npm | "$(Agent.OS)" | package-lock.json'
    path: '$(npm_config_cache)'
    restoreKeys: |
      npm | "$(Agent.OS)"
```

**Cache Hit:** Saves ~2-3 minutes per job
**Cache Miss:** Downloads and caches dependencies for next run

### Test Results Publishing

Automatically publishes test results to Azure DevOps:

```yaml
- task: PublishTestResults@2
  displayName: 'Publish test results'
  condition: always()
  inputs:
    testResultsFormat: 'JUnit'
    testResultsFiles: '**/test-results.xml'
    mergeTestResults: true
    failTaskOnFailedTests: false
```

**View Results:**
- Navigate to pipeline run → **Tests** tab
- See pass/fail statistics, flaky tests, test duration trends

### Artifact Publishing

Publishes test artifacts for debugging:

```yaml
- task: PublishBuildArtifacts@1
  displayName: 'Publish test artifacts'
  condition: always()
  inputs:
    pathToPublish: 'test-results'
    artifactName: 'test-results-shard-1'
```

**Available Artifacts:**
- `test-results-shard-*` - Individual shard results
- `chromium-results`, `firefox-results`, `webkit-results` - Browser-specific results
- `visual-regression-diffs` - Visual comparison failures
- `performance-benchmarks` - Performance metrics JSON
- `playwright-report-merged` - Combined HTML report

**Download Artifacts:**
1. Navigate to pipeline run
2. Click **Artifacts** (top right)
3. Download specific artifact or all

### Report Merging

Final stage merges all test results:

```yaml
- script: |
    echo "Merging test reports..."
    npx playwright merge-reports --reporter html $(System.ArtifactsDirectory)
    npx playwright merge-reports --reporter json $(System.ArtifactsDirectory) > merged-report.json
  displayName: 'Merge all test reports'
```

**Merged Outputs:**
- HTML report with full test details
- JSON report for programmatic analysis
- PowerShell summary with pass/fail statistics

## Comparison with GitHub Actions

| Feature | GitHub Actions | Azure DevOps |
|---------|---------------|--------------|
| Parallel Execution | Matrix strategy | Multiple jobs with dependsOn |
| Caching | actions/cache | Cache@2 task |
| Test Results | dorny/test-reporter | PublishTestResults@2 |
| Artifacts | actions/upload-artifact | PublishBuildArtifacts@1 |
| Reusable Workflows | Composite actions | Template files |
| Triggers | on: push/pull_request | trigger: branches/pr |
| Syntax | YAML with GitHub expressions | YAML with ADO expressions |

**Migration Notes:**
- ADO uses `${{ parameters.x }}` for template parameters
- ADO uses `$(Variable)` for pipeline variables
- ADO stages run sequentially by default (use `dependsOn: []` for parallel)
- ADO jobs within a stage run in parallel by default

## Viewing Results

### Test Results

1. Navigate to pipeline run
2. Click **Tests** tab
3. View:
   - Total pass/fail count
   - Test duration trends
   - Flaky test detection
   - Individual test details

### HTML Reports

1. Navigate to pipeline run
2. Click **Artifacts** button
3. Download `playwright-report-merged`
4. Extract and open `index.html` in browser

### Performance Metrics

1. Download `performance-benchmarks` artifact
2. Open `performance-benchmarks.json`
3. Analyze metrics:
   - `pageLoad` - Initial page load time
   - `step1Fill` - Time to fill Step 1 form
   - `stepNavigation` - Navigation between steps
   - `fullFlow` - Complete 8-step flow time

### Visual Regression Diffs

1. If visual tests fail, download `visual-regression-diffs` artifact
2. Review screenshots:
   - `*-expected.png` - Baseline screenshot
   - `*-actual.png` - Current screenshot
   - `*-diff.png` - Pixel difference visualization

## Troubleshooting

### Pipeline Not Triggering

**Issue:** Pipeline doesn't run on push/PR

**Solutions:**
1. Check trigger configuration in YAML matches your branch name
2. Verify branch policies don't block the trigger
3. Check if path filters are excluding your changes
4. Ensure pipeline is enabled (Pipelines → Select pipeline → `...` → Settings)

### Tests Failing in Pipeline but Pass Locally

**Issue:** Tests pass on local machine but fail in Azure DevOps

**Common Causes:**
1. **Timing differences** - Add more explicit waits or increase timeout
2. **Browser version mismatch** - Ensure same Playwright version locally and in pipeline
3. **Network issues** - SPA may be slow/unavailable; check URL accessibility
4. **Headless mode** - Run tests locally with `--headed` to debug visual issues

**Debug Steps:**
```bash
# Run locally in headless mode (similar to CI)
npm run test -- --headed=false

# Run with verbose logging
npm run test -- --reporter=line

# Download pipeline artifacts and compare screenshots
```

### Cache Not Working

**Issue:** Dependencies installed on every run

**Solutions:**
1. Verify `package-lock.json` is committed to repository
2. Check cache key syntax matches your OS
3. Review cache hit/miss in pipeline logs
4. Clear cache manually: Project Settings → Pipelines → Caches → Delete

### Artifacts Too Large

**Issue:** Artifact size exceeding limits (>500 MB)

**Solutions:**
1. Reduce screenshot sizes in visual regression tests
2. Publish only on failure: `condition: failed()`
3. Clean test-results folder between runs
4. Compress artifacts before publishing:
```yaml
- script: tar -czf results.tar.gz test-results
- task: PublishBuildArtifacts@1
  inputs:
    pathToPublish: 'results.tar.gz'
```

### Performance Tests Flaky

**Issue:** Performance benchmarks fail intermittently

**Solutions:**
1. Increase thresholds in `tests/performance.spec.js`
2. Run performance tests on dedicated agent pool
3. Use `continueOnError: true` for performance stage
4. Collect metrics but don't fail build:
```yaml
- script: npm run test:performance
  displayName: 'Run performance benchmarks'
  continueOnError: true
```

## Advanced Configuration

### Parallel Sharding

Increase parallelization by adding more shards:

```yaml
# Add more shard jobs
- job: TestShard5
  displayName: 'Test Shard 5/8'
  steps:
    - template: templates/test-steps.yml
      parameters:
        shard: '5/8'
        artifactName: 'test-results-shard-5'
```

Update all shard references from `X/4` to `X/8`.

### Custom Agent Pools

Use dedicated agents for better performance:

```yaml
pool:
  name: 'MyCustomPool'  # Instead of vmImage: 'ubuntu-latest'
```

**Benefits:**
- Faster execution (no cold start)
- Cached dependencies persist
- Consistent environment

### Notifications

Set up notifications for pipeline failures:

1. Navigate to **Project Settings** → **Notifications**
2. Click **New subscription**
3. Select **Build completed** or **Build failed**
4. Configure recipients and filters

### Deployment Gates

Add manual approval before certain stages:

```yaml
- stage: Production
  dependsOn: Test
  condition: succeeded()
  jobs:
    - deployment: DeployProd
      environment: 'production'  # Requires manual approval
      strategy:
        runOnce:
          deploy:
            steps:
              # Deployment steps
```

Configure approvals in **Environments** → Select environment → **Approvals and checks**.

## Best Practices

1. **Use Templates** - DRY principle for reusable steps
2. **Cache Dependencies** - Saves time and bandwidth
3. **Publish Always** - Use `condition: always()` for test results
4. **Continue on Error** - Use `continueOnError: true` for non-critical tests
5. **Descriptive Names** - Clear job and step display names
6. **Timeout Guards** - Set reasonable timeouts (15-60 minutes)
7. **Artifact Cleanup** - Delete old artifacts to save storage
8. **Branch Policies** - Require successful builds before merge
9. **Status Badges** - Add pipeline status badge to README
10. **Regular Maintenance** - Update dependencies and review thresholds

## Status Badge

Add pipeline status to your README:

```markdown
[![Build Status](https://dev.azure.com/YourOrg/YourProject/_apis/build/status/YourPipeline?branchName=main)](https://dev.azure.com/YourOrg/YourProject/_build/latest?definitionId=123&branchName=main)
```

Get the badge markdown:
1. Navigate to pipeline
2. Click `...` → **Status badge**
3. Copy markdown snippet

## Support

For issues with:
- **Pipeline configuration**: Check [Azure Pipelines documentation](https://docs.microsoft.com/azure/devops/pipelines/)
- **Playwright tests**: See project `/README.md` and `/CLAUDE.md`
- **Test failures**: Review artifacts and test results in pipeline run

## Related Files

- `/README.md` - Main project documentation
- `/CLAUDE.md` - AI agent documentation
- `/FINAL_SUMMARY.md` - Project completion summary
- `/.github/workflows/` - GitHub Actions equivalents
- `/playwright.config.js` - Playwright configuration
- `/tests/` - Test suite files
