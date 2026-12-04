const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

/**
 * Serve o dist/ do Vite em 127.0.0.1 com fallback para index.html (rotas do Router).
 * Usar HTTP em vez de file:// é importante: a API vê uma origem localhost
 * e aceita o CORS, sem precisar desligar o webSecurity do Electron.
 */
function createStaticServer(root, host = '127.0.0.1', port = 0) {
  const rootPath = path.resolve(root)

  const server = http.createServer((request, response) => {
    let pathname
    try {
      pathname = decodeURIComponent(new URL(request.url, `http://${host}`).pathname)
    } catch {
      response.writeHead(400).end('Bad request')
      return
    }

    const requested = path.resolve(rootPath, `.${pathname}`)
    const relative = path.relative(rootPath, requested)
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      response.writeHead(403).end('Forbidden')
      return
    }

    let file = requested
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      file = path.join(rootPath, 'index.html')
    }

    fs.readFile(file, (error, content) => {
      if (error) {
        response.writeHead(404).end('Not found')
        return
      }
      response.writeHead(200, {
        'Content-Type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
        'Cache-Control': 'no-cache',
      })
      response.end(content)
    })
  })

  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, host, () => {
      resolve({ server, port: server.address().port })
    })
  })
}

module.exports = { createStaticServer }
