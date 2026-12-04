import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/js/**/*.test.mjs'],
    coverage: {
      include: ['meteo-surf/*.js', 'swellr/*.js', 'js/*.js'],
    },
  },
});
