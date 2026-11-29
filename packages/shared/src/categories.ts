export const CATEGORIES = [
  'Desayuno',
  'Entrada',
  'Plato principal',
  'Guarnición',
  'Ensalada',
  'Sopa',
  'Postre',
  'Snack',
  'Salsa',
  'Bebida',
  'Sin TACC',
  'Vegano',
  'Vegetariano',
] as const

export type Category = (typeof CATEGORIES)[number]

export const UNITS = [
  'unid',
  'ml',
  'l',
  'g',
  'kg',
  'cucharadita',
  'cucharada',
  'pizca',
  'taza',
  'a gusto',
] as const

export type Unit = (typeof UNITS)[number]
