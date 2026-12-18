import type { ReactNode } from 'react';
import { Platform, type StyleProp, type ViewStyle, type PressableProps } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LoggedPressable } from './Logged';
import { own } from '@/domains/model';
import { get } from '@/store/store';
export function pulse() {
  if (Platform.OS === 'ios' && own(get().data).prefs.vibrate) void Haptics.selectionAsync().catch(() => {});
}
type HitProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};
export function Hit({ children, style, onPress, ...props }: HitProps) {
  return (
    <LoggedPressable
      diagnosticLabel={props.testID ?? 'tap'}
      accessibilityRole="button"
      {...props}
      onPress={(e) => {
        if (onPress) {
          pulse();
          onPress(e);
        }
      }}
      style={({ pressed }) => [style, pressed && { opacity: 0.7 }, props.disabled && { opacity: 0.53 }]}
    >
      {children}
    </LoggedPressable>
  );
}
