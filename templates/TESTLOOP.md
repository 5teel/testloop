# Testloop Agent Instructions

## What Testloop Is

Testloop helps you get your app tested by real users through a peer-to-peer testing platform. You earn testing minutes by testing other apps, or you can purchase minutes directly.

## Available Commands

Your AI coding agent has these Testloop tools available:

### Status & Balance
- `testloop_status`: Check your project status and minute balance
- `testloop_balance`: View detailed minute balance and transaction history

### Test Management
- `testloop_create_test_request`: Request testing for your app
- `testloop_schedule_session`: Schedule a testing session with specific time slots
- `testloop_list_feedback`: See feedback from testers
- `testloop_get_feedback`: Get detailed feedback for a specific submission

### Feedback Validation
- `testloop_accept_feedback`: Accept valid feedback (releases minutes to tester)
- `testloop_flag_feedback`: Flag invalid or low-quality feedback

### App Exposure
- `testloop_open_app`: Get help exposing your app to testers

## When to Use Testloop

Ask your agent to use Testloop when:
- "Get my app tested"
- "Request user feedback on the new feature"
- "Schedule a multiplayer test session"
- "Check my Testloop balance"
- "Show me the latest test feedback"
- "Accept the feedback from testers"

## Test Templates

Choose the right template for your testing needs:

### smoke_test
Quick validation that core features work. Best for:
- After deploying a new build
- Verifying critical paths work
- Quick sanity checks

### first_impression
Fresh user perspective on UX. Best for:
- New feature launches
- Redesigns
- Onboarding flows

### bug_hunt
Deep dive to find edge cases. Best for:
- Pre-launch testing
- Complex features
- Known problem areas

### multiplayer_session
Test real-time interactions. Best for:
- Multiplayer games
- Collaborative tools
- Chat applications
- Video calls

### device_matrix
Cross-browser/device compatibility. Best for:
- Mobile responsiveness
- Browser compatibility
- Different screen sizes
- Platform-specific bugs

## Important Notes

### Minutes System
- Creating a test saves a draft. Minutes are escrowed only when it is published
- Charged minutes are `ceil(base * session multiplier * device multiplier)`. A live multi-user session is 1.5×. iOS is 2×, Android 1.5×, desktop 1.25×, web 1×
- Always review feedback and accept or flag it. Unreviewed feedback auto-accepts after 48 hours
- A tester who misses a scheduled slot loses 5 minutes
- For multiplayer tests, schedule sessions with enough lead time

### Security
- Never commit API keys or test account credentials
- Use `testloop.config.json` for test accounts (gitignored)
- The MCP server enforces spending limits automatically

### Best Practices
1. Use deploy preview URLs (Vercel, Netlify) for web apps
2. For localhost, use tunnels (ngrok, localtunnel)
3. Create test accounts with seed data
4. Provide clear instructions in test descriptions
5. Review feedback promptly to release testers' minutes

## Configuration

Your Testloop settings are in `testloop.config.json`:
- Spending limits
- Approval thresholds
- Project ID
- Editor integration

Do not modify this file manually unless necessary.
