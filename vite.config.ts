import { readFileSync, statSync } from 'node:fs'
import { allFiles } from './src/data/pack.ts'
const manifest = JSON.parse(readFileSync('public/vespera-base/manifest.json', 'utf8'))
const plus = JSON.parse(readFileSync('public/vespera-plus/manifest.json', 'utf8'))
const hub = JSON.parse(readFileSync('public/vespera-hub/manifest.json', 'utf8'))
const bc = JSON.parse(readFileSync('public/vespera-bc/manifest.json', 'utf8'))
for (const path of [...allFiles(manifest, plus, hub, bc), hub.license])
  if (!statSync('public/' + path).size) throw new Error(path)
export default {
  base: './',
  define: {
    'import.meta.env.VESPERA_MANIFEST': JSON.stringify(manifest),
    'import.meta.env.VESPERA_HUB': JSON.stringify(hub),
    'import.meta.env.VESPERA_PLUS': JSON.stringify(plus),
    'import.meta.env.VESPERA_BC': JSON.stringify(bc),
  },
}
