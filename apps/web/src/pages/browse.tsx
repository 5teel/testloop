import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { TestRequest } from '@testloop/sdk';
import { useApi, useAuthError } from '../lib/auth';
import { formatMinutes } from '../lib/format';
import { platformOrder, templateGuide, templateOrder } from '../lib/templates';
import { EmptyState, ErrorNote, PageHeader, Panel, inputClass } from '../components/ui';

export function Browse() {
  const api = useApi();
  const report = useAuthError();
  const [template, setTemplate] = useState('');
  const [platform, setPlatform] = useState('');
  const [tests, setTests] = useState<TestRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const listed = await api.browseAvailableTests({
        template: template || undefined,
        platform: platform || undefined,
      });
      setTests(listed.tests);
      setError(null);
    } catch (loadError) {
      setError(report(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [api, platform, report, template]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <PageHeader
        eyebrow="Tester"
        title="Tests you can pick up"
        body="Earn minutes by sending feedback that matches the template. The developer still has to accept it."
      />
      <ErrorNote message={error} />
      <div className="mt-4 flex flex-wrap gap-3">
        <label className="text-sm">
          <span className="mb-1.5 block font-medium">Template</span>
          <select className={inputClass} value={template} onChange={event => setTemplate(event.target.value)}>
            <option value="">Any</option>
            {templateOrder.map(id => (
              <option key={id} value={id}>
                {templateGuide[id].label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1.5 block font-medium">Platform</span>
          <select className={inputClass} value={platform} onChange={event => setPlatform(event.target.value)}>
            <option value="">Any</option>
            {platformOrder.map(id => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {isLoading ? <p className="text-sm text-muted">Loading open tests…</p> : null}
        {!isLoading && tests.length === 0 ? (
          <EmptyState title="No open tests" body="Nothing matches these filters. Try another template, or post a request of your own." />
        ) : null}
        {tests.map(test => (
          <Link key={test.id} to={`/app/browse/${test.id}`}>
            <Panel>
              <p className="text-xs uppercase tracking-[0.14em] text-muted">{templateGuide[test.template].label}</p>
              <h2 className="mt-2 font-display text-3xl">{test.title || templateGuide[test.template].label}</h2>
              <p className="mt-2 text-sm text-muted">{test.description || templateGuide[test.template].summary}</p>
              <p className="mt-4 text-sm">
                {formatMinutes(test.minutesPerTester || test.minutesBudget)} for a tester · {test.testersNeeded} seats
              </p>
            </Panel>
          </Link>
        ))}
      </div>
    </div>
  );
}
