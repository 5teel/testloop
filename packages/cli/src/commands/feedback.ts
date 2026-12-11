import { TestloopClient } from '@5teel/testloop-sdk';
import { loadConfig, loadToken } from '../config';

export async function feedbackCommand(options: { testId?: string }) {
  const config = loadConfig();
  const token = loadToken();

  if (!token) {
    console.error('❌ Not logged in. Run: testloop init');
    process.exit(1);
  }

  if (!options.testId) {
    console.error('❌ Please specify --test-id');
    process.exit(1);
  }

  const client = new TestloopClient({
    baseUrl: config.apiUrl,
    token,
  });

  try {
    const result = await client.listFeedback(options.testId);

    if (result.feedback.length === 0) {
      console.log('\nNo feedback yet for this test.\n');
      return;
    }

    console.log(`\n📝 Feedback for Test ${options.testId}\n`);

    result.feedback.forEach((feedback, index) => {
      console.log(`${index + 1}. Feedback ${feedback.id.slice(0, 8)}`);
      console.log(`   Status: ${feedback.status}`);
      console.log(`   Time on app: ${feedback.timeOnAppMinutes || 0} minutes`);
      console.log(`   Insight: ${feedback.insight.slice(0, 100)}...`);
      
      if (feedback.bugs && feedback.bugs.length > 0) {
        console.log(`   Bugs reported: ${feedback.bugs.length}`);
      }

      if (feedback.ratings) {
        console.log(`   Ratings: ${Object.entries(feedback.ratings).map(([k, v]) => `${k}:${v}`).join(', ')}`);
      }

      console.log('');
    });

    const pendingCount = result.feedback.filter(f => f.status === 'submitted').length;
    if (pendingCount > 0) {
      console.log(`⚠️  ${pendingCount} feedback item(s) need validation`);
      console.log('Use testloop feedback --test-id <id> to review and accept/flag\n');
    }
  } catch (err: unknown) {
    const error = err as { message?: string };
    console.error('❌ Failed to fetch feedback:', error.message);
    process.exit(1);
  }
}
