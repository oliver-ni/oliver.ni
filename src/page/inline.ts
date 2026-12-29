// Bundles a script while the site is built, to go straight in a page's head.
import { build } from 'esbuild';

/** `entry` is a path from the top of the repository. */
export async function inlineScript(entry: string) {
  const { outputFiles } = await build({
    entryPoints: [entry],
    bundle: true,
    format: 'iife',
    minify: import.meta.env.PROD,
    target: 'es2022',
    write: false,
  });
  return outputFiles[0].text;
}
