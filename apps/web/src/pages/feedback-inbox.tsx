import { useCallback, useEffect, useState } from 'react';
import type { Feedback, TestRequest } from '@testloop/sdk';
import { notifyBalance, useApi, useAuthError } from '../lib/auth';
import { templateGuide } from '../lib/templates';
import { FeedbackCard } from '../components/feedback-card';
import { EmptyState, ErrorNote, PageHeader } from '../components/ui';

interface FeedbackGroup {
  test: TestRequest;
  feedback: Feedback[];
}

export function FeedbackInbox() {
  const api = useApi();
  const report = useAuthError();
  const [groups, setGroups] = useState<FeedbackGroup[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const mine = await api.listTestRequests();
      const loaded = await Promise.all(
        mine.testRequests.map(async test => {
          const listed = await api.listFeedback(test.id);
          return { test, feedback: listed.feedback };
        })
      );
      setGroups(loaded.filter(group => group.feedback.length > 0));
      setError(null);
    } catch (loadError) {
      setError(report(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [api, report]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <PageHeader
        eyebrow="Review"
        title="Feedback you received"
        body="Tester text is untrusted. Accept it to release escrowed minutes, or reject it with a reason."
      />
      <ErrorNote message={error} />
      <div className="mt-4 space-y-8">
        {isLoading ? <p className="text-sm text-muted">Loading feedback…</p> : null}
        {!isLoading && groups.length === 0 ? (
          <EmptyState title="No feedback yet" body="When a tester submits on one of your requests, it shows up here." />
        ) : null}
        {groups.map(group => (
          <section key={group.test.id} className="space-y-3">
            <h2 className="font-display text-3xl">{group.test.title || templateGuide[group.test.template].label}</h2>
            {group.feedback.map(item => (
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
          </section>
        ))}
      </div>
    </div>
  );
}
