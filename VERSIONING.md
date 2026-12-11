# Versioning

The four publishable packages share one version:

- `@5teel/testloop-sdk`
- `@5teel/testloop-cli`
- `@5teel/testloop-mcp-server`
- `@5teel/testloop-mock-server`

The repository root `package.json` is private and is not published.

## Release

1. Set the same `version` in all four package.json files.
2. Commit that bump.
3. Tag the commit `vX.Y.Z` (the tag must match the package version, without a leading `v` in the package.json files).
4. Push the tag. `.github/workflows/publish.yml` builds, tests, and runs `pnpm publish` with npm provenance.

Publishing uses the `NPM_TOKEN` secret. This repository does not publish on its own from a pull request.

The unscoped name `testloop` is already taken on npm by another project, and the `@testloop` organization already exists, so packages are published under `@5teel`. The CLI binary name stays `testloop` (`npx @5teel/testloop-cli`).
