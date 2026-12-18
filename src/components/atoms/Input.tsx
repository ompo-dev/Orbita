import { useColors } from '@/hooks/use-colors';
import type { TextInputProps } from 'react-native';
import { Fonts, Metrics, Radii, Spacing } from '@/constants/theme';
import { LoggedTextInput } from './Logged';
export function Input(props: TextInputProps) {
  const c = useColors();
  return (
    <LoggedTextInput
      label="input"
      placeholderTextColor={c.textSecondary}
      selectionColor={c.accent}
      accessibilityLabel={props.placeholder}
      maxLength={60}
      {...props}
      style={[
        {
          borderRadius: Radii.md,
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: c.surface,
          color: c.text,
          paddingHorizontal: Spacing.four,
          paddingVertical: 13,
          minHeight: Metrics.control,
          fontSize: 16,
          fontFamily: Fonts.regular,
        },
        props.style,
      ]}
    />
  );
}
