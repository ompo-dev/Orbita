import { useColors } from '@/hooks/use-colors';
import { AppIcon as Icon, type AppIconName as IconName } from '../atoms/AppIcon';
import { AppText as T } from '../atoms/AppText';
import { Hit } from '../atoms/Hit';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { lift, row, middle } from '../common/layout';
import { Glass } from '../atoms/Glass';
import { Metrics } from '@/constants/theme';
export function FloatingButton({
  name,
  label,
  onPress,
  caption,
  badge,
  color,
  size = Metrics.iconButton,
  style,
}: {
  name: IconName;
  label: string;
  onPress: () => void;
  caption?: string;
  badge?: number;
  color?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  return (
    <Hit style={[lift, { borderRadius: size / 2 }, style]} onPress={onPress} accessibilityLabel={label}>
      <Glass
        r={size / 2}
        interactive
        style={[row, middle, { height: size, minWidth: size, paddingHorizontal: caption ? 15 : 0, gap: 7 }]}
      >
        <Icon name={name} color={color} size={caption ? 19 : 22} />
        {caption && (
          <T variant="label" color={color ?? c.text} numberOfLines={1}>
            {caption}
          </T>
        )}
      </Glass>
      {!!badge && (
        <View
          style={[
            middle,
            {
              position: 'absolute',
              right: -3,
              top: -4,
              backgroundColor: '#cc286a',
              borderRadius: 12,
              minWidth: 21,
              height: 21,
              borderWidth: 1.5,
              borderColor: '#fff',
            },
          ]}
        >
          <T color="white" variant="caption">
            {badge}
          </T>
        </View>
      )}
    </Hit>
  );
}
