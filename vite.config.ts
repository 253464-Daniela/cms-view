import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const resolveAlias = (relativePath: string) =>
  fileURLToPath(new URL(relativePath, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@core': resolveAlias('./src/core'),
      '@shared': resolveAlias('./src/shared'),
      '@auth': resolveAlias('./src/auth'),
      '@dashboard': resolveAlias('./src/dashboard'),
      '@sites': resolveAlias('./src/sites'),
      '@editor': resolveAlias('./src/editor'),
      '@templates': resolveAlias('./src/templates'),
      '@analytics': resolveAlias('./src/analytics'),
      '@deployments': resolveAlias('./src/deployments'),
      '@integrations': resolveAlias('./src/integrations'),
      '@settings': resolveAlias('./src/settings'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
});
