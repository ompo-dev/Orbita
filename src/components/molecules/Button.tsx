import { useColors } from '@/hooks/use-colors';
import { AppIcon as Icon, type AppIconName as IconName } from '../atoms/AppIcon';
import { AppText as T } from '../atoms/AppText';
import { Hit } from '../atoms/Hit';
import { row, middle } from '../common/layout';
import { Radii } from '@/constants/theme';
export function Button({
  title,
  onPress,
  icon,
  secondary,
  danger,
  disabled,
}: {
  title: string;
  onPress: () => void;
  icon?: IconName;
  secondary?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  const c = useColors(),
    fg = secondary ? (danger ? c.danger : c.accent) : 'white';
  return (
    <Hit
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={title}
      style={[
        row,
        middle,
        {
          backgroundColor: secondary ? (danger ? c.danger + '14' : c.tint) : danger ? '#CB2850' : '#6841DF',
          borderRadius: Radii.xl,
          minHeight: 52,
          gap: 9,
          paddingHorizontal: 14,
          paddingVertical: 9,
        },
      ]}
    >
      {icon && <Icon name={icon} color={fg} size={19} />}
      <T variant="value" color={fg} style={{ textAlign: 'center' }}>
        {title}
      </T>
    </Hit>
  );
}
