import { SymbolView, type SFSymbol, type SymbolWeight } from 'expo-symbols';
import type { StyleProp, ViewStyle } from 'react-native';

import { useColors } from '@/hooks/use-colors';

import type { AppIconName } from './AppIcon';

// Each lucide name mapped to its closest SF Symbol. iOS renders these native
// symbols; Android/web keep the lucide set in `AppIcon.tsx`. Typed as a full
// `Record`, so adding a lucide icon without an SF equivalent fails the build.
const SF: Record<AppIconName, SFSymbol> = {
  refresh: 'arrow.clockwise',
  globe: 'globe.americas.fill',
  gear: 'gearshape',
  inbox: 'envelope',
  chat: 'bubble.left',
  target: 'scope',
  layers: 'square.2.layers.3d',
  plus: 'plus',
  flag: 'flag',
  sos: 'exclamationmark.triangle',
  users: 'person.2.fill',
  paw: 'pawprint.fill',
  key: 'key',
  place: 'house',
  calendar: 'calendar',
  pin: 'mappin.circle.fill',
  car: 'car.fill',
  shield: 'checkmark.shield',
  plan: 'star.square',
  right: 'chevron.right',
  left: 'chevron.left',
  up: 'chevron.up',
  down: 'chevron.down',
  x: 'xmark',
  bell: 'bell',
  clock: 'clock',
  phone: 'phone',
  route: 'point.topleft.down.to.point.bottomright.curvepath',
  check: 'checkmark',
  history: 'clock.arrow.circlepath',
  navigation: 'location.fill',
  sun: 'sun.max.fill',
  moon: 'moon.fill',
  auto: 'circle.lefthalf.filled',
  share: 'paperplane.fill',
  lock: 'lock',
  bag: 'backpack',
  heart: 'heart.fill',
  warn: 'exclamationmark.circle',
  stop: 'stop.fill',
  play: 'play.fill',
  pause: 'pause.fill',
  time: 'timer',
  power: 'bolt.fill',
  coffee: 'cup.and.saucer.fill',
  info: 'info.circle',
  trash: 'trash',
  pencil: 'pencil',
  person: 'person.fill',
  speed: 'speedometer',
  mobile: 'iphone',
  cloud: 'cloud.bolt.rain',
  compass: 'safari',
  star: 'star.fill',
  minus: 'minus',
  copy: 'doc.on.doc',
  bubble: 'circle.dashed',
  map: 'map',
  reset: 'arrow.counterclockwise',
  addPerson: 'person.badge.plus',
  support: 'lifepreserver',
  end: 'phone.down.fill',
};
interface AppIconProps {
  name: AppIconName;
  color?: string;
  size?: number;
  /** Any truthy, non-'transparent' value renders the symbol's `.fill` variant. */
  fill?: string;
  weight?: SymbolWeight;
  style?: StyleProp<ViewStyle>;
}

export function AppIcon({ name, color, size = 18, fill, weight = 'medium', style }: AppIconProps) {
  const colors = useColors();
  const base = SF[name];
  const filled = !!fill && fill !== 'transparent';
  const symbol = (filled && !base.endsWith('.fill') ? `${base}.fill` : base) as SFSymbol;

  return (
    <SymbolView
      name={symbol}
      size={size}
      tintColor={color ?? colors.text}
      type="monochrome"
      weight={weight}
      style={[{ width: size, height: size }, style]}
    />
  );
}
