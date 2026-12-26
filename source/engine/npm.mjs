// Compare only root declaration strings. No installations, scripts, downloads
// from dependency hosts, advisory search, or execution of submitted code.
const sections = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
function item(status, evidence) {
  return {
    id: 'npm',
    title: 'npm declaration consistency',
    status,
    evidence,
    advice:
      'Review package.json and the root of the npm lockfile together. Compare the declared ranges, then use the project’s normal release checks. This does not validate installed packages.',
  };
}
function declared(doc) {
  const pairs = new Map();
  for (const section of sections) {
    if (!Object.hasOwn(doc, section)) continue;
    const values = doc[section];
    if (!object(values)) return null;
    for (const [name, version] of Object.entries(values)) {
      if (typeof version !== 'string') return null;
      pairs.set(section + ':' + name, version);
    }
  }
  return pairs;
}
export function compareNpm(pkg, lock) {
  if (
    !object(pkg) ||
    !object(lock) ||
    ![2, 3].includes(lock.lockfileVersion) ||
    !object(lock.packages?.[''])
  ) {
    return item('skipped', 'Requires an npm v2 or v3 lockfile with root metadata.');
  }
  const left = declared(pkg),
    right = declared(lock.packages['']);
  if (!left || !right) return item('skipped', 'Unsupported dependency declaration format.');
  const keys = new Set([...left.keys(), ...right.keys()]);
  if (!keys.size) return item('skipped', 'Neither root contains dependency declarations to compare.');
  let different = 0;
  for (const key of keys) if (left.get(key) !== right.get(key)) different++;
  return item(
    different ? 'review' : 'passed',
    different +
      ' of ' +
      keys.size +
      ' root dependency declarations differ by section, name or declared version range. Transitive dependencies were not compared.',
  );
}
export async function verifyNpm(tree, readBlob) {
  const regular = tree.tree.filter((x) => x.type === 'blob' && ['100644', '100755'].includes(x.mode));
  const find = (name) => regular.find((x) => x.path === name);
  const manifest = find('package.json');
  const lock = find('npm-shrinkwrap.json') || find('package-lock.json');
  if (!manifest || !lock) return null;
  if (tree.truncated)
    return item('skipped', 'The tree was incomplete, so the active npm lockfile could not be confirmed.');
  const blobs = [manifest, lock];
  if (
    blobs.some(
      (x) =>
        !Number.isSafeInteger(x.size) ||
        x.size < 1 ||
        x.size > 1024 * 1024 ||
        !/^[a-f0-9]{40,64}$/i.test(x.sha),
    )
  ) {
    return item('skipped', 'One or both npm files are empty, over 1 MiB or lack complete metadata.');
  }
  try {
    const data = await Promise.all(
      blobs.map(async (entry) => {
        const blob = await readBlob(entry.sha);
        if (
          blob?.sha !== entry.sha ||
          blob.encoding !== 'base64' ||
          typeof blob.content !== 'string' ||
          blob.size !== entry.size
        )
          throw Error('Unexpected blob');
        const bytes = Uint8Array.from(atob(blob.content), (ch) => ch.charCodeAt(0));
        if (bytes.length !== entry.size) throw Error('Short blob');
        return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      }),
    );
    return compareNpm(...data);
  } catch {
    return item(
      'skipped',
      'The two npm files could not be confirmed as complete JSON from the selected tree. Check GitHub limits or the file format.',
    );
  }
}
