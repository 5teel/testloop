export interface TestloopClientOptions {
  apiKey?: string;
  baseUrl?: string;
  token?: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  userId: string;
  apiKey?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface MinuteBalance {
  userId: string;
  available: number;
  escrowed: number;
  total: number;
}

export interface LedgerEntry {
  id: string;
  userId: string;
  type: 'earned' | 'spent' | 'purchased' | 'escrowed' | 'released' | 'refunded' | 'penalty';
  amount: number;
  balance: number;
  testRequestId?: string;
  feedbackId?: string;
  description?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export type TestTemplate = 
  | 'smoke_test'
  | 'first_impression'
  | 'bug_hunt'
  | 'multiplayer_session'
  | 'device_matrix';

export type DevicePlatform = 'web' | 'ios' | 'android' | 'desktop';

export type TestRequestStatus = 
  | 'draft'
  | 'open'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface TestRequest {
  id: string;
  projectId: string;
  template: TestTemplate;
  title?: string;
  description?: string;
  appUrl?: string;
  testersNeeded: number;
  concurrentTesters?: number;
  minutesBudget: number;
  minutesPerTester?: number;
  platforms?: DevicePlatform[];
  roles?: Array<{
    name: string;
    description?: string;
  }>;
  testAccounts?: Array<{
    username?: string;
    password?: string;
    role?: string;
  }>;
  seedDataUrl?: string;
  minimumMinutesOnApp?: number;
  deadline?: string;
  status: TestRequestStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateTestRequestInput {
  projectId: string;
  template: TestTemplate;
  title?: string;
  description?: string;
  appUrl?: string;
  testersNeeded: number;
  concurrentTesters?: number;
  minutesBudget: number;
  platforms?: DevicePlatform[];
  roles?: Array<{
    name: string;
    description?: string;
  }>;
  testAccounts?: Array<{
    username?: string;
    password?: string;
    role?: string;
  }>;
  deadline?: string;
}

export type SessionStatus = 
  | 'scheduled'
  | 'waiting'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type TesterStatus = 
  | 'claimed'
  | 'checked_in'
  | 'no_show'
  | 'completed';

export interface TestSession {
  id: string;
  testRequestId: string;
  slotTime: string;
  timezone?: string;
  testers?: Array<{
    userId: string;
    role?: string;
    status: TesterStatus;
    checkedInAt?: string;
  }>;
  backupTesters?: string[];
  status: SessionStatus;
  createdAt: string;
}

export interface ScheduleSessionInput {
  slotTime: string;
  timezone?: string;
  roles?: string[];
}

export type FeedbackStatus = 
  | 'submitted'
  | 'validated'
  | 'accepted'
  | 'flagged'
  | 'rejected';

export interface Bug {
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  reproSteps?: string[];
  screenshotUrls?: string[];
}

export interface Feedback {
  id: string;
  testRequestId: string;
  sessionId?: string;
  testerId: string;
  template: TestTemplate;
  tasksCompleted?: Array<{
    task: string;
    completed: boolean;
    notes?: string;
  }>;
  bugs?: Bug[];
  ratings?: Record<string, number>;
  insight: string;
  recordingUrl?: string;
  timeOnAppMinutes?: number;
  status: FeedbackStatus;
  validationNotes?: string;
  submittedAt: string;
  validatedAt?: string;
}

export interface SubmitFeedbackInput {
  testRequestId: string;
  sessionId?: string;
  template: TestTemplate;
  tasksCompleted?: Array<{
    task: string;
    completed: boolean;
    notes?: string;
  }>;
  bugs?: Bug[];
  ratings?: Record<string, number>;
  insight: string;
  recordingUrl?: string;
  timeOnAppMinutes?: number;
}

export interface DeviceCodeResponse {
  device_code: string;
  user_code: string;
  verification_uri: string;
  expires_in: number;
  interval: number;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in?: number;
}

export interface ApiError {
  error: string;
  message: string;
  details?: Record<string, unknown>;
}
