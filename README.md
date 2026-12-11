# Testloop

> Peer-to-peer app testing platform for developers and vibe coders

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)

Testloop lets you get your app tested by real users. Earn minutes by testing others' apps, or purchase minutes directly. Minutes are held in escrow until you validate feedback, ensuring quality and fairness.

**🔒 This is the PUBLIC, open-source half of Testloop.** The backend (payments, matching, fraud detection) lives in a private repository. This repo contains everything that integrates into your project, fully auditable for security.

## ✨ Core Features

- **One-Click Install**: `npx testloop init` sets up everything
- **AI Agent Integration**: Built-in MCP server for Cursor, Claude, Windsurf
- **Minutes-Based Economy**: Earn by testing, spend to get tested
- **Escrow Protection**: Minutes released only after validation
- **Multiple Templates**: Smoke tests, UX feedback, bug hunts, multiplayer sessions
- **Transparent & Auditable**: Review the entire codebase before installing

## 🚀 Quick Start

### For Cursor/Claude/Windsurf Users

```bash
# Install Testloop in your project
npx testloop init

# Follow the prompts to:
# 1. Configure your project
# 2. Login via device code
# 3. Register the MCP server in your editor
```

After setup, your AI agent can use Testloop:
- "Get my app tested"
- "Check my Testloop balance"
- "Show me the latest feedback"

### For Other Editors

```bash
npx testloop init

# Then use the CLI directly
npx testloop status
npx testloop request
npx testloop feedback --test-id <id>
```

Or use the [paste-in prompt](templates/paste-in-prompt.md) to give your AI agent Testloop capabilities.

## 📦 What's Included

This monorepo contains:

- **`@testloop/sdk`** - TypeScript SDK for the Testloop API
- **`@testloop/cli`** - Command-line tool (`testloop` command)
- **`@testloop/mcp-server`** - MCP server for AI agent integration
- **`@testloop/mock-server`** - Local development mock server
- **`@testloop/web`** - Landing page and signed-in dashboard (`apps/web`)
- **`spec/openapi.yaml`** - API specification (source of truth)
- **`templates/`** - Configuration templates and documentation

## 🧪 Development

### Prerequisites

- Node.js >= 18
- pnpm >= 8

### Setup

```bash
# Clone and install
git clone https://github.com/5teel/testloop.git
cd testloop
pnpm install

# Build all packages
pnpm build

# Start mock server for development
pnpm dev:mock
```

### Try It Locally

```bash
# Terminal 1: Start mock server
pnpm dev:mock

# Terminal 2: Test CLI against mock
cd packages/cli
pnpm build
node dist/index.js init --api-url http://localhost:3000/v1
```

The mock server simulates the Testloop API, so you can develop and test without the backend.

### Web app

The landing page and dashboard live in `apps/web` (`@testloop/web`). It is a static Vite + React app that talks to the API through `@testloop/sdk`. The base URL defaults to the production API and can be pointed at the mock server.

```bash
# Terminal 1 — mock API
pnpm dev:mock

# Terminal 2 — dashboard
pnpm dev:web
```

Open http://localhost:5173.

Sign in with a device code (open the verification link, or wait — the mock approves it after a few seconds) or with email. The mock includes `dev_code` in the email response so you can finish without a mailbox. A production API will not return that field.

From the dashboard you can read your balance and ledger, create test requests, browse tests as a tester, check into a session lobby, submit template feedback, accept or reject what you receive, buy minute packs (the mock stands in for Stripe Checkout), and manage project API keys plus spend caps.

Change the API base URL in Settings, or set `VITE_TESTLOOP_API_URL` at build time. Do not put secrets in `VITE_` variables — Vite inlines them into the browser bundle. The checked-in default for local dev is `http://localhost:3000/v1` (see `apps/web/.env.development`). A production build falls back to `https://api.testloop.dev/v1`.

`netlify.toml` builds the static site for Netlify (`apps/web/dist`). Cloudflare Pages can publish that same folder; `apps/web/public/_redirects` is the SPA fallback and is copied into the build. This repo does not deploy on its own.

### Running Tests

```bash
# All tests
pnpm test

# Type checking
pnpm typecheck

# Linting
pnpm lint
```

## 🔐 What This Code Can and Can't Access

### ✅ Can Access

- Project directory (config files)
- Testloop API (with authentication)
- Editor config (with your consent during `init`)

### ❌ Cannot Access

- Your codebase or git history
- Environment secrets (filtered out by guardrails)
- System credentials
- Other services' API keys

**Everything this code does is visible in this repository.** Review it before installing.

See [SECURITY.md](SECURITY.md) for full details.

## 📖 Documentation

- **[API Specification](spec/README.md)** - OpenAPI spec and minutes system rules
- **[Security Policy](SECURITY.md)** - What data is shared and security guarantees
- **[Contributing Guide](CONTRIBUTING.md)** - How to contribute
- **[Agent Instructions](templates/TESTLOOP.md)** - Guide for AI agents
- **[Feedback Templates](templates/feedback-templates.md)** - Test template details

## 🎯 Test Templates

| Template | Purpose | Best For |
|----------|---------|----------|
| `smoke_test` | Quick validation | After deployments, sanity checks |
| `first_impression` | UX feedback | New features, redesigns |
| `bug_hunt` | Deep testing | Pre-launch, known issues |
| `multiplayer_session` | Real-time testing | Games, chat, collaboration |
| `device_matrix` | Compatibility | Cross-browser, mobile responsiveness |

## 🛠️ MCP Tools Available to Agents

- `testloop_status` - Project status and balance
- `testloop_balance` - Detailed transaction history
- `testloop_create_test_request` - Request testing
- `testloop_schedule_session` - Schedule multiplayer sessions
- `testloop_list_feedback` - View feedback
- `testloop_get_feedback` - Get detailed feedback (marked as UNTRUSTED)
- `testloop_accept_feedback` - Accept and release minutes
- `testloop_flag_feedback` - Flag invalid feedback
- `testloop_open_app` - Guidance for exposing your app

## 🔗 Add to Cursor (MCP Deeplink)

For Cursor users, you can add Testloop via MCP deeplink:

```
cursor://mcp/add?name=testloop&command=npx&args=@testloop/mcp-server
```

(This is an example format - actual deeplink support depends on Cursor's implementation)

## 🌐 Backend & Payments

The **private backend** handles:
- Minute purchases and payments
- Tester matching and scheduling
- Fraud detection
- Session management
- Minute ledger and escrow

This public repo only contains the client-side code that:
- Talks to the API (via OpenAPI spec)
- Provides CLI and MCP tools
- Enforces local guardrails

## 🤝 Contributing

We welcome contributions! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

### Quick Contribution Checklist

- [ ] Code builds and tests pass
- [ ] TypeScript compiles
- [ ] Security considerations addressed
- [ ] Documentation updated
- [ ] OpenAPI spec updated (if API changes)

## 📄 License

MIT License - see [LICENSE](LICENSE)

## 🙏 Credits

Built with:
- [MCP SDK](https://github.com/modelcontextprotocol/sdk) for AI agent integration
- TypeScript, Express, pnpm

---

**Questions?** Open an issue or discussion on GitHub.

**Security concerns?** See [SECURITY.md](SECURITY.md) or email security@testloop.dev
