import { copyFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(here, '..');
const sourceRoot = path.resolve(appRoot, '../../pkgs/assets/svg');
const targetRoot = path.join(appRoot, 'public/flags');

const FLAGS = [
  ['flag-ru.svg', 'ru.svg'],
  ['flag-en.svg', 'en.svg'],
];

mkdirSync(targetRoot, { recursive: true });

for (const [source, target] of FLAGS) {
  copyFileSync(path.join(sourceRoot, source), path.join(targetRoot, target));
}

console.log(`flags: synced ${FLAGS.length} files from pkgs/assets/svg`);
