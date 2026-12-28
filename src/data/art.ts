import { type Id } from './units.ts'
// Coordonnées de la scène en 1536 × 864. Chaque fichier est autonome.
export const art = {
  backdrop: '/art/hall.webp',
  atlas: '/art/spells.webp',
  actors: {
    lilith: { body: '/art/lilith.webp', portrait: '/art/lilith-face.png' },
    soren: { body: '/art/soren.webp', portrait: '/art/soren-face.png' },
    elowen: { body: '/art/elowen.webp', portrait: '/art/elowen-face.png' },
    varek: { body: '/art/varek.webp', portrait: '/art/varek-face.png' },
    roi: { body: '/art/roi.webp', portrait: '/art/roi-face.png' },
  },
}
export const layout: Record<Id, { x: number; offset: number; height: number }> = {
  elowen: { x: 149, offset: -93, height: 302 },
  soren: { x: 313, offset: -90, height: 268 },
  lilith: { x: 462, offset: -106, height: 254 },
  varek: { x: 633, offset: -115, height: 252 },
  roi: { x: 1195, offset: -280, height: 512 },
}
