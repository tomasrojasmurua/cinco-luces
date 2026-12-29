/** Anota en sw.js la lista de archivos del juego y su huella. Uso: npm run stamp (antes de publicar). */
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TARGET = `${ROOT}sw.js`;

/** @param {string} folder @returns {Promise<string[]>} */
async function walk(folder) {
  const entries = await readdir(ROOT + folder, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => (entry.isDirectory() ? walk(`${folder}/${entry.name}`) : [`${folder}/${entry.name}`])));
  return nested.flat();
}

/** Contenido que debería tener sw.js ahora mismo. */
export async function stamped() {
  const files = ['index.html', 'manifest.webmanifest', ...(await Promise.all(['assets', 'css', 'src'].map(walk))).flat()].sort();
  const hash = createHash('sha256');
  for (const file of files) hash.update(file).update(await readFile(ROOT + file));
  const source = await readFile(TARGET, 'utf8');
  return source
    .replace(/const VERSION = '.*?';/, `const VERSION = '${hash.digest('hex').slice(0, 10)}';`)
    .replace(/const FILES = \[[^\]]*\];/, `const FILES = [\n${files.map((file) => `  './${file}',`).join('\n')}\n];`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await writeFile(TARGET, await stamped());
  console.log('sw.js al día');
}
