import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // Les fichiers partagent la même base de test : ils passent l'un après l'autre.
    fileParallelism: false,
    // Base à part : les tests la vident, les données de démonstration ne risquent rien.
    env: {
      MONGO_URL: 'mongodb://127.0.0.1:27017',
      MONGO_DB: 'bornes-test',
    },
  },
});
