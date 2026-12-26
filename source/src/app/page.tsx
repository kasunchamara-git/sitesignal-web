import { runInBrowser } from '@/lib/review';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  FileText,
  Paperclip,
  GitBranch,
  Github,
  Globe,
  History,
  Layers,
  Link2,
  LoaderCircle,
  MonitorSmartphone,
  Moon,
  ScanLine,
  ShieldCheck,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import Wave from './Wave';
import { HistoryView, ReportView } from './ReportView';
import { keyOf, type Report } from '@/lib/report';

const modes = [
  { id: 'web', title: 'Website', icon: Globe },
  { id: 'repo', title: 'GitHub repo', icon: Github },
  { id: 'both', title: 'Both', icon: Layers },
] as const;
type Mode = (typeof modes)[number]['id'];
const topics = [
  {
    icon: ShieldCheck,
    title: 'Security headers',
    color: 'orange',
    desc: 'Check HTTPS and the response headers your browser can read.',
    items: [
      'Page response and final HTTPS connection',
      'Content type protection and HTTPS retention',
      'Content Security Policy and explicit Referrer Policy',
    ],
    text: 'SiteSignal asks your browser to read one HTTPS page without cookies. Use the final URL. Many sites block cross-site reads (CORS). In that case, open the public page in your browser, use Save page as, select HTML only and choose the saved file here. Saved HTML can differ from the original page. Headers hidden by the browser are skipped.',
  },
  {
    icon: MonitorSmartphone,
    title: 'Page accessibility',
    color: 'purple',
    desc: 'Review page titles, language, mobile layout hints, and image alt text.',
    items: [
      'Nonempty page title and declared language',
      'Mobile viewport and a main heading',
      'Alt attributes on images, including empty text for decorative images',
      'Duplicate IDs, accessible label references and zoom settings',
    ],
    text: 'Only the initial HTML or your selected file is checked. Scripts are never run. Verify the rendered page, keyboard navigation, contrast, and wording yourself. These checks do not establish accessibility compliance.',
  },
  {
    icon: GitBranch,
    title: 'Repository health',
    color: 'mint',
    desc: 'Look for project documentation, workflows, tests, and lockfiles.',
    items: [
      'README and a security reporting guide',
      'Automation, dependency update configuration and test file names',
      'Supported root manifests and matching lockfiles',
      'Root npm declaration comparisons for supported lockfiles',
      'With both inputs, the declared homepage is compared with the website hostname',
    ],
    text: 'The review reads public metadata, the default branch file list and, when available, root npm manifest and lockfile declarations. It cannot confirm that a workflow runs, that tests pass, or that the submitted site deploys this code. A different file layout may require a manual check.',
  },
];

const savedKey = 'sitesignal:browser:reports:v1';
function readHistory(): Report[] {
  const value = JSON.parse(localStorage.getItem(savedKey) || '[]');
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (r) =>
        r &&
        typeof r.id === 'string' &&
        (!r.notes ||
          (Array.isArray(r.notes) &&
            r.notes.every(
              (n: { id: string; text: string }) =>
                n && typeof n.id === 'string' && typeof n.text === 'string',
            ))) &&
        Array.isArray(r.groups) &&
        r.groups.length &&
        r.groups.every(
          (g: Report['groups'][number]) =>
            g &&
            typeof g.source === 'string' &&
            Array.isArray(g.checks) &&
            g.checks.every(
              (c) =>
                c &&
                ['passed', 'review', 'skipped'].includes(c.status) &&
                typeof c.evidence === 'string' &&
                typeof c.title === 'string',
            ),
        ),
    )
    .slice(0, 20);
}

