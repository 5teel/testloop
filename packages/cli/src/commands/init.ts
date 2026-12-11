import fs from 'fs';
import path from 'path';
import prompts from 'prompts';
import { TestloopClient } from '@5teel/testloop-sdk';
import {
  detectEditor,
  saveConfig,
  saveToken,
  registerMcpServer,
  type TestloopConfig,
} from '../config';

const TESTLOOP_MD_TEMPLATE = `# Testloop Agent Instructions

## What Testloop Is

Testloop helps you get your app tested by real users. You earn testing minutes by testing other apps, or purchase minutes directly.

## Available Commands

Your AI coding agent has these Testloop tools available:

- \`testloop_status\`: Check your project status and minute balance
- \`testloop_balance\`: View detailed minute balance and transaction history
- \`testloop_create_test_request\`: Request testing for your app
- \`testloop_schedule_session\`: Schedule a testing session with specific time slots
- \`testloop_list_feedback\`: See feedback from testers
- \`testloop_get_feedback\`: Get detailed feedback for a specific submission
- \`testloop_accept_feedback\`: Accept valid feedback (releases minutes to tester)
- \`testloop_flag_feedback\`: Flag invalid or low-quality feedback
- \`testloop_open_app\`: Get help exposing your app to testers

## When to Use Testloop

Ask your agent to use Testloop when:
- "Get my app tested"
- "Request user feedback on the new feature"
- "Schedule a multiplayer test session"
- "Check my Testloop balance"
- "Show me the latest test feedback"

## Test Templates

- **smoke_test**: Quick validation that core features work
- **first_impression**: Fresh user perspective on UX
- **bug_hunt**: Deep dive to find edge cases
- **multiplayer_session**: Test real-time interactions
- **device_matrix**: Cross-browser/device compatibility

## Important Notes

- A test request starts as a draft. Minutes are escrowed only when it is published
- Unreviewed feedback auto-accepts after 48 hours
- Missing a scheduled slot costs 5 minutes
- Always review feedback and accept or flag it
- For multiplayer tests, schedule sessions with enough lead time
- Never commit API keys or test account credentials
`;

export async function initCommand(options: { apiUrl?: string }) {
  console.log('🚀 Initializing Testloop in this project...\n');

  const editor = detectEditor();
  if (!editor) {
    console.log('⚠️  Could not detect Cursor, Claude, or Windsurf.');
    console.log('You can still use the CLI, but MCP integration will need manual setup.\n');
  } else {
    console.log(`✓ Detected ${editor.type}\n`);
  }

  const response = await prompts([
    {
      type: 'text',
      name: 'projectName',
      message: 'Project name:',
      initial: path.basename(process.cwd()),
    },
    {
      type: 'text',
      name: 'description',
      message: 'Project description (optional):',
    },
    {
      type: 'number',
      name: 'maxMinutesPerTest',
      message: 'Max minutes per test request (spending limit):',
      initial: 100,
    },
    {
      type: 'number',
      name: 'requireApprovalAbove',
      message: 'Require human approval for tests above (minutes):',
      initial: 50,
    },
  ]);

  if (!response.projectName) {
    console.log('Initialization cancelled.');
    return;
  }

  const config: TestloopConfig = {
    apiUrl: options.apiUrl || 'https://api.testloop.dev/v1',
    spendingLimits: {
      maxMinutesPerTest: response.maxMinutesPerTest,
      requireApprovalAbove: response.requireApprovalAbove,
    },
    editor: editor ? { type: editor.type, mcpConfigPath: editor.mcpConfigPath } : undefined,
  };

  saveConfig(config);
  console.log('✓ Created testloop.config.json\n');

  const testloopMdPath = path.join(process.cwd(), 'TESTLOOP.md');
  if (!fs.existsSync(testloopMdPath)) {
    fs.writeFileSync(testloopMdPath, TESTLOOP_MD_TEMPLATE);
    console.log('✓ Created TESTLOOP.md\n');
  }

  if (editor) {
    const { registerMcp } = await prompts({
      type: 'confirm',
      name: 'registerMcp',
      message: `Register Testloop MCP server in ${editor.type}?`,
      initial: true,
    });

    if (registerMcp) {
      registerMcpServer(editor);
      console.log(`✓ Registered MCP server in ${editor.mcpConfigPath}\n`);
    }
  }

  console.log('Now running device login flow...\n');

  const client = new TestloopClient({ baseUrl: config.apiUrl });
  
  try {
    const deviceCode = await client.initiateDeviceCode();
    
    console.log(`\n📱 To complete login, visit:\n`);
    console.log(`   ${deviceCode.verification_uri}`);
    console.log(`\n   Enter code: ${deviceCode.user_code}\n`);
    console.log('Waiting for authorization...');

    let attempts = 0;
    const maxAttempts = Math.floor(deviceCode.expires_in / deviceCode.interval);

    const pollInterval = setInterval(async () => {
      attempts++;
      
      try {
        const tokenResponse = await client.pollDeviceToken(deviceCode.device_code);
        clearInterval(pollInterval);
        
        saveToken(tokenResponse.access_token);
        console.log('\n✓ Login successful!\n');

        const clientWithToken = new TestloopClient({
          baseUrl: config.apiUrl,
          token: tokenResponse.access_token,
        });

        const project = await clientWithToken.createProject({
          name: response.projectName,
          description: response.description,
        });

        config.projectId = project.id;
        saveConfig(config);

        console.log(`✓ Created project: ${project.name} (${project.id})\n`);
        console.log('🎉 Testloop is ready to use!\n');
        console.log('Try: testloop status');
      } catch (err: unknown) {
        const error = err as { message?: string };
        if (error.message?.includes('authorization_pending')) {
          // Still waiting for authorization
        } else {
          clearInterval(pollInterval);
          console.error('\n❌ Login failed:', error.message);
        }
      }

      if (attempts >= maxAttempts) {
        clearInterval(pollInterval);
        console.error('\n❌ Login timed out. Please try again.');
      }
    }, deviceCode.interval * 1000);

  } catch (err: unknown) {
    const error = err as { message?: string };
    console.error('❌ Failed to initiate login:', error.message);
    process.exit(1);
  }
}
