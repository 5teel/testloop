# Testloop API Specification

This directory contains the OpenAPI specification for the Testloop public API.

## Minutes System & Escrow Rules

Testloop uses a **minutes-based economy** to ensure fair exchanges between developers and testers.

### How Minutes Work

1. **Earning Minutes (Testers)**
   - Testers earn minutes by testing apps and submitting valid feedback
   - Minutes are only released after the developer validates the feedback
   - Invalid or low-quality feedback may be flagged and rejected

2. **Spending Minutes (Developers)**
   - Developers spend minutes to get their apps tested
   - When creating a test request, the total `minutesBudget` is specified
   - Minutes are deducted from the developer's available balance and placed in **escrow**

3. **Escrow Process**
   - When a test request is created, minutes move from `available` → `escrowed`
   - When feedback is submitted, it enters `submitted` status
   - Developer has a validation window to accept or flag feedback:
     - **Accept**: Minutes are released to the tester (`escrowed` → tester's `available`)
     - **Flag**: Feedback goes to review; minutes may be refunded or penalized
   - Auto-accept: If developer doesn't respond within the validation window, feedback is auto-accepted

4. **Purchasing Minutes**
   - Developers can purchase minutes via payment integration (handled by private backend)
   - Purchased minutes go directly to `available` balance

5. **Multiplayer Sessions**
   - For tests requiring concurrent testers (e.g., multiplayer games):
     - All testers must check in to the lobby before the session starts
     - No-shows result in penalty deductions from their balance
     - Backup testers can fill in if someone doesn't show
   - Minutes are allocated per-session, not per-tester
   - If the session is cancelled, escrowed minutes are refunded

### Balance Components

- `available`: Minutes ready to spend or withdraw
- `escrowed`: Minutes locked in pending test requests
- `total`: Sum of available + escrowed

### Fairness Guarantees

- **No Hidden Fees**: All minute costs are transparent upfront
- **Escrow Protection**: Developers' minutes stay in escrow until they validate feedback
- **Quality Enforcement**: Template requirements (minimum time, required fields) prevent spam
- **Fraud Detection**: The private backend monitors for abuse patterns
- **Dispute Resolution**: Flagged feedback goes through review process

### Minimum Requirements for Feedback Validation

Each test template has built-in quality requirements:

- **Required Fields**: Feedback must include all mandatory fields (e.g., `insight` text)
- **Minimum Time**: Testers must spend minimum time on the app (tracked)
- **Task Completion**: For structured tests, testers must attempt required tasks
- **Evidence**: Screenshots/recordings for bug reports

Feedback missing these requirements is auto-rejected without consuming developer minutes.

## API Contract

The `openapi.yaml` file is the **source of truth** for the Testloop API. All clients (SDK, CLI, MCP server) are built against this specification.

The private backend implements this exact contract, ensuring:
- No surprises in API behavior
- Transparent data handling
- Auditable business logic

## Using the Spec

- **Generate SDK**: The TypeScript SDK in `packages/sdk` is generated from this spec
- **Mock Server**: The mock server implements this spec for local development
- **Validation**: CI validates that the spec is valid OpenAPI 3.1

## Security

This is a **public specification** - it contains no secrets, internal implementation details, or security vulnerabilities. The spec describes:
- What data flows through the API
- What actions users can perform
- What guarantees the system provides

For security disclosures, see [SECURITY.md](../SECURITY.md) in the root directory.
