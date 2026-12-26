import { markup } from './markup.mjs';

function check(id, title, result, evidence, advice) {
  const status = result == null ? 'skipped' : result ? 'passed' : 'review';
  return { id, title, status, evidence, advice };
}

export function inspectMarkup(page, isHTML) {
  const reason = !isHTML
    ? 'The response was not text/html.'
    : page.incomplete
      ? 'HTML exceeded 768 KiB, was interrupted or used an unsupported encoding.'
      : !page.body
        ? 'The response had no HTML body.'
        : '';
  if (reason)
    return [check('markup', 'Page markup', null, reason, 'Check an HTML page with a complete response.')];
  const a = markup(page.body);
  return [
    check(
      'title',
      'Page title',
      a.title,
      a.title
        ? 'One nonempty title was found in the document head.'
        : a.titles > 1
          ? 'Multiple head titles were found.'
          : 'No nonempty title in the document head.',
      'Give each page a descriptive title that identifies its purpose in browser tabs.',
    ),
    check(
      'language',
      'Document language',
      a.validLang,
      a.validLang
        ? 'The language tag has a recognized structure. Actual text language was not inferred.'
        : a.lang
          ? 'The lang value was not recognized as a locale. Check the intended tag.'
          : 'No nonempty lang attribute on html.',
      'Set the document language so screen readers can select a suitable pronunciation.',
    ),
    check(
      'viewport',
      'Mobile viewport',
      a.viewport,
      a.viewport
        ? 'One viewport declares device width.'
        : a.viewports > 1
          ? 'Multiple viewport declarations need review.'
          : 'No device-width viewport declaration detected.',
      'Use a viewport meta tag with width=device-width and allow zooming.',
    ),
    check(
      'heading',
      'Main heading',
      a.named > 0,
      a.named +
        ' of ' +
        a.h1Count +
        ' exposed h1 elements have text or a labeling hint. CSS visibility was not evaluated.',
      'Give the page a visible, meaningful primary heading and check the heading order.',
    ),
    check(
      'ids',
      'Unique element IDs',
      a.idCount ? a.duplicates === 0 : null,
      a.idCount
        ? a.duplicates + ' repeated ID values among ' + a.idCount + ' distinct IDs.'
        : 'No nonempty IDs in the document.',
      'Use a unique ID for each element so labels refer to one intended control.',
    ),
    check(
      'references',
      'Accessible label references',
      a.referenceCount ? a.broken === 0 : null,
      a.referenceCount
        ? a.broken +
            ' of ' +
            a.referenceCount +
            ' label or description references did not resolve to a unique ID.'
        : 'No aria-labelledby or aria-describedby references to check.',
      'Confirm that every referenced ID exists exactly once in the rendered document.',
    ),
    check(
      'zoom',
      'Viewport zoom settings',
      a.viewports ? !a.restricted : null,
      a.viewports
        ? a.restricted
          ? 'A viewport setting requests restricted zoom.'
          : 'No recognized zoom restriction in viewport metadata.'
        : 'No viewport declaration to review.',
      'Allow users to zoom. Check text at twice its usual size in a browser.',
    ),
    check(
      'images',
      'Image text alternatives',
      a.images ? a.missing === 0 : null,
      a.images
        ? a.missing +
            ' of ' +
            a.images +
            ' img elements outside explicitly hidden regions lack an alt attribute.'
        : 'No img elements in the initial page.',
      'Describe informative images and use empty alt text for decorative ones. Check the wording manually.',
    ),
  ];
}

