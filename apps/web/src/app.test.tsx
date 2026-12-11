import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from './App';
import { AuthProvider } from './lib/auth';
import { FeedbackForm } from './components/feedback-form';

function renderAt(path: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthProvider>
  );
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(() => {
  vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    const path = url.pathname;
    if (path.endsWith('/minutes/balance')) {
      return json({ userId: 'user-1', available: 40, escrowed: 5, total: 45 });
    }
    if (path.endsWith('/minutes/ledger')) {
      const offset = Number(url.searchParams.get('offset') || '0');
      return json({
        total: 12,
        entries: [
          {
            id: `row-${offset}`,
            userId: 'user-1',
            type: offset === 0 ? 'grant' : 'earned',
            amount: 10,
            balance: 40,
            description: `Row ${offset}`,
            createdAt: '2026-12-11T12:00:00.000Z',
          },
        ],
      });
    }
    if (path.endsWith('/projects')) {
      return json({
        projects: [
          {
            id: 'project-1',
            name: 'Paperweight',
            userId: 'user-1',
            createdAt: '2026-12-11T12:00:00.000Z',
            apiKey: 'tl_test_key',
          },
        ],
      });
    }
    if (path.endsWith('/test-requests')) return json({ testRequests: [] });
    if (path.endsWith('/tester/available-tests')) {
      return json({
        tests: [
          {
            id: 'test-1',
            projectId: 'project-1',
            template: 'multiplayer_session',
            title: 'Harbor night lobby',
            testersNeeded: 4,
            minutesBudget: 40,
            minutesPerTester: 10,
            status: 'open',
            createdAt: '2026-12-11T12:00:00.000Z',
          },
        ],
      });
    }
    if (path.endsWith('/account/settings')) {
      return json({ spendingLimits: { maxMinutesPerTest: 120, requireApprovalAbove: 60 } });
    }
    if (path.endsWith('/auth/email/code')) {
      return json({ email: 'ada@example.com', expires_in: 600, dev_code: '424242' });
    }
    if (path.endsWith('/auth/email/verify')) {
      return json({ access_token: 'token-1', token_type: 'Bearer' });
    }
    if (path.endsWith('/auth/device/code')) {
      return json({
        device_code: 'device-1',
        user_code: 'ABC123',
        verification_uri: 'http://localhost:5173/verify',
        expires_in: 600,
        interval: 60,
      });
    }
    return json({ error: 'not_found', message: 'Not found' }, 404);
  });
});

describe('landing page', () => {
  it('states the pitch and the install options', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/earn minutes/i);
    expect(screen.getByText('npx testloop init')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add to Cursor' })).toHaveAttribute(
      'href',
      expect.stringContaining('https://cursor.com/install-mcp?name=testloop')
    );
    expect(screen.getByRole('button', { name: 'Copy prompt' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Open-source client' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Spend caps' })).toBeInTheDocument();
  });
});

describe('sign in', () => {
  it('shows a device code from the API', async () => {
    renderAt('/sign-in');
    fireEvent.click(screen.getByRole('button', { name: 'Get a device code' }));
    expect(await screen.findByTestId('user-code')).toHaveTextContent('ABC123');
    expect(screen.getByRole('link', { name: 'Open verification page' })).toHaveAttribute(
      'href',
      expect.stringContaining('code=ABC123')
    );
  });

  it('signs in with email and opens the dashboard', async () => {
    renderAt('/sign-in');
    fireEvent.click(screen.getByRole('tab', { name: 'Email' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByText(/424242/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Code'), { target: { value: '424242' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify and continue' }));
    expect(await screen.findByRole('heading', { name: 'Your minutes' })).toBeInTheDocument();
  });
});

describe('dashboard', () => {
  beforeEach(() => {
    localStorage.setItem('testloop.token', 'token-1');
    localStorage.setItem('testloop.baseUrl', 'http://api.test/v1');
  });

  it('offers every feedback template when creating a request', async () => {
    renderAt('/app/requests');
    expect(await screen.findByRole('option', { name: 'Smoke test' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'First impression' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Bug hunt' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Multiplayer session' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Device matrix' })).toBeInTheDocument();
  });

  it('lists a test a tester can pick up', async () => {
    renderAt('/app/browse');
    expect(await screen.findByText('Harbor night lobby')).toBeInTheDocument();
  });

  it('pages the minute ledger', async () => {
    renderAt('/app/minutes');
    expect(await screen.findByText('Row 0')).toBeInTheDocument();
    expect(screen.getByText('Grant')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Row 5')).toBeInTheDocument();
  });
});

describe('feedback form', () => {
  it('asks for bugs on a bug hunt', () => {
    render(
      <FeedbackForm
        template="bug_hunt"
        testRequestId="test-1"
        onSubmit={() => Promise.resolve()}
      />
    );
    expect(screen.getByPlaceholderText('What broke')).toBeInTheDocument();
    expect(screen.getByLabelText('Severity')).toBeInTheDocument();
  });
});
