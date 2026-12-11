import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { DevicePlatform, Project, TestRequest, TestTemplate } from '@testloop/sdk';
import { notifyBalance, useApi, useAuthError } from '../lib/auth';
import { formatMinutes } from '../lib/format';
import { spendCapMessage } from '../lib/guards';
import { rememberApiKey, type SpendCaps } from '../lib/storage';
import { platformOrder, templateGuide, templateOrder } from '../lib/templates';
import {
  EmptyState,
  ErrorNote,
  Field,
  PageHeader,
  Panel,
  StatusPill,
  inputClass,
  primaryButtonClass,
} from '../components/ui';

export function Requests() {
  const api = useApi();
  const report = useAuthError();
  const [projects, setProjects] = useState<Project[]>([]);
  const [requests, setRequests] = useState<TestRequest[]>([]);
  const [caps, setCaps] = useState<SpendCaps>({});
  const [status, setStatus] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectId, setProjectId] = useState('');
  const [template, setTemplate] = useState<TestTemplate>('smoke_test');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [appUrl, setAppUrl] = useState('');
  const [testersNeeded, setTestersNeeded] = useState('2');
  const [concurrentTesters, setConcurrentTesters] = useState('2');
  const [minutesBudget, setMinutesBudget] = useState('20');
  const [platforms, setPlatforms] = useState<DevicePlatform[]>(['web']);
  const [roles, setRoles] = useState('host, editor');
  const [accountUser, setAccountUser] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [deadline, setDeadline] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const [projectList, requestList, settings] = await Promise.all([
        api.listProjects(),
        api.listTestRequests(status ? { status } : undefined),
        api.getSettings().catch(() => ({ spendingLimits: {} })),
      ]);
      setProjects(projectList.projects);
      projectList.projects.forEach(project => rememberApiKey(project.id, project.apiKey));
      setProjectId(current => current || projectList.projects[0]?.id || '');
      setRequests(requestList.testRequests);
      setCaps(settings.spendingLimits || {});
      setError(null);
    } catch (loadError) {
      setError(report(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [api, report, status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function createProject(event: FormEvent) {
    event.preventDefault();
    try {
      const project = await api.createProject({ name: projectName.trim() });
      rememberApiKey(project.id, project.apiKey);
      setProjectName('');
      setProjectId(project.id);
      await load();
    } catch (createError) {
      setError(report(createError));
    }
  }

  async function createRequest(event: FormEvent) {
    event.preventDefault();
    const budget = Number(minutesBudget);
    const testers = Number(testersNeeded);
    const capError = spendCapMessage(budget, caps, confirmed);
    if (capError) {
      setError(capError);
      return;
    }
    if (!projectId) {
      setError('Create a project before requesting a test.');
      return;
    }
    if (!Number.isInteger(testers) || testers < 1 || testers > 10) {
      setError('Testers needed must be between 1 and 10.');
      return;
    }
    if (!Number.isFinite(budget) || budget <= 0) {
      setError('Enter a minute budget greater than zero.');
      return;
    }
    if (appUrl && !/^https?:\/\//.test(appUrl)) {
      setError('App URL must start with http:// or https://');
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await api.createTestRequest({
        projectId,
        template,
        title: title.trim() || undefined,
        description: description.trim() || undefined,
        appUrl: appUrl.trim() || undefined,
        testersNeeded: testers,
        concurrentTesters: template === 'multiplayer_session' ? Number(concurrentTesters) || testers : undefined,
        minutesBudget: budget,
        platforms,
        roles:
          template === 'multiplayer_session'
            ? roles
                .split(',')
                .map(role => role.trim())
                .filter(Boolean)
                .map(name => ({ name }))
            : undefined,
        testAccounts: accountUser.trim()
          ? [{ username: accountUser.trim(), password: accountPassword, role: 'tester' }]
          : undefined,
        deadline: deadline ? new Date(deadline).toISOString() : undefined,
      });
      setTitle('');
      setDescription('');
      setAppUrl('');
      setConfirmed(false);
      notifyBalance();
      await load();
    } catch (createError) {
      setError(report(createError));
    } finally {
      setIsSaving(false);
    }
  }

  const budgetNumber = Number(minutesBudget);
  const needsConfirm =
    caps.requireApprovalAbove != null && Number.isFinite(budgetNumber) && budgetNumber > caps.requireApprovalAbove;
  const guide = templateGuide[template];

  return (
    <div>
      <PageHeader
        eyebrow="Requests"
        title="Tests you are running"
        body="Pick a template, set a budget, and the minutes move into escrow until you accept the feedback."
      />
      <ErrorNote message={error} />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="text-sm">
          <span className="mr-2">Status</span>
          <select className={inputClass} value={status} onChange={event => setStatus(event.target.value)}>
            <option value="">All</option>
            {['draft', 'open', 'in_progress', 'completed', 'cancelled'].map(item => (
              <option key={item} value={item}>
                {item.replaceAll('_', ' ')}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-3">
          {isLoading ? <p className="text-sm text-muted">Loading requests…</p> : null}
          {!isLoading && requests.length === 0 ? (
            <EmptyState title="Nothing in this view" body="Create a request, or clear the status filter." />
          ) : null}
          {requests.map(request => (
            <Link key={request.id} to={`/app/requests/${request.id}`} className="block">
              <Panel>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-medium">{request.title || templateGuide[request.template].label}</h2>
                    <p className="mt-1 text-sm text-muted">
                      {templateGuide[request.template].label} · {request.testersNeeded} testers ·{' '}
                      {formatMinutes(request.minutesBudget)}
                    </p>
                  </div>
                  <StatusPill value={request.status} />
                </div>
              </Panel>
            </Link>
          ))}
        </div>

        <Panel>
          {projects.length === 0 ? (
            <form className="space-y-4" onSubmit={event => void createProject(event)}>
              <h2 className="font-display text-3xl">Create a project</h2>
              <p className="text-sm text-muted">Requests need a project. The API key is shown in Settings.</p>
              <Field label="Project name">
                <input className={inputClass} required value={projectName} onChange={event => setProjectName(event.target.value)} />
              </Field>
              <button type="submit" className={primaryButtonClass}>
                Create project
              </button>
            </form>
          ) : (
            <form className="space-y-4" onSubmit={event => void createRequest(event)}>
              <h2 className="font-display text-3xl">New test request</h2>
              <Field label="Project">
                <select className={inputClass} value={projectId} onChange={event => setProjectId(event.target.value)}>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Template" hint={guide.summary}>
                <select
                  className={inputClass}
                  aria-label="Template"
                  value={template}
                  onChange={event => setTemplate(event.target.value as TestTemplate)}
                >
                  {templateOrder.map(id => (
                    <option key={id} value={id}>
                      {templateGuide[id].label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Title">
                <input className={inputClass} value={title} onChange={event => setTitle(event.target.value)} />
              </Field>
              <Field label="What should testers try?">
                <textarea className={inputClass} rows={3} value={description} onChange={event => setDescription(event.target.value)} />
              </Field>
              <Field label="App URL">
                <input className={inputClass} value={appUrl} placeholder="https://" onChange={event => setAppUrl(event.target.value)} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Testers needed">
                  <input className={inputClass} type="number" min={1} max={10} value={testersNeeded} onChange={event => setTestersNeeded(event.target.value)} />
                </Field>
                <Field label="Minute budget" hint={caps.maxMinutesPerTest != null ? `Cap ${caps.maxMinutesPerTest} min` : undefined}>
                  <input className={inputClass} type="number" min={1} value={minutesBudget} onChange={event => setMinutesBudget(event.target.value)} />
                </Field>
              </div>
              {template === 'multiplayer_session' ? (
                <>
                  <Field label="Concurrent testers">
                    <input className={inputClass} type="number" min={1} value={concurrentTesters} onChange={event => setConcurrentTesters(event.target.value)} />
                  </Field>
                  <Field label="Roles" hint="Comma-separated. Example: host, editor">
                    <input className={inputClass} value={roles} onChange={event => setRoles(event.target.value)} />
                  </Field>
                </>
              ) : null}
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Platforms</legend>
                <div className="flex flex-wrap gap-3 text-sm">
                  {platformOrder.map(platform => (
                    <label key={platform} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={platforms.includes(platform)}
                        onChange={event =>
                          setPlatforms(current =>
                            event.target.checked ? [...current, platform] : current.filter(item => item !== platform)
                          )
                        }
                      />
                      {platform}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Field label="Deadline" hint="Optional">
                <input className={inputClass} type="datetime-local" value={deadline} onChange={event => setDeadline(event.target.value)} />
              </Field>
              <Field
                label="Disposable test account"
                hint="Optional. Never put a production password here."
              >
                <div className="grid gap-2 sm:grid-cols-2">
                  <input className={inputClass} placeholder="Username" value={accountUser} onChange={event => setAccountUser(event.target.value)} />
                  <input className={inputClass} placeholder="Password" value={accountPassword} onChange={event => setAccountPassword(event.target.value)} />
                </div>
              </Field>
              {needsConfirm ? (
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />
                  <span>I confirm spending {minutesBudget} minutes, above the {caps.requireApprovalAbove} minute approval line.</span>
                </label>
              ) : null}
              <button type="submit" className={primaryButtonClass} disabled={isSaving}>
                {isSaving ? 'Requesting…' : 'Create request'}
              </button>
            </form>
          )}
        </Panel>
      </div>
    </div>
  );
}
