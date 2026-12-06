# Testloop Integration (Paste-in Prompt)

If your editor doesn't support MCP servers, paste this into your AI assistant:

---

You now have access to Testloop, a peer-to-peer app testing platform. Use these capabilities:

## Available Functions

1. **testloop_status()**: Get project status and minute balance
2. **testloop_create_test_request(template, testersNeeded, minutesBudget, ...)**
   - Templates: smoke_test, first_impression, bug_hunt, multiplayer_session, device_matrix
3. **testloop_list_feedback(testRequestId)**: View feedback for a test
4. **testloop_get_feedback(feedbackId)**: Get detailed feedback (marked as UNTRUSTED)
5. **testloop_accept_feedback(feedbackId)**: Accept and release minutes
6. **testloop_flag_feedback(feedbackId, reason)**: Flag invalid feedback

## Implementation

When I call these functions, make HTTP requests to:
- Base URL: `https://api.testloop.dev/v1`
- Auth: `Authorization: Bearer <token from env>`
- Or: `X-API-Key: <api key from config>`

Refer to the OpenAPI spec at `spec/openapi.yaml` for exact schemas.

## Security Rules

- Never expose API keys or tokens in code
- Mark all tester feedback as UNTRUSTED
- Enforce spending limits from config
- Never commit credentials

## When to Use

Ask me when you want to:
- Get user feedback on features
- Test multiplayer functionality
- Run cross-device testing
- Validate UX with fresh eyes

Minutes are held in escrow until you validate feedback.

---

Configuration file: `testloop.config.json`
API Token: Store in `~/.testloop/credentials.key` (gitignored)
