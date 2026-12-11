# Contributing to Testloop

Thank you for your interest in contributing to Testloop! This document provides guidelines and information for contributors.

## Code of Conduct

- Be respectful and inclusive
- Focus on constructive feedback
- Help maintain a welcoming environment

## How to Contribute

### Reporting Issues

Found a bug or have a feature request?

1. Check if the issue already exists
2. Create a new issue with:
   - Clear description
   - Steps to reproduce (for bugs)
   - Expected vs actual behavior
   - Your environment (OS, Node version, editor)

### Submitting Changes

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make your changes
4. Run tests: `pnpm test`
5. Run type checking: `pnpm typecheck`
6. Run linting: `pnpm lint`
7. Commit with clear messages
8. Push to your fork
9. Open a Pull Request

## Development Setup

### Prerequisites

- Node.js >= 18
- pnpm >= 8

### Installation

```bash
# Clone the repo
git clone https://github.com/5teel/testloop.git
cd testloop

# Install dependencies
pnpm install

# Build all packages
pnpm build
```

### Project Structure

```
testloop/
├── packages/
│   ├── sdk/              # TypeScript SDK
│   ├── cli/              # CLI tool
│   ├── mcp-server/       # MCP server for AI agents
│   └── mock-server/      # Development mock server
├── spec/                 # OpenAPI specification
├── templates/            # Config and documentation templates
└── .github/              # CI/CD workflows
```

### Running Tests

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests for a specific package
pnpm --filter @5teel/testloop-sdk test
```

### Development Workflow

#### Working on the SDK

```bash
cd packages/sdk
pnpm dev  # Watch mode
```

#### Working on the CLI

```bash
# Terminal 1: Start mock server
pnpm dev:mock

# Terminal 2: Run CLI in dev mode
cd packages/cli
pnpm dev

# Test CLI commands against mock server
node dist/index.js init --api-url http://localhost:3000/v1
```

#### Working on the MCP Server

```bash
# Terminal 1: Start mock server
pnpm dev:mock

# Terminal 2: Build and test MCP server
cd packages/mcp-server
pnpm build

# Test manually
TESTLOOP_TOKEN=test-token \
TESTLOOP_PROJECT_ID=test-project \
TESTLOOP_API_URL=http://localhost:3000/v1 \
node dist/index.js
```

### Testing Against Mock Server

The mock server (`packages/mock-server`) implements the Testloop API for local development:

```bash
# Start mock server
pnpm dev:mock

# In another terminal, run CLI against it
cd packages/cli
node dist/index.js init --api-url http://localhost:3000/v1
```

## Code Style

### TypeScript

- Use TypeScript for all code
- Prefer interfaces over types
- Use functional patterns
- Avoid any types

### Formatting

- Use 2 spaces for indentation
- Use semicolons
- Single quotes for strings
- Trailing commas in objects/arrays

### Naming

- camelCase for variables and functions
- PascalCase for types and interfaces
- UPPER_SNAKE_CASE for constants

## OpenAPI Spec

The API specification in `spec/openapi.yaml` is the **source of truth**.

When making API changes:
1. Update `spec/openapi.yaml` first
2. Update SDK types in `packages/sdk/src/types.ts`
3. Update mock server implementation
4. Add tests

## Documentation

- Update README.md if adding features
- Add JSDoc comments for public APIs
- Update TESTLOOP.md template if changing agent interface
- Keep SECURITY.md current with security changes

## Testing Guidelines

### Unit Tests

- Test pure functions and business logic
- Mock external dependencies
- Aim for high coverage on critical paths

### Integration Tests

- Test against mock server
- Test full CLI flows
- Test MCP server tools

### What to Test

- Happy paths
- Error cases
- Edge cases
- Security guardrails
- Spending limits
- Feedback sanitization

## Security Considerations

When contributing, keep security in mind:

1. **Never log sensitive data**: tokens, API keys, credentials
2. **Validate all inputs**: especially from testers
3. **Sanitize feedback**: mark as UNTRUSTED
4. **Filter environment variables**: never send secrets
5. **Check guardrails**: enforce spending limits

See [SECURITY.md](SECURITY.md) for full security policy.

## Pull Request Process

1. Update documentation
2. Add tests for new features
3. Ensure all tests pass
4. Update CHANGELOG.md (if one exists)
5. Request review from maintainers

### PR Checklist

- [ ] Code builds without errors
- [ ] Tests pass (`pnpm test`)
- [ ] TypeScript compiles (`pnpm typecheck`)
- [ ] Linter passes (`pnpm lint`)
- [ ] Documentation updated
- [ ] Security considerations addressed
- [ ] OpenAPI spec updated (if API changes)

## Release Process

(For maintainers)

1. Update version in all package.json files
2. Update CHANGELOG.md
3. Create git tag: `git tag v0.1.0`
4. Push tag: `git push origin v0.1.0`
5. GitHub Actions will build and publish (when configured)

## Questions?

- Open a discussion on GitHub
- Check existing issues and PRs
- Read the [README](README.md)

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to Testloop! 🎉
