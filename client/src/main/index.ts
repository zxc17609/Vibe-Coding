import { app, BrowserWindow, globalShortcut, Tray, Menu, nativeImage, shell } from 'electron'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let isVisible = false

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 600,
    show: false,
    frame: false,
    transparent: true,
    vibrancy: 'under-window',
    visualEffectState: 'active',
    resizable: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
    },
  })

  mainWindow.on('blur', () => {
    if (mainWindow && isVisible) {
      mainWindow.hide()
      isVisible = false
    }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function toggleWindow() {
  if (!mainWindow) return
  if (isVisible) {
    mainWindow.hide()
    isVisible = false
  } else {
    const { screen } = require('electron')
    const display = screen.getPrimaryDisplay()
    const { width, height } = display.workAreaSize
    const winWidth = 900
    const winHeight = 600
    mainWindow.setPosition(
      Math.round((width - winWidth) / 2),
      Math.round(height - winHeight - 40)
    )
    mainWindow.show()
    mainWindow.focus()
    isVisible = true
  }
}

function createTray() {
  const icon = nativeImage.createEmpty()
  tray = new Tray(icon)
  tray.setToolTip('CacheBoard')
  const menu = Menu.buildFromTemplate([
    { label: 'Toggle (⌘⇧V)', click: toggleWindow },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ])
  tray.setContextMenu(menu)
  tray.on('click', toggleWindow)
}

app.whenReady().then(() => {
  createWindow()
  createTray()

  globalShortcut.register('CommandOrControl+Shift+V', toggleWindow)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