export function inspectPage(page, target) {
  const { status, headers: h, url, hops } = page;
  const secure = url.protocol === 'https:';
  const isHTML = /^text\/html(?:;|\s|$)/i.test(h['content-type'] || '');
  const checks = [
    check(
      'delivery',
      'Page response',
      status >= 200 && status < 300,
      'HTTP ' + status + ' after ' + hops + ' redirect(s).',
      'Confirm that visitors can open the public page without signing in.',
    ),
    check(
      'https',
      'HTTPS delivery',
      secure,
      secure ? 'The final response used a verified HTTPS connection.' : 'The final response used HTTP.',
      'Serve the page over HTTPS with a trusted certificate and redirect HTTP traffic to it.',
    ),
  ];
  let note = '';
  if (status === 200) {
    const nosniff = h['x-content-type-options']?.trim().toLowerCase() === 'nosniff';
    const age = (h['strict-transport-security'] || '')
      .split(';')
      .map((s) => s.trim())
      .filter((s) => /^max-age\s*=/i.test(s));
    const matchAge = age.length === 1 && /^max-age\s*=\s*(?:"([0-9]+)"|([0-9]+))$/i.exec(age[0]);
    const seconds = matchAge?.[1] ?? matchAge?.[2];
    const csp = h['content-security-policy'] || '';
    const enforced = csp
      .split(/[;,]/)
      .some((d) =>
        /^\s*(?:default-src|script-src(?:-elem)?|object-src|style-src|img-src|connect-src|frame-ancestors|base-uri|form-action)(?:\s|$)/i.test(
          d,
        ),
      );
    const known = [
      'no-referrer',
      'no-referrer-when-downgrade',
      'same-origin',
      'origin',
      'origin-when-cross-origin',
      'strict-origin',
      'strict-origin-when-cross-origin',
      'unsafe-url',
    ];
    const ref = (h['referrer-policy'] || '')
      .toLowerCase()
      .split(',')
      .map((x) => x.trim())
      .filter((token) => known.includes(token))
      .at(-1);
    const accepted = ['no-referrer', 'same-origin', 'strict-origin', 'strict-origin-when-cross-origin'];
    checks.push(
      check(
        'types',
        'Content type protection',
        nosniff,
        nosniff ? 'X-Content-Type-Options is nosniff.' : 'Expected nosniff in X-Content-Type-Options.',
        'Use correct media types and set X-Content-Type-Options to nosniff.',
      ),
      check(
        'hsts',
        'HTTPS retention policy',
        secure ? Number(seconds) > 0 : null,
        !secure
          ? 'HSTS applies to HTTPS responses only.'
          : seconds
            ? 'HSTS max-age is ' + seconds.slice(0, 20) + ' seconds.'
            : 'No single numeric HSTS max-age found.',
        'After confirming reliable HTTPS support, configure Strict-Transport-Security with a positive lifetime.',
      ),
      check(
        'csp',
        'Content policy header',
        isHTML ? enforced : null,
        !isHTML
          ? 'No HTML document.'
          : enforced
            ? 'A recognized directive appears in the enforcing CSP header. Policy strength was not evaluated.'
            : h['content-security-policy-report-only']
              ? 'A report-only policy was seen without a recognized enforcing directive.'
              : 'No recognized enforcing CSP header directive.',
        'Test a Content-Security-Policy suited to your application. Review directive values before enforcement.',
      ),
      check(
        'referrer',
        'Explicit referrer policy',
        isHTML ? accepted.includes(ref) : null,
        !isHTML
          ? 'No HTML document.'
          : accepted.includes(ref)
            ? 'The last recognized referrer policy is ' + ref + '.'
            : ref
              ? 'The last recognized policy is outside the preferred set.'
              : 'No recognized explicit policy. Browser defaults may still provide protection.',
        'Choose an explicit privacy setting such as strict-origin-when-cross-origin or no-referrer.',
      ),
      ...inspectMarkup(page, isHTML),
    );
    if (isHTML && (page.incomplete || !page.body))
      note = 'Page markup could not be reviewed. Header checks are available.';
  } else note = 'Only delivery was reviewed. This response may be an error, sign-in page or traffic filter.';
  return { kind: 'web', source: target, detail: 'Final URL ' + url.href, note, checks };
}

const rootLocks = [
  [
    'package.json',
    ['package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lock', 'bun.lockb'],
  ],
  ['Cargo.toml', ['Cargo.lock']],
  ['composer.json', ['composer.lock']],
  ['Gemfile', ['Gemfile.lock']],
  ['Pipfile', ['Pipfile.lock']],
  ['pyproject.toml', ['uv.lock', 'poetry.lock', 'pdm.lock', 'pylock.toml']],
];

