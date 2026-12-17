import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const binary = path.join(root, 'tools', process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp')
const metadataPath = path.join(root, 'tools', 'yt-dlp.version.json')

const fail = (message) => {
  console.error(`[yt-dlp:verify] ${message}`)
  process.exit(1)
}

let metadata
try {
  metadata = JSON.parse(await readFile(metadataPath, 'utf8'))
} catch (err) {
  fail(`No se pudo leer ${path.relative(root, metadataPath)}: ${err.message}`)
}

if (!metadata?.version || !metadata?.sha256) fail('Faltan version o sha256 en el metadata')

let bytes
try {
  bytes = await readFile(binary)
} catch (err) {
  fail(`No se pudo leer el binario: ${err.message}`)
}

const actual = createHash('sha256').update(bytes).digest('hex').toLowerCase()
if (actual !== String(metadata.sha256).toLowerCase()) {
  fail(`SHA256 no coincide. Esperado ${metadata.sha256}, obtenido ${actual}`)
}

const versionRun = spawnSync(binary, ['--version'], { encoding: 'utf8', windowsHide: true })
if (versionRun.error || versionRun.status !== 0) {
  fail(`No se pudo ejecutar el binario: ${versionRun.error?.message ?? versionRun.stderr?.trim()}`)
}

const version = versionRun.stdout.trim()
if (version !== metadata.version) {
  fail(`Versión no coincide. Esperada ${metadata.version}, obtenida ${version}`)
}

console.log(`[yt-dlp:verify] OK ${version} (${actual.slice(0, 12)}…)`)
