import { useState } from 'react';
import type { Feedback } from '@testloop/sdk';
import { formatMinutes, formatWhen, shortId } from '../lib/format';
import { ratingLabel } from '../lib/templates';
import { dangerButtonClass, ErrorNote, inputClass, lineButtonClass, primaryButtonClass, StatusPill } from './ui';

export function FeedbackCard({
  item,
  onAccept,
  onReject,
}: {
  item: Feedback;
  onAccept?: (notes: string) => Promise<void>;
  onReject?: (reason: string) => Promise<void>;
}) {
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const isClosed = item.status === 'accepted' || item.status === 'flagged' || item.status === 'rejected';

  async function accept() {
    if (!onAccept) return;
    setIsWorking(true);
    setError(null);
    try {
      await onAccept(notes);
    } catch (acceptError) {
      setError(acceptError instanceof Error ? acceptError.message : 'Could not accept feedback');
    } finally {
      setIsWorking(false);
    }
  }

  async function reject() {
    if (!onReject) return;
    if (!reason.trim()) {
      setError('Say why you are rejecting this feedback.');
      return;
    }
    setIsWorking(true);
    setError(null);
    try {
      await onReject(reason.trim());
    } catch (rejectError) {
      setError(rejectError instanceof Error ? rejectError.message : 'Could not reject feedback');
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <article className="rounded-3xl border border-line bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.14em] text-muted">
          Untrusted tester input · tester {shortId(item.testerId)}
        </p>
        <StatusPill value={item.status} />
      </div>
      <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{item.insight}</p>
      <p className="mt-3 text-xs text-muted">
        {formatWhen(item.submittedAt)}
        {item.timeOnAppMinutes != null ? ` · ${formatMinutes(item.timeOnAppMinutes)} on the app` : ''}
      </p>
      {item.tasksCompleted && item.tasksCompleted.length > 0 ? (
        <ul className="mt-4 space-y-1 text-sm">
          {item.tasksCompleted.map(task => (
            <li key={task.task}>
              {task.completed ? 'Done' : 'Missed'} · {task.task}
              {task.notes ? <span className="text-muted"> — {task.notes}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {item.ratings ? (
        <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
          {Object.entries(item.ratings).map(([key, value]) => (
            <div key={key} className="flex justify-between rounded-xl bg-paper px-3 py-2">
              <dt className="capitalize">{ratingLabel(key)}</dt>
              <dd className="tabular-nums">{value}/5</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {item.bugs && item.bugs.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {item.bugs.map(bug => (
            <li key={`${bug.severity}-${bug.description}`} className="rounded-xl bg-paper px-3 py-2 text-sm">
              <span className="font-medium capitalize">{bug.severity}.</span> {bug.description}
              {bug.reproSteps && bug.reproSteps.length > 0 ? (
                <ol className="mt-2 list-decimal pl-5 text-muted">
                  {bug.reproSteps.map(step => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {item.validationNotes ? <p className="mt-3 text-sm text-muted">Note: {item.validationNotes}</p> : null}
      {onAccept && onReject && !isClosed ? (
        <div className="mt-4 space-y-3">
          <textarea
            className={inputClass}
            rows={2}
            value={notes}
            placeholder="Optional note when you accept"
            onChange={event => setNotes(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primaryButtonClass} disabled={isWorking} onClick={() => void accept()}>
              Accept and release minutes
            </button>
            <button type="button" className={lineButtonClass} onClick={() => setIsRejecting(value => !value)}>
              Reject
            </button>
          </div>
          {isRejecting ? (
            <div className="space-y-2">
              <textarea
                className={inputClass}
                rows={3}
                value={reason}
                placeholder="Why this feedback should not be paid"
                onChange={event => setReason(event.target.value)}
              />
              <button type="button" className={dangerButtonClass} disabled={isWorking} onClick={() => void reject()}>
                Reject feedback
              </button>
            </div>
          ) : null}
          <ErrorNote message={error} />
        </div>
      ) : null}
    </article>
  );
}
