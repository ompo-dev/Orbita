import type { ReactNode } from 'react';
import { useColors } from '@/hooks/use-colors';
import { Platform, type StyleProp, type ViewStyle } from 'react-native';
import { GlassSurface } from './GlassSurface';
import { Radii } from '@/constants/theme';
export function Glass({
  children,
  style,
  r = Radii.xl,
  interactive = false,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  r?: number;
  interactive?: boolean;
}) {
  const c = useColors();
  return (
    <GlassSurface
      isInteractive={interactive}
      tintColor={c.dark ? '#14182F55' : '#FFFFFF70'}
      style={[
        { borderRadius: r, overflow: 'hidden', borderCurve: 'continuous' },
        Platform.OS === 'web' && {
          backgroundColor: c.glass,
          borderColor: c.dark ? '#ffffff28' : '#ffffffde',
          borderWidth: 1,
        },
        style,
      ]}
    >
      {children}
    </GlassSurface>
  );
}
