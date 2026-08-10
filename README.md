# Finanzas

Mobile-first personal finance app for Mexico (MXN), built with Expo / React Native.

Implements the design handed off from Claude Design (`Finanzas.dc.html`): drawer navigation,
dashboard with horizontal category bars, transactions with search/filter/sort, per-bank
statement uploads with a simulated pick → processing → OCR → review → done flow, a bank
management screen, month-over-month history with a custom month comparison, and settings.

## Run it

```bash
npm install
npm run web    # or: npm run ios / npm run android
```

## Structure

```
App.tsx                 entry point: fonts, navigation, providers
src/
  theme.ts               colors, fonts, radii
  data.ts                 mock banks, categories, transactions, history
  navigation.ts            drawer routes
  context/AppContext.tsx  app state and business logic
  components/              shared UI (header, drawer, bottom sheet, chips, cards)
  screens/                  Dashboard, Transactions, Statements, Banks, History, Settings
  sheets/                    Month, Category, CategoryDetail, AddBank, Upload
```
