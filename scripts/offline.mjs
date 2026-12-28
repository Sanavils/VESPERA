// Rend la sortie Vite autonome pour une ouverture directe en file://.
import { readFileSync, writeFileSync } from 'node:fs'
const html = readFileSync('dist/index.html', 'utf8')
function inline(file) {
  const ext = file.split('.').pop()
  const mime = ['woff', 'woff2'].includes(ext) ? 'font/' : 'image/'
  return 'data:' + mime + ext + ';base64,' + readFileSync('dist' + file, 'base64')
}
const licences = ['react', 'react-dom', 'scheduler', '@fontsource/alegreya', '@fontsource/cinzel']
  .map((name) => name + '\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n')
const page = html
  .replace(
    /<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/,
    (_, path) =>
      '<style>' +
      readFileSync('dist' + path, 'utf8').replace(/\/assets\/[\w.-]+\.woff2?/g, inline) +
      '</style>',
  )
  .replace(
    /<script type="module"[^>]+src="([^"]+)"[^>]*><\/script>/,
    (_, path) =>
      '<script type="module">' +
      readFileSync('dist' + path, 'utf8')
        .replace(/\/art\/[\w-]+\.(?:png|webp)/g, inline)
        .replaceAll('</script', '<\\/script') +
      '</script>',
  )
writeFileSync('dist/VESPERA.html', page + '\n<!--\n' + licences + '\n-->')
