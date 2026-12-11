#!/usr/bin/env node

import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import {
  FEEDBACK_AUTO_ACCEPT_HOURS,
  NO_SHOW_PENALTY_MINUTES,
  quoteChargedMinutes,
  type DevicePlatform,
} from '@5teel/testloop-sdk';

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
  sessionMultiplier: number;
  deviceMultiplier: number;
  chargedMinutes: number;
  platforms?: string[];
  status: string;
  createdAt: string;
  updatedAt: string;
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
  testerId: string;
  template: string;
  insight: string;
  bugs?: Bug[];
  ratings?: Record<string, number>;
  timeOnAppMinutes?: number;
  status: string;
  submittedAt: string;
  autoAcceptAt: string;
  validatedAt?: string;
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
  status: string;
  createdAt: string;
}

interface LedgerRow {
  id: string;
  userId: string;
  type: string;
  amount: number;
  balance: number;
  description?: string;
  testRequestId?: string;
  feedbackId?: string;
  createdAt: string;
}

export interface MockServerOptions {
  rateLimit?: number;
  windowMs?: number;
  deviceAuthDelayMs?: number;
  starterGrant?: number;
}

const DEVICE_CODE_EXPIRES_IN_SECONDS = 600;
const DEVICE_CODE_INTERVAL_SECONDS = 5;
const TOKEN_EXPIRES_IN_SECONDS = 3600;

