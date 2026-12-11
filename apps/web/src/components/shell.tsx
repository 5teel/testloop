import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useApi, useAuth } from '../lib/auth';
import { formatMinutes } from '../lib/format';
import { LoopMark } from './ui';

const links = [
  { to: '/app', label: 'Overview', end: true },
  { to: '/app/requests', label: 'Requests' },
  { to: '/app/browse', label: 'Browse' },
  { to: '/app/sessions', label: 'Sessions' },
  { to: '/app/feedback', label: 'Feedback' },
  { to: '/app/minutes', label: 'Minutes' },
  { to: '/app/settings', label: 'Settings' },
];

export function Shell() {
  const api = useApi();
  const { email, signOut } = useAuth();
  const [available, setAvailable] = useState<number | null>(null);
  const [escrowed, setEscrowed] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      api
        .getMinuteBalance()
        .then(balance => {
          if (!active) return;
          setAvailable(balance.available);
          setEscrowed(balance.escrowed);
        })
        .catch(() => {
          if (!active) return;
          setAvailable(null);
          setEscrowed(null);
        });
    };
    load();
    window.addEventListener('testloop:balance', load);
    return () => {
      active = false;
      window.removeEventListener('testloop:balance', load);
    };
  }, [api]);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="bg-ink text-paper lg:min-h-screen">
        <div className="flex items-center gap-3 px-4 py-4 lg:px-5 lg:py-6">
          <LoopMark className="h-8 w-8" />
          <div>
            <p className="font-display text-xl leading-none">Testloop</p>
            <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-paper/60">Dashboard</p>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3" aria-label="Dashboard">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-full px-3 py-2 text-sm ${
                  isActive ? 'bg-acid text-ink' : 'text-paper/80 hover:bg-white/10'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <p className="text-sm text-muted">{email || 'Signed in'}</p>
          <div className="flex items-center gap-3">
            <p className="text-sm tabular-nums" data-testid="balance-chip">
              <span className="font-medium">{available == null ? '— min' : formatMinutes(available)}</span>
              <span className="text-muted"> available</span>
              {escrowed != null ? <span className="text-muted"> · {formatMinutes(escrowed)} in escrow</span> : null}
            </p>
            <button type="button" className="text-sm underline decoration-line underline-offset-4" onClick={signOut}>
              Sign out
            </button>
          </div>
        </header>
        <main className="px-5 py-8 sm:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
