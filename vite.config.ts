import { readFileSync, statSync } from 'node:fs'
import { gameFiles } from './src/data/pack.ts'
const manifest = JSON.parse(readFileSync('public/vespera-base/manifest.json', 'utf8'))
const plus = JSON.parse(readFileSync('public/vespera-plus/manifest.json', 'utf8'))
for (const path of gameFiles(manifest, plus)) if (!statSync('public/' + path).size) throw new Error(path)
export default {
  base: './',
  define: {
    'import.meta.env.VESPERA_MANIFEST': JSON.stringify(manifest),
    'import.meta.env.VESPERA_PLUS': JSON.stringify(plus),
  },
}
