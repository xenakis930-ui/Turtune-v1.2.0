import { createHash } from 'node:crypto'
import { copyFile, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const binary = path.join(root, 'tools', process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp')
const metadataPath = path.join(root, 'tools', 'yt-dlp.version.json')
const apiUrl = process.env.YTDLP_RELEASE_API || 'https://api.github.com/repos/yt-dlp/yt-dlp/releases/latest'

const headers = {
  'User-Agent': 'turtune-ytdlp-updater',
  Accept: 'application/vnd.github+json',
}
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`

const fail = (message) => {
  console.error(`[yt-dlp:update] ${message}`)
  process.exit(1)
}

async function json(url) {
  const res = await fetch(url, { headers })
  if (!res.ok) throw new Error(`HTTP ${res.status} al consultar ${url}`)
  return res.json()
}

async function download(url) {
  const res = await fetch(url, { headers })
  if (!res.ok) throw new Error(`HTTP ${res.status} al descargar ${url}`)
  return Buffer.from(await res.arrayBuffer())
}

let release
try {
  release = await json(apiUrl)
} catch (err) {
  fail(`No se pudo consultar la release: ${err.message}`)
}

const version = release.tag_name
const exeAsset = release.assets?.find((asset) => asset.name === 'yt-dlp.exe')
const sumsAsset = release.assets?.find((asset) => asset.name === 'SHA2-256SUMS')
if (!version || !exeAsset || !sumsAsset) fail('La release no incluye yt-dlp.exe o SHA2-256SUMS')

let exeBytes
let sumsText
try {
  exeBytes = await download(exeAsset.browser_download_url)
  sumsText = (await download(sumsAsset.browser_download_url)).toString('utf8')
} catch (err) {
  fail(`Descarga fallida: ${err.message}`)
}

const sumLine = sumsText.split(/\r?\n/).find((line) => /\s+yt-dlp\.exe\s*$/.test(line))
const expected = sumLine?.trim().split(/\s+/)[0]?.toLowerCase()
if (!expected) fail('SHA2-256SUMS no contiene una entrada para yt-dlp.exe')

const actual = createHash('sha256').update(exeBytes).digest('hex').toLowerCase()
if (actual !== expected) {
  fail(`Checksum no válido. Esperado ${expected}, obtenido ${actual}`)
}

const backup = `${binary}.bak`
try {
  await copyFile(binary, backup)
  await writeFile(binary, exeBytes)
  await unlink(backup)
} catch (err) {
  fail(`No se pudo reemplazar el binario: ${err.message}`)
}

const metadata = {
  version,
  sha256: actual,
  source: `https://github.com/yt-dlp/yt-dlp/releases/tag/${version}`,
  updatedAt: new Date().toISOString(),
}

await writeFile(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`, 'utf8')
console.log(`[yt-dlp:update] ${version} instalado (${actual.slice(0, 12)}…)`)
