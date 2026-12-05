import { defineConfig } from 'vite';
import angular from '@analogjs/vite-plugin-angular';
import { fileURLToPath } from 'node:url';

export default defineConfig(({ mode }) => {
  return {
    plugins: [angular()],
    resolve: {
      alias: { '@ttt/shared': fileURLToPath(new URL('../clients-shared/src', import.meta.url)) },
      // the shared sources live outside this client; their imports resolve from this client's node_modules
      dedupe: ['rxjs', '@stomp/stompjs'],
    },
    server: { fs: { allow: ['..'] } },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['src/test-setup.ts'],
      include: ['src/**/*.spec.ts', '../clients-shared/src/**/*.spec.ts'],
      exclude: ['e2e/**', 'node_modules/**'],
      reporters: ['default'],
      // npm run test:coverage; report in coverage/ (index.html)
      coverage: {
        provider: 'v8',
        include: ['src/app/**/*.ts'],
        exclude: ['src/app/**/*.spec.ts', 'src/app/testing/**'],
        reporter: ['text-summary', 'html', 'json-summary'],
      },
    },
    define: {
      'import.meta.vitest': mode !== 'production',
    },
  };
});
