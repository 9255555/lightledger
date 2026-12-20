import { app, BrowserWindow, ipcMain, nativeImage } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { initDatabase, closeDatabase, initSettingsStore } from './db.js'
import { registerIpcHandlers } from './ipc.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let mainWindow = null

// 加载轻松熊图标（resources/app-icon.jpg）
function loadWindowIcon() {
  const candidates = [
    path.resolve(__dirname, '../resources/app-icon.png'),
    path.resolve(__dirname, '../resources/app-icon.ico'),
    path.resolve(__dirname, '../resources/app-icon.jpg')
  ]
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      const img = nativeImage.createFromPath(p)
      if (!img.isEmpty()) return img
    }
  }
  return null
}

// 单实例锁，避免多开
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })

  app.whenReady().then(async () => {
    // 初始化数据库（sql.js 是 WASM，init 是异步的）
    const userDataPath = app.getPath('userData')
    await initDatabase(userDataPath)
    initSettingsStore(userDataPath) // AI 设置存储

    // 注册 IPC handlers（数据库操作 + AI 分类 + 其他能力）
    registerIpcHandlers()

    const icon = loadWindowIcon()
    mainWindow = new BrowserWindow({
      width: 1100,
      height: 720,
      minWidth: 880,
      minHeight: 580,
      center: true,
      title: '轻松账',
      backgroundColor: '#FBF5EC',
      icon: icon || undefined,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false
      }
    })

    // 监听渲染进程加载事件 —— 白屏排查核心
    mainWindow.webContents.on('did-fail-load', (_ev, code, desc, url) => {
      console.error(`[Electron] ❌ did-fail-load: code=${code} desc=${desc} url=${url}`)
    })
    mainWindow.webContents.on('did-finish-load', () => {
      console.log('[Electron] ✅ did-finish-load — 页面加载完成')
      // 确保窗口真的显示出来并置顶（防止 center:true 无效 / 屏幕外 / 被遮挡）
      mainWindow.show()
      mainWindow.focus()
      mainWindow.moveTop()
      const [x, y] = mainWindow.getPosition()
      const [w, h] = mainWindow.getSize()
      console.log(`[Electron] 📐 窗口位置 x=${x} y=${y} 尺寸 ${w}×${h}`)
    })
    mainWindow.webContents.on('console-message', (_ev, level, message, line, sourceId) => {
      const tag = ['VERBOSE', 'INFO', 'WARN', 'ERROR'][level] || '?'
      console.log(`[Render→Main][${tag}] ${message} (line ${line})`)
    })

    // 开发模式加载 Vite dev server，生产模式加载打包后的 index.html
    const devUrl = process.env.VITE_DEV_SERVER_URL
    if (devUrl) {
      console.log('[Electron] 🚀 DEV mode → loadURL:', devUrl)
      mainWindow.loadURL(devUrl)
      mainWindow.webContents.openDevTools({ mode: 'detach' })
    } else {
      const prodFile = path.join(__dirname, '../dist/index.html')
      console.log('[Electron] 📦 PROD mode → loadFile:', prodFile)
      mainWindow.loadFile(prodFile)
    }

    mainWindow.on('closed', () => {
      mainWindow = null
    })
  })

  app.on('window-all-closed', () => {
    closeDatabase()
    if (process.platform !== 'darwin') {
      app.quit()
    }
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      // macOS 上点击 dock 图标重新创建窗口
    }
  })
}
