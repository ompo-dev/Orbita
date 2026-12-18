import { AppText as T } from '../atoms/AppText';
import { useColors } from '@/hooks/use-colors';
import { View } from 'react-native';
import { row } from '../common/layout';
export function Battery({ level }: { level: number }) {
  const c = useColors(),
    low = level <= 15;
  return (
    <View style={[row, { gap: 5 }]}>
      <View
        style={{
          borderRadius: 4,
          borderWidth: 1.4,
          borderColor: c.textSecondary,
          width: 21,
          height: 12,
          padding: 1.5,
        }}
      >
        <View
          style={{
            height: '100%',
            borderRadius: 1,
            width: (Math.max(11, level) + '%') as `${number}%`,
            backgroundColor: low ? c.danger : c.good,
          }}
        />
        <View
          style={{
            position: 'absolute',
            right: -3.5,
            top: 2.5,
            width: 1.8,
            height: 4.5,
            borderRadius: 1,
            backgroundColor: c.textSecondary,
          }}
        />
      </View>
      <T variant="caption" color={low ? c.danger : c.textSecondary}>
        {level}%
      </T>
    </View>
  );
}
