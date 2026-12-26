import { parse } from 'parse5';

// Parse the initial response as HTML, without running scripts, fetching resources,
// or treating strings in template and raw-text elements as live markup.
export function markup(html) {
  const root = parse(html, { scriptingEnabled: true });
  const todo = [{ element: root, hidden: false, heading: false }];
  const ids = new Map(),
    refs = [],
    titles = [],
    viewports = [];
  const headings = [];
  let lang = '',
    images = 0,
    missing = 0;
  while (todo.length) {
    const { element: n, hidden, heading } = todo.pop();
    const tag = n.tagName;
    if (['template', 'script', 'style', 'noscript'].includes(tag)) continue;
    if (n.nodeName === '#text') {
      if (heading && !hidden && n.value.trim()) heading.hasName = true;
      continue;
    }
    const a = Object.fromEntries((n.attrs || []).map((x) => [x.name, x.value]));
    const notShown = hidden || Object.hasOwn(a, 'hidden') || a['aria-hidden']?.toLowerCase() === 'true';
    if (a.id) ids.set(a.id, (ids.get(a.id) || 0) + 1);
    for (const field of ['aria-labelledby', 'aria-describedby']) {
      if (a[field]?.trim()) for (const token of a[field].trim().split(/\s+/)) refs.push(token);
    }
    const standard = n.namespaceURI === 'http://www.w3.org/1999/xhtml';
    if (standard && tag === 'html') lang = a.lang?.trim() || '';
    if (standard && tag === 'title' && n.parentNode?.tagName === 'head')
      titles.push(n.childNodes.some((x) => x.value?.trim()));
    if (standard && tag === 'meta' && a.name?.trim().toLowerCase() === 'viewport')
      viewports.push(a.content || '');
    let owner = heading;
    if (standard && tag === 'h1' && !notShown) {
      owner = { hasName: Boolean(a['aria-label']?.trim() || a['aria-labelledby']?.trim()) };
      headings.push(owner);
    }
    if (standard && tag === 'img' && !notShown) {
      images++;
      if (!Object.hasOwn(a, 'alt')) missing++;
      if (owner && a.alt?.trim()) owner.hasName = true;
    }
    for (let i = (n.childNodes?.length || 0) - 1; i >= 0; i--)
      todo.push({ element: n.childNodes[i], hidden: notShown, heading: owner });
  }
  const duplicates = [...ids.values()].filter((count) => count > 1).length;
  const broken = refs.filter((id) => ids.get(id) !== 1).length;
  const viewport = viewports.join(',').toLowerCase();
  const width = /(?:^|[,;])\s*width\s*=\s*device-width\s*(?:[,;]|$)/.test(viewport);
  const restricted = viewport.split(/[,;]/).some((token) => {
    const [key, value] = token.split('=').map((x) => x.trim());
    return (
      (key === 'user-scalable' && ['0', 'no'].includes(value)) ||
      (key === 'maximum-scale' && value && Number(value) < 2)
    );
  });
  let validLang = false;
  try {
    validLang = !!lang && Intl.getCanonicalLocales(lang).length === 1;
  } catch {
    /* unrecognized locale */
  }
  return {
    validLang,
    lang,
    title: titles.length === 1 && titles[0],
    titles: titles.length,
    h1Count: headings.length,
    named: headings.filter((x) => x.hasName).length,
    images,
    missing,
    duplicates,
    idCount: ids.size,
    referenceCount: refs.length,
    broken,
    viewport: width && viewports.length === 1,
    viewports: viewports.length,
    restricted,
  };
}
