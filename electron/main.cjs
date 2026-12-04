const path = require('node:path')
const { app, BrowserWindow, ipcMain, shell } = require('electron')
const { createStaticServer } = require('./static-server.cjs')

const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])

// As chamadas à API saem do processo principal (Node), não do renderer.
// Assim não há preflight CORS: o navegador do Electron só fala com o localhost.
ipcMain.handle('api:request', async (_event, payload) => {
  const { baseUrl, path: apiPath, method, headers = {}, body, file } = payload ?? {}

  if (typeof apiPath !== 'string' || !apiPath.startsWith('/api/')) {
    throw new Error('Caminho de API inválido')
  }
  if (!ALLOWED_METHODS.has(method)) {
    throw new Error('Método HTTP inválido')
  }

  const init = { method, headers: { ...headers } }
  if (file) {
    const bytes = Buffer.from(file.data, 'base64')
    const form = new FormData()
    form.append(
      'file',
      new Blob([bytes], { type: file.mimeType || 'application/octet-stream' }),
      file.name,
    )
    init.body = form
    delete init.headers['Content-Type']
    delete init.headers['content-type']
  } else if (body !== undefined) {
    init.body = body
  }

  try {
    const response = await fetch(`${String(baseUrl).replace(/\/$/, '')}${apiPath}`, init)
    const text = await response.text()
    let parsed = null
    if (text) {
      try {
        parsed = JSON.parse(text)
      } catch {
        parsed = text
      }
    }
    return { status: response.status, ok: response.ok, body: parsed }
  } catch (error) {
    console.error('[api] falha ao chamar a API:', error)
    return {
      status: 0,
      ok: false,
      body: { error: { code: 'NETWORK', message: String(error?.message ?? error) } },
    }
  }
})

let localServer = null

async function appUrl() {
  if (process.env.ELECTRON_DEV_URL) {
    return process.env.ELECTRON_DEV_URL
  }
  const distPath = path.join(__dirname, '..', 'dist')
  const { server, port } = await createStaticServer(distPath)
  localServer = server
  return `http://127.0.0.1:${port}`
}

async function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    title: 'Portfólio · Admin',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  await window.loadURL(await appUrl())

  window.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url)
    return { action: 'deny' }
  })
}

app
  .whenReady()
  .then(createWindow)
  .catch((error) => {
    console.error('Falha ao iniciar o painel:', error)
    app.quit()
  })

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow().catch((error) => console.error('Falha ao abrir o painel:', error))
  }
})

app.on('before-quit', () => {
  localServer?.close()
  localServer = null
})
