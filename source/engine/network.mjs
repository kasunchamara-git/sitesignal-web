import { SourceError } from './input.mjs';
import { inspectPage, inspectMarkup } from './checks.mjs';

const maxHTML = 768 * 1024;
const maxJSON = 8 * 1024 * 1024;
const policies = {
  types: 'x-content-type-options',
  hsts: 'strict-transport-security',
  csp: 'content-security-policy',
  referrer: 'referrer-policy'
};

// The browser, never a Vercel function, makes this read. Never follow a
// redirect or include credentials. No opaque responses or cross-origin proxies.
export async function readPublic(url, signal, github = false) {
  if (url.protocol !== 'https:' || (github && url.origin !== 'https://api.github.com'))
    throw new SourceError('Use the final public HTTPS address.');
  let response;
  try {
    response = await fetch(url, {
      credentials: 'omit', mode: 'cors', redirect: 'error', referrerPolicy: 'no-referrer',
      cache: 'no-store', signal,
      headers: { Accept: github ? 'application/vnd.github+json' : 'text/html' }
    });
  } catch {
    throw new SourceError(github
      ? 'The browser could not read GitHub. Check the project address, connection and public API availability.'
      : 'Your browser could not read this page. It may block cross-site access (CORS), redirect, or be offline. Try the final HTTPS address or use a saved HTML file. This does not indicate a problem with the site.');
  }
  const {status} = response;
  const headers = Object.fromEntries(response.headers);
  const limit = github ? maxJSON : maxHTML;
  const reader = response.body?.getReader();
  let body = '', incomplete = false;
  const html = /^text\/html(?:;|\s|$)/i.test(headers['content-type'] || '');
  const charset = /charset\s*=\s*["']?([^;"'\s]+)/i.exec(headers['content-type']||'')?.[1];
  if (reader && status === 200 && (github || html)) {
    try {
      let size = 0;
      const decoder = new TextDecoder(github ? 'utf-8' : (charset || 'utf-8'), {fatal:true});
      for (;;) {
        const {done, value} = await reader.read();
        if (done) break;
        size += value.length;
        if (size > limit) throw Error('size');
        body += decoder.decode(value, {stream:true});
      }
      body += decoder.decode();
    } catch {
      incomplete = true;
      body = '';
      await reader.cancel().catch(()=>{});
    }
  } else if (reader) await reader.cancel().catch(()=>{});
  return {url, status, headers, body, incomplete, hops:0, filtered:response.type==='cors'};
}

export async function reviewPage(target, file, signal, read) {
  if (file) {
    if (file.size < 1 || file.size > maxHTML || !/\.html?$/i.test(file.name))
      throw new SourceError('Choose a nonempty .html or .htm file up to 768 KiB.');
    let body;
    try {
      body = new TextDecoder('utf-8', {fatal:true}).decode(await file.arrayBuffer());
    } catch {
      throw new SourceError('Could not read this file. Save it as UTF-8 HTML and try again.');
    }
    if (!/<[a-z!]/i.test(body)) throw new SourceError('The file has no recognizable HTML tags.');
    return { kind:'web', source:target, snapshot:true,
      detail:'Saved HTML · The address is a label supplied by you.',
      note:'Only the selected file was read. The live page, delivery and response headers were not checked.',
      checks:inspectMarkup({body},true)};
  }
  const page = await read(new URL(target), signal, false);
  const group = inspectPage(page, target);
  if (page.filtered) {
    let hidden = false;
    for (const c of group.checks) {
      const header = policies[c.id];
      if (header && !Object.hasOwn(page.headers, header)) {
        c.status = 'skipped';
        c.evidence = 'The browser did not expose ' + header + '. Its presence is unknown.';
        hidden = true;
      }
    }
    if (hidden) group.note = [group.note,'Headers that the browser cannot reveal are skipped.'].filter(Boolean).join(' ');
  }
  return group;
}
