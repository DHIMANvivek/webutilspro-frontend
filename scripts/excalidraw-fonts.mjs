// The Sketch Board loads its fonts from our own site, not from somebody else's. This copies them out of the package before each start and build.
import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (to) => fileURLToPath(new URL(`../${to}`, import.meta.url));
rmSync(path('public/excalidraw'), { recursive: true, force: true });
cpSync(path('node_modules/@excalidraw/excalidraw/dist/prod/fonts'), path('public/excalidraw/fonts'), { recursive: true });
