import { defineConfig } from 'vite';
import { artistCreditsPage } from './scripts/lib/artist-credits.mjs';

function normalizeId(id: string): string {
  return id.replace(/\\/g, '/');
}

export default defineConfig({
  plugins: [artistCreditsPage()],
  server: {
    host: '0.0.0.0',
  },
  build: {
    rolldownOptions: {
      input: ['index.html', 'credits.html', 'asset-catalogue.html', 'artist-credits.html'],
      preserveEntrySignatures: 'allow-extension',
      output: {
        strictExecutionOrder: true,
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            {
              name: 'vendor-three-addons',
              priority: 100,
              entriesAware: true,
              test(id) {
                const normalizedId = normalizeId(id);
                return (
                  normalizedId.includes('/node_modules/three/examples/jsm/') ||
                  normalizedId.includes('/node_modules/three/addons/')
                );
              },
            },
            {
              name: 'vendor-three-core',
              priority: 90,
              entriesAware: true,
              maxSize: 300000,
              test(id) {
                const normalizedId = normalizeId(id);
                return normalizedId.includes('/node_modules/three/');
              },
            },
            {
              name: 'vendor-effects',
              priority: 80,
              entriesAware: true,
              test(id) {
                const normalizedId = normalizeId(id);
                return (
                  normalizedId.includes('/node_modules/postprocessing/') ||
                  normalizedId.includes('/node_modules/@pmndrs/')
                );
              },
            },
            {
              name: 'review-runtime',
              priority: 70,
              entriesAware: true,
              test(id) {
                const normalizedId = normalizeId(id);
                return (
                  normalizedId.includes('/src/render/review/') ||
                  normalizedId.includes('/src/assets/ImportedAssetMetrics.ts')
                );
              },
            },
            {
              name: 'live-assets',
              priority: 60,
              entriesAware: true,
              maxSize: 260000,
              test(id) {
                return normalizeId(id).includes('/src/assets/');
              },
            },
            {
              name: 'world-data',
              priority: 50,
              entriesAware: true,
              test(id) {
                return normalizeId(id).includes('/src/content/');
              },
            },
            {
              name: 'valley-runtime',
              priority: 40,
              entriesAware: true,
              test(id) {
                const normalizedId = normalizeId(id);
                return (
                  normalizedId.includes('/src/render/SceneFactory.ts') ||
                  normalizedId.includes('/src/render/regions/')
                );
              },
            },
          ],
        },
      },
    },
  },
});
