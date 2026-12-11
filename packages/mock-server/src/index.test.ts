import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { app } from './index';

let server: Server;
let base = '';

async function request(path: string, init: RequestInit = {}): Promise<{ status: number; body: Record<string, unknown> }> {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const text = await response.text();
  const body = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  return { status: response.status, body };
}

async function signIn(email: string): Promise<string> {
  const started = await request('/v1/auth/email/code', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  expect(started.status).toBe(200);
  const code = started.body.dev_code;
  expect(typeof code).toBe('string');
  const verified = await request('/v1/auth/email/verify', {
    method: 'POST',
    body: JSON.stringify({ email, code }),
  });
  expect(verified.status).toBe(200);
  return String(verified.body.access_token);
}

function auth(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

beforeAll(async () => {
  server = await new Promise(resolve => {
    const listening = app.listen(0, () => resolve(listening));
  });
  const address = server.address() as AddressInfo;
  base = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close(error => (error ? reject(error) : resolve()));
  });
});

describe('mock server', () => {
  it('answers the health check', async () => {
    const health = await request('/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');
  });

  it('rejects unauthenticated balance reads', async () => {
    const balance = await request('/v1/minutes/balance');
    expect(balance.status).toBe(401);
  });

  it('signs in with email and paginates the ledger', async () => {
    const token = await signIn('ledger@example.com');
    const balance = await request('/v1/minutes/balance', { headers: auth(token) });
    expect(balance.status).toBe(200);
    expect(balance.body.escrowed).toBe(20);

    const page = await request('/v1/minutes/ledger?limit=5&offset=0', { headers: auth(token) });
    expect(page.status).toBe(200);
    expect(page.body.total).toBe(12);
    expect(Array.isArray(page.body.entries)).toBe(true);
    expect((page.body.entries as unknown[]).length).toBe(5);

    const next = await request('/v1/minutes/ledger?limit=5&offset=10', { headers: auth(token) });
    expect((next.body.entries as unknown[]).length).toBe(2);
    expect(balance.body.available).toBe((page.body.entries as Array<{ balance: number }>)[0].balance);
  });

  it('holds minutes in escrow and rejects an insufficient balance', async () => {
    const token = await signIn('dev@example.com');
    const created = await request('/v1/projects', {
      method: 'POST',
      headers: auth(token),
      body: JSON.stringify({ name: 'Paperweight' }),
    });
    expect(created.status).toBe(201);
    const projectId = String(created.body.id);
    expect(String(created.body.apiKey)).toMatch(/^tl_/);

    const before = await request('/v1/minutes/balance', { headers: auth(token) });
    const available = Number(before.body.available);

    const tooMuch = await request('/v1/test-requests', {
      method: 'POST',
      headers: auth(token),
      body: JSON.stringify({
        projectId,
        template: 'smoke_test',
        testersNeeded: 1,
        minutesBudget: available + 50,
      }),
    });
    expect(tooMuch.status).toBe(400);
    expect(tooMuch.body.error).toBe('insufficient_balance');

    const opened = await request('/v1/test-requests', {
      method: 'POST',
      headers: auth(token),
      body: JSON.stringify({
        projectId,
        template: 'smoke_test',
        title: 'Billing smoke',
        testersNeeded: 2,
        minutesBudget: 20,
        platforms: ['web'],
      }),
    });
    expect(opened.status).toBe(201);
    const after = await request('/v1/minutes/balance', { headers: auth(token) });
    expect(after.body.available).toBe(available - 20);
    expect(after.body.escrowed).toBe(Number(before.body.escrowed) + 20);
  });

  it('runs a session lobby from claim through check-in', async () => {
    const host = await signIn('host@example.com');
    const tester = await signIn('tester@example.com');
    const project = await request('/v1/projects', {
      method: 'POST',
      headers: auth(host),
      body: JSON.stringify({ name: 'Lobby' }),
    });
    const testRequest = await request('/v1/test-requests', {
      method: 'POST',
      headers: auth(host),
      body: JSON.stringify({
        projectId: project.body.id,
        template: 'multiplayer_session',
        title: 'Friday lobby',
        testersNeeded: 2,
        concurrentTesters: 2,
        minutesBudget: 20,
      }),
    });
    const scheduled = await request(`/v1/test-requests/${testRequest.body.id}/sessions`, {
      method: 'POST',
      headers: auth(host),
      body: JSON.stringify({ slotTime: new Date().toISOString(), timezone: 'UTC' }),
    });
    expect(scheduled.status).toBe(201);

    const claimed = await request('/v1/tester/claim-slot', {
      method: 'POST',
      headers: auth(tester),
      body: JSON.stringify({ sessionId: scheduled.body.id, role: 'editor' }),
    });
    expect(claimed.status).toBe(200);

    const checked = await request(`/v1/sessions/${scheduled.body.id}/checkin`, {
      method: 'POST',
      headers: auth(tester),
    });
    expect(checked.status).toBe(200);
    const testers = checked.body.testers as Array<{ status: string }>;
    expect(testers.some(item => item.status === 'checked_in')).toBe(true);
  });

  it('accepts valid feedback and flags a rejection', async () => {
    const host = await signIn('reviewer@example.com');
    const tester = await signIn('writer@example.com');
    const project = await request('/v1/projects', {
      method: 'POST',
      headers: auth(host),
      body: JSON.stringify({ name: 'Review' }),
    });
    const testRequest = await request('/v1/test-requests', {
      method: 'POST',
      headers: auth(host),
      body: JSON.stringify({
        projectId: project.body.id,
        template: 'first_impression',
        title: 'First look',
        testersNeeded: 1,
        minutesBudget: 10,
      }),
    });
    const testId = String(testRequest.body.id);

    const tooShort = await request('/v1/feedback', {
      method: 'POST',
      headers: auth(tester),
      body: JSON.stringify({
        testRequestId: testId,
        template: 'first_impression',
        insight: 'too short',
        timeOnAppMinutes: 12,
      }),
    });
    expect(tooShort.status).toBe(400);

    const insight = 'The first screen explains the product, but the second step hides the primary action under a menu.';
    const submitted = await request('/v1/feedback', {
      method: 'POST',
      headers: auth(tester),
      body: JSON.stringify({
        testRequestId: testId,
        template: 'first_impression',
        insight: insight.padEnd(100, '.'),
        timeOnAppMinutes: 12,
        ratings: { clarity: 4 },
      }),
    });
    expect(submitted.status).toBe(201);

    const accepted = await request(`/v1/feedback/${submitted.body.id}/accept`, {
      method: 'POST',
      headers: auth(host),
      body: JSON.stringify({ notes: 'Useful' }),
    });
    expect(accepted.status).toBe(200);
    expect(accepted.body.status).toBe('accepted');

    const second = await request('/v1/feedback', {
      method: 'POST',
      headers: auth(tester),
      body: JSON.stringify({
        testRequestId: testId,
        template: 'first_impression',
        insight: insight.padEnd(100, '!'),
        timeOnAppMinutes: 11,
      }),
    });
    const flagged = await request(`/v1/feedback/${second.body.id}/flag`, {
      method: 'POST',
      headers: auth(host),
      body: JSON.stringify({ reason: 'Does not match the template' }),
    });
    expect(flagged.status).toBe(200);
    expect(flagged.body.status).toBe('flagged');
  });

  it('opens a mock checkout and saves spend caps', async () => {
    const token = await signIn('buyer@example.com');
    const checkout = await request('/v1/minutes/checkout', {
      method: 'POST',
      headers: auth(token),
      body: JSON.stringify({
        minutes: 60,
        successUrl: 'http://localhost:5173/app/minutes?checkout=success',
        cancelUrl: 'http://localhost:5173/app/minutes?checkout=cancel',
      }),
    });
    expect(checkout.status).toBe(200);
    expect(String(checkout.body.url)).toContain(`/checkout/${checkout.body.id}`);

    const before = await request('/v1/minutes/balance', { headers: auth(token) });
    const paid = await fetch(`${base}/checkout/${checkout.body.id}/complete`, { method: 'POST', redirect: 'manual' });
    expect(paid.status).toBe(302);
    const after = await request('/v1/minutes/balance', { headers: auth(token) });
    expect(after.body.available).toBe(Number(before.body.available) + 60);

    const saved = await request('/v1/account/settings', {
      method: 'PUT',
      headers: auth(token),
      body: JSON.stringify({ spendingLimits: { maxMinutesPerTest: 40, requireApprovalAbove: 20 } }),
    });
    expect(saved.status).toBe(200);
    const loaded = await request('/v1/account/settings', { headers: auth(token) });
    expect(loaded.body.spendingLimits).toEqual({ maxMinutesPerTest: 40, requireApprovalAbove: 20 });
  });

  it('lists open tests for a template', async () => {
    const listed = await request('/v1/tester/available-tests?template=multiplayer_session');
    expect(listed.status).toBe(200);
    const tests = listed.body.tests as Array<{ template: string; title?: string }>;
    expect(tests.length).toBeGreaterThan(0);
    expect(tests.every(item => item.template === 'multiplayer_session')).toBe(true);
    expect(tests.some(item => item.title === 'Harbor night lobby')).toBe(true);
  });
});
