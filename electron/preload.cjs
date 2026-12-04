const { contextBridge, ipcRenderer } = require('electron')

// Ponte mínima e isolada: o renderer não recebe Node, apenas esta função.
contextBridge.exposeInMainWorld('electronApi', {
  request: (payload) => ipcRenderer.invoke('api:request', payload),
})
