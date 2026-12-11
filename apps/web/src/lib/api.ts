import {
  TestloopClient,
  type CreateTestRequestInput,
  type DeviceCodeResponse,
  type Feedback,
  type LedgerEntry,
  type MinuteBalance,
  type Project,
  type ScheduleSessionInput,
  type SubmitFeedbackInput,
  type TestRequest,
  type TestSession,
  type TokenResponse,
} from '@testloop/sdk';
import type { SpendCaps } from './storage';

export class ApiRequestError extends Error {
  readonly status: number | undefined;
  readonly code: string | undefined;

  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
  }
}

export function messageOf(error: unknown): string {
  if (error instanceof Error && error.message) return error.message.replace(/^API Error:\s*/, '');
  return 'Something went wrong';
}

export interface EmailCodeResponse {
  email: string;
  expires_in: number;
  dev_code?: string;
}

export interface CheckoutResponse {
  id: string;
  url: string;
  minutes: number;
}

export interface AccountSettings {
  spendingLimits: SpendCaps;
}

export const LEDGER_PAGE_SIZE = 5;

export const minutePacks = [
  { minutes: 30, name: 'Starter', detail: 'A smoke test, or a short first look.' },
  { minutes: 60, name: 'Session', detail: 'One focused round with a few testers.' },
  { minutes: 180, name: 'Hunt', detail: 'A bug hunt or a pass across devices.' },
  { minutes: 600, name: 'Studio', detail: 'A week of sessions. Minutes stay in escrow until you accept feedback.' },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function readBody(response: Response): Promise<Record<string, unknown>> {
  const text = await response.text();
  if (!text) return {};
  try {
    const parsed: unknown = JSON.parse(text);
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export class TestloopApi {
  private readonly client: TestloopClient;

  constructor(
    private readonly token: string | null,
    private readonly baseUrl: string
  ) {
    this.client = new TestloopClient({
      token: token || undefined,
      baseUrl,
    });
  }

  private async raw<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    if (this.token) headers.set('Authorization', `Bearer ${this.token}`);

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, { ...init, headers });
    } catch {
      throw new ApiRequestError('Cannot reach the Testloop API. Check the base URL and try again.');
    }

    const body = await readBody(response);
    if (!response.ok) {
      const message = typeof body.message === 'string' ? body.message : response.statusText || 'Request failed';
      const code = typeof body.error === 'string' ? body.error : undefined;
      throw new ApiRequestError(message, response.status, code);
    }
    return body as T;
  }

  private async sdk<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      const message = messageOf(error);
      if (/not authenticated|unauthorized/i.test(message)) {
        throw new ApiRequestError(message, 401, 'unauthorized');
      }
      throw new ApiRequestError(message);
    }
  }

  initiateDeviceCode(): Promise<DeviceCodeResponse> {
    return this.sdk(() => this.client.initiateDeviceCode());
  }

  pollDeviceToken(deviceCode: string): Promise<TokenResponse> {
    return this.sdk(() => this.client.pollDeviceToken(deviceCode));
  }

  authorizeDevice(userCode: string): Promise<{ authorized: boolean }> {
    return this.raw('/auth/device/authorize', {
      method: 'POST',
      body: JSON.stringify({ user_code: userCode }),
    });
  }

  startEmail(email: string): Promise<EmailCodeResponse> {
    return this.raw('/auth/email/code', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  verifyEmail(email: string, code: string): Promise<TokenResponse> {
    return this.raw('/auth/email/verify', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    });
  }

  getSettings(): Promise<AccountSettings> {
    return this.raw('/account/settings');
  }

  updateSettings(spendingLimits: SpendCaps): Promise<AccountSettings> {
    return this.raw('/account/settings', {
      method: 'PUT',
      body: JSON.stringify({ spendingLimits }),
    });
  }

  startCheckout(minutes: number, successUrl: string, cancelUrl: string): Promise<CheckoutResponse> {
    return this.raw('/minutes/checkout', {
      method: 'POST',
      body: JSON.stringify({ minutes, successUrl, cancelUrl }),
    });
  }

  listProjects(): Promise<{ projects: Project[] }> {
    return this.sdk(() => this.client.listProjects());
  }

  createProject(data: { name: string; description?: string }): Promise<Project> {
    return this.sdk(() => this.client.createProject(data));
  }

  getMinuteBalance(): Promise<MinuteBalance> {
    return this.sdk(() => this.client.getMinuteBalance());
  }

  getMinuteLedger(params?: { limit?: number; offset?: number }): Promise<{ entries: LedgerEntry[]; total: number }> {
    return this.sdk(() => this.client.getMinuteLedger(params));
  }

  listTestRequests(params?: { projectId?: string; status?: string }): Promise<{ testRequests: TestRequest[] }> {
    return this.sdk(() => this.client.listTestRequests(params));
  }

  createTestRequest(data: CreateTestRequestInput): Promise<TestRequest> {
    return this.sdk(() => this.client.createTestRequest(data));
  }

  getTestRequest(testRequestId: string): Promise<TestRequest> {
    return this.sdk(() => this.client.getTestRequest(testRequestId));
  }

  listSessions(testRequestId: string): Promise<{ sessions: TestSession[] }> {
    return this.sdk(() => this.client.listSessions(testRequestId));
  }

  scheduleSession(testRequestId: string, data: ScheduleSessionInput): Promise<TestSession> {
    return this.sdk(() => this.client.scheduleSession(testRequestId, data));
  }

  checkInToSession(sessionId: string): Promise<TestSession> {
    return this.sdk(() => this.client.checkInToSession(sessionId));
  }

  listFeedback(testRequestId: string): Promise<{ feedback: Feedback[] }> {
    return this.sdk(() => this.client.listFeedback(testRequestId));
  }

  submitFeedback(data: SubmitFeedbackInput): Promise<Feedback> {
    return this.sdk(() => this.client.submitFeedback(data));
  }

  acceptFeedback(feedbackId: string, notes?: string): Promise<Feedback> {
    return this.sdk(() => this.client.acceptFeedback(feedbackId, notes));
  }

  flagFeedback(feedbackId: string, reason: string): Promise<Feedback> {
    return this.sdk(() => this.client.flagFeedback(feedbackId, reason));
  }

  browseAvailableTests(params?: { template?: string; platform?: string }): Promise<{ tests: TestRequest[] }> {
    return this.sdk(() => this.client.browseAvailableTests(params));
  }

  claimSlot(sessionId: string, role?: string): Promise<TestSession> {
    return this.sdk(() => this.client.claimSlot(sessionId, role));
  }
}