export function inspectRepo(meta, tree, repo, target) {
  const files = new Set(
    tree.tree.filter((x) => x.type === 'blob' && ['100644', '100755'].includes(x.mode)).map((x) => x.path),
  );
  const empty = new Set(tree.tree.filter((x) => x.type === 'blob' && x.size === 0).map((x) => x.path));
  const paths = Array.from(files).filter((p) => !empty.has(p));
  const partial = tree.truncated;
  const checks = [];
  function file(id, name, pattern, description, advice) {
    const path = paths.find((p) => pattern.test(p));
    const blank = Array.from(empty).some((p) => files.has(p) && pattern.test(p));
    checks.push(
      check(
        id,
        name,
        path ? true : partial ? null : false,
        path
          ? 'Found ' + path.slice(0, 150).replace(/[\p{Cc}\p{Cf}]/gu, '') + '.'
          : partial
            ? 'The file list was truncated.'
            : blank
              ? 'Only an empty matching file was found.'
              : 'No match for ' + description + '.',
        advice,
      ),
    );
  }
  file(
    'readme',
    'Project overview',
    /^(?:\.github\/|docs\/)?readme(?:\.[^/]+)?$/i,
    'a README in the root, docs or .github',
    'Explain the project, prerequisites, setup and first successful run in a README.',
  );
  file(
    'policy',
    'Security reporting guide',
    /^(?:\.github\/|docs\/)?security\.md$/i,
    'SECURITY.md in the root, docs or .github',
    'Describe how to report concerns privately. An organization-wide policy may already apply.',
  );
  file(
    'automation',
    'Automation configuration',
    /^(?:\.github\/workflows\/[^/]+\.ya?ml|\.circleci\/config\.yml|azure-pipelines\.ya?ml|Jenkinsfile|\.travis\.yml|\.gitlab-ci\.yml)$/,
    'a supported workflow file',
    'Confirm that builds and tests run on proposed changes. External CI can also provide this.',
  );
  file(
    'updates',
    'Dependency update configuration',
    /^(?:\.github\/dependabot\.ya?ml|(?:\.github\/|\.gitlab\/)?\.?renovate(?:rc)?(?:\.json5?)?)$/,
    'a supported Dependabot or Renovate file',
    'Decide how to schedule dependency reviews and assign an owner for updates.',
  );
  file(
    'tests',
    'Test file conventions',
    /(?:^|\/)(?:[^/]+\.(?:spec|test)\.[cm]?[jt]sx?|test_[^/]+\.py|[^/]+_test\.(?:go|py|rb)|[^/]+Test\.(?:java|kt|php)|(?:tests?|__tests__|spec)\/[^/]+\.(?:[cm]?[jt]sx?|py|rb|rs|php))$/i,
    'common test filenames',
    'Verify that automated tests cover important behavior. Custom filenames and external suites may be missed.',
  );
  const applicable = rootLocks.filter(([name]) => files.has(name) && !empty.has(name));
  const missing = applicable.filter(([, locks]) => !locks.some((x) => files.has(x) && !empty.has(x)));
  checks.push(
    check(
      'locks',
      'Root lockfiles',
      !applicable.length || (partial && missing.length) ? null : !missing.length,
      !applicable.length
        ? 'No supported root manifest observed.'
        : missing.length
          ? partial
            ? 'Cannot infer absence from a partial listing.'
            : 'No nonempty matching root lockfile for ' + missing.map(([name]) => name).join(', ') + '.'
          : 'Recognized ' +
            applicable.map(([, locks]) => locks.find((x) => files.has(x) && !empty.has(x))).join(', ') +
            '.',
      'For applications, commit a matching lockfile for reproducible dependencies. Libraries and workspaces may use different conventions.',
    ),
  );
  if (target) {
    const bare = (h) => h.toLowerCase().replace(/^www\./, '');
    let home;
    try {
      const u = new URL(meta.homepage);
      if (['http:', 'https:'].includes(u.protocol)) home = u.hostname;
    } catch {
      /* Homepage is optional. */
    }
    const same = home && bare(home) === bare(new URL(target).hostname);
    checks.push(
      check(
        'link',
        'Project homepage match',
        home ? same : null,
        !home
          ? 'No usable homepage on the GitHub project.'
          : same
            ? 'The declared homepage and supplied website share a hostname, ignoring www.'
            : 'The declared GitHub homepage uses a different hostname.',
        'Confirm you selected the right project. A homepage can point to documentation and cannot prove which code is deployed.',
      ),
    );
  }
  return {
    kind: 'repo',
    source: repo,
    detail:
      'Default branch ' +
      meta.default_branch.slice(0, 100) +
      ' · Tree ' +
      tree.sha.slice(0, 10) +
      ' · ' +
      files.size +
      ' regular files seen',
    note: partial ? 'GitHub returned a partial tree. Unconfirmed file checks are skipped.' : '',
    checks,
  };
}
