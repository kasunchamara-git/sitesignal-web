import { useState } from 'react';
import LocalNotes from './LocalNotes';
import {
  ArrowLeft,
  ArrowUpRight,
  ClipboardList,
  ChevronDown,
  CircleCheck,
  CircleMinus,
  CircleAlert,
  Download,
  Github,
  Globe,
  Printer,
  RotateCw,
  Trash2,
  ScanLine,
  History,
  X,
} from 'lucide-react';
import {
  boundary,
  comparison,
  counts,
  displayName,
  download,
  names,
  outcome,
  states,
  type Report,
  type Status,
} from '@/lib/report';

const icons = { passed: CircleCheck, review: CircleAlert, skipped: CircleMinus };
const order: Status[] = ['review', 'passed', 'skipped'];
const date = (r: Report) =>
  new Date(r.created).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function ReportView({
  report: r,
  update,
  previous,
  restart,
  back,
  fromHistory,
}: {
  report: Report;
  update: (next: Report) => void;
  previous?: Report;
  restart: (report?: Report) => void;
  back: () => void;
  fromHistory: boolean;
}) {
  const [copied, setCopied] = useState('');
  const [filter, setFilter] = useState<'all' | Status>('all');
  const [expanded, setExpanded] = useState<string[]>([]);
  const sample = r.id === 'sample';
  const n = counts(r);
  const num = n.passed + n.review + n.skipped;
  const changes = previous && comparison(r, previous);
  const comparable =
    previous &&
    r.groups.some((g) =>
      g.checks.some(
        (c) =>
          c.status !== 'skipped' &&
          previous.groups.some((p) => p.checks.some((a) => a.id === c.id && a.status !== 'skipped')),
      ),
    );
  const allIds = r.groups.flatMap((g) => g.checks.map((c) => c.id));
  async function copyPlan() {
    const items = r.groups.flatMap((g) =>
      g.checks
        .filter((c) => c.status === 'review')
        .map((c) => '- [ ] ' + c.title + ' (' + names[g.kind] + ') — ' + c.advice),
    );
    try {
      await navigator.clipboard.writeText(
        'SiteSignal · ' + (sample ? 'Sample · ' : '') + displayName(r) + '\n' + items.join('\n'),
      );
      setCopied('Review checklist copied.');
    } catch {
      setCopied('Clipboard blocked. Download the Markdown report instead.');
    }
  }
  const toggle = (id: string) =>
    setExpanded(expanded.includes(id) ? expanded.filter((i) => i !== id) : [...expanded, id]);
  return (
    <main className="wrap inside" tabIndex={-1}>
      <button className="plain back noprint" onClick={back}>
        <ArrowLeft /> {fromHistory ? 'Scan history' : 'Back to scanner'}
      </button>
      <div className="printOnly">SiteSignal · {r.created}</div>
      <div className="eyebrow">{sample ? 'Sample report · fictional data' : outcome(r)}</div>
      <h1 className="reportTitle">{displayName(r)}</h1>
      <div className="fine">
        {sample
          ? 'Explore a sample website and GitHub review. No network checks were made.'
          : date(r) + ' · ' + (r.elapsed / 1000).toFixed(2) + ' s · Browser review'}
      </div>
      <div className="actions noprint">
        <button className="primary" onClick={() => restart(sample ? undefined : r)}>
          {sample ? <ScanLine /> : <RotateCw />}
          {sample ? 'Check my project' : 'Set up rescan'}
        </button>
        <button className="secondary" onClick={() => window.print()}>
          <Printer />
          Print / PDF
        </button>
        <button className="secondary" onClick={() => download(r, 'md')}>
          <Download />
          Markdown
        </button>
        <button className="secondary" onClick={() => download(r, 'json')}>
          <Download />
          JSON
        </button>
        {n.review > 0 && (
          <button className="secondary" onClick={copyPlan}>
            <ClipboardList />
            Copy fixes
          </button>
        )}
      </div>
      {copied && (
        <div role="status" className="notice noprint">
          {copied}
        </div>
      )}
      {num > 0 && (
        <div className="totals">
          {order.map((k) => {
            const Icon = icons[k];
            return (
              <div key={k} className={k}>
                <Icon />
                <b>{n[k]}</b>
                <span>{states[k]}</span>
              </div>
            );
          })}
        </div>
      )}
      {previous && changes && comparable && (
        <div className="notice">
          <strong>Since {date(previous)}</strong>
          {changes.improved.length > 0 && <p>Now passing — {changes.improved.join(', ')}</p>}
          {changes.regressed.length > 0 && <p>New for review — {changes.regressed.join(', ')}</p>}
          {!changes.improved.length && !changes.regressed.length && (
            <p>No changes between passed and review for comparable checks.</p>
          )}
        </div>
      )}
      <p className="scope">
        {r.rules === 3
          ? boundary
          : 'Archived report from an earlier rule set. Run a new review to use current checks.'}
      </p>
      {n.review > 0 && r.rules === 3 && <LocalNotes key={r.id} report={r} update={update} />}
      {num > 0 && (
        <div className="filters noprint">
          <div>
            {(['all', ...order] as const).map((k) => (
              <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>
                {k === 'all' ? 'All checks' : states[k]}
              </button>
            ))}
          </div>
          <button className="plain" onClick={() => setExpanded(expanded.length === num ? [] : allIds)}>
            {expanded.length === num ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
      )}
      {r.groups.map((g) => (
        <section className="group" key={g.kind}>
          <div className="groupHead">
            <h2>
              {g.kind === 'web' ? <Globe /> : <Github />}
              {names[g.kind]}
            </h2>
            <p>{g.source}</p>
            {g.detail && <p>{g.detail}</p>}
            {g.error && <p className="warn">Unavailable — {g.error}</p>}
            {g.note && <p className="warn">{g.note}</p>}
            {g.error && g.kind === 'web' && (
              <div className="retryFile noprint">
                <p>Open the page in a desktop browser and press Ctrl+S (Mac ⌘S). Choose HTML only. Select the saved file on the next screen. The file stays on your device.</p>
                <button className="secondary" onClick={()=>restart(r)}>Try a saved copy</button>
              </div>
            )}
          </div>
          {!g.error && filter !== 'all' && !g.checks.some((c) => filter === c.status) && (
            <p className="emptyFilter">No matching checks in this section.</p>
          )}
          {[...g.checks]
            .sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status))
            .map((c) => {
              const Icon = icons[c.status];
              const open = expanded.includes(c.id);
              return (
                <div
                  key={c.id}
                  className={'check ' + (filter !== 'all' && filter !== c.status ? 'filtered' : '')}
                >
                  <button aria-expanded={open} onClick={() => toggle(c.id)}>
                    <span>{c.title}</span>
                    <span className={c.status}>
                      <Icon />
                      {states[c.status]}
                    </span>
                    <ChevronDown className={open ? 'turn' : ''} />
                  </button>
                  <div className={open ? 'explanation' : 'explanation folded'}>
                    <div>
                      <b>Evidence</b>
                      <p>{c.evidence}</p>
                    </div>
                    <div>
                      <b>Guidance</b>
                      <p>{c.advice}</p>
                    </div>
                  </div>
                </div>
              );
            })}
        </section>
      ))}
    </main>
  );
}

