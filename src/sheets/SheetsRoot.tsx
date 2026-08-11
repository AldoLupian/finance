import React from 'react';
import { BottomSheet } from '../components/BottomSheet';
import { useApp } from '../context/AppContext';
import { CategorySheet } from './CategorySheet';
import { CategoryDetailSheet } from './CategoryDetailSheet';
import { AddBankSheet } from './AddBankSheet';
import { UploadSheet } from './UploadSheet';
import { UserMenuSheet } from './UserMenuSheet';
import { MonthSheet } from './MonthSheet';

export function SheetsRoot() {
  const app = useApp();
  const sheet = app.state.sheet;

  return (
    <BottomSheet visible={!!sheet} onClose={app.closeAll}>
      {sheet === 'cat' && <CategorySheet />}
      {sheet === 'catDetail' && <CategoryDetailSheet />}
      {sheet === 'add' && <AddBankSheet />}
      {sheet === 'upload' && <UploadSheet />}
      {sheet === 'userMenu' && <UserMenuSheet />}
      {sheet === 'month' && <MonthSheet />}
    </BottomSheet>
  );
}
