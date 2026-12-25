import { readFile, writeFile } from 'node:fs/promises';

const file = 'shared/sprite.gen.ts';

try {
  const source = await readFile(file, 'utf8');
  if (!source.startsWith('// @ts-nocheck')) {
    await writeFile(file, `// @ts-nocheck\n${source}`);
  }
} catch {
  // Generated on first dev/build run.
}
