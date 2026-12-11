#!/usr/bin/env node

import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';

const app: express.Express = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

interface User {
  id: string;
  email: string;
  balance: { available: number; escrowed: number };
}

interface Project {
  id: string;
  name: string;
  description?: string;
  userId: string;
  apiKey: string;
  createdAt: string;
  updatedAt: string;
}

interface TestRequest {
  id: string;
  projectId: string;
  template: string;
  title?: string;
  description?: string;
  appUrl?: string;
  testersNeeded: number;
  concurrentTesters?: number;
  minutesBudget: number;
  minutesPerTester?: number;
  platforms?: string[];
  roles?: Array<{ name: string; description?: string }>;
  testAccounts?: Array<{ username?: string; password?: string; role?: string }>;
  deadline?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface SessionTester {
  userId: string;
  role?: string;
  status: string;
  checkedInAt?: string;
}

interface TestSession {
  id: string;
  testRequestId: string;
  slotTime: string;
  timezone?: string;
  testers: SessionTester[];
  backupTesters: string[];
  status: string;
  createdAt: string;
}

interface Bug {
  description: string;
  severity: string;
  reproSteps?: string[];
  screenshotUrls?: string[];
}

interface Feedback {
  id: string;
  testRequestId: string;
  sessionId?: string;
  testerId: string;
  template: string;
  insight: string;
  tasksCompleted?: Array<{ task: string; completed: boolean; notes?: string }>;
  bugs?: Bug[];
  ratings?: Record<string, number>;
  recordingUrl?: string;
  timeOnAppMinutes?: number;
  status: string;
  validationNotes?: string;
  submittedAt: string;
  validatedAt?: string;
}

interface LedgerEntry {
  id: string;
  userId: string;
  type: string;
  amount: number;
  balance: number;
  testRequestId?: string;
  feedbackId?: string;
  description?: string;
  createdAt: string;
}

interface DeviceCode {
  userCode: string;
  userId: string;
  authorized: boolean;
}

interface SpendCaps {
  maxMinutesPerTest?: number;
  requireApprovalAbove?: number;
}

interface CheckoutSession {
  id: string;
  userId: string;
  minutes: number;
  successUrl: string;
  cancelUrl: string;
  paid: boolean;
}

const MINUTE_PACKS = [30, 60, 180, 600];

const TEMPLATE_RULES: Record<string, { minInsight: number; minMinutes: number }> = {
  smoke_test: { minInsight: 50, minMinutes: 5 },
  first_impression: { minInsight: 100, minMinutes: 10 },
  bug_hunt: { minInsight: 100, minMinutes: 15 },
  multiplayer_session: { minInsight: 100, minMinutes: 10 },
  device_matrix: { minInsight: 100, minMinutes: 8 },
};

const users = new Map<string, User>();
const projects = new Map<string, Project>();
const testRequests = new Map<string, TestRequest>();
const owners = new Map<string, string>();
const sessions = new Map<string, TestSession>();
const feedback = new Map<string, Feedback>();
const ledger = new Map<string, LedgerEntry[]>();
const deviceCodes = new Map<string, DeviceCode>();
const emailCodes = new Map<string, string>();
const accountSettings = new Map<string, { spendingLimits: SpendCaps }>();
const checkouts = new Map<string, CheckoutSession>();

const PORT = Number(process.env.PORT || 3000);
const webOrigin = process.env.TESTLOOP_WEB_ORIGIN || 'http://localhost:5173';

function getCurrentUser(req: express.Request): User | null {
  const auth = req.headers.authorization;
  if (auth?.startsWith('Bearer ')) {
    const token = auth.slice(7);
    return users.get(token) || null;
  }
  const apiKey = req.headers['x-api-key'];
  if (typeof apiKey === 'string' && apiKey) {
    const project = Array.from(projects.values()).find(item => item.apiKey === apiKey);
    if (project) return users.get(project.userId) || null;
  }
  return null;
}

function pushLedger(
  user: User,
  entry: Omit<LedgerEntry, 'id' | 'userId' | 'balance' | 'createdAt'>
): void {
  const list = ledger.get(user.id) || [];
  list.unshift({
    id: uuidv4(),
    userId: user.id,
    balance: user.balance.available,
    createdAt: new Date().toISOString(),
    ...entry,
  });
  ledger.set(user.id, list);
}

function seedLedger(userId: string): { available: number; escrowed: number } {
  const events: Array<{ type: string; amount: number; description: string }> = [
    { type: 'purchased', amount: 80, description: 'Minute pack — Starter' },
    { type: 'earned', amount: 25, description: 'Feedback accepted on Northwind' },
    { type: 'grant', amount: 15, description: 'Welcome grant' },
    { type: 'escrowed', amount: -30, description: 'Escrow for smoke test' },
    { type: 'earned', amount: 20, description: 'Bug hunt on Lumen' },
    { type: 'penalty', amount: -10, description: 'No-show penalty' },
    { type: 'refunded', amount: 30, description: 'Escrow refunded — smoke test cancelled' },
    { type: 'purchased', amount: 60, description: 'Minute pack — Session' },
    { type: 'escrowed', amount: -20, description: 'Escrow for first impression' },
    { type: 'earned', amount: 12, description: 'Device matrix on Harbor' },
    { type: 'spent', amount: -8, description: 'Platform adjustment' },
    { type: 'earned', amount: 10, description: 'Smoke test on Paperweight' },
  ];

  let available = 0;
  const entries: LedgerEntry[] = events.map((event, index) => {
    available += event.amount;
    return {
      id: uuidv4(),
      userId,
      type: event.type,
      amount: event.amount,
      balance: available,
      description: event.description,
      createdAt: new Date(Date.now() - (events.length - index) * 36e5).toISOString(),
    };
  });

  entries.reverse();
  ledger.set(userId, entries);
  return { available, escrowed: 20 };
}

function createUser(email: string): User {
  const id = uuidv4();
  const seeded = seedLedger(id);
  const user: User = {
    id,
    email,
    balance: { available: seeded.available, escrowed: seeded.escrowed },
  };
  users.set(id, user);
  accountSettings.set(id, {
    spendingLimits: { maxMinutesPerTest: 120, requireApprovalAbove: 60 },
  });
  return user;
}

function safeHttpUrl(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  try {
    const url = new URL(value);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.toString();
  } catch {
    return fallback;
  }
  return fallback;
}

function seedDemo(): void {
  const ava = createUser('ava@example.com');
  const project: Project = {
    id: 'demo-harbor',
    name: 'Harbor',
    description: 'A co-op notebook for late-night builds.',
    userId: ava.id,
    apiKey: 'tl_demo_harbor',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  projects.set(project.id, project);

  const demos: Array<Omit<TestRequest, 'id' | 'createdAt' | 'updatedAt' | 'minutesPerTester'>> = [
    {
      projectId: project.id,
      template: 'multiplayer_session',
      title: 'Harbor night lobby',
      description: 'Four people join a room and edit the same note. Watch sync, presence, and reconnects.',
      appUrl: 'https://harbor.example',
      testersNeeded: 4,
      concurrentTesters: 4,
      minutesBudget: 40,
      platforms: ['web', 'desktop'],
      roles: [
        { name: 'host', description: 'Creates the room' },
        { name: 'editor', description: 'Edits the shared note' },
      ],
      status: 'open',
    },
    {
      projectId: project.id,
      template: 'bug_hunt',
      title: 'Checkout edge cases',
      description: 'Try expired cards, empty carts, and the back button mid-payment.',
      appUrl: 'https://harbor.example/checkout',
      testersNeeded: 2,
      minutesBudget: 30,
      platforms: ['web', 'ios'],
      status: 'open',
    },
    {
      projectId: project.id,
      template: 'first_impression',
      title: 'Onboarding rewrite',
      description: 'Fresh eyes on the first three minutes. Do not read the docs first.',
      appUrl: 'https://harbor.example/start',
      testersNeeded: 3,
      minutesBudget: 30,
      platforms: ['web'],
      status: 'open',
    },
    {
      projectId: project.id,
      template: 'smoke_test',
      title: 'Deploy smoke — billing',
      description: 'Sign in, open billing, and confirm the balance renders.',
      appUrl: 'https://harbor.example/billing',
      testersNeeded: 1,
      minutesBudget: 10,
      platforms: ['web'],
      status: 'open',
    },
    {
      projectId: project.id,
      template: 'device_matrix',
      title: 'Editor on small screens',
      description: 'Same build on a phone, a tablet, and a laptop browser.',
      appUrl: 'https://harbor.example/editor',
      testersNeeded: 3,
      minutesBudget: 24,
      platforms: ['web', 'ios', 'android'],
      status: 'open',
    },
  ];

  demos.forEach(demo => {
    const id = uuidv4();
    const testRequest: TestRequest = {
      ...demo,
      id,
      minutesPerTester: demo.minutesBudget / demo.testersNeeded,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    testRequests.set(id, testRequest);
    owners.set(id, ava.id);
  });

  const lobbyTest = Array.from(testRequests.values()).find(item => item.template === 'multiplayer_session');
  if (lobbyTest) {
    const guest = createUser('sam@example.com');
    const session: TestSession = {
      id: uuidv4(),
      testRequestId: lobbyTest.id,
      slotTime: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      timezone: 'UTC',
      testers: [
        {
          userId: guest.id,
          role: 'host',
          status: 'checked_in',
          checkedInAt: new Date().toISOString(),
        },
      ],
      backupTesters: [],
      status: 'waiting',
      createdAt: new Date().toISOString(),
    };
    sessions.set(session.id, session);
  }
}

seedDemo();

app.post('/v1/auth/device/code', (_req, res) => {
  const deviceCode = uuidv4();
  const userCode = Math.random().toString(36).substring(2, 8).toUpperCase();
  const record: DeviceCode = { userCode, userId: '', authorized: false };
  deviceCodes.set(deviceCode, record);

  const timer = setTimeout(() => {
    const current = deviceCodes.get(deviceCode);
    if (!current || current.authorized) return;
    const user = createUser(`user${Math.floor(Math.random() * 1000)}@example.com`);
    current.userId = user.id;
    current.authorized = true;
  }, 3000);
  timer.unref();

  res.json({
    device_code: deviceCode,
    user_code: userCode,
    verification_uri: `${webOrigin}/verify`,
    expires_in: 600,
    interval: 2,
  });
});

app.post('/v1/auth/device/authorize', (req, res) => {
  const userCode = String(req.body.user_code || '').trim().toUpperCase();
  for (const record of deviceCodes.values()) {
    if (record.userCode !== userCode) continue;
    if (!record.userId) {
      const user = createUser(`device-${userCode.toLowerCase()}@example.com`);
      record.userId = user.id;
    }
    record.authorized = true;
    return res.json({ authorized: true });
  }
  return res.status(400).json({ error: 'invalid_code', message: 'Unknown user code' });
});

app.post('/v1/auth/device/token', (req, res) => {
  const { device_code } = req.body as { device_code?: string };
  const codeData = device_code ? deviceCodes.get(device_code) : undefined;

  if (!codeData) {
    return res.status(400).json({ error: 'invalid_grant', message: 'Invalid device code' });
  }

  if (!codeData.authorized) {
    return res.status(400).json({
      error: 'authorization_pending',
      message: 'User has not authorized yet',
    });
  }

  return res.json({
    access_token: codeData.userId,
    token_type: 'Bearer',
    expires_in: 3600,
  });
});

app.post('/v1/auth/email/code', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!email.includes('@')) {
    return res.status(400).json({ error: 'invalid_email', message: 'Enter a valid email' });
  }
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  emailCodes.set(email, code);
  return res.json({
    email,
    expires_in: 600,
    dev_code: code,
  });
});

app.post('/v1/auth/email/verify', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const code = String(req.body.code || '').trim();
  if (!email || emailCodes.get(email) !== code) {
    return res.status(400).json({ error: 'invalid_code', message: 'That code does not match' });
  }
  emailCodes.delete(email);
  const existing = Array.from(users.values()).find(user => user.email === email);
  const user = existing || createUser(email);
  return res.json({
    access_token: user.id,
    token_type: 'Bearer',
    expires_in: 3600,
  });
});

