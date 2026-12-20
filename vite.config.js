import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import electron from 'vite-plugin-electron'
import renderer from 'vite-plugin-electron-renderer'
import path from 'node:path'

const rootDir = process.cwd()

export default defineConfig({
  plugins: [
    vue(),
    electron([
      {
        // Electron 主进程
        entry: path.resolve(rootDir, 'electron/main.js'),
        vite: {
          build: {
            outDir: path.resolve(rootDir, 'dist-electron'),
            rollupOptions: {
              external: ['electron', 'sql.js', 'node:fs', 'node:path', 'node:url', 'node:crypto']
            }
          }
        }
      },
      {
        // Electron preload 脚本
        entry: path.resolve(rootDir, 'electron/preload.js'),
        onstart(options) {
          options.reload()
        },
        vite: {
          build: {
            outDir: path.resolve(rootDir, 'dist-electron'),
            rollupOptions: {
              external: ['electron', 'sql.js', 'node:fs', 'node:path', 'node:url']
            }
          }
        }
      }
    ]),
    renderer()
  ],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, 'src')
    }
  },
  base: './',
  build: {
    outDir: path.resolve(rootDir, 'dist'),
    emptyOutDir: true
  }
})
