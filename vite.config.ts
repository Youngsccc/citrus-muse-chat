import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { manualChunksPlugin } from 'vite-plugin-webpackchunkname';

export default defineConfig(({ command, mode }) => {
  const isServe = command === 'serve';
  const isEsmBuild = command === 'build' && mode === 'esm';

  return {
    plugins: [react(), ...(isEsmBuild ? [manualChunksPlugin()] : [])],
    root: isServe ? path.resolve(__dirname, 'demo') : __dirname,
    resolve: {
      alias: {
        '@src': path.resolve(__dirname, 'src'),
      },
    },
    server: {
      port: 3000,
    },
    build:
      command === 'build'
        ? {
            emptyOutDir: isEsmBuild,
            lib: {
              entry: path.resolve(__dirname, 'src/index.tsx'),
              formats: [isEsmBuild ? 'es' : 'cjs'],
              fileName: () => (isEsmBuild ? 'index.mjs' : 'index.js'),
            },
            rollupOptions: {
              external: ['react', 'react-dom', 'mobx', 'mobx-react-lite'],
              output: isEsmBuild
                ? {
                    chunkFileNames: '[name].mjs',
                    onlyExplicitManualChunks: true,
                  }
                : {
                    inlineDynamicImports: true,
                  },
            },
          }
        : undefined,
  };
});
