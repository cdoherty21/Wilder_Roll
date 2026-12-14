import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';

const project = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(project, 'src');
const entries = ['index', 'prototypes', 'diner', 'physics-lab'];
export default defineConfig({
  root,
  base: './',
  server: {port: 8000, strictPort: true},
  preview: {port: 8000, strictPort: true},
  build: {
    outDir: resolve(project, 'dist'),
    emptyOutDir: true,
    target: ['chrome110', 'edge110', 'firefox115', 'safari16'],
    rolldownOptions: {
      input: Object.fromEntries(entries.map(name => [name, resolve(root, name + '.html')])
        .filter(([name, path]) => name !== 'physics-lab' || existsSync(path)))
    }
  }
});
