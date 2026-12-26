import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import * as engine from '../engine/checks.mjs';
import { compareNpm, verifyNpm } from '../engine/npm.mjs';
import { scan, sample } from '../engine/scan.mjs';
import { runExamples } from './examples.mjs';
import { keyOf, markdown } from '../src/lib/report.ts';

for (const row of runExamples(engine)) {
  test(row.name, () => assert.equal(row.actual, row.expected));
}
const page = (body) =>
  engine.inspectPage(
    {
      status: 200,
      hops: 0,
      url: new URL('https://demo.example'),
      headers: { 'content-type': 'text/html' },
      body,
    },
    'demo',
  );
const status = (g, id) => g.checks.find((x) => x.id === id)?.status;
test('duplicate and unknown ID references fail independently of a valid reference', () => {
  const g = page('<p id="a"></p><p id="a"></p><p id="b"></p><div aria-labelledby="a b c"></div>');
  assert.equal(status(g, 'ids'), 'review');
  assert.match(g.checks.find((c) => c.id === 'references').evidence, /2 of 3/);
  assert.equal(status(page('<div id="ok" aria-labelledby="ok"></div>'), 'references'), 'passed');
});
test('zoom limits, no references and incomplete labels', () => {
  assert.equal(status(page('<meta name="viewport" content="user-scalable=no">'), 'zoom'), 'review');
  assert.equal(status(page('<meta name="viewport" content="maximum-scale=1">'), 'zoom'), 'review');
  assert.equal(status(page('<meta name="viewport" content="maximum-scale=2">'), 'zoom'), 'passed');
  assert.equal(status(page('<html>'), 'references'), 'skipped');
});
const pkg = { dependencies: { abc: '1.2.3' }, devDependencies: { testing: '~1.0.0' } };
const lock = { lockfileVersion: 3, packages: { '': pkg } };
function file(path, content, sha) {
  const data = Buffer.from(JSON.stringify(content));
  return {
    entry: { path, size: data.length, sha: sha.repeat(40), mode: '100644', type: 'blob' },
    data: { encoding: 'base64', sha: sha.repeat(40), size: data.length, content: data.toString('base64') },
  };
}
const a = file('package.json', pkg, 'a'),
  b = file('package-lock.json', lock, 'b');
const tree = { tree: [a.entry, b.entry], truncated: false, sha: 'c'.repeat(40) };
test('matches root declarations without disclosing versions or names', () => {
  const r = compareNpm(pkg, lock);
  assert.equal(r.status, 'passed');
  assert.doesNotMatch(JSON.stringify(r), /1.2.3|abc/);
  for (const other of [
    {},
    { ...pkg, dependencies: { abc: 'changed' } },
    { ...pkg, dependencies: { xyz: 'extra' } },
  ]) {
    assert.equal(compareNpm(other, lock).status, 'review');
  }
  assert.equal(compareNpm(pkg, { lockfileVersion: 1 }).status, 'skipped');
});
test('file boundary, symlinks, missing content and unsupported input cannot pass', async () => {
  const fail = async () => assert.fail('Unexpected read');
  assert.equal(await verifyNpm({ tree: [a.entry, { ...b.entry, mode: '120000' }] }, fail), null);
  assert.equal((await verifyNpm({ tree: [a.entry, { ...b.entry, size: 1500000 }] }, fail)).status, 'skipped');
  assert.equal((await verifyNpm({ ...tree, truncated: true }, fail)).status, 'skipped');
  assert.equal((await verifyNpm(tree, async () => a.data)).status, 'skipped');
});
const repo = { repoUrl: 'test/project', tosAccepted: true };
function fixture(readBlob) {
  return async (url) => {
    let data;
    if (url.pathname.includes('/git/trees/')) data = tree;
    else if (url.pathname.includes('/git/blobs/')) data = await readBlob(url.pathname.split('/').pop());
    else data = { private: false, full_name: 'test/project', default_branch: 'main' };
    return { status: 200, body: JSON.stringify(data) };
  };
}
test('reads the two public blobs by identity from the exact tree', async () => {
  const result = await scan(repo, { read: fixture(async (sha) => (sha === a.entry.sha ? a.data : b.data)) });
  assert.equal(status(result.groups[0], 'npm'), 'passed');
});
test('the tree survives a secondary lookup timeout', async () => {
  const result = await scan(repo, { timeout: 25, read: fixture(async () => wait(130, null)) });
  assert.equal(status(result.groups[0], 'npm'), 'skipped');
  assert.equal(status(result.groups[0], 'locks'), 'passed');
  assert.match(result.groups[0].note, /time/);
});
test('rule changes do not create fake improvements and notes have a heading', () => {
  const r = sample();
  assert.notEqual(keyOf(r), keyOf({ ...r, rules: undefined }));
  assert.match(markdown({ ...r, notes: [{ id: 'images', text: 'Check carefully.' }] }), /Selected review guidance/);
});
