import prompts from 'prompts';
import { TestloopClient, quoteChargedMinutes, type TestTemplate } from '@5teel/testloop-sdk';
import { loadConfig, loadToken } from '../config';

export async function requestCommand() {
  const config = loadConfig();
  const token = loadToken();

  if (!token) {
    console.error('❌ Not logged in. Run: testloop init');
    process.exit(1);
  }

  if (!config.projectId) {
    console.error('❌ No project configured. Run: testloop init');
    process.exit(1);
  }

  const response = await prompts([
    {
      type: 'select',
      name: 'template',
      message: 'Test template:',
      choices: [
        { title: 'Smoke Test - Quick validation', value: 'smoke_test' },
        { title: 'First Impression - UX feedback', value: 'first_impression' },
        { title: 'Bug Hunt - Find edge cases', value: 'bug_hunt' },
        { title: 'Multiplayer Session', value: 'multiplayer_session' },
        { title: 'Device Matrix - Cross-platform', value: 'device_matrix' },
      ],
    },
    {
      type: 'text',
      name: 'title',
      message: 'Test title:',
    },
    {
      type: 'text',
      name: 'appUrl',
      message: 'App URL:',
    },
    {
      type: 'number',
      name: 'testersNeeded',
      message: 'Number of testers:',
      initial: 3,
    },
    {
      type: 'number',
      name: 'minutesBudget',
      message: 'Minutes budget:',
      initial: 30,
    },
  ]);

  if (!response.template) {
    console.log('Request cancelled.');
    return;
  }

  const quote = quoteChargedMinutes({ minutesBudget: response.minutesBudget });
  const { maxMinutesPerTest } = config.spendingLimits || {};
  if (maxMinutesPerTest && quote.chargedMinutes > maxMinutesPerTest) {
    console.error(`❌ Charged minutes (${quote.chargedMinutes}) exceed the limit of ${maxMinutesPerTest}`);
    return;
  }

  const client = new TestloopClient({
    baseUrl: config.apiUrl,
    token,
  });

  try {
    const draft = await client.createTestRequest({
      projectId: config.projectId,
      template: response.template as TestTemplate,
      title: response.title,
      appUrl: response.appUrl,
      testersNeeded: response.testersNeeded,
      minutesBudget: response.minutesBudget,
    });
    const testRequest = await client.publishTestRequest(draft.id);

    console.log('\n✓ Test request published!\n');
    console.log(`ID: ${testRequest.id}`);
    console.log(`Template: ${testRequest.template}`);
    console.log(`Testers: ${testRequest.testersNeeded}`);
    console.log(`Base budget: ${testRequest.minutesBudget} minutes`);
    console.log(`Charged (escrowed): ${testRequest.chargedMinutes} minutes`);
    console.log(`Status: ${testRequest.status}\n`);
  } catch (err: unknown) {
    const error = err as { message?: string };
    console.error('❌ Failed to create test request:', error.message);
    process.exit(1);
  }
}