app.get('/v1/account/settings', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }
  return res.json(accountSettings.get(user.id) || { spendingLimits: {} });
});

app.put('/v1/account/settings', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }
  const incoming = (req.body?.spendingLimits || {}) as SpendCaps;
  const spendingLimits: SpendCaps = {};
  if (incoming.maxMinutesPerTest != null) {
    const value = Number(incoming.maxMinutesPerTest);
    if (!Number.isFinite(value) || value < 0) {
      return res.status(400).json({ error: 'invalid_settings', message: 'Spend cap must be a positive number' });
    }
    spendingLimits.maxMinutesPerTest = value;
  }
  if (incoming.requireApprovalAbove != null) {
    const value = Number(incoming.requireApprovalAbove);
    if (!Number.isFinite(value) || value < 0) {
      return res.status(400).json({ error: 'invalid_settings', message: 'Approval threshold must be a positive number' });
    }
    spendingLimits.requireApprovalAbove = value;
  }
  const saved = { spendingLimits };
  accountSettings.set(user.id, saved);
  return res.json(saved);
});

app.get('/v1/projects', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }

  const userProjects = Array.from(projects.values()).filter(item => item.userId === user.id);
  return res.json({ projects: userProjects });
});

app.post('/v1/projects', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }
  if (!req.body.name || typeof req.body.name !== 'string') {
    return res.status(400).json({ error: 'invalid_project', message: 'Project name is required' });
  }

  const project: Project = {
    id: uuidv4(),
    name: req.body.name,
    description: req.body.description,
    userId: user.id,
    apiKey: `tl_${uuidv4().replace(/-/g, '')}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  projects.set(project.id, project);
  return res.status(201).json(project);
});

app.get('/v1/projects/:projectId', (req, res) => {
  const project = projects.get(req.params.projectId);
  if (!project) {
    return res.status(404).json({ error: 'not_found', message: 'Project not found' });
  }
  return res.json(project);
});

app.get('/v1/minutes/balance', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }

  return res.json({
    userId: user.id,
    available: user.balance.available,
    escrowed: user.balance.escrowed,
    total: user.balance.available + user.balance.escrowed,
  });
});

app.get('/v1/minutes/ledger', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }

  const entries = ledger.get(user.id) || [];
  const limit = parseInt(req.query.limit as string, 10) || 50;
  const offset = parseInt(req.query.offset as string, 10) || 0;

  return res.json({
    entries: entries.slice(offset, offset + limit),
    total: entries.length,
  });
});

app.post('/v1/minutes/checkout', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }
  const minutes = Number(req.body.minutes);
  if (!MINUTE_PACKS.includes(minutes)) {
    return res.status(400).json({ error: 'invalid_pack', message: 'Unknown minute pack' });
  }
  const id = uuidv4();
  const session: CheckoutSession = {
    id,
    userId: user.id,
    minutes,
    successUrl: safeHttpUrl(req.body.successUrl, `${webOrigin}/app/minutes?checkout=success`),
    cancelUrl: safeHttpUrl(req.body.cancelUrl, `${webOrigin}/app/minutes?checkout=cancel`),
    paid: false,
  };
  checkouts.set(id, session);
  return res.json({
    id,
    url: `http://localhost:${PORT}/checkout/${id}`,
    minutes,
  });
});

