import type { TestSession } from '@testloop/sdk';
import { formatWhen, shortId } from '../lib/format';
import { acidButtonClass, StatusPill } from './ui';

export function Lobby({
  session,
  canCheckIn,
  checkedIn,
  onCheckIn,
}: {
  session: TestSession;
  canCheckIn?: boolean;
  checkedIn?: boolean;
  onCheckIn?: () => Promise<void>;
}) {
  const testers = session.testers || [];
  return (
    <article className="rounded-2xl border border-line bg-paper p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-muted">Lobby</p>
          <p className="mt-1 font-medium">{formatWhen(session.slotTime)}</p>
          <p className="text-xs text-muted">{session.timezone || 'Local time'} · slot {shortId(session.id)}</p>
        </div>
        <StatusPill value={session.status} />
      </div>
      <ul className="mt-4 space-y-2">
        {testers.length === 0 ? <li className="text-sm text-muted">No one has claimed a slot yet.</li> : null}
        {testers.map(tester => (
          <li key={tester.userId} className="flex items-center justify-between gap-3 text-sm">
            <span>
              Tester {shortId(tester.userId)}
              {tester.role ? <span className="text-muted"> · {tester.role}</span> : null}
            </span>
            <StatusPill value={tester.status} />
          </li>
        ))}
      </ul>
      {canCheckIn && onCheckIn ? (
        checkedIn ? (
          <p className="mt-4 text-sm">You are checked in.</p>
        ) : (
          <button type="button" className={`${acidButtonClass} mt-4`} onClick={() => void onCheckIn()}>
            Check in
          </button>
        )
      ) : null}
    </article>
  );
}
