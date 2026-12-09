import { defineConfig } from 'vitest/config';

// Unit tests for build/check scripts and the Pages Functions (Node). App specs run through `ng test`.
export default defineConfig({
  test: {
    include: ['scripts/**/*.spec.ts', 'functions/**/*.spec.ts'],
    environment: 'node',
    coverage: {
      include: [
        'scripts/lib.ts',
        'scripts/projects.ts',
        'scripts/share-images.ts',
        'scripts/notes.ts',
        'functions/api/contact.ts',
        'functions/api/event.ts',
        'scripts/owner.ts',
        'scripts/importer.ts',
        'scripts/icons.ts',
        'scripts/placeholders.ts',
      ],
      reporter: ['text-summary'],
      reportsDirectory: 'coverage/scripts',
      thresholds: { lines: 90 },
    },
  },
});
