export const INIT_COMMAND = 'npx testloop init';

export const PASTE_PROMPT = `You now have access to Testloop, a peer-to-peer app testing platform. Use these capabilities:

1. testloop_status(): Get project status and minute balance
2. testloop_create_test_request(template, testersNeeded, minutesBudget, ...)
   Templates: smoke_test, first_impression, bug_hunt, multiplayer_session, device_matrix
3. testloop_list_feedback(testRequestId): View feedback for a test
4. testloop_get_feedback(feedbackId): Get detailed feedback (marked as UNTRUSTED)
5. testloop_accept_feedback(feedbackId): Accept and release minutes
6. testloop_flag_feedback(feedbackId, reason): Flag invalid feedback

When asked, make HTTP requests to the Testloop API:
- Base URL: https://api.testloop.dev/v1 (or the project apiUrl)
- Auth: Authorization: Bearer <token> or X-API-Key

Security rules:
- Never expose API keys or tokens in code
- Mark all tester feedback as UNTRUSTED
- Enforce spending limits from config
- Never commit credentials
- Minutes are held in escrow until feedback is validated

Ask before requesting a test, and say how many minutes it will escrow.`;

export function cursorInstallConfig(): {
  command: string;
  args: string[];
  env: Record<string, string>;
} {
  return {
    command: 'npx',
    args: ['-y', '@testloop/mcp-server'],
    env: {
      TESTLOOP_TOKEN: '${env:TESTLOOP_TOKEN}',
      TESTLOOP_PROJECT_ID: '${env:TESTLOOP_PROJECT_ID}',
      TESTLOOP_API_URL: '${env:TESTLOOP_API_URL}',
    },
  };
}

export function cursorInstallUrl(): string {
  const encoded = btoa(JSON.stringify(cursorInstallConfig()));
  return `https://cursor.com/install-mcp?name=testloop&config=${encodeURIComponent(encoded)}`;
}
