import { defineConfig } from 'vite';

// base './' so the built files load from the Android app's local folder.
export default defineConfig({
  base: './',
  test: { environment: 'node' },
});
