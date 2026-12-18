import React, { useEffect } from 'react';
import { View, ActivityIndicator, AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Poppins_400Regular } from '@expo-google-fonts/poppins/400Regular';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';
import { Poppins_800ExtraBold } from '@expo-google-fonts/poppins/800ExtraBold';
import { expire } from '@/domains/model';
import { useApp, boot, commit, restore } from '@/store/store';
import { Button, T, Toast, useColors, middle } from '@/components/ui';
import AppTabs from '@/components/AppTabs';
import { Dialogs } from '@/components/Dialogs';
export default function Root() {
  const c = useColors(),
    ready = useApp((s) => s.ready),
    error = useApp((s) => s.error),
    modal = useApp((s) => s.stack.length > 0);
  const [loaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
  });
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
      <StatusBar style={c.dark ? 'light' : 'dark'} />
      {error ? (
        <View style={[middle, { flex: 1, gap: 18, padding: 26 }]}>
          <T>{error}</T>
          <Button title="Tentar de novo" onPress={boot} />
          <Button secondary title="Restaurar exemplos" onPress={restore} />
        </View>
      ) : ready && (loaded || fontError) ? (
        <>
          <AppTabs />
          <Dialogs />
          {!modal && <Toast />}
        </>
      ) : (
        <View style={[middle, { flex: 1 }]}>
          <ActivityIndicator color={c.accent} />
        </View>
      )}
    </GestureHandlerRootView>
  );
}
