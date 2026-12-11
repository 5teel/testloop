import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { INIT_COMMAND, PASTE_PROMPT, cursorInstallUrl } from '../lib/install';
import { templateGuide, templateOrder } from '../lib/templates';
import { CopyButton, LoopMark, StatusPill } from '../components/ui';

const steps = [
  {
    number: '01',
    title: 'A tester does the work',
    body: 'They follow a template — smoke test, first impression, bug hunt, live session, or a device matrix — and send structured feedback.',
  },
  {
    number: '02',
    title: 'Your minutes wait',
    body: 'The budget leaves your available balance and sits in escrow. Nothing is paid out while the feedback is still unreviewed.',
  },
  {
    number: '03',
    title: 'You accept or reject',
    body: 'Accept it and the minutes pay the tester. Reject it and the note goes to review. Ignore it and, after the window, it can auto-accept.',
  },
];

const trust = [
  {
    title: 'Open-source client',
    body: 'The SDK, CLI, MCP server, mock server, and this site are in the public repo. The private backend is the only piece you do not clone.',
  },
  {
    title: 'MIT licensed',
    body: 'Read it, fork it, audit it. The license is MIT, the same one on the repository.',
  },
  {
    title: 'No secrets sent',
    body: 'Agent guardrails keep environment secrets out of what gets uploaded. Share disposable test accounts only.',
  },
  {
    title: 'Spend caps',
    body: 'Set a maximum per test and a line that asks you to confirm. The dashboard enforces both before it creates a request.',
  },
];

