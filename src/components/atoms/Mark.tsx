import { AppIcon as Icon, type AppIconName as IconName } from '../atoms/AppIcon';
import { useColors } from '@/hooks/use-colors';
import { View } from 'react-native';
import { middle } from '../common/layout';
export function Mark({ name, color, size = 40 }: { name: IconName; color?: string; size?: number }) {
  const c = useColors();
  return (
    <View
      style={[
        middle,
        {
          width: size,
          height: size,
          borderRadius: size * 0.37,
          backgroundColor: color ? color + '18' : c.tint,
        },
      ]}
    >
      <Icon name={name} color={color ?? c.accent} size={size * 0.51} />
    </View>
  );
}
