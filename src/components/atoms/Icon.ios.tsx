import { SymbolView, type SFSymbol } from 'expo-symbols';
import { useColors } from '@/hooks/use-colors';
import type { IconName, IconProps } from './Icon';
const sf: Record<IconName, SFSymbol> = {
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
export function Icon({ name, size = 21, color }: IconProps) {
  const c = useColors();
  return (
    <SymbolView
      name={sf[name]}
      size={size}
      weight="semibold"
      tintColor={color ?? c.text}
      type="monochrome"
      style={{ width: size, height: size }}
    />
  );
}
