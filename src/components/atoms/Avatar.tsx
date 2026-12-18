import { View } from 'react-native';
import { Image } from 'expo-image';
import { people, type Person } from '@/domains/model';
const portraits = {
  me: require('../../../assets/bia.jpg'),
  lia: require('../../../assets/lia.jpg'),
  leo: require('../../../assets/leo.jpg'),
  gui: require('../../../assets/gui.jpg'),
};
export function Avatar({ id, size = 48, ring = false }: { id: Person; size?: number; ring?: boolean }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        borderWidth: ring ? 3 : 0,
        borderColor: '#fff',
        backgroundColor: people[id].color,
      }}
    >
      <Image source={portraits[id]} style={{ width: '100%', height: '100%' }} contentFit="cover" />
    </View>
  );
}
