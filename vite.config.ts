import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

export default defineConfig({
  // GitHub Pages では下の階層（/eisgames-proto/）に置かれるので、ファイルは相対の場所で読む。
  base: './',
  plugins: [serviceWorker()],
});

/** build の最後に、できたファイルの一覧を pwa/sw.js に埋めて、dist/sw.js を作る。npm run dev では何もしない。 */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    writeBundle({ dir }) {
      if (!dir) throw new Error('書き出し先が分かりません');
      const files = readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
        .map((entry) => join(entry.parentPath, entry.name).slice(join(dir, '/').length).replaceAll('\\', '/'))
        .sort()
        .map((path) => [
          // ページは「…/」の形で開かれるので、その名前で保存する。
          path === 'index.html' ? './' : `./${path}`,
          `sha256-${createHash('sha256').update(readFileSync(join(dir, path))).digest('base64')}`,
        ]);
      const source = readFileSync(new URL('./pwa/sw.js', import.meta.url), 'utf8');
      const list = JSON.stringify(files, null, 2);
      const version = createHash('sha256').update(source + list).digest('hex').slice(0, 12);
      const values: Record<string, string> = { __VERSION__: JSON.stringify(version), __FILES__: list };
      writeFileSync(join(dir, 'sw.js'), source.replace(/= (__VERSION__|__FILES__);/g, (_, name) => `= ${values[name]};`));
    },
  };
}
