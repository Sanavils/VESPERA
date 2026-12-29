import { useState } from 'react'
import { validatePack } from '../data/pack.ts'

// Import local du pack dans le HTML autonome. Seuls le manifeste et les
// médias sélectionnés sont décompressés, sans jamais exécuter le contenu du ZIP.
async function openZip(zip: File) {
  const tail = new DataView(await zip.slice(Math.max(0, zip.size - 65557)).arrayBuffer())
  let end = tail.byteLength - 22
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw Error('Fichier ZIP non reconnu')
  const start = tail.getUint32(end + 16, true)
  const central = new DataView(await zip.slice(start, start + tail.getUint32(end + 12, true)).arrayBuffer())
  const files = new Map<string, () => Promise<Blob>>()
  const decoder = new TextDecoder()
  for (let offset = 0; offset < central.byteLength; ) {
    if (central.getUint32(offset, true) !== 0x02014b50) throw Error('Répertoire ZIP illisible')
    const nameSize = central.getUint16(offset + 28, true)
    const name = decoder.decode(new Uint8Array(central.buffer, offset + 46, nameSize)).replaceAll('\\', '/')
    const pos = central.getUint32(offset + 42, true),
      length = central.getUint32(offset + 20, true),
      method = central.getUint16(offset + 10, true)
    offset += 46 + nameSize + central.getUint16(offset + 30, true) + central.getUint16(offset + 32, true)
    if (name.includes('__MACOSX')) continue
    files.set(name, async () => {
      const header = new DataView(await zip.slice(pos, pos + 30).arrayBuffer())
      const from = pos + 30 + header.getUint16(26, true) + header.getUint16(28, true)
      const blob = zip.slice(from, from + length)
      if (!method) return blob
      if (method !== 8) throw Error('Compression ZIP non prise en charge')
      return new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob()
    })
  }
  return files
}
function encode(blob: Blob, path: string) {
  const type = path.split('.').pop()?.toLowerCase()
  const mime =
    ({ mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', jpg: 'image/jpeg' } as Record<string, string>)[
      type!
    ] ?? 'image/' + type
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob.slice(0, blob.size, mime))
  })
}
async function assemble(file: File) {
  const files = await openZip(file)
  const manifestPath =
    [...files.keys()].find((path) => /(^|\/)vespera\/manifest\.json$/i.test(path)) ??
    [...files.keys()].find((path) => /(^|\/)manifest\.json$/i.test(path))
  if (!manifestPath) throw Error('manifest.json introuvable')
  const root = manifestPath.slice(0, -'manifest.json'.length)
  const manifest = JSON.parse(await (await files.get(manifestPath)!()).text())
  const assets = validatePack(manifest)
  const resources: Record<string, string> = {}
  for (const path of new Set(assets.files.values())) {
    const load = files.get(root + path) ?? files.get(path)
    if (!load) throw Error('Fichier absent · ' + path)
    resources[path] = await encode(await load(), path)
  }
  const json = JSON.stringify({ manifest, resources }).replaceAll('<', '\\u003c')
  const code = document.getElementById('vespera-app')!.textContent
  const css = document.querySelector('style')!.textContent
  return new Blob(
    [
      '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>VESPERA · Le Roi sans visage</title><style>',
      css,
      '</style></head><body style="margin:0;background:#0e0819"><div id="root"></div><script type="application/json" id="vespera-pack">',
      json,
      '</script><script type="module" id="vespera-app">',
      code,
      '</script>',
      document.getElementById('licences')!.outerHTML,
      '</body></html>',
    ],
    { type: 'text/html' },
  )
}
export function PackImport() {
  const [message, setMessage] = useState('')
  if (!document.getElementById('vespera-app') || document.getElementById('vespera-pack')) return null
  return (
    <div className="import">
      <label>
        Intégrer le pack de ressources (.zip)
        <input
          type="file"
          accept=".zip"
          onChange={async (event) => {
            const file = event.target.files?.[0]
            if (!file) return
            event.target.value = ''
            setMessage('Lecture locale du pack…')
            try {
              const url = URL.createObjectURL(await assemble(file))
              const link = document.createElement('a')
              link.href = url
              link.download = 'VESPERA-Assets.html'
              link.click()
              setTimeout(() => URL.revokeObjectURL(url), 60000)
              setMessage('Ouvrez VESPERA-Assets.html dans vos téléchargements.')
            } catch (error) {
              setMessage(String(error))
            }
          }}
        />
      </label>
      <div role="status">{message}</div>
    </div>
  )
}
