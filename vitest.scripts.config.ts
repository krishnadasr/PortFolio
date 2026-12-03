import { defineConfig } from 'vitest/config';

// Unit tests for build/check scripts (Node). App specs run through `ng test`.
export default defineConfig({
  test: {
    include: ['scripts/**/*.spec.ts'],
    environment: 'node',
    coverage: {
      include: [
        'scripts/lib.ts',
        'scripts/projects.ts',
        'scripts/share-images.ts',
        'scripts/notes.ts',
      ],
      reporter: ['text-summary'],
      reportsDirectory: 'coverage/scripts',
      thresholds: { lines: 90 },
    },
  },
});
