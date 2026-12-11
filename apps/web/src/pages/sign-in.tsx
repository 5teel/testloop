import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { DeviceCodeResponse } from '@testloop/sdk';
import { ApiRequestError, messageOf } from '../lib/api';
import { useApi, useAuth } from '../lib/auth';
import { ErrorNote, LoopMark, acidButtonClass, inputClass, lineButtonClass, primaryButtonClass } from '../components/ui';

type Mode = 'device' | 'email';

export function SignIn() {
  const api = useApi();
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const [mode, setMode] = useState<Mode>('device');
  const [device, setDevice] = useState<DeviceCodeResponse | null>(null);
  const [email, setEmail] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!device) return undefined;
    let stopped = false;
    let timer = 0;

    const poll = async () => {
      try {
        const token = await api.pollDeviceToken(device.device_code);
        if (stopped) return;
        signIn(token.access_token);
        navigate(next);
      } catch (pollError) {
        if (stopped) return;
        const message = messageOf(pollError);
        if (/authorization_pending|not authorized/i.test(message)) {
          setPending(true);
          timer = window.setTimeout(() => void poll(), Math.max(device.interval || 2, 1) * 1000);
          return;
        }
        setError(message);
        setPending(false);
      }
    };

    timer = window.setTimeout(() => void poll(), Math.max(device.interval || 2, 1) * 1000);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [api, device, navigate, next, signIn]);

  async function startDevice() {
    setIsWorking(true);
    setError(null);
    try {
      const started = await api.initiateDeviceCode();
      setDevice(started);
      setPending(true);
    } catch (startError) {
      setError(messageOf(startError));
    } finally {
      setIsWorking(false);
    }
  }

  async function sendEmail(event: FormEvent) {
    event.preventDefault();
    setIsWorking(true);
    setError(null);
    try {
      const started = await api.startEmail(email.trim());
      setDevCode(started.dev_code || null);
    } catch (sendError) {
      if (sendError instanceof ApiRequestError && sendError.status === 404) {
        setError('Email sign-in is not available on this API yet. Use a device code.');
      } else {
        setError(messageOf(sendError));
      }
    } finally {
      setIsWorking(false);
    }
  }

  async function verifyEmail(event: FormEvent) {
    event.preventDefault();
    setIsWorking(true);
    setError(null);
    try {
      const token = await api.verifyEmail(email.trim(), code.trim());
      signIn(token.access_token, email.trim());
      navigate(next);
    } catch (verifyError) {
      setError(messageOf(verifyError));
    } finally {
      setIsWorking(false);
    }
  }

  const verifyHref = device ? `${device.verification_uri}${device.verification_uri.includes('?') ? '&' : '?'}code=${encodeURIComponent(device.user_code)}` : '';

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden bg-ink px-10 py-10 text-paper lg:block">
        <Link to="/" className="flex items-center gap-3">
          <LoopMark />
          <span className="font-display text-3xl">Testloop</span>
        </Link>
        <p className="mt-16 font-display text-6xl leading-[0.95]">
          Give feedback, earn minutes. Spend minutes, get real testers.
        </p>
        <p className="mt-6 max-w-md text-sm text-paper/70">
          Device-code sign-in matches the public API. Email is there when the server you point at supports it. The
          mock server does both.
        </p>
      </div>
      <div className="px-5 py-8 sm:px-10">
        <Link to="/" className="mb-8 flex items-center gap-3 lg:hidden">
          <LoopMark />
          <span className="font-display text-2xl">Testloop</span>
        </Link>
        <h1 className="font-display text-5xl">Sign in</h1>
        <div className="mt-6 flex gap-2" role="tablist" aria-label="Sign-in method">
          <button type="button" role="tab" aria-selected={mode === 'device'} className={mode === 'device' ? primaryButtonClass : lineButtonClass} onClick={() => setMode('device')}>
            Device code
          </button>
          <button type="button" role="tab" aria-selected={mode === 'email'} className={mode === 'email' ? primaryButtonClass : lineButtonClass} onClick={() => setMode('email')}>
            Email
          </button>
        </div>

        {mode === 'device' ? (
          <div className="mt-8 max-w-md space-y-4">
            <p className="text-sm text-muted">
              Start a device code, open the verification page, and confirm the code. This tab keeps polling until the
              API returns a token.
            </p>
            {!device ? (
              <button type="button" className={acidButtonClass} disabled={isWorking} onClick={() => void startDevice()}>
                {isWorking ? 'Starting…' : 'Get a device code'}
              </button>
            ) : (
              <div className="rounded-3xl border border-line bg-white p-5">
                <p className="text-xs uppercase tracking-[0.16em] text-muted">Your code</p>
                <p className="mt-2 font-display text-5xl tracking-wide" data-testid="user-code">
                  {device.user_code}
                </p>
                <a href={verifyHref} className="mt-4 inline-block text-sm underline decoration-line underline-offset-4">
                  Open verification page
                </a>
                <p className="mt-3 text-sm text-muted" role="status">
                  {pending ? 'Waiting for approval…' : 'Checking the code.'}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-8 max-w-md space-y-4">
            <form className="space-y-3" onSubmit={event => void sendEmail(event)}>
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium">Email</span>
                <input
                  className={inputClass}
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                />
              </label>
              <button type="submit" className={primaryButtonClass} disabled={isWorking}>
                Send code
              </button>
            </form>
            {devCode ? (
              <p className="rounded-2xl bg-acid/60 px-3 py-2 text-sm">
                Local mock code: <span className="font-medium">{devCode}</span>. A production API sends this to your
                inbox instead of returning it.
              </p>
            ) : null}
            <form className="space-y-3" onSubmit={event => void verifyEmail(event)}>
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium">Code</span>
                <input
                  className={inputClass}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={event => setCode(event.target.value)}
                />
              </label>
              <button type="submit" className={acidButtonClass} disabled={isWorking || !code}>
                Verify and continue
              </button>
            </form>
          </div>
        )}
        <div className="mt-6 max-w-md">
          <ErrorNote message={error} />
        </div>
      </div>
    </div>
  );
}

function safeNext(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/app';
  return value;
}
