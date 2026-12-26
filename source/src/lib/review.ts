import type { Report } from './report';

export function runInBrowser(input: {
  sample:boolean; targetUrl:string; repoUrl:string; tosAccepted:boolean; snapshot: File | null;
}, signal: AbortSignal) {
  return new Promise<Report>((resolve,reject) => {
    const worker = new Worker('/review.js');
    const finish = () => {
      worker.terminate();
      signal.removeEventListener('abort',cancel);
    };
    const cancel = () => {
      finish();
      reject(new Error('Review cancelled.'));
    };
    worker.onerror = () => {
      finish();
      reject(new Error('The browser could not load the review tool. Refresh this page or try a current browser.'));
    };
    worker.onmessage = ({data}) => {
      finish();
      if (data.error) reject(new Error(data.error));
      else resolve(data.result);
    };
    signal.addEventListener('abort',cancel,{once:true});
    if (signal.aborted) return cancel();
    try { worker.postMessage(input); }
    catch { finish(); reject(new Error('Your browser could not begin the review. Please try again.')); }
  });
}
