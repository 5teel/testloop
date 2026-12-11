import type {
  TestloopClientOptions,
  Project,
  MinuteBalance,
  LedgerEntry,
  TestRequest,
  CreateTestRequestInput,
  TestSession,
  ScheduleSessionInput,
  Feedback,
  SubmitFeedbackInput,
  DeviceCodeResponse,
  TokenResponse,
  ApiError,
} from './types';

export class TestloopClient {
  private apiKey?: string;
  private token?: string;
  private baseUrl: string;

  constructor(options: TestloopClientOptions = {}) {
    this.apiKey = options.apiKey;
    this.token = options.token;
    this.baseUrl = options.baseUrl || 'https://api.testloop.dev/v1';
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers || {}) as Record<string, string>),
    };

    if (this.apiKey) {
      headers['X-API-Key'] = this.apiKey;
    } else if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let error: ApiError;
      try {
        error = await response.json() as ApiError;
      } catch {
        error = {
          error: 'unknown_error',
          message: response.statusText,
        };
      }
      throw new Error(`API Error (${error.error}): ${error.message}`);
    }

    return response.json() as Promise<T>;
  }

  async initiateDeviceCode(): Promise<DeviceCodeResponse> {
    return this.request<DeviceCodeResponse>('/auth/device/code', {
      method: 'POST',
    });
  }

  async pollDeviceToken(deviceCode: string): Promise<TokenResponse> {
    return this.request<TokenResponse>('/auth/device/token', {
      method: 'POST',
      body: JSON.stringify({ device_code: deviceCode }),
    });
  }

  async listProjects(): Promise<{ projects: Project[] }> {
    return this.request<{ projects: Project[] }>('/projects');
  }

  async createProject(data: { name: string; description?: string }): Promise<Project> {
    return this.request<Project>('/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getProject(projectId: string): Promise<Project> {
    return this.request<Project>(`/projects/${projectId}`);
  }

  async getMinuteBalance(): Promise<MinuteBalance> {
    return this.request<MinuteBalance>('/minutes/balance');
  }

  async getMinuteLedger(params?: {
    limit?: number;
    offset?: number;
  }): Promise<{ entries: LedgerEntry[]; total: number }> {
    const query = new URLSearchParams();
    if (params?.limit) query.set('limit', params.limit.toString());
    if (params?.offset) query.set('offset', params.offset.toString());
    
    return this.request<{ entries: LedgerEntry[]; total: number }>(
      `/minutes/ledger${query.toString() ? `?${query.toString()}` : ''}`
    );
  }

  async listTestRequests(params?: {
    projectId?: string;
    status?: string;
  }): Promise<{ testRequests: TestRequest[] }> {
    const query = new URLSearchParams();
    if (params?.projectId) query.set('projectId', params.projectId);
    if (params?.status) query.set('status', params.status);
    
    return this.request<{ testRequests: TestRequest[] }>(
      `/test-requests${query.toString() ? `?${query.toString()}` : ''}`
    );
  }

  async createTestRequest(data: CreateTestRequestInput): Promise<TestRequest> {
    return this.request<TestRequest>('/test-requests', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getTestRequest(testRequestId: string): Promise<TestRequest> {
    return this.request<TestRequest>(`/test-requests/${testRequestId}`);
  }

  /** Escrow chargedMinutes and move a draft to open. 400 insufficient_balance if short. */
  async publishTestRequest(testRequestId: string): Promise<TestRequest> {
    return this.request<TestRequest>(`/test-requests/${testRequestId}/publish`, {
      method: 'POST',
    });
  }

  async listSessions(testRequestId: string): Promise<{ sessions: TestSession[] }> {
    return this.request<{ sessions: TestSession[] }>(
      `/test-requests/${testRequestId}/sessions`
    );
  }

  async scheduleSession(
    testRequestId: string,
    data: ScheduleSessionInput
  ): Promise<TestSession> {
    return this.request<TestSession>(
      `/test-requests/${testRequestId}/sessions`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
  }

  async checkInToSession(sessionId: string): Promise<TestSession> {
    return this.request<TestSession>(`/sessions/${sessionId}/checkin`, {
      method: 'POST',
    });
  }

  async listFeedback(testRequestId: string): Promise<{ feedback: Feedback[] }> {
    return this.request<{ feedback: Feedback[] }>(
      `/feedback?testRequestId=${testRequestId}`
    );
  }

  async getFeedback(feedbackId: string): Promise<Feedback> {
    return this.request<Feedback>(`/feedback/${feedbackId}`);
  }

  async submitFeedback(data: SubmitFeedbackInput): Promise<Feedback> {
    return this.request<Feedback>('/feedback', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async acceptFeedback(
    feedbackId: string,
    notes?: string
  ): Promise<Feedback> {
    return this.request<Feedback>(`/feedback/${feedbackId}/accept`, {
      method: 'POST',
      body: JSON.stringify({ notes }),
    });
  }

  async flagFeedback(feedbackId: string, reason: string): Promise<Feedback> {
    return this.request<Feedback>(`/feedback/${feedbackId}/flag`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }

  async browseAvailableTests(params?: {
    template?: string;
    platform?: string;
  }): Promise<{ tests: TestRequest[] }> {
    const query = new URLSearchParams();
    if (params?.template) query.set('template', params.template);
    if (params?.platform) query.set('platform', params.platform);
    
    return this.request<{ tests: TestRequest[] }>(
      `/tester/available-tests${query.toString() ? `?${query.toString()}` : ''}`
    );
  }

  async claimSlot(sessionId: string, role?: string): Promise<TestSession> {
    return this.request<TestSession>('/tester/claim-slot', {
      method: 'POST',
      body: JSON.stringify({ sessionId, role }),
    });
  }
}
