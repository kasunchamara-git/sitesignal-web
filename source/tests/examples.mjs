// Selected edge cases and controls only. These are not a representative accuracy benchmark.
export const examples = [
  ['One page title', 'title', '<title>Home</title>', 'passed'],
  ['Two competing titles', 'title', '<title>A</title><title>B</title>', 'review'],
  ['SVG-only title', 'title', '<svg><title>A</title></svg>', 'review'],
  ['Locale tag', 'language', '<html lang="si-LK">', 'passed'],
  ['Underscore in language tag', 'language', '<html lang="en_US">', 'review'],
  ['Text heading', 'heading', '<h1>Hello</h1>', 'passed'],
  ['Empty heading', 'heading', '<h1> </h1>', 'review'],
  ['Hidden heading', 'heading', '<div hidden><h1>Hello</h1></div>', 'review'],
  ['Text inside a textarea', 'heading', '<textarea><h1>Example</h1></textarea>', 'review'],
  ['Empty alt is allowed', 'images', '<img alt="">', 'passed'],
  ['Explicitly hidden image', 'images', '<img alt="Home"><img aria-hidden="true">', 'passed'],
  ['Image missing alt', 'images', '<img>', 'review'],
  [
    'Multiple viewports',
    'viewport',
    '<meta name="viewport" content="width=device-width"><meta name="viewport" content="width=960">',
    'review',
  ],
  ['Unknown fallback token', 'referrer', '<html>', 'passed', { 'referrer-policy': 'same-origin, unknown' }],
  ['Empty README', 'readme', null, 'review', {}, 'README.md'],
  ['Empty workflow', 'automation', null, 'review', {}, '.github/workflows/demo.yml'],
];
export function runExamples(engine) {
  const url = new URL('https://fixture.example/');
  return examples.map(([name, id, body, expected, headers = {}, file]) => {
    const result = file
      ? engine.inspectRepo(
          { default_branch: 'main' },
          { tree: [{ path: file, mode: '100644', type: 'blob', size: 0 }], sha: 'demo', truncated: false },
          'owner/fixture',
        )
      : engine.inspectPage(
          { status: 200, headers: { 'content-type': 'text/html', ...headers }, body, url, hops: 0 },
          url.href,
        );
    return { name, expected, actual: result.checks.find((x) => x.id === id)?.status };
  });
}
