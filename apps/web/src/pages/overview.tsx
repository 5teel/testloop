import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { LedgerEntry, Project, TestRequest } from '@testloop/sdk';
import { useApi, useAuthError } from '../lib/auth';
import { formatMinutes, formatWhen, ledgerLabel } from '../lib/format';
import { rememberApiKey } from '../lib/storage';
import { templateGuide } from '../lib/templates';
import { EmptyState, ErrorNote, Field, PageHeader, Panel, StatusPill, inputClass, primaryButtonClass } from '../components/ui';

export function Overview() {
  const api = useApi();
  const report = useAuthError();
  const [available, setAvailable] = useState(0);
  const [escrowed, setEscrowed] = useState(0);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [requests, setRequests] = useState<TestRequest[]>([]);
  const [openTests, setOpenTests] = useState(0);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const [balance, ledger, projectList, requestList, availableTests] = await Promise.all([
        api.getMinuteBalance(),
        api.getMinuteLedger({ limit: 5, offset: 0 }),
        api.listProjects(),
        api.listTestRequests(),
        api.browseAvailableTests(),
      ]);
      setAvailable(balance.available);
      setEscrowed(balance.escrowed);
      setEntries(ledger.entries);
      setProjects(projectList.projects);
      projectList.projects.forEach(project => rememberApiKey(project.id, project.apiKey));
      setRequests(requestList.testRequests);
      setOpenTests(availableTests.tests.length);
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

  async function createProject(event: FormEvent) {
    event.preventDefault();
    try {
      const project = await api.createProject({ name: name.trim() });
      rememberApiKey(project.id, project.apiKey);
      setName('');
      await load();
    } catch (createError) {
      setError(report(createError));
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Overview"
        title="Your minutes"
        body="Available minutes can be spent. Escrowed minutes are already promised to a test, and they move when you accept feedback."
      />
      <ErrorNote message={error} />
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Panel>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">Available</p>
          <p className="mt-2 font-display text-5xl tabular-nums">{isLoading ? '—' : formatMinutes(available)}</p>
        </Panel>
        <Panel>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">In escrow</p>
          <p className="mt-2 font-display text-5xl tabular-nums">{isLoading ? '—' : formatMinutes(escrowed)}</p>
        </Panel>
        <Panel>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">Open tests to pick up</p>
          <p className="mt-2 font-display text-5xl tabular-nums">{isLoading ? '—' : openTests}</p>
          <Link to="/app/browse" className="mt-2 inline-block text-sm underline decoration-line underline-offset-4">
            Browse as a tester
          </Link>
        </Panel>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Panel>
          <h2 className="font-display text-3xl">Recent ledger</h2>
          {entries.length === 0 && !isLoading ? (
            <p className="mt-3 text-sm text-muted">No ledger entries yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {entries.map(entry => (
                <li key={entry.id} className="flex items-baseline justify-between gap-3 py-3 text-sm">
                  <span>
                    <span className="font-medium">{ledgerLabel(entry.type)}</span>
                    <span className="block text-muted">{entry.description || formatWhen(entry.createdAt)}</span>
                  </span>
                  <span className="tabular-nums">{formatMinutes(entry.amount, true)}</span>
                </li>
              ))}
            </ul>
          )}
          <Link to="/app/minutes" className="mt-3 inline-block text-sm underline decoration-line underline-offset-4">
            Full ledger
          </Link>
        </Panel>
        <Panel>
          <h2 className="font-display text-3xl">Your requests</h2>
          {requests.length === 0 && !isLoading ? (
            <p className="mt-3 text-sm text-muted">No test requests yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {requests.slice(0, 4).map(request => (
                <li key={request.id}>
                  <Link to={`/app/requests/${request.id}`} className="flex items-center justify-between gap-3 text-sm">
                    <span>
                      <span className="block font-medium">{request.title || templateGuide[request.template].label}</span>
                      <span className="text-muted">{formatMinutes(request.minutesBudget)} budget</span>
                    </span>
                    <StatusPill value={request.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link to="/app/requests" className="mt-4 inline-block text-sm underline decoration-line underline-offset-4">
            Manage requests
          </Link>
        </Panel>
      </div>

      {projects.length === 0 && !isLoading ? (
        <form className="mt-8" onSubmit={event => void createProject(event)}>
          <EmptyState
            title="Create a project first"
            body="A project holds the API key your agent uses. Test requests belong to a project."
          />
          <div className="mt-4 flex max-w-md flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Field label="Project name">
                <input className={inputClass} value={name} required onChange={event => setName(event.target.value)} />
              </Field>
            </div>
            <button type="submit" className={primaryButtonClass}>
              Create project
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