export function createApp(options: MockServerOptions = {}): express.Express {
  const rateLimitMax = options.rateLimit ?? 100;
  const windowMs = options.windowMs ?? 15 * 60 * 1000;
  const deviceAuthDelayMs = options.deviceAuthDelayMs ?? 3000;
  const starterGrant = options.starterGrant ?? 100;

  const app = express();
  app.use(cors());
  app.use(express.json());

  const users = new Map<string, User>();
  const projects = new Map<string, Project>();
  const testRequests = new Map<string, TestRequest>();
  const feedbackItems = new Map<string, Feedback>();
  const sessions = new Map<string, TestSession>();
  const ledger = new Map<string, LedgerRow[]>();
  const deviceCodes = new Map<string, { userId: string; authorized: boolean }>();
  const penalized = new Set<string>();
  const buckets = new Map<string, { count: number; resetAt: number }>();

  function addLedger(
    user: User,
    type: string,
    amount: number,
    description: string,
    refs: { testRequestId?: string; feedbackId?: string } = {}
  ) {
    const rows = ledger.get(user.id) || [];
    rows.unshift({
      id: uuidv4(),
      userId: user.id,
      type,
      amount,
      balance: user.balance.available,
      description,
      createdAt: new Date().toISOString(),
      ...refs,
    });
    ledger.set(user.id, rows);
  }

  function createUser(): User {
    const user: User = {
      id: uuidv4(),
      email: `user${Math.floor(Math.random() * 1000)}@example.com`,
      balance: { available: starterGrant, escrowed: 0 },
    };
    users.set(user.id, user);
    addLedger(user, 'grant', starterGrant, 'Starter grant');
    return user;
  }

  function getCurrentUser(req: express.Request): User | null {
    const apiKey = req.header('x-api-key');
    if (apiKey) {
      const project = Array.from(projects.values()).find(item => item.apiKey === apiKey);
      if (!project) return null;
      return users.get(project.userId) || null;
    }
    const auth = req.headers.authorization;
    if (auth?.startsWith('Bearer ')) {
      return users.get(auth.slice(7)) || null;
    }
    return null;
  }

  function requireUser(req: express.Request, res: express.Response): User | null {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
      return null;
    }
    return user;
  }

  function releaseFeedback(item: Feedback) {
    if (item.status === 'accepted') return;
    const testRequest = testRequests.get(item.testRequestId);
    const project = testRequest ? projects.get(testRequest.projectId) : undefined;
    const owner = project ? users.get(project.userId) : undefined;
    const share = testRequest?.minutesPerTester ?? 0;
    if (owner && share > 0) {
      const moved = Math.min(owner.balance.escrowed, share);
      owner.balance.escrowed -= moved;
      const tester = users.get(item.testerId);
      if (tester) {
        tester.balance.available += moved;
        addLedger(tester, 'released', moved, 'Feedback accepted', {
          testRequestId: item.testRequestId,
          feedbackId: item.id,
        });
      }
    }
    item.status = 'accepted';
    item.validatedAt = new Date().toISOString();
  }

  function maybeAutoAccept(item: Feedback) {
    if (item.status === 'submitted' && Date.parse(item.autoAcceptAt) <= Date.now()) {
      releaseFeedback(item);
    }
  }

  function applyNoShows(session: TestSession) {
    if (Date.parse(session.slotTime) > Date.now()) return;
    for (const tester of session.testers) {
      if (tester.status !== 'claimed') continue;
      tester.status = 'no_show';
      const key = `${session.id}:${tester.userId}`;
      if (penalized.has(key)) continue;
      penalized.add(key);
      const user = users.get(tester.userId);
      if (!user) continue;
      const deducted = Math.min(NO_SHOW_PENALTY_MINUTES, user.balance.available);
      user.balance.available -= deducted;
      addLedger(user, 'penalty', -deducted, '5-minute no-show penalty', {
        testRequestId: session.testRequestId,
      });
    }
  }

  app.use((req, res, next) => {
    if (req.path === '/health') return next();
    const key = String(req.headers.authorization || req.headers['x-api-key'] || req.ip);
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    const remaining = Math.max(0, rateLimitMax - bucket.count);
    const resetSeconds = Math.max(0, Math.ceil((bucket.resetAt - now) / 1000));
    res.setHeader('RateLimit-Limit', String(rateLimitMax));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(resetSeconds));
    if (bucket.count > rateLimitMax) {
      res.setHeader('Retry-After', String(resetSeconds));
      return res.status(429).json({ error: 'rate_limited', message: 'Too many requests' });
    }
    return next();
  });

  app.post('/v1/auth/device/code', (_req, res) => {
    const deviceCode = uuidv4();
    const userCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    deviceCodes.set(deviceCode, { userId: '', authorized: false });

    setTimeout(() => {
      const user = createUser();
      deviceCodes.set(deviceCode, { userId: user.id, authorized: true });
    }, deviceAuthDelayMs);

    return res.json({
      device_code: deviceCode,
      user_code: userCode,
      verification_uri: 'http://localhost:3000/verify',
      expires_in: DEVICE_CODE_EXPIRES_IN_SECONDS,
      interval: DEVICE_CODE_INTERVAL_SECONDS,
    });
  });

  app.post('/v1/auth/device/token', (req, res) => {
    const codeData = deviceCodes.get(req.body.device_code);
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
      expires_in: TOKEN_EXPIRES_IN_SECONDS,
    });
  });

  app.get('/v1/projects', (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    const userProjects = Array.from(projects.values()).filter(item => item.userId === user.id);
    return res.json({ projects: userProjects });
  });

  app.post('/v1/projects', (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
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
    if (!requireUser(req, res)) return;
    const project = projects.get(req.params.projectId);
    if (!project) {
      return res.status(404).json({ error: 'not_found', message: 'Project not found' });
    }
    return res.json(project);
  });

  app.get('/v1/minutes/balance', (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    return res.json({
      userId: user.id,
      available: user.balance.available,
      escrowed: user.balance.escrowed,
      total: user.balance.available + user.balance.escrowed,
    });
  });

  app.get('/v1/minutes/ledger', (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    const entries = ledger.get(user.id) || [];
    const limit = parseInt(req.query.limit as string, 10) || 50;
    const offset = parseInt(req.query.offset as string, 10) || 0;
    return res.json({
      entries: entries.slice(offset, offset + limit),
      total: entries.length,
    });
  });

  app.get('/v1/test-requests', (req, res) => {
    if (!requireUser(req, res)) return;
    const projectId = req.query.projectId as string;
    let results = Array.from(testRequests.values());
    if (projectId) results = results.filter(item => item.projectId === projectId);
    return res.json({ testRequests: results });
  });

  app.post('/v1/test-requests', (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    const quote = quoteChargedMinutes({
      minutesBudget: req.body.minutesBudget,
      concurrentTesters: req.body.concurrentTesters,
      platforms: req.body.platforms as DevicePlatform[] | undefined,
    });
    const testRequest: TestRequest = {
      id: uuidv4(),
      projectId: req.body.projectId,
      template: req.body.template,
      title: req.body.title,
      description: req.body.description,
      appUrl: req.body.appUrl,
      testersNeeded: req.body.testersNeeded,
      concurrentTesters: req.body.concurrentTesters,
      minutesBudget: req.body.minutesBudget,
      minutesPerTester: quote.chargedMinutes / req.body.testersNeeded,
      sessionMultiplier: quote.sessionMultiplier,
      deviceMultiplier: quote.deviceMultiplier,
      chargedMinutes: quote.chargedMinutes,
      platforms: req.body.platforms,
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    testRequests.set(testRequest.id, testRequest);
    return res.status(201).json(testRequest);
  });

  app.post('/v1/test-requests/:testRequestId/publish', (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    const testRequest = testRequests.get(req.params.testRequestId);
    if (!testRequest) {
      return res.status(404).json({ error: 'not_found', message: 'Test request not found' });
    }
    if (testRequest.status !== 'draft') {
      return res.status(400).json({
        error: 'validation_error',
        message: 'Only draft test requests can be published',
      });
    }
    if (user.balance.available < testRequest.chargedMinutes) {
      return res.status(400).json({
        error: 'insufficient_balance',
        message: 'Not enough available minutes to escrow this test request',
      });
    }
    user.balance.available -= testRequest.chargedMinutes;
    user.balance.escrowed += testRequest.chargedMinutes;
    addLedger(user, 'escrowed', -testRequest.chargedMinutes, 'Test request published', {
      testRequestId: testRequest.id,
    });
    testRequest.status = 'open';
    testRequest.updatedAt = new Date().toISOString();
    return res.json(testRequest);
  });

  app.get('/v1/test-requests/:testRequestId', (req, res) => {
    if (!requireUser(req, res)) return;
    const testRequest = testRequests.get(req.params.testRequestId);
    if (!testRequest) {
      return res.status(404).json({ error: 'not_found', message: 'Test request not found' });
    }
    return res.json(testRequest);
  });

  app.get('/v1/test-requests/:testRequestId/sessions', (req, res) => {
    if (!requireUser(req, res)) return;
    const list = Array.from(sessions.values()).filter(
      session => session.testRequestId === req.params.testRequestId
    );
    list.forEach(applyNoShows);
    return res.json({ sessions: list });
  });

  app.post('/v1/test-requests/:testRequestId/sessions', (req, res) => {
    if (!requireUser(req, res)) return;
    const session: TestSession = {
      id: uuidv4(),
      testRequestId: req.params.testRequestId,
      slotTime: req.body.slotTime,
      timezone: req.body.timezone,
      testers: [],
      status: 'scheduled',
      createdAt: new Date().toISOString(),
    };
    sessions.set(session.id, session);
    return res.status(201).json(session);
  });

  app.post('/v1/sessions/:sessionId/checkin', (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    const session = sessions.get(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ error: 'not_found', message: 'Session not found' });
    }
    applyNoShows(session);
    const tester = session.testers.find(item => item.userId === user.id);
    if (!tester) {
      return res.status(400).json({ error: 'validation_error', message: 'No claimed slot' });
    }
    if (tester.status === 'no_show') {
      return res.status(400).json({ error: 'validation_error', message: 'Marked no-show' });
    }
    tester.status = 'checked_in';
    tester.checkedInAt = new Date().toISOString();
    return res.json(session);
  });

  app.post('/v1/tester/claim-slot', (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    const session = sessions.get(req.body.sessionId);
    if (!session) {
      return res.status(404).json({ error: 'not_found', message: 'Session not found' });
    }
    session.testers.push({
      userId: user.id,
      role: req.body.role,
      status: 'claimed',
    });
    return res.json(session);
  });

  app.get('/v1/feedback', (req, res) => {
    if (!requireUser(req, res)) return;
    const testRequestId = req.query.testRequestId as string;
    if (!testRequestId) {
      return res.status(400).json({ error: 'missing_param', message: 'testRequestId required' });
    }
    const results = Array.from(feedbackItems.values()).filter(
      item => item.testRequestId === testRequestId
    );
    results.forEach(maybeAutoAccept);
    return res.json({ feedback: results });
  });

  app.post('/v1/feedback', (req, res) => {
    const user = requireUser(req, res);
    if (!user) return;
    const submittedAt = new Date();
    const autoAcceptAt = new Date(
      submittedAt.getTime() + FEEDBACK_AUTO_ACCEPT_HOURS * 60 * 60 * 1000
    );
    const feedbackItem: Feedback = {
      id: uuidv4(),
      testRequestId: req.body.testRequestId,
      testerId: user.id,
      template: req.body.template,
      insight: req.body.insight,
      bugs: req.body.bugs,
      ratings: req.body.ratings,
      timeOnAppMinutes: req.body.timeOnAppMinutes,
      status: 'submitted',
      submittedAt: submittedAt.toISOString(),
      autoAcceptAt: autoAcceptAt.toISOString(),
    };
    feedbackItems.set(feedbackItem.id, feedbackItem);
    return res.status(201).json(feedbackItem);
  });

  app.get('/v1/feedback/:feedbackId', (req, res) => {
    if (!requireUser(req, res)) return;
    const feedbackItem = feedbackItems.get(req.params.feedbackId);
    if (!feedbackItem) {
      return res.status(404).json({ error: 'not_found', message: 'Feedback not found' });
    }
    maybeAutoAccept(feedbackItem);
    return res.json(feedbackItem);
  });

  app.post('/v1/feedback/:feedbackId/accept', (req, res) => {
    if (!requireUser(req, res)) return;
    const feedbackItem = feedbackItems.get(req.params.feedbackId);
    if (!feedbackItem) {
      return res.status(404).json({ error: 'not_found', message: 'Feedback not found' });
    }
    releaseFeedback(feedbackItem);
    return res.json(feedbackItem);
  });

  app.post('/v1/feedback/:feedbackId/flag', (req, res) => {
    if (!requireUser(req, res)) return;
    const feedbackItem = feedbackItems.get(req.params.feedbackId);
    if (!feedbackItem) {
      return res.status(404).json({ error: 'not_found', message: 'Feedback not found' });
    }
    feedbackItem.status = 'flagged';
    return res.json(feedbackItem);
  });

  app.get('/v1/tester/available-tests', (req, res) => {
    if (!requireUser(req, res)) return;
    const results = Array.from(testRequests.values()).filter(item => item.status === 'open');
    return res.json({ tests: results });
  });

  app.get('/health', (_req, res) => {
    return res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  return app;
}

function isDirectRun(): boolean {
  const entry = process.argv[1] || '';
  return entry.endsWith('index.js') || entry.endsWith('index.ts');
}

if (isDirectRun()) {
  const port = process.env.PORT || 3000;
  createApp().listen(port, () => {
    console.log(`Testloop mock server running on http://localhost:${port}`);
  });
}
