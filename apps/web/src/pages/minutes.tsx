import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { LedgerEntry } from '@testloop/sdk';
import { ApiRequestError, LEDGER_PAGE_SIZE, minutePacks } from '../lib/api';
import { notifyBalance, useApi, useAuthError } from '../lib/auth';
import { formatMinutes, formatWhen, ledgerLabel } from '../lib/format';
import { ErrorNote, PageHeader, Panel, primaryButtonClass } from '../components/ui';

export function Minutes() {
  const api = useApi();
  const report = useAuthError();
  const [params, setParams] = useSearchParams();
  const [available, setAvailable] = useState(0);
  const [escrowed, setEscrowed] = useState(0);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [isBuying, setIsBuying] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [balance, ledger] = await Promise.all([
        api.getMinuteBalance(),
        api.getMinuteLedger({ limit: LEDGER_PAGE_SIZE, offset: page * LEDGER_PAGE_SIZE }),
      ]);
      setAvailable(balance.available);
      setEscrowed(balance.escrowed);
      setEntries(ledger.entries);
      setTotal(ledger.total);
      notifyBalance();
      setError(null);
    } catch (loadError) {
      setError(report(loadError));
    }
  }, [api, page, report]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const checkout = params.get('checkout');
    if (checkout === 'success') setBanner('Minutes purchased. Your available balance includes the pack.');
    if (checkout === 'cancel') setBanner('Checkout cancelled. No minutes were added.');
    if (checkout) {
      const next = new URLSearchParams(params);
      next.delete('checkout');
      setParams(next, { replace: true });
    }
  }, [params, setParams]);

  async function buy(minutes: number) {
    setIsBuying(minutes);
    setError(null);
    try {
      const origin = window.location.origin;
      const session = await api.startCheckout(
        minutes,
        `${origin}/app/minutes?checkout=success`,
        `${origin}/app/minutes?checkout=cancel`
      );
      window.location.assign(session.url);
    } catch (buyError) {
      if (buyError instanceof ApiRequestError && buyError.status === 404) {
        setError('Minute packs are not enabled on this API yet.');
      } else {
        setError(report(buyError));
      }
      setIsBuying(null);
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / LEDGER_PAGE_SIZE));

  return (
    <div>
      <PageHeader
        eyebrow="Minutes"
        title="Balance and packs"
        body="Buy a pack when you want testers before you have earned the minutes. Checkout goes to Stripe on the live API. Locally, the mock server pretends."
      />
      {banner ? <p className="mb-4 rounded-2xl bg-acid/70 px-3 py-2 text-sm">{banner}</p> : null}
      <ErrorNote message={error} />
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Panel>
          <p className="text-xs uppercase tracking-[0.14em] text-muted">Available</p>
          <p className="mt-2 font-display text-5xl tabular-nums">{formatMinutes(available)}</p>
        </Panel>
        <Panel>
          <p className="text-xs uppercase tracking-[0.14em] text-muted">Escrowed</p>
          <p className="mt-2 font-display text-5xl tabular-nums">{formatMinutes(escrowed)}</p>
        </Panel>
        <Panel>
          <p className="text-xs uppercase tracking-[0.14em] text-muted">Total</p>
          <p className="mt-2 font-display text-5xl tabular-nums">{formatMinutes(available + escrowed)}</p>
        </Panel>
      </div>

      <h2 className="mt-10 font-display text-3xl">Buy minutes</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {minutePacks.map(pack => (
          <Panel key={pack.minutes}>
            <p className="text-xs uppercase tracking-[0.14em] text-muted">{pack.name}</p>
            <p className="mt-2 font-display text-4xl">{pack.minutes} min</p>
            <p className="mt-2 text-sm text-muted">{pack.detail}</p>
            <button
              type="button"
              className={`${primaryButtonClass} mt-4`}
              disabled={isBuying !== null}
              onClick={() => void buy(pack.minutes)}
            >
              {isBuying === pack.minutes ? 'Redirecting…' : 'Continue to checkout'}
            </button>
          </Panel>
        ))}
      </div>

      <h2 className="mt-10 font-display text-3xl">Ledger</h2>
      <div className="mt-4 overflow-x-auto rounded-3xl border border-line bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-xs uppercase tracking-[0.14em] text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">When</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Detail</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Balance</th>
            </tr>
          </thead>
          <tbody>
            {entries.map(entry => (
              <tr key={entry.id} className="border-t border-line">
                <td className="px-4 py-3">{formatWhen(entry.createdAt)}</td>
                <td className="px-4 py-3">{ledgerLabel(entry.type)}</td>
                <td className="px-4 py-3 text-muted">{entry.description || '—'}</td>
                <td className="px-4 py-3 tabular-nums">{formatMinutes(entry.amount, true)}</td>
                <td className="px-4 py-3 tabular-nums">{formatMinutes(entry.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm">
        <p className="text-muted">
          Page {page + 1} of {pageCount} · {total} entries
        </p>
        <div className="flex gap-2">
          <button type="button" className="underline decoration-line underline-offset-4 disabled:opacity-40" disabled={page === 0} onClick={() => setPage(current => current - 1)}>
            Previous
          </button>
          <button
            type="button"
            className="underline decoration-line underline-offset-4 disabled:opacity-40"
            disabled={page + 1 >= pageCount}
            onClick={() => setPage(current => current + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
