import { app, BrowserWindow, ipcMain, type IpcMainInvokeEvent } from 'electron'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { initElectronAnalytics } from '@fissiongg/sdk/electron'
import type { Mode, Receipt } from './types.js'

const entry = join(__dirname, '..', 'index.html')
const key = process.env.FISSION_SEND_DEV === '1' ? process.env.FISSION_API_KEY?.trim() : undefined

// One session owner. A separate local recorder keeps the preview out of the live queue.
const client = initElectronAnalytics({
  app,
  BrowserWindow,
  apiKey: key || 'offline',
  testMode: !key,
  sendInDevelopment: Boolean(key),
  // This example only sends during an approved test. Don't ship this label.
  environment: 'development',
  storageDir: join(app.getPath('userData'), key ? 'analytics' : 'preview'),
  autoTrack: false,
  consent: { analytics: key ? 'denied' : 'granted', identify: 'denied', diagnostics: 'denied' },
})

const mode = (): Mode => {
  if (!key) return 'preview'
  return client.isConsentGranted('analytics') ? 'on' : 'off'
}

const assert_sender = (event: IpcMainInvokeEvent) => {
  const frame = event.senderFrame
  if (!frame || frame !== event.sender.mainFrame || frame.url !== pathToFileURL(entry).href) {
    throw new Error('Only Chroma can use this bridge.')
  }
}

ipcMain.handle('chroma:mode', (event) => {
  assert_sender(event)
  return mode()
})

ipcMain.handle('chroma:allow', async (event, enabled: unknown) => {
  assert_sender(event)
  if (key && typeof enabled === 'boolean') {
    // A failed save stops collection now, but an older choice may still be on disk.
    // Send the full choice so a retry replaces it, and never report it as saved.
    const saved = await client.saveConsent({
      analytics: enabled ? 'granted' : 'denied', identify: 'denied', diagnostics: 'denied',
    })
    if (!saved) throw new Error('Consent could not be saved.')
  }
  return mode()
})

// This channel accepts no payload. A palette name or clipboard value never crosses IPC.
ipcMain.handle('chroma:saved', async (event): Promise<Receipt> => {
  assert_sender(event)
  if (mode() === 'off') return 'off'
  await client.track('palette.saved', { runtime: 'electron', colors: 5 })
  if (key) return 'tracked'

  const recorded = client.getRecordedEvents().some(({ event }) => event.name === 'palette.saved')
  client.clearRecordedEvents()
  if (!recorded) throw new Error('The local SDK recorder missed the event.')
  return 'recorded'
})

const open_window = async () => {
  const window = new BrowserWindow({
    width: 928, height: 730, minWidth: 424, minHeight: 562, useContentSize: true,
    title: 'Chroma · Fission for Electron', backgroundColor: '#faf9f7',
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      sandbox: true, contextIsolation: true, nodeIntegration: false,
    },
  })
  window.removeMenu()
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  await window.loadFile(entry)
}

void app.whenReady().then(open_window)
app.on('window-all-closed', () => app.quit())
