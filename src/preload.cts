import { contextBridge, ipcRenderer } from 'electron'
import type { Analytics } from './types.js'

const analytics: Analytics = {
  mode: () => ipcRenderer.invoke('chroma:mode'),
  allow: (enabled) => ipcRenderer.invoke('chroma:allow', enabled),
  saved: () => ipcRenderer.invoke('chroma:saved'),
}
contextBridge.exposeInMainWorld('analytics', analytics)