function Help({ topic, close, change }: { topic: number; close: () => void; change: (i: number) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const entry = topics[topic];
  return (
    <dialog
      aria-labelledby="guideTitle"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialogPad">
        <div className="flex between">
          <span className="eyebrow">SiteSignal guide</span>
          <button className="icon" aria-label="Close guide" onClick={close}>
            <X />
          </button>
        </div>
        {entry ? (
          <>
            <h2 id="guideTitle">{entry.title}</h2>
            <p>{entry.text}</p>
            <ul>
              {entry.items.map((x) => (
                <li key={x}>
                  <Check />
                  {x}
                </li>
              ))}
            </ul>
            <button className="plain accent" onClick={() => change(-1)}>
              <BookOpen />
              How it works
            </button>
          </>
        ) : (
          <>
            <h2 id="guideTitle">How it works</h2>
            <h3>1. Choose your sources</h3>
            <p>
              Enter a public website, a public GitHub repository, or both. Only check projects you own or have
              permission to review. Use the final page address without credentials, queries or fragments.
            </p>
            <h3>2. Run a read-only review</h3>
            <p>
              Your browser contacts the selected sources directly. Some sites block cross-site reads. If that happens, save the page as HTML and choose the file beside the website field. Your file stays on this device. The 45-second network limit covers both sources. GitHub may limit requests.
            </p>
            <h3>3. Read the evidence</h3>
            <p>
              Open a row to see the evidence. In the review guide, choose why a check matters, how to verify it or possible exceptions. Skipped checks mean evidence was unavailable or the check did not apply. The app does not perform penetration tests or run project code.
            </p>
            <div className="guideList">
              {topics.map((t, i) => (
                <button key={t.title} onClick={() => change(i)}>
                  <t.icon />
                  {t.title}
                  <ChevronRight />
                </button>
              ))}
            </div>
            <h3>Privacy and saved reports</h3>
            <p>
              Up to 20 reports, including submitted addresses, stay in this browser unless you switch off
              saving. Clear them from History on shared devices. There is no shared report database. The
              destination and GitHub can see the requests, including your IP address.
            </p>
          </>
        )}
        <button className="secondary" onClick={close}>
          Close
        </button>
      </div>
    </dialog>
  );
}

export default function Home() {
  const [mode, setMode] = useState<Mode>('web');
  const [targetUrl, setTarget] = useState('');
  const [repoUrl, setRepo] = useState('');
  const [snapshot, setSnapshot] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [light, setLight] = useState(false);
  const [save, setSave] = useState(true);
  const [storageError, setStorageError] = useState('');
  const [topic, setTopic] = useState<number | null>(null);
  const [page, setPage] = useState<'home' | 'history' | 'report'>('home');
  const [fromHistory, setFromHistory] = useState(false);
  const [reports, setReports] = useState<Report[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const pending = useRef<AbortController | null>(null);
  const [clock, setClock] = useState(0);
  const activePage = useRef(page);
  useEffect(() => {
    if (activePage.current !== page) {
      activePage.current = page;
      document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true });
    }
  }, [page]);

  useEffect(() => {
    function restore() {
      try {
        setLight(localStorage.getItem('sitesignal:theme') === 'light');
        setSave(localStorage.getItem('sitesignal:save') !== 'off');
        setReports(readHistory());
      } catch {
        setStorageError('Browser storage is unavailable. Export reports before closing this tab.');
        setSave(false);
      }
    }
    restore();
    window.addEventListener('storage', restore);
    return () => window.removeEventListener('storage', restore);
  }, []);
  useEffect(() => {
    if (!busy) return;
    const started = Date.now();
    const t = setInterval(() => setClock(Math.floor((Date.now() - started) / 1000)), 500);
    return () => clearInterval(t);
  }, [busy]);
  function store(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      setStorageError('Could not save changes in this browser. Export any reports you need.');
    }
  }
  function updateHistory(next: Report[]) {
    setReports(next);
    store(savedKey, JSON.stringify(next));
  }
  function go(to: typeof page) {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
    setPage(to);
    setError('');
    if (to !== 'report') setReport(null);
    window.scrollTo(0, 0);
  }
  function restart(r?: Report) {
    const web = r?.groups.find((g) => g.kind === 'web')?.source || '';
    const repo = r?.groups.find((g) => g.kind === 'repo')?.source || '';
    setSnapshot(null);
    setTarget(web);
    setRepo(repo);
    setMode(web && repo ? 'both' : repo ? 'repo' : 'web');
    setAccepted(false);
    go('home');
  }
  function open(r: Report, history = false) {
    setReport(r);
    setFromHistory(history);
    go('report');
  }
  async function run(sample = false) {
    if (busy) return;
    setError('');
    if (!sample) {
      if (mode !== 'repo' && !targetUrl.trim()) return setError('Enter the address of a public website.');
      if (mode !== 'web' && !repoUrl.trim()) return setError('Enter a public GitHub repository address.');
      if (!accepted) return setError('Please confirm that you have permission to check these sources.');
    }
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setClock(0);
    const timer = setTimeout(() => controller.abort(), 51000);
    try {
      const result = await runInBrowser(sample
        ? {sample:true, targetUrl:'', repoUrl:'', tosAccepted:false, snapshot:null}
        : {sample:false, targetUrl: mode === 'repo' ? '' : targetUrl,
           repoUrl: mode === 'web' ? '' : repoUrl, tosAccepted:accepted,
           snapshot: mode === 'repo' ? null : snapshot}, controller.signal);
      if (pending.current !== controller) return;
      if (!sample && save && result.groups.some((g) => !g.error))
        updateHistory([result, ...reports].slice(0, 20));
      setAccepted(false);
      if (!sample) setSnapshot(null);
      open(result);
    } catch (reason) {
      if (pending.current === controller)
        setError(
          controller.signal.aborted
            ? 'Review timed out. Try again.'
            : reason instanceof Error ? reason.message : 'Cannot start the review. Please reload the page.',
        );
    } finally {
      clearTimeout(timer);
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }
  const old =
    report && report.id !== 'sample'
      ? reports
          .slice(Math.max(0, reports.findIndex((r) => r.id === report.id) + 1))
          .find((r) => keyOf(r) === keyOf(report))
      : undefined;
  return (
    <div className={'app' + (light ? ' light' : '')}>
      <header className="noprint">
        <div className="wrap top">
          <button className="brand" onClick={() => restart()}>
            <span className="logo" />
            SiteSignal
          </button>
          <nav>
            <button aria-current={page === 'home' ? 'page' : undefined} onClick={() => go('home')}>
              <ScanLine />
              Scanner
            </button>
            <button aria-current={page === 'history' ? 'page' : undefined} onClick={() => go('history')}>
              <History />
              History
            </button>
            <button onClick={() => setTopic(-1)}>
              <BookOpen />
              How it works
            </button>
          </nav>
          <div className="tools">
            <span>
              <i />
              Browser mode
            </span>
            <button
              className="icon"
              onClick={() => {
                setLight(!light);
                store('sitesignal:theme', !light ? 'light' : 'dark');
              }}
              aria-label={light ? 'Use dark mode' : 'Use light mode'}
            >
              {light ? <Moon /> : <Sun />}
            </button>
          </div>
        </div>
      </header>
      {storageError && (
        <div className="wrap warn noprint" role="status">
          {storageError}
        </div>
      )}
      {page === 'home' && (
        <main className="wrap" tabIndex={-1}>
          <section className="hero">
            <Wave light={light} />
            <div className="heroText">
              <div className="eyebrow">
                <span />
                Free · No sign-up
              </div>
              <h1>
                Project health scan<span>.</span>
              </h1>
              <p>
                Check a website, a public GitHub repository, or both. Get evidence and practical steps for each issue, right in your browser.
              </p>
            </div>
          </section>
          <form
            className="panel"
            onSubmit={(e) => {
              e.preventDefault();
              void run();
            }}
          >
            <div className="modeBar">
              <div className="modes" role="group" aria-label="Choose sources">
                {modes.map((m) => (
                  <button
                    disabled={busy}
                    key={m.id}
                    type="button"
                    aria-pressed={mode === m.id}
                    onClick={() => {
                      if (m.id === 'repo') setSnapshot(null);
                      setMode(m.id);
                      setAccepted(false);
                      setError('');
                    }}
                  >
                    <m.icon />
                    {m.title}
                  </button>
                ))}
              </div>
              <button type="button" disabled={busy} className="plain sample" onClick={() => void run(true)}>
                <FileText />
                Sample report
                <ArrowUpRight />
              </button>
            </div>
            <div className="inputs">
              <div className="inputRow">
                {mode !== 'repo' && (
                  <label>
                    Website URL
                    <span className="field">
                      <Link2 />
                      <input
                        disabled={busy}
                        aria-label="Website URL"
                        type="text"
                        inputMode="url"
                        autoCapitalize="none"
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={1200}
                        value={targetUrl}
                        onChange={(e) => {
                          setAccepted(false);
                          setError('');
                          setTarget(e.target.value);
                        }}
                        placeholder="https://example.com"
                      />
                    </span>
                  </label>
                )}
                {mode !== 'web' && (
                  <label>
                    Public GitHub repository
                    <span className="field">
                      <Github />
                      <input
                        disabled={busy}
                        aria-label="Public GitHub repository"
                        inputMode="url"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        value={repoUrl}
                        maxLength={200}
                        onChange={(e) => {
                          setAccepted(false);
                          setError('');
                          setRepo(e.target.value);
                        }}
                        placeholder="owner/repository"
                      />
                    </span>
                  </label>
                )}
                <button disabled={busy} className="primary scan" type="submit">
                  {busy ? (
                    <>
                      <LoaderCircle className="spin" />
                      Checking…
                    </>
                  ) : (
                    <>
                      Run scan
                      <ArrowRight />
                    </>
                  )}
                </button>
              </div>
              {mode !== 'repo' && (
                <div className="attachment">
                  <input ref={fileInput} type="file" hidden accept=".html,.htm,text/html" aria-label="Select saved HTML"
                    disabled={busy} onChange={e=>{
                      const f=e.currentTarget.files?.[0];
                      e.currentTarget.value='';
                      if (!f) return;
                      setAccepted(false);
                      if (!/\.html?$/i.test(f.name) || !f.size || f.size>768*1024) {
                        setSnapshot(null);
                        setError('Choose a nonempty .html or .htm file up to 768 KiB.');
                        return;
                      }
                      setSnapshot(f);
                      setError('');
                    }}/>
                  {snapshot ? <>
                    <span><bdi>{snapshot.name}</bdi> · Only this file will be checked. The URL labels the report.</span>
                    <button type="button" className="plain accent" disabled={busy} onClick={()=>{setSnapshot(null);setAccepted(false);setError('');}}><X/> Remove file</button>
                  </> : <>
                    <span>Some sites block browser checks. You can use a saved copy instead.</span>
                    <button type="button" className="plain accent" disabled={busy} onClick={()=>fileInput.current?.click()}><Paperclip/> Choose HTML file</button>
                  </>}
                </div>
              )}
              <div className="below">
                <label className="consent">
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={accepted}
                    onChange={(e) => {
                      setError('');
                      setAccepted(e.target.checked);
                    }}
                  />
                  <span>I’m authorized to check {mode === 'both' ? 'both sources' : 'this project'}.</span>
                </label>
                <span className="passive">
                  <ShieldCheck />
                  Read-only scan
                </span>
              </div>
              {error && (
                <div className="notice warn" role="alert">
                  {error}
                </div>
              )}
              {busy && (
                <div className="progress">
                  <span role="status">
                    Checking{' '}
                    {mode === 'both'
                      ? 'both sources in parallel'
                      : mode === 'repo'
                        ? 'GitHub project details'
                        : snapshot ? 'saved HTML' : 'page response and markup'}{' '}
                    · {clock}s
                  </span>
                  <button className="plain" type="button" onClick={() => go('home')}>
                    <X />
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </form>
          <section className="coverage">
            <div className="between flex">
              <h2>What we check</h2>
              <button className="plain" onClick={() => setTopic(-1)}>
                How it works <ArrowUpRight />
              </button>
            </div>
            <div className="cards">
              {topics.map((t, i) => (
                <button key={t.title} onClick={() => setTopic(i)} className={'card ' + t.color}>
                  <span className="illustration">
                    <t.icon />
                  </span>
                  <ArrowUpRight />
                  <strong>{t.title}</strong>
                  <span>{t.desc}</span>
                </button>
              ))}
            </div>
          </section>
        </main>
      )}
      {page === 'report' && report && (
        <ReportView
          report={report}
          update={(next) => {
            setReport(next);
            if (save && next.id !== 'sample' && reports.some((old) => old.id === next.id)) {
              updateHistory(reports.map((old) => (old.id === next.id ? next : old)));
            }
          }}
          previous={old}
          fromHistory={fromHistory}
          restart={restart}
          back={() => go(fromHistory ? 'history' : 'home')}
        />
      )}
      {page === 'history' && (
        <HistoryView
          reports={reports}
          open={(r) => open(r, true)}
          remove={(id) => updateHistory(id ? reports.filter((r) => r.id !== id) : [])}
          home={() => restart()}
        />
      )}
      <footer className="wrap noprint">
        <div>
          <Zap />
          45-second network limit<span>·</span> No API key
        </div>
        <label>
          <input
            type="checkbox"
            role="switch"
            checked={save}
            onChange={(e) => {
              setSave(e.target.checked);
              store('sitesignal:save', e.target.checked ? 'on' : 'off');
            }}
          />
          Save history in this browser
        </label>
      </footer>
      {topic !== null && <Help topic={topic} change={setTopic} close={() => setTopic(null)} />}
    </div>
  );
}
