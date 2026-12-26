import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const dist = resolve(import.meta.dirname, '../frontend/dist');

// Follow the built entry graph. Never expose a source directory or mount dist wholesale.
export function frontendFiles() {
  const manifest = JSON.parse(readFileSync(resolve(dist, '.vite/manifest.json'), 'utf8'));
  function dependencies(entry) {
    const files = new Set();
    function visit(key) {
      const chunk = manifest[key];
      if (files.has(chunk.file)) return;
      for (const file of [chunk.file, ...(chunk.css || [])]) {
        if (!/^assets\/[\w.-]+\.(js|css)$/.test(file)) throw Error('Unexpected frontend asset');
        files.add(file);
      }
      for (const child of chunk.imports || []) visit(child);
    }
    visit(entry);
    return files;
  }
  const login = dependencies('login.html');
  const inventory = dependencies('index.html');
  for (const shared of login) inventory.delete(shared);
  return { login, inventory };
}