export function Landing() {
  const { token } = useAuth();
  const installUrl = cursorInstallUrl();
  const primaryHref = token ? '/app' : '/sign-in';
  const primaryLabel = token ? 'Open dashboard' : 'Sign up';

  return (
    <div className="text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-acid focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <Link to="/" className="flex items-center gap-3">
          <LoopMark />
          <span className="font-display text-2xl">Testloop</span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm md:flex" aria-label="Page">
          <a href="#minutes">Minutes</a>
          <a href="#install">Install</a>
          <a href="#sessions">Sessions</a>
          <a href="#trust">Trust</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/sign-in" className="text-sm">
            Sign in
          </Link>
          <Link to={primaryHref} className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper">
            {primaryLabel}
          </Link>
        </div>
      </header>

      <main id="main">
        <section className="mx-auto grid max-w-6xl items-end gap-10 px-5 pb-16 pt-8 lg:grid-cols-[1.15fr_0.85fr] lg:pt-16">
          <div className="rise">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">
              Peer testing for people who ship
            </p>
            <h1 className="mt-4 font-display text-[3.3rem] leading-[0.92] tracking-tight sm:text-7xl">
              Give feedback,
              <span className="block italic text-moss">earn minutes.</span>
              Spend minutes,
              <span className="block">get real testers.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-7 text-ink/80">
              Testloop is a peer app-testing platform for programmers and vibe coders. Testers earn minutes by
              sending validated, structured feedback. Developers spend those minutes — held in escrow until they
              accept the work — or buy a pack when they want a round sooner.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={primaryHref} className="rounded-full bg-acid px-5 py-3 text-sm font-medium text-ink">
                {primaryLabel}
              </Link>
              <a href="#install" className="rounded-full border border-ink/15 bg-white px-5 py-3 text-sm font-medium">
                One-click install
              </a>
            </div>
          </div>

          <div className="rise relative" style={{ animationDelay: '120ms' }}>
            <div className="rotate-[-1.5deg] rounded-[28px] border border-ink bg-ink p-5 text-paper shadow-[12px_16px_0_0_#e2f56a]">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-[0.16em] text-paper/60">Live lobby · Harbor</p>
                <StatusPill value="waiting" />
              </div>
              <p className="mt-4 font-display text-4xl leading-none">Four seats. One note.</p>
              <ul className="mt-6 space-y-3 text-sm">
                <li className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span>Ava · host</span>
                  <span className="text-acid">Checked in</span>
                </li>
                <li className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span>Sam · editor</span>
                  <span className="text-acid">Checked in</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Two seats open</span>
                  <span className="text-paper/60">Claim a slot</span>
                </li>
              </ul>
            </div>
            <div className="absolute -bottom-6 -left-2 max-w-[230px] rounded-2xl border border-line bg-paper p-4 text-ink sm:-left-8">
              <p className="text-[11px] uppercase tracking-[0.16em] text-muted">Escrow</p>
              <p className="mt-1 font-display text-3xl">40 min</p>
              <p className="text-xs text-muted">Held until you accept the feedback.</p>
            </div>
          </div>
        </section>

        <section id="minutes" className="border-y border-line bg-white/50">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">How minutes work</p>
              <h2 className="mt-3 font-display text-5xl leading-none">A loop, not a marketplace fee.</h2>
              <p className="mt-4 text-sm leading-6 text-muted">
                Available minutes are yours to spend. Escrowed minutes are locked to a test you already posted.
                The total is both. Purchased packs land in available. Earned minutes do too, after you — the
                developer — validate the feedback.
              </p>
            </div>
            <ol className="space-y-4">
              {steps.map(step => (
                <li key={step.number} className="grid grid-cols-[auto_1fr] gap-4 rounded-3xl border border-line bg-paper p-5">
                  <span className="font-display text-3xl text-moss">{step.number}</span>
                  <div>
                    <h3 className="font-medium">{step.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-muted">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="install" className="mx-auto max-w-6xl px-5 py-16">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">One-click install</p>
          <h2 className="mt-3 max-w-2xl font-display text-5xl leading-none">
            Your coding agent can request the test.
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-muted">
            Onboarding is agent-native. Drop the command into a project, add the MCP server to Cursor, or paste a
            prompt into an editor that does not speak MCP. The install link carries no secrets — tokens stay in
            your environment.
          </p>
          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            <article className="flex flex-col rounded-3xl border border-line bg-white p-5">
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Command</p>
              <h3 className="mt-3 font-display text-3xl">Init the project</h3>
              <code className="mt-4 block rounded-2xl bg-ink px-4 py-3 text-sm text-acid">{INIT_COMMAND}</code>
              <p className="mt-3 flex-1 text-sm text-muted">
                Sets up config, device-code login, and the editor MCP entry when you want it.
              </p>
              <div className="mt-4">
                <CopyButton value={INIT_COMMAND} label="Copy command" />
              </div>
            </article>
            <article className="flex flex-col rounded-3xl border border-ink bg-moss p-5 text-paper">
              <p className="text-xs uppercase tracking-[0.16em] text-acid">Cursor</p>
              <h3 className="mt-3 font-display text-3xl">Add the MCP server</h3>
              <p className="mt-3 flex-1 text-sm text-paper/80">
                Opens Cursor’s install prompt for <span className="text-acid">@testloop/mcp-server</span>. It reads
                TESTLOOP_TOKEN and TESTLOOP_PROJECT_ID from your environment.
              </p>
              <a
                href={installUrl}
                className="mt-4 inline-flex w-fit rounded-full bg-acid px-4 py-2 text-sm font-medium text-ink"
              >
                Add to Cursor
              </a>
            </article>
            <article className="flex flex-col rounded-3xl border border-line bg-white p-5">
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Any agent</p>
              <h3 className="mt-3 font-display text-3xl">Paste a prompt</h3>
              <pre className="mt-4 max-h-40 flex-1 overflow-auto whitespace-pre-wrap rounded-2xl bg-paper p-3 text-xs leading-5 text-ink/80">
                {PASTE_PROMPT}
              </pre>
              <div className="mt-4">
                <CopyButton value={PASTE_PROMPT} label="Copy prompt" />
              </div>
            </article>
          </div>
        </section>

        <section id="sessions" className="bg-ink text-paper">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-acid">Multiplayer sessions</p>
              <h2 className="mt-3 font-display text-5xl leading-none">The room waits until people check in.</h2>
              <p className="mt-4 text-sm leading-6 text-paper/75">
                Some apps only make sense with more than one person in them. A session has a slot, roles, and a
                lobby. Testers claim a seat and check in. No-shows can lose minutes. If the session is cancelled,
                escrow comes back. Feedback from the room is still yours to accept or reject.
              </p>
            </div>
            <div className="grid content-start gap-3">
              {templateOrder.map(id => (
                <div key={id} className="rounded-2xl border border-white/10 px-4 py-3">
                  <p className="text-sm font-medium">{templateGuide[id].label}</p>
                  <p className="text-sm text-paper/65">{templateGuide[id].summary}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="trust" className="mx-auto max-w-6xl px-5 py-16">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">Trust</p>
          <h2 className="mt-3 max-w-xl font-display text-5xl leading-none">The client is public. The spend is capped.</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {trust.map(item => (
              <article key={item.title} className="rounded-3xl border border-line bg-white p-5">
                <h3 className="font-display text-3xl">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="px-5 pb-16">
          <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 rounded-[32px] bg-acid px-6 py-10 sm:px-10">
            <div>
              <h2 className="font-display text-5xl leading-none">Put a real person on the build.</h2>
              <p className="mt-3 max-w-lg text-sm">Sign up, then request a test or pick one up. Minutes move only when the feedback holds up.</p>
            </div>
            <Link to={primaryHref} className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper">
              {primaryLabel}
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line px-5 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-sm text-muted">
          <p>Testloop · MIT · open-source client</p>
          <a href="https://github.com/5teel/testloop" className="underline decoration-line underline-offset-4">
            github.com/5teel/testloop
          </a>
        </div>
      </footer>
    </div>
  );
}
