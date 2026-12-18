import { useColors } from '@/hooks/use-colors';
import { Hit } from '../atoms/Hit';
import { AppText as T } from '../atoms/AppText';
import { row, middle } from '../common/layout';
import { View } from 'react-native';
import { Metrics, Radii } from '@/constants/theme';
export function SegmentedControl({
  list,
  selected,
  onSelect,
}: {
  list: string[];
  selected: string;
  onSelect: (i: number) => void;
}) {
  const c = useColors();
  return (
    <View style={[row, { gap: 8, flexWrap: 'wrap' }]}>
      {list.map((t, i) => (
        <Hit
          key={i}
          accessibilityState={{ selected: t === selected }}
          style={[
            middle,
            {
              paddingHorizontal: 14,
              minHeight: Metrics.iconButton,
              borderRadius: Radii.pill,
              backgroundColor: t === selected ? '#6942db' : c.soft,
            },
          ]}
          onPress={() => onSelect(i)}
        >
          <T variant="label" color={t === selected ? 'white' : c.text}>
            {t}
          </T>
        </Hit>
      ))}
    </View>
  );
}
