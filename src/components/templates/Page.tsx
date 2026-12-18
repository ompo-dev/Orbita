import type { ReactNode } from 'react';
import { useColors } from '@/hooks/use-colors';
import { AppText as T } from '../atoms/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from 'react-native';
import { LoggedScrollView as ScrollView } from '../atoms/Logged';
import { row } from '../common/layout';
import { ScreenEdgeFade } from '../common/ScreenEdgeFade';
import { Spacing, MaxContentWidth } from '@/constants/theme';
export function Page({
  title,
  sub,
  children,
  action,
}: {
  title: string;
  sub: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const c = useColors(),
    i = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          paddingHorizontal: Spacing.four,
          width: '100%',
          maxWidth: MaxContentWidth,
          alignSelf: 'center',
          paddingTop: i.top + 18,
          paddingBottom: i.bottom + 108,
          gap: 13,
        }}
      >
        <View style={[row, { justifyContent: 'space-between' }]}>
          <T variant="title">{title}</T>
          {action}
        </View>
        <T variant="secondary" style={{ marginTop: -9, marginBottom: 7 }}>
          {sub}
        </T>
        {children}
      </ScrollView>
      <ScreenEdgeFade edge="bottom" height={90} />
    </View>
  );
}
