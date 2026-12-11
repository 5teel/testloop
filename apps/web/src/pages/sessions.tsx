import { useCallback, useEffect, useState } from 'react';
import type { TestRequest, TestSession } from '@testloop/sdk';
import { useApi, useAuthError } from '../lib/auth';
import { hasCheckedIn, readClaims, rememberCheckIn } from '../lib/storage';
import { EmptyState, ErrorNote, PageHeader } from '../components/ui';
import { Lobby } from '../components/lobby';

interface LobbyRow {
  session: TestSession;
  test: TestRequest;
  canCheckIn: boolean;
}

export function Sessions() {
  const api = useApi();
  const report = useAuthError();
  const [rows, setRows] = useState<LobbyRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const mine = await api.listTestRequests();
      const owned = await Promise.all(
        mine.testRequests.map(async test => {
          const listed = await api.listSessions(test.id);
          return listed.sessions.map(session => ({ session, test, canCheckIn: false }));
        })
      );
      const claims = readClaims();
      const claimed = (
        await Promise.all(
          claims.map(async claim => {
            const [listed, test] = await Promise.all([
              api.listSessions(claim.testRequestId),
              api.getTestRequest(claim.testRequestId),
            ]);
            const session = listed.sessions.find(item => item.id === claim.sessionId);
            return session ? { session, test, canCheckIn: true } : null;
          })
        )
      ).filter((row): row is LobbyRow => row !== null);

      const merged = new Map<string, LobbyRow>();
      [...owned.flat(), ...claimed].forEach(row => {
        const existing = merged.get(row.session.id);
        merged.set(row.session.id, existing ? { ...row, canCheckIn: existing.canCheckIn || row.canCheckIn } : row);
      });
      setRows(Array.from(merged.values()));
      setError(null);
    } catch (loadError) {
      setError(report(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [api, report]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 8000);
    return () => window.clearInterval(timer);
  }, [load]);

  return (
    <div>
      <PageHeader
        eyebrow="Sessions"
        title="Lobbies"
        body="Developer sessions you scheduled, and seats you claimed. Check-in updates every few seconds."
      />
      <ErrorNote message={error} />
      <div className="mt-4 space-y-4">
        {isLoading ? <p className="text-sm text-muted">Loading lobbies…</p> : null}
        {!isLoading && rows.length === 0 ? (
          <EmptyState title="No lobbies yet" body="Schedule a session on a request, or claim a slot from Browse." />
        ) : null}
        {rows.map(row => (
          <div key={row.session.id}>
            <p className="mb-2 text-sm font-medium">{row.test.title || row.test.template}</p>
            <Lobby
              session={row.session}
              canCheckIn={row.canCheckIn}
              checkedIn={hasCheckedIn(row.session.id)}
              onCheckIn={async () => {
                await api.checkInToSession(row.session.id);
                rememberCheckIn(row.session.id);
                await load();
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
