import { createNavigationContainerRef } from '@react-navigation/native';

export type RootDrawerParamList = {
  Dashboard: undefined;
  Transactions: undefined;
  Statements: undefined;
  History: undefined;
  Banks: undefined;
  Settings: undefined;
};

export const SCREEN_TITLES: Record<keyof RootDrawerParamList, string> = {
  Dashboard: 'Resumen',
  Transactions: 'Movimientos',
  Statements: 'Estados de cuenta',
  History: 'Historial',
  Banks: 'Mis bancos',
  Settings: 'Ajustes',
};

export const DRAWER_ITEMS: { route: keyof RootDrawerParamList; label: string }[] = [
  { route: 'Dashboard', label: 'Resumen' },
  { route: 'Transactions', label: 'Movimientos' },
  { route: 'Statements', label: 'Estados de cuenta' },
  { route: 'History', label: 'Historial' },
  { route: 'Banks', label: 'Mis bancos' },
  { route: 'Settings', label: 'Ajustes' },
];

export const navigationRef = createNavigationContainerRef<RootDrawerParamList>();

export function navigate(name: keyof RootDrawerParamList) {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name as never);
  }
}
