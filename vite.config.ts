import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { handwriting } from './tools/handwriting.ts';

export default defineConfig({
  plugins: [react(), handwriting('Yozai')],
  // the page lies on the computer that shows it: there is nothing to gain by splitting its code
  build: { chunkSizeWarningLimit: 3000, license: { fileName: 'licenses.md' } },
  test: {
    environment: 'node',
    include: ['{src,desktop}/**/*.test.ts'],
    // some of them lay whole tables or make every model there is, which takes its time where there is much else to do
    testTimeout: 60_000,
  },
});
