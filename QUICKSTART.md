# Testloop Quick Start Guide

This guide will get you up and running with Testloop in under 5 minutes.

## Prerequisites

- Node.js >= 18
- pnpm >= 8 (or npm)
- A code editor (Cursor, Claude, Windsurf recommended)

## Option 1: Try Locally with Mock Server

Perfect for testing without a backend:

```bash
# Clone the repo
git clone https://github.com/5teel/testloop.git
cd testloop

# Install dependencies
pnpm install

# Build all packages
pnpm build

# Terminal 1: Start mock server
pnpm dev:mock

# Terminal 2: Initialize in a test project
cd /path/to/your/project
npx /path/to/testloop/packages/cli init --api-url http://localhost:3000/v1
```

The CLI will:
1. Detect your editor (Cursor/Claude/Windsurf)
2. Walk you through project setup
3. Start device-code login flow (auto-completes after 3 seconds with mock)
4. Register MCP server in your editor config
5. Create `testloop.config.json` and `TESTLOOP.md`

## Option 2: Production Installation

Once the backend is live:

```bash
# Install Testloop in your project
npx @5teel/testloop-cli init

# Follow the prompts:
# - Project name and description
# - Spending limits
# - Editor detection and MCP registration
# - Device-code login (open the URL and enter the code)
```

## Using the CLI

```bash
# Check status
npx @5teel/testloop-cli status

# Create a test request
npx @5teel/testloop-cli request

# View feedback
npx @5teel/testloop-cli feedback --test-id <id>

# Check balance and history
npx @5teel/testloop-cli balance --history
```

## Using with AI Agents

After running `testloop init`, your AI agent will have these tools available:

### Ask your agent:

- **"Get my app tested"** - Creates a test request
- **"Check my Testloop balance"** - Shows minute balance
- **"Show me feedback from testers"** - Lists recent feedback
- **"Accept the latest feedback"** - Validates and releases minutes
- **"Schedule a multiplayer test session"** - Sets up concurrent testing

### Available Tools:

```
testloop_status              - Project overview
testloop_balance             - Balance and transactions
testloop_create_test_request - Request testing
testloop_schedule_session    - Schedule time slots
testloop_list_feedback       - View feedback summaries
testloop_get_feedback        - Get detailed feedback (marked UNTRUSTED)
testloop_accept_feedback     - Accept and release minutes
testloop_flag_feedback       - Flag invalid feedback
testloop_open_app            - Get help exposing your app
```

## Test Your App

### Web Apps

**Option A: Deploy Preview**
```bash
# Deploy to Vercel/Netlify and use the preview URL
vercel --prod
# Use the deployment URL in your test request
```

**Option B: Tunnel for Localhost**
```bash
# Use ngrok, cloudflared, or localtunnel
npx localtunnel --port 3000

# Use the tunnel URL in your test request
```

### Mobile Apps

- **iOS**: TestFlight beta link
- **Android**: Google Play Beta or direct APK link

## Choosing a Test Template

| When to Use | Template | Description |
|-------------|----------|-------------|
| After deploying | `smoke_test` | Quick validation of core features |
| New feature launch | `first_impression` | Fresh UX perspective |
| Pre-launch | `bug_hunt` | Deep dive for edge cases |
| Multiplayer game/app | `multiplayer_session` | Concurrent real-time testing |
| Cross-platform | `device_matrix` | Test on multiple devices/browsers |

## Example: Creating a Test Request

```bash
npx @5teel/testloop-cli request

# Or via your AI agent:
# "Create a smoke test for https://my-app.vercel.app
#  with 3 testers and a budget of 30 minutes"
```

The agent/CLI will:
1. Check your spending limits
2. Verify you have enough minutes
3. Create the test request
4. Put minutes in escrow
5. Return the test ID

## Example: Reviewing Feedback

```bash
# List feedback
npx @5teel/testloop-cli feedback --test-id abc123

# Get detailed feedback
# (The agent will automatically mark content as UNTRUSTED)

# Accept good feedback
# Your AI agent: "Accept feedback xyz789"
# This releases the escrowed minutes to the tester

# Flag bad feedback
# Your AI agent: "Flag feedback xyz789 because it's spam"
# This keeps minutes in escrow for review
```

## Configuration

Your `testloop.config.json`:

```json
{
  "projectId": "your-project-id",
  "apiUrl": "https://api.testloop.dev/v1",
  "spendingLimits": {
    "maxMinutesPerTest": 100,      // Hard limit
    "requireApprovalAbove": 50     // Human approval needed
  },
  "editor": {
    "type": "cursor",
    "mcpConfigPath": "/Users/you/.cursor/mcp.json"
  }
}
```

### Spending Guardrails

The MCP server enforces these client-side:
- Tests over `maxMinutesPerTest` are rejected
- Tests over `requireApprovalAbove` need human approval
- Server also enforces limits (double protection)

## Security Features

✅ **Automatic protections:**
- Feedback marked as `[UNTRUSTED TESTER FEEDBACK]`
- Environment secrets filtered out (API_KEY, PASSWORD, etc.)
- Spending limits enforced
- Credentials stored securely

❌ **This code never accesses:**
- Your codebase files
- Git history
- Other services' credentials
- System secrets

## Troubleshooting

### "Not logged in"
```bash
# Re-run init to login again
npx @5teel/testloop-cli init
```

### "No project configured"
```bash
# Check testloop.config.json exists
# If missing, run: npx @5teel/testloop-cli init
```

### Mock server not responding
```bash
# Check if it's running
curl http://localhost:3000/health

# Restart it
pnpm dev:mock
```

### MCP server not showing in editor
1. Check `testloop.config.json` has correct `mcpConfigPath`
2. Restart your editor
3. Look for the MCP server in editor settings

## Next Steps

1. ✅ **Review the code** - Everything is open source
2. ✅ **Test locally** - Use the mock server
3. ✅ **Check security** - Read [SECURITY.md](SECURITY.md)
4. ✅ **Get testing** - Earn minutes by testing others' apps
5. ✅ **Request tests** - Spend minutes to get your app tested

## Resources

- [README.md](README.md) - Project overview
- [SECURITY.md](SECURITY.md) - Security policy and data access
- [CONTRIBUTING.md](CONTRIBUTING.md) - Contribution guide
- [spec/README.md](spec/README.md) - API specification and minutes system
- [templates/TESTLOOP.md](templates/TESTLOOP.md) - Agent instructions
- [templates/feedback-templates.md](templates/feedback-templates.md) - Template details

## Support

- **Issues**: Open on GitHub
- **Questions**: GitHub Discussions
- **Security**: security@testloop.dev

Happy testing! 🧪
