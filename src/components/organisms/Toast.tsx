import { AppText as T } from '../atoms/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from 'react-native';
import { useApp } from '@/store/store';
import { lift } from '../common/layout';
export function Toast() {
  const text = useApp((s) => s.toast),
    i = useSafeAreaInsets();
  if (!text) return null;
  return (
    <View
      pointerEvents="none"
      style={[
        lift,
        {
          alignSelf: 'center',
          position: 'absolute',
          top: i.top + 10,
          left: 22,
          right: 22,
          padding: 13,
          borderRadius: 25,
          backgroundColor: '#262339',
          zIndex: 999,
        },
      ]}
    >
      <T accessibilityLiveRegion="polite" variant="label" style={{ textAlign: 'center' }} color="#fff">
        {text}
      </T>
    </View>
  );
}
