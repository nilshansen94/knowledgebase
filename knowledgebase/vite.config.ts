/// <reference types='vitest' />
import {defineConfig} from 'vite';
import angular from '@analogjs/vite-plugin-angular';
import {nxViteTsPaths} from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import {nxCopyAssetsPlugin} from '@nx/vite/plugins/nx-copy-assets.plugin';

export default defineConfig(() => ({
  root: __dirname,
  cacheDir: '../node_modules/.vite/knowledgebase',
  plugins: [angular(), nxViteTsPaths(), nxCopyAssetsPlugin(['*.md'])],
  // Uncomment this if you are using workers.
  // worker: {
  //   plugins: () => [ nxViteTsPaths() ],
  // },
  test: {
    name: 'knowledgebase',
    watch: false,
    globals: true,
    environment: 'jsdom',
    include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    setupFiles: ['src/test-setup.ts'],
    server: {
      deps: {
        inline: ['prosemirror-codemirror-6'],
      },
    },
    reporters: ['default'],
    coverage: {
      reportsDirectory: '../coverage/knowledgebase',
      provider: 'v8' as const,
    },
  },
}));
