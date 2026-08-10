export type Bank = {
  name: string;
  mono: string;
  tile: string;
  inc: number;
  exp: number;
  tx: number;
};

export type TxRaw = [date: string, desc: string, bank: string, cat: string, amt: number];

export type HistEntry = { inc: number; exp: number; tx: number; prev: string | null };

export const BANKS: Bank[] = [
  { name: 'BBVA', mono: 'BB', tile: '#3C5A73', inc: 42500, exp: 28340.5, tx: 84 },
  { name: 'Santander', mono: 'SA', tile: '#8A4A46', inc: 12000, exp: 9872.3, tx: 41 },
  { name: 'Nu', mono: 'NU', tile: '#6B4E7A', inc: 3200, exp: 6415.8, tx: 63 },
  { name: 'HSBC', mono: 'HS', tile: '#4A5B4E', inc: 8600, exp: 5120.4, tx: 29 },
];

export const CATS: [string, number][] = [
  ['Vivienda', 14200],
  ['Alimentos', 9860.4],
  ['Transporte', 5240.1],
  ['Servicios', 4310],
  ['Compras', 4120.75],
  ['Entretenimiento', 3180],
  ['Viajes', 2980],
  ['Salud', 2640],
  ['Suscripciones', 1398],
  ['Otros', 1199],
  ['Comisiones', 620.75],
];

export const CAT_LIST: string[] = [
  'Alimentos', 'Transporte', 'Vivienda', 'Servicios', 'Entretenimiento', 'Compras',
  'Salud', 'Educación', 'Suscripciones', 'Comisiones', 'Viajes', 'Salario',
  'Transferencias', 'Inversiones', 'Otros',
];

export const TX: TxRaw[] = [
  ['28 ago', 'Nómina — Grupo Alvear', 'BBVA', 'Salario', 21250],
  ['27 ago', 'Supermercado La Comer', 'BBVA', 'Alimentos', -1842.3],
  ['26 ago', 'Renta departamento', 'BBVA', 'Vivienda', -14200],
  ['25 ago', 'Uber viaje', 'Nu', 'Transporte', -186.5],
  ['24 ago', 'CFE recibo bimestral', 'Santander', 'Servicios', -1310],
  ['23 ago', 'Spotify Premium', 'Nu', 'Suscripciones', -129],
  ['22 ago', 'Transferencia recibida M. Cortés', 'Santander', 'Transferencias', 4500],
  ['21 ago', 'Farmacia San Pablo', 'HSBC', 'Salud', -640],
  ['20 ago', 'Cinépolis Andares', 'Nu', 'Entretenimiento', -380],
  ['19 ago', 'Amazon MX', 'Nu', 'Compras', -1249.9],
  ['18 ago', 'Comisión por manejo de cuenta', 'HSBC', 'Comisiones', -220.75],
  ['16 ago', 'Rendimientos Cetes', 'HSBC', 'Inversiones', 1860],
  ['15 ago', 'Nómina — Grupo Alvear', 'BBVA', 'Salario', 21250],
  ['14 ago', 'Gasolina Mobil', 'Santander', 'Transporte', -980],
  ['12 ago', 'Vuelo Volaris GDL–MTY', 'HSBC', 'Viajes', -2980],
  ['10 ago', 'Restaurante Hueso', 'Santander', 'Alimentos', -1560],
  ['09 ago', 'SPEI enviado — Ref 88213', 'BBVA', 'Otros', -450],
  ['08 ago', 'Cargo comercio no identificado', 'Nu', 'Otros', -312.5],
];

export const HIST: Record<string, HistEntry> = {
  Agosto: { inc: 66300, exp: 49749, tx: 217, prev: 'julio' },
  Julio: { inc: 61800, exp: 52310.2, tx: 231, prev: 'junio' },
  Junio: { inc: 59400, exp: 47980.6, tx: 198, prev: 'mayo' },
};

export const HIST_PREV: Record<string, string | null> = {
  Agosto: 'Julio',
  Julio: 'Junio',
  Junio: null,
};

export const MONTH_OPTIONS: [string, string][] = [
  ['Agosto 2026', '4 bancos'],
  ['Julio 2026', '4 bancos'],
  ['Junio 2026', '3 bancos'],
];
