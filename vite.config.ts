import { readFileSync } from 'node:fs'
import { combatFiles } from './src/data/pack.ts'

const manifest = JSON.parse(readFileSync('public/vespera/manifest.json', 'utf8'))
combatFiles(manifest)
export default { define: { 'import.meta.env.VESPERA_MANIFEST': JSON.stringify(manifest) } }
