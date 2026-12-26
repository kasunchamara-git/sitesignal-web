import { normalize, SourceError } from './input.mjs';
import { reviewPage, readPublic } from './network.mjs';
import { inspectPage, inspectRepo } from './checks.mjs';

import { verifyNpm, compareNpm } from './npm.mjs';

export const DEADLINE = 45_000;

async function github(path, signal, read) {
  const data = await read(new URL('https://api.github.com/repos/' + path), signal, true);
  if (data.status === 404)
    throw new SourceError(
      'GitHub could not find a public repository at this address. Check its name and visibility.',
    );
  if ([403, 429].includes(data.status))
    throw new SourceError(
      'GitHub limited or denied this request. Wait for the public quota to reset and try again.',
    );
  if (data.status === 409)
    throw new SourceError('This repository may be empty. Add a first commit before checking it.');
  if (data.status !== 200)
    throw new SourceError(
      'GitHub returned HTTP ' + data.status + '. Check for a renamed repository or try again later.',
    );
  if (data.incomplete)
    throw new SourceError('The GitHub response was too large or encoded. No file results were inferred.');
  try {
    return JSON.parse(data.body);
  } catch {
    throw new SourceError('GitHub did not return a readable project response.');
  }
}

async function loadRepo(source, target, signal, read, partial) {
  const slug = new URL(source).pathname.slice(1);
  const meta = await github(slug, signal, read);
  if (
    typeof meta?.default_branch !== 'string' ||
    !meta.default_branch ||
    meta.private !== false ||
    meta.full_name?.toLowerCase() !== slug
  )
    throw new SourceError('Could not confirm the public project identity or default branch.');
  const tree = await github(
    slug + '/git/trees/' + encodeURIComponent(meta.default_branch) + '?recursive=1',
    signal,
    read,
  );
  if (
    !Array.isArray(tree?.tree) ||
    typeof tree.truncated !== 'boolean' ||
    !/^[a-f0-9]{40,64}$/i.test(tree.sha) ||
    !tree.tree.every(
      (x) => x && typeof x.path === 'string' && typeof x.type === 'string' && typeof x.mode === 'string',
    )
  ) {
    throw new SourceError('GitHub returned an incomplete file index. Try again later.');
  }
  const group = inspectRepo(meta, tree, source, target);
  partial.group = group;
  const verification = await verifyNpm(tree, (sha) => github(slug + '/git/blobs/' + sha, signal, read));
  if (!signal.aborted && verification) {
    group.checks.push(verification);
    if (verification.status === 'skipped' && verification.evidence.startsWith('The two npm'))
      group.note = 'File index available. npm contents could not be verified.';
  }
  return group;
}

function message(err, signal) {
  if (signal.aborted)
    return 'The time limit was reached or the check was cancelled. Try again when the source responds faster.';
  if (err instanceof SourceError) return err.message;
  if (['ENOTFOUND', 'EAI_AGAIN'].includes(err.code))
    return 'The domain could not be resolved. Check your spelling, connection and DNS.';
  if (/CERT|SSL|TLS|VERIFY|SELF_SIGNED/.test(err.code || ''))
    return 'The HTTPS connection could not be verified. Review the certificate and your system clock.';
  return 'The source could not be read. Check your internet access and the public address, then retry.';
}

// A complete file listing can survive a later timeout while fetching metadata.
async function bounded(kind, source, signal, task, partial = {}) {
  let stop;
  const aborted = new Promise((_, reject) => {
    stop = () => reject(signal.reason);
    signal.addEventListener('abort', stop, { once: true });
  });
  try {
    signal.throwIfAborted();
    return await Promise.race([task(), aborted]);
  } catch (e) {
    if (partial.group && signal.aborted)
      return {
        ...partial.group,
        note: 'The file index completed. The npm comparison ran out of time.',
        checks: [
          ...partial.group.checks,
          {
            id: 'npm',
            title: 'npm declaration consistency',
            status: 'skipped',
            evidence: 'Network time limit reached.',
            advice: 'Try again when GitHub responds more quickly.',
          },
        ],
      };
    return { kind, source, checks: [], detail: '', note: '', error: message(e, signal) };
  } finally {
    signal.removeEventListener('abort', stop);
  }
}

export async function scan(input, { read = readPublic, timeout = DEADLINE, cancel } = {}) {
  const { targetUrl, repoUrl } = normalize(input);
  const start = performance.now();
  const limit = AbortSignal.timeout(timeout);
  const signal = cancel ? AbortSignal.any([limit, cancel]) : limit;
  const jobs = [];
  if (targetUrl)
    jobs.push(
      bounded('web', targetUrl, signal, async () =>
        reviewPage(targetUrl, input.snapshot, signal, read),
      ),
    );
  if (repoUrl) {
    const partial = {};
    jobs.push(
      bounded('repo', repoUrl, signal, () => loadRepo(repoUrl, targetUrl, signal, read, partial), partial),
    );
  }
  const groups = await Promise.all(jobs);
  return {
    id: crypto.randomUUID(),
    rules: 3,
    created: new Date().toISOString(),
    elapsed: Math.round(performance.now() - start),
    groups,
  };
}

export function sample() {
  const target = 'https://mosaic.example/';
  const site = inspectPage(
    {
      url: new URL(target),
      status: 200,
      hops: 0,
      headers: {
        'content-type': 'text/html',
        'x-content-type-options': 'nosniff',
        'strict-transport-security': 'max-age=31536000',
        'referrer-policy': 'strict-origin-when-cross-origin',
      },
      body: '<html lang="en"><title>Mosaic</title><meta name="viewport" content="width=device-width"><h1 id="welcome">Home</h1><main aria-labelledby="welcome"></main><img alt="Abstract mosaic"><img></html>',
    },
    target,
  );
  const project = inspectRepo(
    { default_branch: 'main', homepage: target },
    {
      truncated: false,
      sha: 'demo',
      tree: [
        'README.md',
        'package.json',
        'package-lock.json',
        '.github/workflows/build.yml',
        'app.test.js',
        'src/main.js',
        'index.html',
      ].map((path) => ({ path, mode: '100644', type: 'blob' })),
    },
    'https://github.com/example/mosaic',
    target,
  );
  project.checks.push(
    compareNpm(
      { dependencies: { example: '1.0.0' } },
      { lockfileVersion: 3, packages: { '': { dependencies: { example: '1.0.0' } } } },
    ),
  );
  return { rules: 3, id: 'sample', created: new Date().toISOString(), elapsed: 0, groups: [site, project] };
}
