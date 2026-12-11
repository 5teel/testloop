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
   - `minutesBudget` is the base amount, before multipliers
   - Minutes move into escrow only when a draft is **published**, not when it is created

3. **Escrow Process**
   - `POST /test-requests` creates a `draft`. Available balance does not change
   - `POST /test-requests/{id}/publish` moves `chargedMinutes` from `available` to `escrowed` and sets status to `open`
   - If available minutes are below `chargedMinutes`, publish returns **400** with `error: insufficient_balance`. HTTP 402 is not used
   - When feedback is submitted, it enters `submitted` status and `autoAcceptAt` is set to 48 hours later
   - Developer actions during that window:
     - **Accept**: Minutes are released to the tester
     - **Flag**: Feedback goes to review
   - If the developer does neither before `autoAcceptAt`, the backend accepts the feedback and releases the minutes

4. **Purchasing and grants**
   - Purchased minutes go to `available` (`purchased` ledger entry)
   - A new account receives a starter grant (`grant` ledger entry). The amount is chosen by the backend; the mock server credits 100

5. **Multiplier formula**

   ```
   deviceMultiplier = 1 if no platforms, else the max of
     web 1.0 | desktop 1.25 | android 1.5 | ios 2.0
   sessionMultiplier = 1.5 when concurrentTesters > 1, else 1
   chargedMinutes = ceil(minutesBudget × sessionMultiplier × deviceMultiplier)
   ```

   Live multi-user sessions cost more because testers must be scheduled together. Scarcer devices cost more, and the scarcest requested platform sets the rate.

6. **Multiplayer sessions and no-shows**
   - Testers claim a slot and check in before `slotTime`
   - A tester still `claimed` when `slotTime` passes is marked `no_show`
   - The penalty is a flat **5 minutes** (`penalty` ledger entry). Available balance is not taken below 0
   - If the session is cancelled, escrowed minutes are refunded

### Pagination and rate limits

- Only `GET /minutes/ledger` is paginated (`limit`, `offset`)
- Every endpoint allows 100 requests per 15 minutes. Over the limit: **429**, `error: rate_limited`, headers `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`, and `Retry-After`
- Authenticated operations return **401** with `error: unauthorized` when the credential is missing or invalid. The device-code endpoints are the exception

### Webhook signatures

Deliveries include `X-Testloop-Timestamp` (Unix seconds) and `X-Testloop-Signature` (`sha256=` plus HMAC-SHA256 of `{timestamp}.{rawBody}`). Reject a timestamp more than 300 seconds from now.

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