export function HistoryView({
  reports,
  open,
  remove,
  home,
}: {
  reports: Report[];
  open: (r: Report) => void;
  remove: (id?: string) => void;
  home: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  return (
    <main className="wrap inside" tabIndex={-1}>
      <div className="eyebrow">Stored on this device</div>
      <h1>
        Scan history<span>.</span>
      </h1>
      <p className="intro">
        Your last 20 reports in this browser. Recheck the same sources to see what changed.
      </p>
      {reports.length === 0 ? (
        <div className="nothing">
          <History />
          <h2>No saved reports yet</h2>
          <p>Completed reviews will appear here. Sample data stays out of your history.</p>
          <button className="primary" onClick={home}>
            New scan <ArrowUpRight />
          </button>
        </div>
      ) : (
        <>
          <div className="historyBar">
            <strong>{reports.length} saved</strong>
            {confirm ? (
              <div className="flex">
                <button className="plain" onClick={() => setConfirm(false)}>
                  <X />
                  Cancel
                </button>
                <button
                  className="plain warn"
                  onClick={() => {
                    remove();
                    setConfirm(false);
                  }}
                >
                  Delete all reports
                </button>
              </div>
            ) : (
              <button className="plain" onClick={() => setConfirm(true)}>
                <Trash2 />
                Clear history
              </button>
            )}
          </div>
          <section className="group">
            {reports.map((r) => (
              <div className="historyRow" key={r.id}>
                <button onClick={() => open(r)}>
                  {r.groups.length === 2 ? <ScanLine /> : r.groups[0].kind === 'web' ? <Globe /> : <Github />}
                  <span>
                    <strong>{displayName(r)}</strong>
                    <small>
                      {date(r)} · {outcome(r)}
                    </small>
                  </span>
                  <span className="review">{counts(r).review} to review</span>
                  <ArrowUpRight />
                </button>
                <button aria-label={'Delete report for ' + displayName(r)} onClick={() => remove(r.id)}>
                  <Trash2 />
                </button>
              </div>
            ))}
          </section>
        </>
      )}
    </main>
  );
}
