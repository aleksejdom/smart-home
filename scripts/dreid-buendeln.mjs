// Packt nur die benötigten Teile von Three.js in eine Datei.
// Sie wird im Browser per fetch geladen, damit der Ladebalken echten Fortschritt zeigen kann.
import { build } from 'esbuild';

await build({
  entryPoints: ['src/3d/three-lib.ts'],
  outfile: 'src/generated/three-lib.js',
  bundle: true, minify: true, format: 'esm', target: 'es2022', legalComments: 'none',
});
