import { Slot, router, usePathname } from 'expo-router';
import { View } from 'react-native';
import { useApp } from '@/store/store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { T, row, Hit, Icon, Glass, useColors, lift, middle } from './ui';
const tabs = [
  ['/', 'pin', 'Círculos'],
  ['/direcao', 'car', 'Direção'],
  ['/protecao', 'shield', 'Proteção'],
  ['/plano', 'plan', 'Assinatura'],
] as const;
export default function AppTabs() {
  const path = usePathname(),
    hidden = useApp((s) => !!s.focus),
    c = useColors(),
    i = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <Slot />
      {!hidden && (
        <View style={[lift, { position: 'absolute', bottom: Math.max(12, i.bottom), left: 13, right: 13 }]}>
          <Glass r={36} style={[row, { padding: 5 }]}>
            {tabs.map(([url, icon, title]) => (
              <Hit
                key={url}
                accessibilityRole="tab"
                accessibilityState={{ selected: path === url }}
                onPress={() => router.navigate(url)}
                style={[
                  middle,
                  {
                    gap: 3,
                    backgroundColor: path === url ? c.accent + '1c' : 'transparent',
                    flex: 1,
                    borderRadius: 31,
                    height: 55,
                  },
                ]}
              >
                <Icon name={icon} size={22} color={path === url ? c.accent : c.text} />
                <T variant="caption" style={{ fontSize: 11 }} color={path === url ? c.accent : c.text}>
                  {title}
                </T>
              </Hit>
            ))}
          </Glass>
        </View>
      )}
    </View>
  );
}
