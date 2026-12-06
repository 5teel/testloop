# Testloop Feedback Templates

This document describes the structure and requirements for each feedback template.

## smoke_test

**Purpose**: Quick validation that core features work

**Required Fields**:
- `insight`: Overall impression (minimum 50 characters)
- `timeOnAppMinutes`: Actual time spent (minimum: 5 minutes)
- `tasksCompleted`: Array of task completion objects

**Task Structure**:
```json
{
  "task": "Sign up and create account",
  "completed": true,
  "notes": "Optional notes about the task"
}
```

**Common Tasks**:
- Core user flow completion
- Key feature functionality
- Basic navigation

---

## first_impression

**Purpose**: Fresh user perspective on UX and onboarding

**Required Fields**:
- `insight`: Detailed first impression (minimum 100 characters)
- `timeOnAppMinutes`: Time spent (minimum: 10 minutes)
- `ratings`: Object with UX ratings (1-5 scale)

**Rating Categories**:
- `ease_of_use`: How easy was it to get started?
- `visual_design`: Overall visual appeal
- `clarity`: How clear were instructions/UI?
- `performance`: Speed and responsiveness

---

## bug_hunt

**Purpose**: Deep dive to find edge cases and bugs

**Required Fields**:
- `insight`: Testing strategy and summary (minimum 100 characters)
- `timeOnAppMinutes`: Time spent (minimum: 15 minutes)
- `bugs`: Array of bug reports

**Bug Report Structure**:
```json
{
  "description": "Button doesn't respond on mobile",
  "severity": "high",
  "reproSteps": [
    "Open app on iPhone Safari",
    "Navigate to settings",
    "Tap 'Save' button",
    "Nothing happens"
  ],
  "screenshotUrls": ["https://..."]
}
```

**Severity Levels**:
- `critical`: App crashes or data loss
- `high`: Major feature broken
- `medium`: Feature works but with issues
- `low`: Minor cosmetic issues

---

## multiplayer_session

**Purpose**: Test real-time interactions with multiple users

**Required Fields**:
- `insight`: Session experience and interactions (minimum 100 characters)
- `timeOnAppMinutes`: Session duration (minimum: 10 minutes per tester)
- `ratings`: Interaction quality ratings
- `bugs`: Any synchronization or interaction bugs

**Special Requirements**:
- All testers must check in to the lobby
- Session has assigned roles (e.g., host, player A, player B)
- Concurrent testing required
- No-show penalties apply

**Rating Categories**:
- `responsiveness`: Real-time interaction quality
- `synchronization`: State consistency across clients
- `stability`: Connection reliability

---

## device_matrix

**Purpose**: Cross-browser and device compatibility testing

**Required Fields**:
- `insight`: Platform-specific observations (minimum 100 characters)
- `timeOnAppMinutes`: Time per device (minimum: 8 minutes)
- `bugs`: Platform-specific bugs
- Device/browser info (automatically captured)

**Testing Matrix**:
- Different browsers (Chrome, Safari, Firefox, Edge)
- Different devices (iPhone, Android, Desktop, Tablet)
- Different screen sizes
- Different OS versions

---

## Validation Rules

All feedback is validated before minutes are released:

1. **Minimum Time**: Each template specifies minimum time on app
2. **Required Fields**: All required fields must be present and non-empty
3. **Quality Checks**: 
   - Insights must meet minimum length
   - Bug reports must have descriptions
   - Ratings must be in valid range (1-5)
4. **Evidence**: 
   - Bug reports should include repro steps
   - Screenshots encouraged but not always required
   - Recording URLs for complex issues

## Developer Actions

After receiving feedback:

1. **Accept** (`testloop_accept_feedback`):
   - Feedback is valid and helpful
   - Minutes are released to tester
   - Ledger entry created

2. **Flag** (`testloop_flag_feedback`):
   - Feedback is invalid, spam, or insufficient
   - Provide clear reason
   - Goes to review process
   - Minutes may be refunded

3. **Auto-Accept**:
   - If no action within validation window (default: 48 hours)
   - Feedback auto-accepted
   - Minutes automatically released

## Best Practices for Testers

- Spend the full minimum time exploring the app
- Provide specific, actionable feedback
- Include repro steps for bugs
- Be constructive and professional
- Use screenshots/recordings for clarity
- Test all required functionality
