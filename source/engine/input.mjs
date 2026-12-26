

export class InputError extends Error {}
export class SourceError extends Error {}

function field(value) {
  if (value == null) return '';
  if (typeof value !== 'string' || value.length > 1200 || /[\u0000-\u001f\u007f\\]/u.test(value)) {
    throw new InputError('Use a plain URL with no control characters or backslashes.');
  }
  return value.trim();
}

export function website(value) {
  const raw = field(value);
  if (!raw || /[?#@]/.test(raw))
    throw new InputError('Use a public page address without login details, a query or a fragment.');
  let url;
  try {
    url = new URL(/^[a-z0-9.+-]+:/i.test(raw) ? raw : 'https://' + raw);
  } catch {
    throw new InputError('Enter a website such as https://example.com.');
  }
  const host = url.hostname;
  const labels = host.split('.');
  if (url.protocol !== 'https:' || url.port || url.username || url.password) {
    throw new InputError('Use the final HTTPS page URL on its standard port, without login details.');
  }
  if (
    host.length > 253 ||
    labels.length < 2 ||
    labels.some((x) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x)) ||
    /(?:^|\.)(?:local|localhost|internal|home|lan|arpa|onion|invalid|test|example)$/.test(host) ||
    /^\d+$/.test(labels.at(-1))
  ) {
    throw new InputError('Enter a public domain. IP addresses and local networks are excluded.');
  }
  return url;
}

export function repository(value) {
  const raw = field(value);
  const match =
    /^(?:https:\/\/github\.com\/|github\.com\/)?([a-z\d][a-z\d-]{0,38})\/([\w.-]{1,104})\/?$/i.exec(raw);
  const repo = match?.[2].replace(/\.git$/i, '');
  if (!match || !repo || repo.length > 100 || /^\.+$/.test(repo) || match[1].endsWith('-')) {
    throw new InputError(
      'Use the root of a public GitHub repository, such as https://github.com/owner/project.',
    );
  }
  return 'https://github.com/' + (match[1] + '/' + repo).toLowerCase();
}

export function normalize(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new InputError('Expected a scan request.');
  if (input.tosAccepted !== true)
    throw new InputError('Please confirm permission to check the selected sources.');
  const target = field(input.targetUrl);
  const repo = field(input.repoUrl);
  if (!target && !repo) throw new InputError('Provide a website, a public GitHub repository, or both.');
  return { targetUrl: target ? website(target).href : '', repoUrl: repo ? repository(repo) : '' };
}
