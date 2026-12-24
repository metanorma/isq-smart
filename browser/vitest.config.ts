import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  test: {
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    environment: 'happy-dom',
    include: ['src/**/*.test.ts', 'build/__tests__/**/*.test.ts'],
  },
})