app.get('/checkout/:id', (req, res) => {
  const session = checkouts.get(req.params.id);
  if (!session) {
    return res.status(404).type('html').send('<p>Checkout session not found.</p>');
  }
  return res.type('html').send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Testloop mock checkout</title>
  <style>
    body { font-family: Georgia, serif; background: #f6f1e7; color: #17191c; margin: 0; }
    main { max-width: 420px; margin: 10vh auto; padding: 32px; background: white; border: 1px solid #e2dcd0; }
    button, a { font-family: sans-serif; }
    button { background: #17191c; color: #e2f56a; border: 0; padding: 12px 18px; cursor: pointer; }
    a { color: #5e645c; margin-left: 16px; }
    .tag { font-family: sans-serif; letter-spacing: 0.14em; text-transform: uppercase; font-size: 12px; }
  </style>
</head>
<body>
  <main>
    <p class="tag">Mock checkout · no card is charged</p>
    <h1>${session.minutes} minutes</h1>
    <p>The live API redirects here to Stripe. This local stand-in adds the minutes when you continue.</p>
    <form method="post" action="/checkout/${session.id}/complete">
      <button type="submit">Add minutes</button>
      <a href="${session.cancelUrl}">Cancel</a>
    </form>
  </main>
</body>
</html>`);
});

app.post('/checkout/:id/complete', (req, res) => {
  const session = checkouts.get(req.params.id);
  if (!session) {
    return res.status(404).json({ error: 'not_found', message: 'Checkout session not found' });
  }
  if (!session.paid) {
    const user = users.get(session.userId);
    if (user) {
      user.balance.available += session.minutes;
      pushLedger(user, {
        type: 'purchased',
        amount: session.minutes,
        description: `Purchased ${session.minutes} minutes`,
      });
    }
    session.paid = true;
  }
  return res.redirect(session.successUrl);
});

app.get('/v1/test-requests', (req, res) => {
  const user = getCurrentUser(req);
  const projectId = req.query.projectId as string | undefined;
  const status = req.query.status as string | undefined;
  let results = Array.from(testRequests.values());

  if (user) {
    results = results.filter(item => owners.get(item.id) === user.id);
  }
  if (projectId) results = results.filter(item => item.projectId === projectId);
  if (status) results = results.filter(item => item.status === status);

  return res.json({ testRequests: results });
});

app.post('/v1/test-requests', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }

  const minutesBudget = Number(req.body.minutesBudget);
  const testersNeeded = Number(req.body.testersNeeded);
  if (!req.body.projectId || !req.body.template || !testersNeeded || !minutesBudget) {
    return res.status(400).json({
      error: 'invalid_request',
      message: 'projectId, template, testersNeeded, and minutesBudget are required',
    });
  }
  if (!projects.get(req.body.projectId)) {
    return res.status(400).json({ error: 'invalid_request', message: 'Unknown project' });
  }
  if (user.balance.available < minutesBudget) {
    return res.status(400).json({ error: 'insufficient_balance', message: 'Not enough minutes' });
  }

  const testRequest: TestRequest = {
    id: uuidv4(),
    projectId: req.body.projectId,
    template: req.body.template,
    title: req.body.title,
    description: req.body.description,
    appUrl: req.body.appUrl,
    testersNeeded,
    concurrentTesters: req.body.concurrentTesters,
    minutesBudget,
    minutesPerTester: minutesBudget / testersNeeded,
    platforms: req.body.platforms,
    roles: req.body.roles,
    testAccounts: req.body.testAccounts,
    deadline: req.body.deadline,
    status: 'open',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  user.balance.available -= minutesBudget;
  user.balance.escrowed += minutesBudget;
  pushLedger(user, {
    type: 'escrowed',
    amount: -minutesBudget,
    description: `Escrow for ${testRequest.title || testRequest.template}`,
    testRequestId: testRequest.id,
  });

  testRequests.set(testRequest.id, testRequest);
  owners.set(testRequest.id, user.id);
  return res.status(201).json(testRequest);
});

app.get('/v1/test-requests/:testRequestId', (req, res) => {
  const testRequest = testRequests.get(req.params.testRequestId);
  if (!testRequest) {
    return res.status(404).json({ error: 'not_found', message: 'Test request not found' });
  }
  return res.json(testRequest);
});

app.get('/v1/test-requests/:testRequestId/sessions', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }
  if (!testRequests.get(req.params.testRequestId)) {
    return res.status(404).json({ error: 'not_found', message: 'Test request not found' });
  }
  const results = Array.from(sessions.values()).filter(
    item => item.testRequestId === req.params.testRequestId
  );
  return res.json({ sessions: results });
});

app.post('/v1/test-requests/:testRequestId/sessions', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }
  const testRequest = testRequests.get(req.params.testRequestId);
  if (!testRequest) {
    return res.status(404).json({ error: 'not_found', message: 'Test request not found' });
  }
  if (owners.get(testRequest.id) !== user.id) {
    return res.status(403).json({ error: 'forbidden', message: 'Only the requester can schedule a session' });
  }
  if (!req.body.slotTime) {
    return res.status(400).json({ error: 'invalid_session', message: 'slotTime is required' });
  }
  const session: TestSession = {
    id: uuidv4(),
    testRequestId: testRequest.id,
    slotTime: req.body.slotTime,
    timezone: req.body.timezone,
    testers: [],
    backupTesters: [],
    status: 'scheduled',
    createdAt: new Date().toISOString(),
  };
  sessions.set(session.id, session);
  return res.status(201).json(session);
});

app.post('/v1/sessions/:sessionId/checkin', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }
  const session = sessions.get(req.params.sessionId);
  if (!session) {
    return res.status(404).json({ error: 'not_found', message: 'Session not found' });
  }
  const tester = session.testers.find(item => item.userId === user.id);
  if (!tester) {
    return res.status(400).json({ error: 'not_claimed', message: 'Claim a slot before checking in' });
  }
  tester.status = 'checked_in';
  tester.checkedInAt = new Date().toISOString();
  const testRequest = testRequests.get(session.testRequestId);
  const needed = testRequest?.concurrentTesters || testRequest?.testersNeeded || session.testers.length;
  const ready = session.testers.filter(item => item.status === 'checked_in' || item.status === 'completed').length;
  session.status = ready >= needed ? 'in_progress' : 'waiting';
  return res.json(session);
});

app.get('/v1/feedback', (req, res) => {
  const testRequestId = req.query.testRequestId as string | undefined;
  if (!testRequestId) {
    return res.status(400).json({ error: 'missing_param', message: 'testRequestId required' });
  }
  const results = Array.from(feedback.values()).filter(item => item.testRequestId === testRequestId);
  return res.json({ feedback: results });
});

app.post('/v1/feedback', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }
  const testRequest = testRequests.get(req.body.testRequestId);
  if (!testRequest) {
    return res.status(404).json({ error: 'not_found', message: 'Test request not found' });
  }
  const rules = TEMPLATE_RULES[req.body.template] || TEMPLATE_RULES[testRequest.template];
  const insight = String(req.body.insight || '').trim();
  if (!rules || insight.length < rules.minInsight) {
    return res.status(400).json({
      error: 'invalid_feedback',
      message: `Insight must be at least ${rules?.minInsight ?? 50} characters`,
    });
  }
  const timeOnApp = Number(req.body.timeOnAppMinutes || 0);
  if (timeOnApp < rules.minMinutes) {
    return res.status(400).json({
      error: 'invalid_feedback',
      message: `Spend at least ${rules.minMinutes} minutes on the app`,
    });
  }

  const feedbackItem: Feedback = {
    id: uuidv4(),
    testRequestId: req.body.testRequestId,
    sessionId: req.body.sessionId,
    testerId: user.id,
    template: req.body.template,
    insight,
    tasksCompleted: req.body.tasksCompleted,
    bugs: req.body.bugs,
    ratings: req.body.ratings,
    recordingUrl: req.body.recordingUrl,
    timeOnAppMinutes: timeOnApp,
    status: 'submitted',
    submittedAt: new Date().toISOString(),
  };

  feedback.set(feedbackItem.id, feedbackItem);
  return res.status(201).json(feedbackItem);
});

app.get('/v1/feedback/:feedbackId', (req, res) => {
  const feedbackItem = feedback.get(req.params.feedbackId);
  if (!feedbackItem) {
    return res.status(404).json({ error: 'not_found', message: 'Feedback not found' });
  }
  return res.json(feedbackItem);
});

app.post('/v1/feedback/:feedbackId/accept', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }
  const feedbackItem = feedback.get(req.params.feedbackId);
  if (!feedbackItem) {
    return res.status(404).json({ error: 'not_found', message: 'Feedback not found' });
  }
  const testRequest = testRequests.get(feedbackItem.testRequestId);
  if (!testRequest || owners.get(testRequest.id) !== user.id) {
    return res.status(403).json({ error: 'forbidden', message: 'Only the requester can accept feedback' });
  }
  if (feedbackItem.status !== 'accepted') {
    feedbackItem.status = 'accepted';
    feedbackItem.validatedAt = new Date().toISOString();
    feedbackItem.validationNotes = req.body?.notes;
    const payout = testRequest.minutesPerTester || 0;
    const tester = users.get(feedbackItem.testerId);
    if (tester && payout > 0) {
      user.balance.escrowed = Math.max(0, user.balance.escrowed - payout);
      tester.balance.available += payout;
      pushLedger(tester, {
        type: 'earned',
        amount: payout,
        description: `Earned for ${testRequest.title || testRequest.template}`,
        testRequestId: testRequest.id,
        feedbackId: feedbackItem.id,
      });
    }
  }
  return res.json(feedbackItem);
});

app.post('/v1/feedback/:feedbackId/flag', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }
  const feedbackItem = feedback.get(req.params.feedbackId);
  if (!feedbackItem) {
    return res.status(404).json({ error: 'not_found', message: 'Feedback not found' });
  }
  const testRequest = testRequests.get(feedbackItem.testRequestId);
  if (!testRequest || owners.get(testRequest.id) !== user.id) {
    return res.status(403).json({ error: 'forbidden', message: 'Only the requester can reject feedback' });
  }
  const reason = String(req.body?.reason || '').trim();
  if (!reason) {
    return res.status(400).json({ error: 'invalid_flag', message: 'A reason is required' });
  }
  feedbackItem.status = 'flagged';
  feedbackItem.validationNotes = reason;
  return res.json(feedbackItem);
});

app.get('/v1/tester/available-tests', (req, res) => {
  const template = req.query.template as string | undefined;
  const platform = req.query.platform as string | undefined;
  let results = Array.from(testRequests.values()).filter(item => item.status === 'open');
  if (template) results = results.filter(item => item.template === template);
  if (platform) results = results.filter(item => (item.platforms || []).includes(platform));
  return res.json({ tests: results });
});

app.post('/v1/tester/claim-slot', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }
  const session = sessions.get(req.body.sessionId);
  if (!session) {
    return res.status(404).json({ error: 'not_found', message: 'Session not found' });
  }
  const existing = session.testers.find(item => item.userId === user.id);
  if (existing) return res.json(session);
  const testRequest = testRequests.get(session.testRequestId);
  const cap = testRequest?.concurrentTesters || testRequest?.testersNeeded || 4;
  if (session.testers.length >= cap) {
    return res.status(400).json({ error: 'session_full', message: 'That session is full' });
  }
  session.testers.push({
    userId: user.id,
    role: req.body.role,
    status: 'claimed',
  });
  if (session.status === 'scheduled') session.status = 'waiting';
  return res.json(session);
});

app.get('/health', (_req, res) => {
  return res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

if (process.env.VITEST !== 'true') {
  app.listen(PORT, () => {
    console.log(`🧪 Testloop Mock Server running on http://localhost:${PORT}`);
    console.log(`   Health check: http://localhost:${PORT}/health`);
    console.log(`   API endpoint: http://localhost:${PORT}/v1`);
  });
}

export { app };
