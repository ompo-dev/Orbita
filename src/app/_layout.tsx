import { useEffect } from 'react';
import { View, AppState, Alert } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, DefaultTheme, DarkTheme, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { installErrorLogging, log } from '@/core/log';
import { installDefaultFontFamily, useAppFonts } from '@/core/fonts';
import { expire } from '@/domains/model';
import { useApp, boot, commit, restore } from '@/store/store';
import { useColors } from '@/hooks/use-colors';
import { AppUpdateScreen } from '@/components/organisms/AppUpdateScreen';
import { Toast } from '@/components/organisms/Toast';
import AppTabs from '@/components/AppTabs';
import { SettingsModalHost } from '@/components/settings/SettingsModalHost';

installErrorLogging();
installDefaultFontFamily();
void SplashScreen.preventAutoHideAsync().catch(() => {});
function showContent() {
  void SplashScreen.hideAsync().catch(() => {});
}

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    log.error('root', error);
    showContent();
  }, [error]);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppUpdateScreen phase="error" detail={error.message} onRetry={retry} />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function confirmReset() {
  Alert.alert('Restaurar demonstração?', 'Os dados locais do Órbita serão substituídos pelos exemplos.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Restaurar', style: 'destructive', onPress: restore },
  ]);
}

export default function RootLayout() {
  const c = useColors(),
    ready = useApp((s) => s.ready),
    error = useApp((s) => s.error),
    modal = useApp((s) => s.stack.length > 0);
  const fontsLoaded = useAppFonts();
  const baseTheme = c.dark ? DarkTheme : DefaultTheme;
  const theme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      background: c.background,
      card: c.background,
      text: c.text,
      border: c.border,
      primary: c.accent,
    },
  };
  useEffect(() => {
    boot();
  }, []);
  useEffect(() => {
    if (!ready) return;
    const check = () => commit((s) => expire(s));
    const t = setInterval(check, 30000),
      sub = AppState.addEventListener('change', (v) => {
        if (v === 'active') check();
      });
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [ready]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.background }}>
      <SafeAreaProvider>
        <ThemeProvider value={theme}>
          <StatusBar style={c.dark ? 'light' : 'dark'} />
          <View style={{ flex: 1, backgroundColor: c.background }} onLayout={showContent}>
            {error ? (
              <AppUpdateScreen
                phase="storage-error"
                detail={error}
                onRetry={boot}
                onRestore={confirmReset}
              />
            ) : !ready || !fontsLoaded ? (
              <AppUpdateScreen phase="loading" />
            ) : (
              <>
                <AppTabs />
                <SettingsModalHost />
                {!modal && <Toast />}
              </>
            )}
          </View>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
