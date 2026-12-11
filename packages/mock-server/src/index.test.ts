import { describe, it, expect } from 'vitest';
import type { Server } from 'http';
import { createApp } from './index';

async function readJson<T>(response: Response): Promise<T> {
  return response.json() as Promise<T>;
}

async function listen(app: ReturnType<typeof createApp>): Promise<{ url: string; close: () => Promise<void> }> {
  const server: Server = await new Promise(resolve => {
    const started = app.listen(0, () => resolve(started));
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('no port');
  return {
    url: `http://127.0.0.1:${address.port}`,
    close: () => new Promise(resolve => server.close(() => resolve())),
  };
}

async function login(baseUrl: string): Promise<string> {
  const code = await readJson<{ device_code: string; expires_in: number; interval: number }>(
    await fetch(`${baseUrl}/v1/auth/device/code`, { method: 'POST' })
  );
  expect(code.expires_in).toBe(600);
  expect(code.interval).toBe(5);
  let token = '';
  for (let attempt = 0; attempt < 20 && !token; attempt += 1) {
    const response = await fetch(`${baseUrl}/v1/auth/device/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device_code: code.device_code }),
    });
    if (response.status === 200) {
      token = (await readJson<{ access_token: string }>(response)).access_token;
    } else {
      await new Promise(resolve => setTimeout(resolve, 20));
    }
  }
  expect(token).toBeTruthy();
  return token;
}

describe('mock contract', () => {
  it('keeps drafts unescrowed and returns 400 insufficient_balance on publish', async () => {
    const running = await listen(createApp({ deviceAuthDelayMs: 0, starterGrant: 20 }));
    try {
      const token = await login(running.url);
      const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      };
      const project = await readJson<{ id: string }>(
        await fetch(`${running.url}/v1/projects`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ name: 'Demo' }),
        })
      );

      const draft = await readJson<{ id: string; status: string; chargedMinutes: number }>(
        await fetch(`${running.url}/v1/test-requests`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            projectId: project.id,
            template: 'smoke_test',
            testersNeeded: 1,
            minutesBudget: 30,
            platforms: ['ios'],
          }),
        })
      );

      expect(draft.status).toBe('draft');
      expect(draft.chargedMinutes).toBe(60);

      const balance = await readJson<{ available: number; escrowed: number }>(
        await fetch(`${running.url}/v1/minutes/balance`, { headers })
      );
      expect(balance.available).toBe(20);
      expect(balance.escrowed).toBe(0);

      const published = await fetch(`${running.url}/v1/test-requests/${draft.id}/publish`, {
        method: 'POST',
        headers,
      });
      expect(published.status).toBe(400);
      const body = await readJson<{ error: string }>(published);
      expect(body.error).toBe('insufficient_balance');

      const unauthenticated = await fetch(`${running.url}/v1/minutes/balance`);
      expect(unauthenticated.status).toBe(401);
    } finally {
      await running.close();
    }
  });

  it('records a starter grant and escrows only after publish', async () => {
    const running = await listen(createApp({ deviceAuthDelayMs: 0, starterGrant: 100 }));
    try {
      const token = await login(running.url);
      const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      };
      const ledger = await readJson<{ entries: Array<{ type: string; amount: number }> }>(
        await fetch(`${running.url}/v1/minutes/ledger`, { headers })
      );
      expect(ledger.entries[0].type).toBe('grant');
      expect(ledger.entries[0].amount).toBe(100);

      const project = await readJson<{ id: string }>(
        await fetch(`${running.url}/v1/projects`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ name: 'Demo' }),
        })
      );
      const draft = await readJson<{ id: string; chargedMinutes: number }>(
        await fetch(`${running.url}/v1/test-requests`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            projectId: project.id,
            template: 'smoke_test',
            testersNeeded: 2,
            concurrentTesters: 2,
            minutesBudget: 10,
            platforms: ['web'],
          }),
        })
      );
      expect(draft.chargedMinutes).toBe(15);

      const published = await fetch(`${running.url}/v1/test-requests/${draft.id}/publish`, {
        method: 'POST',
        headers,
      });
      expect(published.status).toBe(200);
      const balance = await readJson<{ available: number; escrowed: number }>(
        await fetch(`${running.url}/v1/minutes/balance`, { headers })
      );
      expect(balance.available).toBe(85);
      expect(balance.escrowed).toBe(15);
    } finally {
      await running.close();
    }
  });

  it('returns 429 with rate-limit headers', async () => {
    const running = await listen(createApp({ rateLimit: 1, windowMs: 60_000 }));
    try {
      const first = await fetch(`${running.url}/health`);
      expect(first.status).toBe(200);
      const second = await fetch(`${running.url}/v1/auth/device/code`, { method: 'POST' });
      expect(second.status).toBe(200);
      expect(second.headers.get('ratelimit-limit')).toBe('1');
      const third = await fetch(`${running.url}/v1/auth/device/code`, { method: 'POST' });
      expect(third.status).toBe(429);
      expect(third.headers.get('retry-after')).toBeTruthy();
      const body = await readJson<{ error: string }>(third);
      expect(body.error).toBe('rate_limited');
    } finally {
      await running.close();
    }
  });

  it('applies a 5 minute no-show penalty', async () => {
    const running = await listen(createApp({ deviceAuthDelayMs: 0, starterGrant: 100 }));
    try {
      const token = await login(running.url);
      const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      };
      const project = await readJson<{ id: string }>(
        await fetch(`${running.url}/v1/projects`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ name: 'Demo' }),
        })
      );
      const draft = await readJson<{ id: string }>(
        await fetch(`${running.url}/v1/test-requests`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            projectId: project.id,
            template: 'multiplayer_session',
            testersNeeded: 2,
            minutesBudget: 10,
          }),
        })
      );
      await fetch(`${running.url}/v1/test-requests/${draft.id}/publish`, { method: 'POST', headers });
      const session = await readJson<{ id: string }>(
        await fetch(`${running.url}/v1/test-requests/${draft.id}/sessions`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ slotTime: new Date(Date.now() - 60_000).toISOString() }),
        })
      );
      await fetch(`${running.url}/v1/tester/claim-slot`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sessionId: session.id, role: 'host' }),
      });
      const listed = await readJson<{ sessions: Array<{ testers: Array<{ status: string }> }> }>(
        await fetch(`${running.url}/v1/test-requests/${draft.id}/sessions`, { headers })
      );
      expect(listed.sessions[0].testers[0].status).toBe('no_show');
      const balance = await readJson<{ available: number; escrowed: number }>(
        await fetch(`${running.url}/v1/minutes/balance`, { headers })
      );
      expect(balance.available).toBe(85);
    } finally {
      await running.close();
    }
  });
});
