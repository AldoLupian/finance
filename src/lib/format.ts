export function n(v: number) {
  return v.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export function money(v: number) {
  return '$' + n(Math.abs(v));
}
export function signed(v: number) {
  return (v < 0 ? '−$' : '+$') + n(Math.abs(v));
}
export function pctDelta(current: number, previous: number) {
  return previous ? ((current - previous) / Math.abs(previous)) * 100 : 0;
}
export function deltaText(pct: number) {
  return (pct >= 0 ? '+' : '−') + Math.abs(pct).toFixed(1) + '%';
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
export function monthName(month: number) {
  return MONTH_NAMES[month - 1] ?? String(month);
}
export function monthLabel(year: number, month: number) {
  return `${monthName(month)} ${year}`;
}
