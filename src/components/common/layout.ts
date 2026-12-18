import { Platform, type ViewStyle } from 'react-native';
export const row = { flexDirection: 'row', alignItems: 'center' } as const;
export const middle = { justifyContent: 'center', alignItems: 'center' } as const;
export const lift: ViewStyle =
  Platform.OS === 'web'
    ? { boxShadow: '0px 3px 14px #15173727' }
    : {
        shadowOpacity: 0.16,
        shadowRadius: 11,
        shadowOffset: { width: 0, height: 3 },
        shadowColor: '#120f2d',
      };
