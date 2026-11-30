import { cp, mkdir, rm } from 'node:fs/promises';

// Copies the runtime files into dist/. There is no bundler and nothing to install.
const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(new URL('index.html', root), new URL('index.html', dist));
await cp(new URL('src/', root), new URL('src/', dist), { recursive: true });
console.log('Static app built in dist/');
