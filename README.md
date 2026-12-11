# Testloop

> Peer-to-peer app testing platform for developers and vibe coders

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)

Testloop lets you get your app tested by real users. Earn minutes by testing others' apps, or purchase minutes directly. Minutes are held in escrow until you validate feedback, ensuring quality and fairness.

**🔒 This is the PUBLIC, open-source half of Testloop.** The backend (payments, matching, fraud detection) lives in a private repository. This repo contains everything that integrates into your project, fully auditable for security.

## ✨ Core Features

- **One-Click Install**: `npx @5teel/testloop-cli init` sets up everything
- **AI Agent Integration**: Built-in MCP server for Cursor, Claude, Windsurf
- **Minutes-Based Economy**: Earn by testing, spend to get tested
- **Escrow Protection**: Minutes released only after validation
- **Multiple Templates**: Smoke tests, UX feedback, bug hunts, multiplayer sessions
- **Transparent & Auditable**: Review the entire codebase before installing

## 🚀 Quick Start

### For Cursor/Claude/Windsurf Users

```bash
# Install Testloop in your project
npx @5teel/testloop-cli init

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
npx @5teel/testloop-cli init

# Then use the CLI directly
npx @5teel/testloop-cli status
npx @5teel/testloop-cli request
npx @5teel/testloop-cli feedback --test-id <id>
```

Or use the [paste-in prompt](templates/paste-in-prompt.md) to give your AI agent Testloop capabilities.

## 📦 What's Included

This monorepo contains:

- **`@5teel/testloop-sdk`** - TypeScript SDK for the Testloop API
- **`@5teel/testloop-cli`** - Command-line tool (binary name `testloop`)
- **`@5teel/testloop-mcp-server`** - MCP server for AI agent integration
- **`@5teel/testloop-mock-server`** - Local development mock server

The unscoped npm name `testloop` is already published by a different project, and the `@testloop` org exists, so these packages publish under `@5teel`. After install, the CLI command is still `testloop`.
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
cursor://mcp/add?name=testloop&command=npx&args=@5teel/testloop-mcp-server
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
