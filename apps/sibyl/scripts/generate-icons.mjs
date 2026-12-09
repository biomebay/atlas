import { createSvgSpriteBuilder } from '@neodx/svg';
import { readFile, writeFile } from 'node:fs/promises';

const builder = createSvgSpriteBuilder({
  inputRoot: '../../pkgs/assets/svg',
  output: 'public/sprites',
  fileName: '{name}.{hash:8}.svg',
  resetColors: false,
  metadata: 'shared/types/gen/icon/sprite.gen.ts',
});

await builder.load('**/*.svg');
await builder.build();

// The generated runtime is not strict-TypeScript clean.
const metadata = 'shared/types/gen/icon/sprite.gen.ts';
const source = await readFile(metadata, 'utf8');
if (!source.startsWith('// @ts-nocheck')) {
  await writeFile(metadata, `// @ts-nocheck\n${source}`);
}

console.log('sprite: built from pkgs/assets/svg');
