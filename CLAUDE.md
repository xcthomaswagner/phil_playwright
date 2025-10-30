# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Playwright automation project that leverages the Playwright MCP (Model Context Protocol) server for browser automation capabilities.

## Playwright MCP Server

This project uses the official Microsoft Playwright MCP server (`@playwright/mcp`), which enables AI assistants to interact with web pages through structured accessibility snapshots rather than screenshots.

### Key Characteristics
- Uses Playwright's accessibility tree for deterministic, structured interaction
- No vision models required - operates purely on structured data
- Provides browser automation through MCP tools like `browser_click`, `browser_close`, `browser_console_messages`, etc.

### Installation & Setup

The Playwright MCP server should be configured in your MCP client. For Claude Code CLI:

```bash
claude mcp add playwright npx @playwright/mcp@latest
```

For other clients (Claude Desktop, VS Code, Cursor), add to MCP configuration:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@playwright/mcp@latest"]
    }
  }
}
```

### Common Configuration Options

- `--browser`: Specify browser (chromium, firefox, webkit, msedge)
- `--headless`: Run browser without GUI
- `--user-data-dir`: Path to persistent browser profile for maintaining login sessions
- `--isolated`: Use temporary in-memory profiles instead of persistent state
- `--viewport-size`: Set browser dimensions (e.g., "1280x720")
- `--timeout-action`: Action timeout in milliseconds (default: 5000ms)

### Profile Persistence

**Persistent Mode** (default): Browser state and credentials are saved between sessions at:
- macOS: `~/Library/Caches/ms-playwright/mcp-{channel}-profile`
- Windows: `%USERPROFILE%\AppData\Local\ms-playwright\mcp-{channel}-profile`
- Linux: `~/.cache/ms-playwright/mcp-{channel}-profile`

**Isolated Mode**: Use `--isolated` flag for temporary sessions that don't persist state.

## Test Suite

This project includes a comprehensive Playwright test suite for the AHA My Life Check application with 27+ tests covering:

### Test Files
- `tests/complete-flow.spec.js` - End-to-end tests for the complete 8-step assessment flow
- `tests/individual-steps.spec.js` - Targeted tests for each health category step (14 tests)
- `tests/validation.spec.js` - Form validation, edge cases, and accessibility tests (13 tests)

### Helper Utilities
- `helpers/form-helpers.js` - Reusable functions for interacting with custom-styled forms
  - Handles dynamic IDs by using name attributes
  - Clicks radio buttons via labels (custom styled inputs)
  - Manages form navigation with retry logic
  - Pre-built functions for each assessment step

### Running Tests

```bash
# Run all tests
npm test

# Run tests with visible browser
npm run test:headed

# Run specific test suites
npm run test:complete      # Complete flow tests
npm run test:individual    # Individual step tests
npm run test:validation    # Validation tests

# Debug mode (step through tests)
npm run test:debug

# Interactive UI mode
npm run test:ui

# View HTML report
npm run report
```

### Test Configuration

- **Timeout**: 2 minutes per test (complete flows take time)
- **Retries**: 1 retry on failure
- **Workers**: Single worker to prevent race conditions
- **Artifacts**: Screenshots, videos, and traces saved on failure

## Architecture Notes

When working with the Playwright MCP server:
- Browser interactions are performed through MCP tools provided by the server
- The server handles browser lifecycle management automatically
- Accessibility tree snapshots provide structured, deterministic page data
- Console messages can be retrieved for debugging purposes

## References

- Official Playwright MCP Server: https://github.com/microsoft/playwright-mcp
- Playwright Documentation: https://playwright.dev
