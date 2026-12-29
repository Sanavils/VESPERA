export const buildings = {
  archives: ['Archives', 29, 24, 'M3 5q5-2 9 2 4-4 9-2v14q-5-2-9 1-4-3-9-1zM12 7v13'],
  forge: ['Forge', 15, 43, 'm5 17 10-10m-5-2 3-3 9 9-3 3zM3 20h17'],
  taverne: ['Taverne', 17, 70, 'M4 5h12v15H4zM16 8h4q4 5 0 8h-4M8 9v7m4-7v7'],
  portail: ['Grand portail', 58, 22, 'M3 21v-9Q3 5 12 2q9 3 9 10v9M7 21v-9q0-4 5-6 5 2 5 6v9M2 21h20'],
  astres: ['Observatoire', 85, 36, 'M12 2l2 7 8 3-8 2-2 8-2-8-8-2 8-3zM4 3l2 2m12 13 2 2M4 21l2-2M19 5l2-2'],
  marche: ['Marché', 84, 70, 'M3 10h18l-3-6H6zM5 10v10h14V10M10 20v-6h4v6M9 10l1-6m5 6-1-6'],
} as const
export const icons = {
  son: 'M3 9h4l5-5v16l-5-5H3zM16 8q5 4 0 8M19 5q7 7 0 14',
  muet: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  reglage: 'M4 6h16M4 12h16M4 18h16M9 3v6m6 0v6m-7 0v6',
  plein: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
} as const
export const tasks = [
  'Lire le registre des Archives',
  'Choisir un guide à la Taverne',
  'Choisir une offrande au Marché',
  'Graver le sceau à la Forge',
  'Aligner les astres à l’Observatoire',
  'Révéler l’inscription du Grand portail',
  'Relire le souvenir au Grand portail',
] as const
