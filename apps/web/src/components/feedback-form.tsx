import { useState } from 'react';
import type { FormEvent } from 'react';
import type { SubmitFeedbackInput, TestTemplate } from '@testloop/sdk';
import { messageOf } from '../lib/api';
import { ratingLabel, templateGuide } from '../lib/templates';
import { ErrorNote, Field, inputClass, primaryButtonClass } from './ui';

const smokeTasks = ['Sign up or sign in', 'Complete the core path', 'Find your way back'];

const severities = ['critical', 'high', 'medium', 'low'] as const;

export function FeedbackForm({
  template,
  testRequestId,
  sessionId,
  onSubmit,
}: {
  template: TestTemplate;
  testRequestId: string;
  sessionId?: string;
  onSubmit: (input: SubmitFeedbackInput) => Promise<void>;
}) {
  const guide = templateGuide[template];
  const [insight, setInsight] = useState('');
  const [minutes, setMinutes] = useState(String(guide.minMinutes));
  const [recordingUrl, setRecordingUrl] = useState('');
  const [tasks, setTasks] = useState(smokeTasks.map(task => ({ task, completed: false, notes: '' })));
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [bugs, setBugs] = useState([{ description: '', severity: 'medium', steps: '' }]);
  const [noBugs, setNoBugs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (insight.trim().length < guide.minInsight) {
      setError(`Write at least ${guide.minInsight} characters of insight.`);
      return;
    }
    const timeOnAppMinutes = Number(minutes);
    if (!Number.isFinite(timeOnAppMinutes) || timeOnAppMinutes < guide.minMinutes) {
      setError(`This template asks for at least ${guide.minMinutes} minutes on the app.`);
      return;
    }
    if (guide.ratings.some(key => !ratings[key])) {
      setError('Rate every category from 1 to 5.');
      return;
    }
    const filledBugs = bugs
      .filter(bug => bug.description.trim())
      .map(bug => ({
        description: bug.description.trim(),
        severity: bug.severity as (typeof severities)[number],
        reproSteps: bug.steps
          .split('\n')
          .map(step => step.trim())
          .filter(Boolean),
      }));
    if (guide.needsBugs && filledBugs.length === 0 && !noBugs) {
      setError('Describe a bug, or mark that you found none.');
      return;
    }
    const bugsToSend =
      filledBugs.length > 0
        ? filledBugs
        : noBugs
          ? [{ description: 'No defects found during this pass.', severity: 'low' as const, reproSteps: [] }]
          : undefined;

    setIsSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        testRequestId,
        sessionId,
        template,
        insight: insight.trim(),
        timeOnAppMinutes,
        recordingUrl: recordingUrl.trim() || undefined,
        tasksCompleted: guide.needsTasks ? tasks : undefined,
        ratings: guide.ratings.length ? ratings : undefined,
        bugs: bugsToSend,
      });
      setInsight('');
    } catch (submitError) {
      setError(messageOf(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={event => void handleSubmit(event)}>
      <p className="text-sm text-muted">
        {guide.label} needs {guide.minMinutes} minutes on the app and {guide.minInsight} characters of insight.
      </p>
      <Field label="Insight">
        <textarea
          className={inputClass}
          rows={5}
          value={insight}
          required
          onChange={event => setInsight(event.target.value)}
        />
      </Field>
      <Field label="Minutes on the app">
        <input
          className={inputClass}
          type="number"
          min={guide.minMinutes}
          step="1"
          value={minutes}
          onChange={event => setMinutes(event.target.value)}
        />
      </Field>
      {guide.needsTasks ? (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Tasks</legend>
          {tasks.map((task, index) => (
            <label key={task.task} className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={task.completed}
                onChange={event =>
                  setTasks(current =>
                    current.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, completed: event.target.checked } : item
                    )
                  )
                }
              />
              <span>{task.task}</span>
            </label>
          ))}
        </fieldset>
      ) : null}
      {guide.ratings.length > 0 ? (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">Ratings</legend>
          {guide.ratings.map(key => (
            <div key={key}>
              <p className="mb-1 text-sm capitalize">{ratingLabel(key)}</p>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map(score => (
                  <button
                    key={score}
                    type="button"
                    aria-pressed={ratings[key] === score}
                    className={`h-9 w-9 rounded-full border text-sm ${
                      ratings[key] === score ? 'border-ink bg-ink text-paper' : 'border-line bg-white'
                    }`}
                    onClick={() => setRatings(current => ({ ...current, [key]: score }))}
                  >
                    {score}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </fieldset>
      ) : null}
      {guide.needsBugs ? (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">Bugs</legend>
          {bugs.map((bug, index) => (
            <div key={index} className="space-y-2 rounded-2xl border border-line p-3">
              <input
                className={inputClass}
                placeholder="What broke"
                value={bug.description}
                onChange={event =>
                  setBugs(current =>
                    current.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, description: event.target.value } : item
                    )
                  )
                }
              />
              <select
                className={inputClass}
                aria-label="Severity"
                value={bug.severity}
                onChange={event =>
                  setBugs(current =>
                    current.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, severity: event.target.value } : item
                    )
                  )
                }
              >
                {severities.map(severity => (
                  <option key={severity} value={severity}>
                    {severity}
                  </option>
                ))}
              </select>
              <textarea
                className={inputClass}
                rows={3}
                placeholder="Repro steps, one per line"
                value={bug.steps}
                onChange={event =>
                  setBugs(current =>
                    current.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, steps: event.target.value } : item
                    )
                  )
                }
              />
            </div>
          ))}
          <button
            type="button"
            className="text-sm underline decoration-line underline-offset-4"
            onClick={() => setBugs(current => [...current, { description: '', severity: 'medium', steps: '' }])}
          >
            Add another bug
          </button>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={noBugs} onChange={event => setNoBugs(event.target.checked)} />
            I found no defects
          </label>
        </fieldset>
      ) : null}
      <Field label="Recording URL" hint="Optional. Only a link, not the file.">
        <input className={inputClass} value={recordingUrl} onChange={event => setRecordingUrl(event.target.value)} />
      </Field>
      <ErrorNote message={error} />
      <button type="submit" className={primaryButtonClass} disabled={isSubmitting}>
        {isSubmitting ? 'Submitting…' : 'Submit feedback'}
      </button>
    </form>
  );
}
