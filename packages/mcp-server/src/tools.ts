import { TestloopClient, quoteChargedMinutes, type CreateTestRequestInput } from '@5teel/testloop-sdk';
import { checkSpendingLimits, sanitizeFeedbackContent, type SpendingLimits } from './guardrails';

export interface ToolContext {
  client: TestloopClient;
  projectId: string;
  spendingLimits: SpendingLimits;
}

export async function handleTestloopStatus(context: ToolContext) {
  const [project, balance, testRequests] = await Promise.all([
    context.client.getProject(context.projectId),
    context.client.getMinuteBalance(),
    context.client.listTestRequests({ projectId: context.projectId }),
  ]);

  const openTests = testRequests.testRequests.filter(t => t.status === 'open').length;
  const inProgressTests = testRequests.testRequests.filter(t => t.status === 'in_progress').length;

  return {
    project: {
      id: project.id,
      name: project.name,
    },
    balance: {
      available: balance.available,
      escrowed: balance.escrowed,
      total: balance.total,
    },
    testRequests: {
      open: openTests,
      inProgress: inProgressTests,
      total: testRequests.testRequests.length,
    },
  };
}

export async function handleTestloopBalance(context: ToolContext, includeHistory = false) {
  const balance = await context.client.getMinuteBalance();
  const result: Record<string, unknown> = {
    available: balance.available,
    escrowed: balance.escrowed,
    total: balance.total,
  };

  if (includeHistory) {
    const ledger = await context.client.getMinuteLedger({ limit: 10 });
    result.recentTransactions = ledger.entries.map(entry => ({
      type: entry.type,
      amount: entry.amount,
      balance: entry.balance,
      description: entry.description,
      createdAt: entry.createdAt,
    }));
  }

  return result;
}

export async function handleCreateTestRequest(
  context: ToolContext,
  input: CreateTestRequestInput
) {
  const quote = quoteChargedMinutes(input);
  const guardrail = checkSpendingLimits(quote.chargedMinutes, context.spendingLimits);

  if (!guardrail.allowed) {
    throw new Error(guardrail.reason);
  }

  const draft = await context.client.createTestRequest(input);

  if (guardrail.requiresApproval) {
    return {
      status: 'pending_approval',
      message: `${guardrail.reason} A draft was saved and no minutes were escrowed. Publish it after approval.`,
      quote,
      testRequest: {
        id: draft.id,
        status: draft.status,
        chargedMinutes: draft.chargedMinutes,
      },
    };
  }

  const testRequest = await context.client.publishTestRequest(draft.id);

  return {
    status: 'created',
    quote,
    testRequest: {
      id: testRequest.id,
      template: testRequest.template,
      testersNeeded: testRequest.testersNeeded,
      minutesBudget: testRequest.minutesBudget,
      chargedMinutes: testRequest.chargedMinutes,
      status: testRequest.status,
    },
  };
}

export async function handleScheduleSession(
  context: ToolContext,
  testRequestId: string,
  slotTime: string,
  timezone?: string
) {
  const session = await context.client.scheduleSession(testRequestId, {
    slotTime,
    timezone,
  });

  return {
    sessionId: session.id,
    slotTime: session.slotTime,
    timezone: session.timezone,
    status: session.status,
  };
}

export async function handleListFeedback(context: ToolContext, testRequestId: string) {
  const result = await context.client.listFeedback(testRequestId);

  return {
    feedback: result.feedback.map(f => ({
      id: f.id,
      status: f.status,
      timeOnApp: f.timeOnAppMinutes,
      bugsCount: f.bugs?.length || 0,
      hasRecording: !!f.recordingUrl,
      submittedAt: f.submittedAt,
    })),
    total: result.feedback.length,
    pendingValidation: result.feedback.filter(f => f.status === 'submitted').length,
  };
}

export async function handleGetFeedback(context: ToolContext, feedbackId: string) {
  const feedback = await context.client.getFeedback(feedbackId);

  const sanitizedInsight = sanitizeFeedbackContent(feedback.insight);

  return {
    id: feedback.id,
    testRequestId: feedback.testRequestId,
    status: feedback.status,
    timeOnApp: feedback.timeOnAppMinutes,
    insight: sanitizedInsight,
    bugs: feedback.bugs?.map(bug => ({
      severity: bug.severity,
      description: sanitizeFeedbackContent(bug.description),
      reproSteps: bug.reproSteps,
    })),
    ratings: feedback.ratings,
    tasksCompleted: feedback.tasksCompleted,
    recordingUrl: feedback.recordingUrl,
    submittedAt: feedback.submittedAt,
  };
}

export async function handleAcceptFeedback(
  context: ToolContext,
  feedbackId: string,
  notes?: string
) {
  const feedback = await context.client.acceptFeedback(feedbackId, notes);

  return {
    status: 'accepted',
    feedbackId: feedback.id,
    message: 'Feedback accepted. Minutes released to tester.',
  };
}

export async function handleFlagFeedback(
  context: ToolContext,
  feedbackId: string,
  reason: string
) {
  const feedback = await context.client.flagFeedback(feedbackId, reason);

  return {
    status: 'flagged',
    feedbackId: feedback.id,
    message: 'Feedback flagged for review.',
  };
}

export async function handleOpenApp() {
  return {
    options: [
      {
        type: 'deploy_preview',
        description: 'Deploy your app to a preview URL (Vercel, Netlify, etc.)',
        example: 'Deploy to Vercel and use the preview URL',
      },
      {
        type: 'tunnel',
        description: 'Create a tunnel for localhost testing',
        tools: ['ngrok', 'cloudflared', 'localtunnel'],
        example: 'npx localtunnel --port 3000',
      },
      {
        type: 'mobile_app',
        description: 'For mobile apps, provide TestFlight or APK links',
        platforms: ['TestFlight (iOS)', 'Google Play Beta', 'Direct APK'],
      },
      {
        type: 'test_accounts',
        description: 'Create test accounts or seed data for testers',
        note: 'Never commit credentials. Add to testloop.config.json testAccounts field',
      },
    ],
  };
}
