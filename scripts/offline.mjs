// Conserve une seule copie de chaque ressource, y compris les poses réutilisées.
import { readFileSync, writeFileSync } from 'node:fs'
import { gameFiles } from '../src/data/pack.ts'
const html = readFileSync('dist/index.html', 'utf8')
function inline(file) {
  const ext = file.split('.').pop().toLowerCase()
  const mime =
    {
      woff: 'font/woff',
      woff2: 'font/woff2',
      mp3: 'audio/mpeg',
      ogg: 'audio/ogg',
      wav: 'audio/wav',
      jpg: 'image/jpeg',
    }[ext] ?? 'image/' + ext
  return 'data:' + mime + ';base64,' + readFileSync('dist/' + file.replace(/^\.?\//, ''), 'base64')
}
const licences = ['react', 'react-dom', 'scheduler', '@fontsource/alegreya', '@fontsource/cinzel']
  .map((name) => name + '\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n')
const file = 'dist/vespera-base/manifest.json'

const manifest = JSON.parse(readFileSync(file, 'utf8'))
const files = gameFiles(manifest, JSON.parse(readFileSync('dist/vespera-plus/manifest.json', 'utf8')))
const resources = {}
for (const path of files) resources[path] = inline(path)
const json = JSON.stringify({ resources }).replaceAll('<', '\\u003c')
const embedded = '<script type="application/json" id="vespera-pack">' + json + '</script>'
const page = html
  .replace(
    /<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/,
    (_, path) =>
      '<style>' +
      readFileSync('dist/' + path, 'utf8').replace(
        /(?:\.\.\/assets\/|\.\/|\/assets\/)[\w.-]+\.woff2?/g,
        (font) => inline('assets/' + font.split('/').pop()),
      ) +
      '</style>',
  )
  .replace(
    /<script type="module"[^>]+src="([^"]+)"[^>]*><\/script>/,
    (_, path) =>
      embedded +
      '<script id="vespera-app" type="module">' +
      readFileSync('dist/' + path, 'utf8').replaceAll('</script', '<\\/script') +
      '</script>',
  )
  .replace(
    /<\/body>\s*<\/html>\s*$/i,
    () => '<script type="text/plain" id="licences">' + licences + '</script></body></html>',
  )
writeFileSync('dist/VESPERA.html', page)
