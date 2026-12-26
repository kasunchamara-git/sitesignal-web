import { build } from 'esbuild';
import { writeFile, readFile, readdir, mkdir, copyFile } from 'node:fs/promises';
import { join } from 'node:path';

const folder = '../public';
await mkdir(folder, {recursive:true});
const output = await build({
  entryPoints: {app:'src/main.tsx', review:'engine/worker.mjs'},
  outdir:folder,
  platform: 'browser',
  target: 'es2022',
  format: 'iife',
  jsx: 'automatic',
  bundle: true,
  minify: true,
  metafile: true,
  define:{'process.env.NODE_ENV':'"production"'},
  loader:{'.woff2':'file'},
  assetNames:'fonts/[name]',
  external:['/mark.svg'],
  legalComments:'inline',
});
for (const f of ['index.html','mark.svg']) await copyFile(join('assets', f),join(folder,f));
const dirs=new Set();
for (const f of Object.keys(output.metafile.inputs)) {
  const m=f.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)/);
  if(m)dirs.add(m[1]);
}
let notices='SiteSignal | Browser edition | Third-party notices\n';
for(const dir of [...dirs].sort()) {
  const file=(await readdir(dir)).find(s=>/^(?:license|licence|copying|ofl)(?:\.[a-z]+)?$/i.test(s));
  const pkg=JSON.parse(await readFile(join(dir,'package.json'),'utf8'));
  notices+='\n\n--- '+pkg.name+' '+pkg.version+' ('+pkg.license+') ---\n\n';
  if(!file)throw Error('Missing license file for '+pkg.name);
  notices+=await readFile(join(dir,file),'utf8');
}
await writeFile(join(folder,'THIRD-PARTY.txt'),notices);
console.log('Built browser files in public.');
