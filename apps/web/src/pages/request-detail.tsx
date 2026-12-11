import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Feedback, TestRequest, TestSession } from '@testloop/sdk';
import { notifyBalance, useApi, useAuthError } from '../lib/auth';
import { formatMinutes, safeHttpUrl } from '../lib/format';
import { templateGuide } from '../lib/templates';
import { FeedbackCard } from '../components/feedback-card';
import { Lobby } from '../components/lobby';
import { ErrorNote, PageHeader, Panel, StatusPill, inputClass, primaryButtonClass } from '../components/ui';

export function RequestDetail() {
  const { testId = '' } = useParams();
  const api = useApi();
  const report = useAuthError();
  const [request, setRequest] = useState<TestRequest | null>(null);
  const [sessions, setSessions] = useState<TestSession[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [slotTime, setSlotTime] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [nextRequest, nextSessions, nextFeedback] = await Promise.all([
        api.getTestRequest(testId),
        api.listSessions(testId),
        api.listFeedback(testId),
      ]);
      setRequest(nextRequest);
      setSessions(nextSessions.sessions);
      setFeedback(nextFeedback.feedback);
      setError(null);
    } catch (loadError) {
      setError(report(loadError));
    }
  }, [api, report, testId]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 8000);
    return () => window.clearInterval(timer);
  }, [load]);

  async function schedule(event: FormEvent) {
    event.preventDefault();
    if (!slotTime) return;
    try {
      await api.scheduleSession(testId, {
        slotTime: new Date(slotTime).toISOString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      setSlotTime('');
      await load();
    } catch (scheduleError) {
      setError(report(scheduleError));
    }
  }

  if (!request) {
    return (
      <div>
        <ErrorNote message={error} />
        {!error ? <p className="text-sm text-muted">Loading request…</p> : null}
      </div>
    );
  }

  const appUrl = safeHttpUrl(request.appUrl);
  const guide = templateGuide[request.template];

  return (
    <div>
      <Link to="/app/requests" className="text-sm text-muted underline decoration-line underline-offset-4">
        All requests
      </Link>
      <PageHeader
        eyebrow={guide.label}
        title={request.title || guide.label}
        body={request.description || guide.summary}
        action={<StatusPill value={request.status} />}
      />
      <ErrorNote message={error} />
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Panel>
          <p className="text-xs uppercase tracking-[0.14em] text-muted">Budget</p>
          <p className="mt-1 font-display text-4xl">{formatMinutes(request.minutesBudget)}</p>
        </Panel>
        <Panel>
          <p className="text-xs uppercase tracking-[0.14em] text-muted">Per tester</p>
          <p className="mt-1 font-display text-4xl">{formatMinutes(request.minutesPerTester || 0)}</p>
        </Panel>
        <Panel>
          <p className="text-xs uppercase tracking-[0.14em] text-muted">Testers</p>
          <p className="mt-1 font-display text-4xl">{request.testersNeeded}</p>
        </Panel>
      </div>
      {appUrl ? (
        <a href={appUrl} className="mt-4 inline-block text-sm underline decoration-line underline-offset-4" rel="noreferrer">
          Open the app
        </a>
      ) : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <h2 className="font-display text-3xl">Lobby</h2>
          <form className="flex flex-wrap items-end gap-2" onSubmit={event => void schedule(event)}>
            <label className="text-sm">
              <span className="mb-1.5 block font-medium">Schedule a slot</span>
              <input className={inputClass} type="datetime-local" value={slotTime} onChange={event => setSlotTime(event.target.value)} />
            </label>
            <button type="submit" className={primaryButtonClass}>
              Schedule
            </button>
          </form>
          {sessions.length === 0 ? <p className="text-sm text-muted">No sessions scheduled.</p> : null}
          {sessions.map(session => (
            <Lobby key={session.id} session={session} />
          ))}
        </div>
        <div className="space-y-4">
          <h2 className="font-display text-3xl">Feedback to review</h2>
          {feedback.length === 0 ? <p className="text-sm text-muted">Nothing submitted yet.</p> : null}
          {feedback.map(item => (
            <FeedbackCard
              key={item.id}
              item={item}
              onAccept={async notes => {
                await api.acceptFeedback(item.id, notes);
                notifyBalance();
                await load();
              }}
              onReject={async reason => {
                await api.flagFeedback(item.id, reason);
                notifyBalance();
                await load();
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
