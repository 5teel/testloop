#!/usr/bin/env node

import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';

const app = express();
app.use(cors());
app.use(express.json());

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
  validatedAt?: string;
}

const users = new Map<string, User>();
const projects = new Map<string, Project>();
const testRequests = new Map<string, TestRequest>();
const feedback = new Map<string, Feedback>();
const ledger = new Map<string, Record<string, unknown>[]>();
const deviceCodes = new Map<string, { userId: string; authorized: boolean }>();

function getCurrentUser(req: express.Request): User | null {
  const auth = req.headers.authorization;
  if (auth?.startsWith('Bearer ')) {
    const token = auth.slice(7);
    return users.get(token) || null;
  }
  return null;
}

app.post('/v1/auth/device/code', (_req, res) => {
  const deviceCode = uuidv4();
  const userCode = Math.random().toString(36).substring(2, 8).toUpperCase();
  
  deviceCodes.set(deviceCode, { userId: '', authorized: false });
  
  setTimeout(() => {
    const userId = uuidv4();
    const user: User = {
      id: userId,
      email: `user${Math.floor(Math.random() * 1000)}@example.com`,
      balance: { available: 100, escrowed: 0 },
    };
    users.set(userId, user);
    deviceCodes.set(deviceCode, { userId, authorized: true });
  }, 3000);

  res.json({
    device_code: deviceCode,
    user_code: userCode,
    verification_uri: 'http://localhost:3000/verify',
    expires_in: 600,
    interval: 5,
  });
});

app.post('/v1/auth/device/token', (req, res) => {
  const { device_code } = req.body;
  const codeData = deviceCodes.get(device_code);

  if (!codeData) {
    return res.status(400).json({ error: 'invalid_grant', message: 'Invalid device code' });
  }

  if (!codeData.authorized) {
    return res.status(400).json({ error: 'authorization_pending', message: 'User has not authorized yet' });
  }

  return res.json({
    access_token: codeData.userId,
    token_type: 'Bearer',
    expires_in: 3600,
  });
});

app.get('/v1/projects', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }

  const userProjects = Array.from(projects.values()).filter(p => p.userId === user.id);
  return res.json({ projects: userProjects });
});

app.post('/v1/projects', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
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
  const limit = parseInt(req.query.limit as string) || 50;
  const offset = parseInt(req.query.offset as string) || 0;

  return res.json({
    entries: entries.slice(offset, offset + limit),
    total: entries.length,
  });
});

app.get('/v1/test-requests', (req, res) => {
  const projectId = req.query.projectId as string;
  let results = Array.from(testRequests.values());

  if (projectId) {
    results = results.filter(t => t.projectId === projectId);
  }

  return res.json({ testRequests: results });
});

app.post('/v1/test-requests', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }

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
    minutesPerTester: req.body.minutesBudget / req.body.testersNeeded,
    platforms: req.body.platforms,
    status: 'open',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (user.balance.available < req.body.minutesBudget) {
    return res.status(400).json({ error: 'insufficient_balance', message: 'Not enough minutes' });
  }

  user.balance.available -= req.body.minutesBudget;
  user.balance.escrowed += req.body.minutesBudget;

  testRequests.set(testRequest.id, testRequest);
  return res.status(201).json(testRequest);
});

app.get('/v1/test-requests/:testRequestId', (req, res) => {
  const testRequest = testRequests.get(req.params.testRequestId);
  if (!testRequest) {
    return res.status(404).json({ error: 'not_found', message: 'Test request not found' });
  }
  return res.json(testRequest);
});

app.get('/v1/feedback', (req, res) => {
  const testRequestId = req.query.testRequestId as string;
  if (!testRequestId) {
    return res.status(400).json({ error: 'missing_param', message: 'testRequestId required' });
  }

  const results = Array.from(feedback.values()).filter(f => f.testRequestId === testRequestId);
  return res.json({ feedback: results });
});

app.post('/v1/feedback', (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'unauthorized', message: 'Not authenticated' });
  }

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
  const feedbackItem = feedback.get(req.params.feedbackId);
  if (!feedbackItem) {
    return res.status(404).json({ error: 'not_found', message: 'Feedback not found' });
  }

  feedbackItem.status = 'accepted';
  feedbackItem.validatedAt = new Date().toISOString();
  return res.json(feedbackItem);
});

app.post('/v1/feedback/:feedbackId/flag', (req, res) => {
  const feedbackItem = feedback.get(req.params.feedbackId);
  if (!feedbackItem) {
    return res.status(404).json({ error: 'not_found', message: 'Feedback not found' });
  }

  feedbackItem.status = 'flagged';
  return res.json(feedbackItem);
});

app.get('/v1/tester/available-tests', (_req, res) => {
  const results = Array.from(testRequests.values()).filter(t => t.status === 'open');
  return res.json({ tests: results });
});

app.get('/health', (_req, res) => {
  return res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🧪 Testloop Mock Server running on http://localhost:${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/health`);
  console.log(`   API endpoint: http://localhost:${PORT}/v1`);
});
