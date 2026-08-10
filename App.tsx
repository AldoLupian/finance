import React, { useCallback } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts as usePublicSans,
  PublicSans_400Regular,
  PublicSans_500Medium,
  PublicSans_600SemiBold,
  PublicSans_700Bold,
} from '@expo-google-fonts/public-sans';
import {
  useFonts as useIbmPlexMono,
  IBMPlexMono_400Regular,
  IBMPlexMono_500Medium,
} from '@expo-google-fonts/ibm-plex-mono';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { AppProvider } from './src/context/AppContext';
import { navigationRef, RootDrawerParamList, SCREEN_TITLES } from './src/navigation';
import { DrawerContent } from './src/components/DrawerContent';
import { SheetsRoot } from './src/sheets/SheetsRoot';
import { colors } from './src/theme';
import AuthScreen from './src/screens/AuthScreen';

import DashboardScreen from './src/screens/DashboardScreen';
import TransactionsScreen from './src/screens/TransactionsScreen';
import StatementsScreen from './src/screens/StatementsScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import BanksScreen from './src/screens/BanksScreen';
import SettingsScreen from './src/screens/SettingsScreen';

SplashScreen.preventAutoHideAsync().catch(() => {});

const Drawer = createDrawerNavigator<RootDrawerParamList>();

function MainApp() {
  return (
    <AppProvider>
      <NavigationContainer ref={navigationRef}>
        <Drawer.Navigator
          initialRouteName="Dashboard"
          screenOptions={{ headerShown: false, drawerStyle: { width: 278, backgroundColor: colors.appBg } }}
          drawerContent={(props) => <DrawerContent {...props} />}
        >
          <Drawer.Screen name="Dashboard" component={DashboardScreen} options={{ title: SCREEN_TITLES.Dashboard }} />
          <Drawer.Screen name="Transactions" component={TransactionsScreen} options={{ title: SCREEN_TITLES.Transactions }} />
          <Drawer.Screen name="Statements" component={StatementsScreen} options={{ title: SCREEN_TITLES.Statements }} />
          <Drawer.Screen name="History" component={HistoryScreen} options={{ title: SCREEN_TITLES.History }} />
          <Drawer.Screen name="Banks" component={BanksScreen} options={{ title: SCREEN_TITLES.Banks }} />
          <Drawer.Screen name="Settings" component={SettingsScreen} options={{ title: SCREEN_TITLES.Settings }} />
        </Drawer.Navigator>
      </NavigationContainer>
      <SheetsRoot />
    </AppProvider>
  );
}

function Root() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.appBg }}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  return session ? <MainApp /> : <AuthScreen />;
}

export default function App() {
  const [sansLoaded] = usePublicSans({
    PublicSans_400Regular,
    PublicSans_500Medium,
    PublicSans_600SemiBold,
    PublicSans_700Bold,
  });
  const [monoLoaded] = useIbmPlexMono({ IBMPlexMono_400Regular, IBMPlexMono_500Medium });

  const onLayout = useCallback(async () => {
    if (sansLoaded && monoLoaded) await SplashScreen.hideAsync();
  }, [sansLoaded, monoLoaded]);

  if (!sansLoaded || !monoLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayout}>
      <SafeAreaProvider>
        <AuthProvider>
          <Root />
          <StatusBar style="dark" />
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
