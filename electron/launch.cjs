const { spawn } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

// Quando chamado de Node, o pacote "electron" exporta o caminho do binário.
const electronBinary = require('electron')
const args = [path.join(__dirname, 'main.cjs')]

function sandboxIsConfigured() {
  if (process.platform !== 'linux') return true
  try {
    const helper = path.join(path.dirname(electronBinary), 'chrome-sandbox')
    const stats = fs.statSync(helper)
    return stats.uid === 0 && (stats.mode & 0o4000) !== 0
  } catch {
    return false
  }
}

// O flag precisa ir na linha de comando: o check do SUID acontece antes do main.
// Em VMs/containers o helper normalmente não está setuid-root; aplicamos --no-sandbox
// automaticamente, a menos que o usuário exija o sandbox com ELECTRON_ALLOW_UNSAFE_SANDBOX=0.
if (
  process.env.ELECTRON_NO_SANDBOX === '1' ||
  (process.platform === 'linux' &&
    !sandboxIsConfigured() &&
    process.env.ELECTRON_ALLOW_UNSAFE_SANDBOX !== '0')
) {
  args.unshift('--no-sandbox')
  console.warn(
    '[electron] chrome-sandbox sem setuid-root; iniciando com --no-sandbox. ' +
      'Para usar o sandbox do SO: sudo chown root:root node_modules/electron/dist/chrome-sandbox && sudo chmod 4755 node_modules/electron/dist/chrome-sandbox',
  )
}

const child = spawn(electronBinary, args, { stdio: 'inherit', env: process.env })
child.on('error', (error) => {
  console.error('Falha ao iniciar o Electron:', error)
  process.exit(1)
})
child.on('exit', (code, signal) => {
  process.exit(code ?? (signal ? 1 : 0))
})
