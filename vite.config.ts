import { existsSync, readFileSync } from 'node:fs'
const file = 'public/vespera/manifest.json'
export default {
  define: {
    'import.meta.env.VESPERA_MANIFEST': existsSync(file)
      ? JSON.stringify(JSON.parse(readFileSync(file, 'utf8')))
      : 'null',
  },
}
