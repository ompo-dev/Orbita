import { useApp } from '@/store/store';
import { useColorScheme } from 'react-native';
import { light, dark } from '@/constants/theme';
export function useColors() {
  const scheme = useColorScheme(),
    style = useApp((s) => s.data.style);
  return style === 'night' || (style === 'auto' && scheme === 'dark') ? dark : light;
}
