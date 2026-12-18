import type { ReactNode } from 'react';
import { AppText as T } from '../atoms/AppText';
import { useColors } from '@/hooks/use-colors';
import { AppIcon as Icon, type AppIconName as IconName } from '../atoms/AppIcon';
import { Hit } from '../atoms/Hit';
import { Switch, View } from 'react-native';
import { row } from '../common/layout';
import { Mark } from '../atoms/Mark';
import { Metrics, Spacing } from '@/constants/theme';
export function SettingsRow({
  name,
  title,
  sub,
  children,
  icon,
  action,
  toggle,
  color,
  selected,
}: {
  name?: IconName;
  title: string;
  sub?: string;
  children?: ReactNode;
  icon?: ReactNode;
  action?: () => void;
  toggle?: [boolean, (b: boolean) => void];
  color?: string;
  selected?: boolean;
}) {
  const c = useColors();
  const body = (
    <View style={[row, { gap: Spacing.three, minHeight: Metrics.rowMinHeight, paddingVertical: 10 }]}>
      {icon ?? (name && <Mark name={name} color={color} />)}
      <View style={{ flex: 1, gap: 2 }}>
        <T variant="value" style={{ fontSize: 15 }} color={color ?? c.text}>
          {title}
        </T>
        {!!sub && (
          <T variant="secondary" style={{ fontSize: 13, lineHeight: 18 }}>
            {sub}
          </T>
        )}
      </View>
      {children}
      {toggle ? (
        <Switch
          accessibilityLabel={title}
          value={toggle[0]}
          onValueChange={toggle[1]}
          trackColor={{ true: '#7551ec', false: c.border }}
        />
      ) : selected ? (
        <Icon name="check" color={c.accent} />
      ) : action ? (
        <Icon name="right" size={15} color={c.textSecondary} />
      ) : null}
    </View>
  );
  return action ? (
    <Hit accessibilityLabel={title} accessibilityState={{ selected: !!selected }} onPress={action}>
      {body}
    </Hit>
  ) : (
    body
  );
}
