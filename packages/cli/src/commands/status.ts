import { TestloopClient } from '@5teel/testloop-sdk';
import { loadConfig, loadToken } from '../config';

export async function statusCommand() {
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

  const client = new TestloopClient({
    baseUrl: config.apiUrl,
    token,
  });

  try {
    const [project, balance, testRequests] = await Promise.all([
      client.getProject(config.projectId),
      client.getMinuteBalance(),
      client.listTestRequests({ projectId: config.projectId }),
    ]);

    console.log('\n📊 Testloop Status\n');
    console.log(`Project: ${project.name}`);
    console.log(`Project ID: ${project.id}\n`);
    
    console.log('💰 Minute Balance:');
    console.log(`  Available: ${balance.available} minutes`);
    console.log(`  Escrowed: ${balance.escrowed} minutes`);
    console.log(`  Total: ${balance.total} minutes\n`);

    const openTests = testRequests.testRequests.filter(t => t.status === 'open');
    const inProgressTests = testRequests.testRequests.filter(t => t.status === 'in_progress');
    const completedTests = testRequests.testRequests.filter(t => t.status === 'completed');

    console.log('🧪 Test Requests:');
    console.log(`  Open: ${openTests.length}`);
    console.log(`  In Progress: ${inProgressTests.length}`);
    console.log(`  Completed: ${completedTests.length}\n`);

    if (inProgressTests.length > 0) {
      console.log('Active Tests:');
      inProgressTests.forEach(test => {
        console.log(`  - ${test.title || test.template} (${test.testersNeeded} testers)`);
      });
      console.log('');
    }
  } catch (err: unknown) {
    const error = err as { message?: string };
    console.error('❌ Failed to fetch status:', error.message);
    process.exit(1);
  }
}
