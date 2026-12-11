import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { TestRequest, TestSession } from '@testloop/sdk';
import { useApi, useAuthError } from '../lib/auth';
import { safeHttpUrl } from '../lib/format';
import { hasCheckedIn, rememberCheckIn, rememberClaim } from '../lib/storage';
import { templateGuide } from '../lib/templates';
import { FeedbackForm } from '../components/feedback-form';
import { Lobby } from '../components/lobby';
import { ErrorNote, PageHeader, Panel, acidButtonClass, inputClass } from '../components/ui';

export function Pickup() {
  const { testId = '' } = useParams();
  const api = useApi();
  const report = useAuthError();
  const [test, setTest] = useState<TestRequest | null>(null);
  const [sessions, setSessions] = useState<TestSession[]>([]);
  const [role, setRole] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [checkedIn, setCheckedIn] = useState(false);

  const load = useCallback(async () => {
    try {
      const [nextTest, nextSessions] = await Promise.all([api.getTestRequest(testId), api.listSessions(testId)]);
      setTest(nextTest);
      setSessions(nextSessions.sessions);
      setCheckedIn(nextSessions.sessions.some(session => hasCheckedIn(session.id)));
      setError(null);
    } catch (loadError) {
      setError(report(loadError));
    }
  }, [api, report, testId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function claim(session: TestSession) {
    try {
      await api.claimSlot(session.id, role.trim() || undefined);
      if (test) rememberClaim({ sessionId: session.id, testRequestId: test.id, title: test.title || templateGuide[test.template].label });
      setNotice('Slot claimed. Check in when you are at the app.');
      await load();
    } catch (claimError) {
      setError(report(claimError));
    }
  }

  async function checkIn(sessionId: string) {
    try {
      await api.checkInToSession(sessionId);
      rememberCheckIn(sessionId);
      setCheckedIn(true);
      setNotice('You are checked in.');
      await load();
    } catch (checkInError) {
      setError(report(checkInError));
    }
  }

  if (!test) {
    return (
      <div>
        <ErrorNote message={error} />
        {!error ? <p className="text-sm text-muted">Loading test…</p> : null}
      </div>
    );
  }

  const guide = templateGuide[test.template];
  const appUrl = safeHttpUrl(test.appUrl);
  const isLive = test.template === 'multiplayer_session';
  const readyToWrite = !isLive || checkedIn;

  return (
    <div>
      <Link to="/app/browse" className="text-sm text-muted underline decoration-line underline-offset-4">
        All open tests
      </Link>
      <PageHeader eyebrow={guide.label} title={test.title || guide.label} body={test.description || guide.summary} />
      <ErrorNote message={error} />
      {notice ? <p className="mt-3 rounded-2xl bg-acid/70 px-3 py-2 text-sm">{notice}</p> : null}
      {appUrl ? (
        <a href={appUrl} className="mt-4 inline-block text-sm underline decoration-line underline-offset-4" rel="noreferrer">
          Open the app under test
        </a>
      ) : null}

      {isLive ? (
        <div className="mt-8 space-y-4">
          <h2 className="font-display text-3xl">Check-in lobby</h2>
          {sessions.length === 0 ? (
            <p className="text-sm text-muted">The host has not scheduled a slot yet.</p>
          ) : (
            <>
              <label className="block max-w-xs text-sm">
                <span className="mb-1.5 block font-medium">Role, if you have one</span>
                <input className={inputClass} value={role} onChange={event => setRole(event.target.value)} />
              </label>
              {sessions.map(session => (
                <div key={session.id} className="space-y-3">
                  <Lobby
                    session={session}
                    canCheckIn
                    checkedIn={hasCheckedIn(session.id)}
                    onCheckIn={() => checkIn(session.id)}
                  />
                  <button type="button" className={acidButtonClass} onClick={() => void claim(session)}>
                    Claim a slot
                  </button>
                </div>
              ))}
            </>
          )}
        </div>
      ) : null}

      <Panel className="mt-8">
        <h2 className="font-display text-3xl">Submit feedback</h2>
        {readyToWrite ? (
          <div className="mt-4">
            <FeedbackForm
              template={test.template}
              testRequestId={test.id}
              sessionId={sessions[0]?.id}
              onSubmit={async input => {
                await api.submitFeedback(input);
                setNotice('Feedback submitted. Minutes move after the developer accepts it.');
              }}
            />
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">Check in to the lobby before writing feedback for this session.</p>
        )}
      </Panel>
    </div>
  );
}
