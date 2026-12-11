import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Project } from '@testloop/sdk';
import { useApi, useAuth, useAuthError } from '../lib/auth';
import { readApiKeys, readLocalCaps, rememberApiKey, writeLocalCaps, type SpendCaps } from '../lib/storage';
import { CopyButton, ErrorNote, Field, PageHeader, Panel, inputClass, primaryButtonClass } from '../components/ui';

export function Settings() {
  const api = useApi();
  const { baseUrl, setBaseUrl } = useAuth();
  const report = useAuthError();
  const [urlDraft, setUrlDraft] = useState(baseUrl);
  const [caps, setCaps] = useState<SpendCaps>({});
  const [projects, setProjects] = useState<Project[]>([]);
  const [keys, setKeys] = useState<Record<string, string>>({});
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [freshKey, setFreshKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [capsLocalOnly, setCapsLocalOnly] = useState(false);

  const load = useCallback(async () => {
    try {
      const projectList = await api.listProjects();
      projectList.projects.forEach(project => rememberApiKey(project.id, project.apiKey));
      setProjects(projectList.projects);
      setKeys(readApiKeys());
      try {
        const settings = await api.getSettings();
        setCaps(settings.spendingLimits || {});
        writeLocalCaps(settings.spendingLimits || {});
        setCapsLocalOnly(false);
      } catch {
        setCaps(readLocalCaps());
        setCapsLocalOnly(true);
      }
      setError(null);
    } catch (loadError) {
      setError(report(loadError));
    }
  }, [api, report]);

  useEffect(() => {
    void load();
  }, [load]);

  function saveUrl(event: FormEvent) {
    event.preventDefault();
    setBaseUrl(urlDraft);
    setSaved('API base URL saved on this device. Sign in again if the server does not recognize your session.');
  }

  async function saveCaps(event: FormEvent) {
    event.preventDefault();
    const next: SpendCaps = {};
    if (caps.maxMinutesPerTest != null && !Number.isNaN(caps.maxMinutesPerTest)) {
      next.maxMinutesPerTest = caps.maxMinutesPerTest;
    }
    if (caps.requireApprovalAbove != null && !Number.isNaN(caps.requireApprovalAbove)) {
      next.requireApprovalAbove = caps.requireApprovalAbove;
    }
    writeLocalCaps(next);
    try {
      await api.updateSettings(next);
      setCapsLocalOnly(false);
      setSaved('Spend caps saved.');
      setError(null);
    } catch {
      setCapsLocalOnly(true);
      setSaved('Spend caps saved on this device. This API does not store them yet.');
    }
  }

  async function createProject(event: FormEvent) {
    event.preventDefault();
    try {
      const project = await api.createProject({
        name: name.trim(),
        description: description.trim() || undefined,
      });
      rememberApiKey(project.id, project.apiKey);
      setFreshKey(project.apiKey || null);
      setName('');
      setDescription('');
      setSaved('Project created. Copy the API key now.');
      await load();
    } catch (createError) {
      setError(report(createError));
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        title="Keys and limits"
        body="The API base URL points this dashboard at the mock server or the private backend. Spend caps are checked before a test request is created."
      />
      {saved ? <p className="mb-4 rounded-2xl bg-acid/70 px-3 py-2 text-sm">{saved}</p> : null}
      <ErrorNote message={error} />
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="font-display text-3xl">API base URL</h2>
          <form className="mt-4 space-y-3" onSubmit={saveUrl}>
            <Field label="Base URL" hint="Include the /v1 prefix. No secrets belong in this field.">
              <input className={inputClass} value={urlDraft} onChange={event => setUrlDraft(event.target.value)} />
            </Field>
            <button type="submit" className={primaryButtonClass}>
              Save URL
            </button>
          </form>
        </Panel>
        <Panel>
          <h2 className="font-display text-3xl">Spend caps</h2>
          <form className="mt-4 space-y-3" onSubmit={event => void saveCaps(event)}>
            <Field label="Max minutes per test">
              <input
                className={inputClass}
                type="number"
                min={0}
                value={caps.maxMinutesPerTest ?? ''}
                onChange={event =>
                  setCaps(current => ({
                    ...current,
                    maxMinutesPerTest: event.target.value === '' ? undefined : Number(event.target.value),
                  }))
                }
              />
            </Field>
            <Field label="Ask me to confirm above">
              <input
                className={inputClass}
                type="number"
                min={0}
                value={caps.requireApprovalAbove ?? ''}
                onChange={event =>
                  setCaps(current => ({
                    ...current,
                    requireApprovalAbove: event.target.value === '' ? undefined : Number(event.target.value),
                  }))
                }
              />
            </Field>
            <button type="submit" className={primaryButtonClass}>
              Save caps
            </button>
            {capsLocalOnly ? <p className="text-xs text-muted">Stored on this device only.</p> : null}
          </form>
        </Panel>
      </div>

      <Panel className="mt-4">
        <h2 className="font-display text-3xl">API keys</h2>
        <p className="mt-2 text-sm text-muted">
          A key authenticates an agent to one project. The production API returns it when the project is created.
          This browser remembers keys it has seen. Treat them like passwords.
        </p>
        {freshKey ? (
          <p className="mt-3 rounded-2xl bg-acid/70 px-3 py-2 text-sm">
            New key: <span className="font-medium">{freshKey}</span>
          </p>
        ) : null}
        <ul className="mt-4 space-y-3">
          {projects.map(project => {
            const apiKey = keys[project.id] || project.apiKey;
            return (
              <li key={project.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line px-3 py-3">
                <div>
                  <p className="font-medium">{project.name}</p>
                  <p className="text-xs text-muted">{project.id}</p>
                  <p className="mt-1 font-mono text-xs">{apiKey || 'Hidden after creation'}</p>
                </div>
                {apiKey ? <CopyButton value={apiKey} label="Copy key" /> : null}
              </li>
            );
          })}
        </ul>
        <form className="mt-6 grid gap-3 sm:grid-cols-2" onSubmit={event => void createProject(event)}>
          <Field label="New project">
            <input className={inputClass} required value={name} onChange={event => setName(event.target.value)} />
          </Field>
          <Field label="Description">
            <input className={inputClass} value={description} onChange={event => setDescription(event.target.value)} />
          </Field>
          <button type="submit" className={`${primaryButtonClass} sm:col-span-2 sm:w-fit`}>
            Create project
          </button>
        </form>
      </Panel>
    </div>
  );
}
