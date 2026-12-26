export type Status = 'review' | 'passed' | 'skipped';
export interface Check {
  id: string;
  title: string;
  status: Status;
  evidence: string;
  advice: string;
}
export interface Group {
  snapshot?: boolean;
  kind: 'web' | 'repo';
  source: string;
  note: string;
  detail: string;
  error?: string;
  checks: Check[];
}
export interface Note {
  id: string;
  text: string;
  focus: 'meaning' | 'verify' | 'context';
}
export interface Report {
  rules?: number;
  notes?: Note[];
  id: string;
  created: string;
  elapsed: number;
  groups: Group[];
}
export const states = { review: 'To review', passed: 'Passed', skipped: 'Skipped' };
export const names = { web: 'Website', repo: 'GitHub repository' };
export const boundary =
  'A read-only snapshot of the submitted sources. Website checks use browser-visible evidence or a saved HTML file. Page scripts never run. GitHub checks use metadata and file names, with a root npm declaration comparison when available. Each pass covers one specific observation. This review cannot certify security or accessibility.';
export const keyOf = (r: Report) => JSON.stringify([r.rules ?? 1, r.groups.map((g) => [g.kind, g.source, !!g.snapshot])]);
export const displayName = (r: Report) =>
  r.groups.map((g) => g.source.replace(/^https?:\/\/(github.com\/)?/, '').replace(/\/$/, '')).join(' + ');
export const counts = (r: Report) => {
  const totals = { passed: 0, review: 0, skipped: 0 };
  for (const g of r.groups) for (const c of g.checks) totals[c.status]++;
  return totals;
};
export const outcome = (r: Report) =>
  r.groups.every((g) => g.error)
    ? 'Unavailable'
    : r.groups.some((g) => g.error || g.note)
      ? 'Partial report'
      : 'Report ready';
export function comparison(now: Report, old: Report) {
  const before = new Map(old.groups.flatMap((g) => g.checks.map((c) => [c.id, c.status] as const)));
  const changes = { improved: [] as string[], regressed: [] as string[] };
  for (const c of now.groups.flatMap((g) => g.checks)) {
    if (before.get(c.id) === 'review' && c.status === 'passed') changes.improved.push(c.title);
    if (before.get(c.id) === 'passed' && c.status === 'review') changes.regressed.push(c.title);
  }
  return changes;
}

const escapeText = (s: string) => s.replace(/[\r\n]/g, ' ').replace(/[\\`*_[\]<>#&|]/g, '\\$&');
export function markdown(r: Report) {
  const n = counts(r);
  const lines = [
    '# SiteSignal · ' + (r.id === 'sample' ? 'Fictional sample' : outcome(r)),
    '',
    r.created + (r.id === 'sample' ? '' : ' · ' + r.elapsed + ' ms'),
    '',
    n.review + ' to review · ' + n.passed + ' passed · ' + n.skipped + ' skipped',
    '',
    boundary,
    '',
  ];
  for (const g of r.groups) {
    lines.push(
      '## ' + names[g.kind],
      '',
      escapeText(g.source),
      '',
      escapeText(g.error || g.detail),
      '',
      g.note,
      '',
    );
    for (const c of g.checks)
      lines.push(
        '### ' + states[c.status] + ' · ' + c.title,
        '',
        escapeText(c.evidence),
        '',
        escapeText(c.advice),
        '',
      );
  }
  if (r.notes?.length) {
    lines.push('## Selected review guidance', '');
    for (const n of r.notes)
      lines.push(
        '### ' + (r.groups.flatMap((g) => g.checks).find((c) => c.id === n.id)?.title || 'Advice'),
        '',
        escapeText(n.text),
        '',
      );
  }
  return lines.join('\n');
}
export function download(r: Report, type: 'json' | 'md') {
  const data =
    type === 'json'
      ? JSON.stringify(
          {
            ...r,
            notesLabel: r.notes?.length ? 'Selected review guidance' : undefined,
            scope: boundary,
            counts: counts(r),
            status: outcome(r),
          },
          null,
          2,
        )
      : markdown(r);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([data], { type: type === 'json' ? 'application/json' : 'text/markdown' }),
  );
  a.download = 'SiteSignal-' + r.id.slice(0, 8) + '.' + type;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
