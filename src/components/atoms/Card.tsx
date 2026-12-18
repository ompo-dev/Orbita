import type { ReactNode } from 'react';
import { useColors } from '@/hooks/use-colors';
import { View, StyleSheet, type ViewStyle, type StyleProp } from 'react-native';
import { Radii, Spacing } from '@/constants/theme';
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <View
      style={[
        {
          paddingHorizontal: Spacing.four,
          paddingVertical: 5,
          borderRadius: Radii.lg,
          borderCurve: 'continuous',
          backgroundColor: c.surface,
          borderColor: c.border,
          borderWidth: StyleSheet.hairlineWidth,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
