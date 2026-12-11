import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { messageOf } from '../lib/api';
import { useApi } from '../lib/auth';
import { ErrorNote, LoopMark, inputClass, primaryButtonClass } from '../components/ui';

export function Verify() {
  const api = useApi();
  const [params] = useSearchParams();
  const [code, setCode] = useState(params.get('code') || '');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);

  async function authorize(event: FormEvent) {
    event.preventDefault();
    setIsWorking(true);
    setError(null);
    try {
      await api.authorizeDevice(code.trim());
      setDone(true);
    } catch (authorizeError) {
      setError(messageOf(authorizeError));
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-5 py-12">
      <Link to="/" className="mb-8 flex items-center gap-3">
        <LoopMark />
        <span className="font-display text-2xl">Testloop</span>
      </Link>
      <h1 className="font-display text-5xl">Authorize this device</h1>
      <p className="mt-3 text-sm text-muted">
        Confirm the code shown in your terminal, editor, or the other browser tab. That tab finishes sign-in on its own.
      </p>
      {done ? (
        <p className="mt-8 rounded-3xl bg-acid px-5 py-4 text-sm" role="status">
          Approved. You can close this page and return to the sign-in tab.
        </p>
      ) : (
        <form className="mt-8 space-y-4" onSubmit={event => void authorize(event)}>
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium">User code</span>
            <input className={inputClass} value={code} onChange={event => setCode(event.target.value.toUpperCase())} />
          </label>
          <button type="submit" className={primaryButtonClass} disabled={isWorking || !code.trim()}>
            {isWorking ? 'Authorizing…' : 'Authorize'}
          </button>
          <ErrorNote message={error} />
        </form>
      )}
    </div>
  );
}
