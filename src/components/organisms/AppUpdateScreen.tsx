import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppIcon } from '../atoms/AppIcon';
import { GlassSurface } from '../atoms/GlassSurface';
import { LoggedPressable } from '../atoms/Logged';
import { useColors } from '@/hooks/use-colors';

const copy = {
  loading: ['Abrindo o Órbita', 'Preparando seus círculos.'],
  'storage-error': ['Não foi possível ler os dados', 'Tente abrir a demonstração novamente.'],
  error: ['Não foi possível abrir esta tela', 'Tente novamente.'],
} as const;

export function AppUpdateScreen({
  phase,
  detail,
  onRetry,
  onRestore,
}: {
  phase: keyof typeof copy;
  detail?: string;
  onRetry?: () => void;
  onRestore?: () => void;
}) {
  const colors = useColors();
  const [title, subtitle] = copy[phase];
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} accessibilityViewIsModal>
      <ScrollView contentContainerStyle={styles.content} bounces={false}>
        <Image
          source={require('../../../assets/images/orbita/splash-icon.png')}
          style={styles.mark}
          resizeMode="contain"
          accessibilityLabel="Órbita"
        />
        <View style={styles.status} accessibilityLiveRegion="polite">
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{detail || subtitle}</Text>
        </View>

        {phase === 'loading' ? (
          <ActivityIndicator color={colors.accent} accessibilityLabel={title} />
        ) : null}
        <View style={styles.actions}>
          {onRetry ? (
            <LoggedPressable
              onPress={onRetry}
              accessibilityRole="button"
              accessibilityLabel="Tentar novamente"
            >
              <GlassSurface glass="regular" isInteractive style={styles.retry}>
                <AppIcon name="refresh" size={20} />
                <Text style={[styles.actionText, { color: colors.text }]}>Tentar novamente</Text>
              </GlassSurface>
            </LoggedPressable>
          ) : null}

          {onRestore ? (
            <LoggedPressable
              onPress={onRestore}
              accessibilityRole="button"
              accessibilityLabel="Restaurar exemplos"
              style={styles.continue}
            >
              <Text style={[styles.continueText, { color: colors.textSecondary }]}>Restaurar exemplos</Text>
            </LoggedPressable>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#121212',
    zIndex: 1000,
  },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 28, gap: 28 },
  mark: { width: 120, height: 120 },
  status: { width: '100%', maxWidth: 360, alignItems: 'center', gap: 10 },
  title: { color: '#FFFFFF', fontWeight: '600', fontSize: 22, textAlign: 'center' },
  subtitle: { color: '#B7BAC0', fontSize: 15, lineHeight: 22, textAlign: 'center' },
  actions: { alignItems: 'center', gap: 12, minHeight: 100, maxWidth: '100%' },
  retry: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 28,
  },
  actionText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600', flexShrink: 1 },
  continue: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  continueText: { color: '#B7BAC0', fontSize: 15, flexShrink: 1 },
});
