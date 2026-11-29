import { copyFile, mkdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
await mkdir(new URL('dist/src/', root), { recursive: true });
const files = ['index.html', 'src/styles.css', 'src/app.mjs', 'src/ledger.mjs',
  'src/storage.mjs', 'src/voice.mjs', 'src/words.mjs', 'src/languages.mjs', 'src/bengali.mjs',
  'src/interface.mjs'];
await Promise.all(files.map(path => copyFile(new URL(path, root), new URL(`dist/${path}`, root))));
console.log('Static app built in dist/');
