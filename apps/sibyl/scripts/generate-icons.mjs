import { createSvgSpriteBuilder } from '@neodx/svg';
import { readFile, readdir, rm, writeFile } from 'node:fs/promises';

const builder = createSvgSpriteBuilder({
  inputRoot: '../../pkgs/assets/svg',
  output: 'public/sprites',
  fileName: '{name}.{hash:8}.svg',
  resetColors: false,
  inline: false,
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

// Inline the single sprite into the document so all symbols (including the
// clipped flag icons) work during SSR and client navigation without a second
// network request or runtime DOM injection.
const spriteFile = (await readdir('public/sprites')).find((name) => name.endsWith('.svg'));
if (!spriteFile) throw new Error('no generated SVG sprite');
const sprite = await readFile(`public/sprites/${spriteFile}`, 'utf8');
await writeFile(
  'shared/types/gen/icon/sprite.content.gen.ts',
  `// @ts-nocheck\nexport const spriteContent = ${JSON.stringify(sprite)};\n`,
);
await rm('public/sprites', { recursive: true, force: true });

console.log('sprite: built from pkgs/assets/svg');
