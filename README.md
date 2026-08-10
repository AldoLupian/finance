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

## A note on native dependency versions

`react-native-gesture-handler`, `react-native-reanimated`, `react-native-worklets`,
`react-native-screens`, and `react-native-safe-area-context` are pinned to **exact**
versions (no `^`) matching what this Expo SDK's Expo Go app has natively compiled in
(see `node_modules/expo/bundledNativeModules.json`). If a normal `npm install` is
allowed to drift these to newer majors/minors — e.g. gesture-handler v3, which Expo Go
doesn't have built in yet — the app crashes at runtime on device with `undefined is not
a function` in gesture-handler's `installUIRuntimeBindings`, even though it builds and
looks fine in a web bundle. If you outgrow Expo Go and switch to a custom dev client
(`expo-dev-client` / `expo run:android`), these can be unpinned and upgraded freely.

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
