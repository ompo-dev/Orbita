import React, { type ReactNode } from 'react';
import {
  View,
  Pressable,
  StyleSheet,
  Switch,
  Platform,
  ScrollView,
  TextInput,
  type TextInputProps,
  type ViewStyle,
  type StyleProp,
  type PressableProps,
} from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { horizontalFadeColors, FADE_STOPS } from './edges';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon, type IconName } from './atoms/Icon';
import { GlassSurface } from './atoms/GlassSurface';
import { AppText as T } from './atoms/AppText';
import { useColors } from '@/hooks/use-colors';
import { people, type Person, own } from '@/domains/model';
import { get, useApp } from '@/store/store';
export { T, Icon, useColors };
export type { IconName };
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
export function pulse() {
  if (Platform.OS === 'ios' && own(get().data).prefs.vibrate) void Haptics.selectionAsync().catch(() => {});
}
type HitProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};
export function Hit({ children, style, onPress, ...props }: HitProps) {
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      onPress={(e) => {
        if (onPress) {
          pulse();
          onPress(e);
        }
      }}
      style={({ pressed }) => [
        style,
        pressed && { opacity: 0.7, transform: [{ scale: 0.972 }] },
        props.disabled && { opacity: 0.53 },
      ]}
    >
      {children}
    </Pressable>
  );
}
export function Glass({
  children,
  style,
  r = 27,
  interactive = false,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  r?: number;
  interactive?: boolean;
}) {
  const c = useColors();
  return (
    <GlassSurface
      isInteractive={interactive}
      tintColor={c.dark ? '#14182F55' : '#FFFFFF70'}
      style={[
        { borderRadius: r, overflow: 'hidden', borderCurve: 'continuous' },
        Platform.OS === 'web' && {
          backgroundColor: c.glass,
          borderColor: c.dark ? '#ffffff28' : '#ffffffde',
          borderWidth: 1,
        },
        style,
      ]}
    >
      {children}
    </GlassSurface>
  );
}
export function Float({
  name,
  label,
  onPress,
  caption,
  badge,
  color,
  size = 46,
  style,
}: {
  name: IconName;
  label: string;
  onPress: () => void;
  caption?: string;
  badge?: number;
  color?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  return (
    <Hit style={[lift, { borderRadius: size / 2 }, style]} onPress={onPress} accessibilityLabel={label}>
      <Glass
        r={size / 2}
        interactive
        style={[row, middle, { height: size, minWidth: size, paddingHorizontal: caption ? 15 : 0, gap: 7 }]}
      >
        <Icon name={name} color={color} size={caption ? 19 : 22} />
        {caption && (
          <T variant="label" color={color ?? c.text} numberOfLines={1}>
            {caption}
          </T>
        )}
      </Glass>
      {!!badge && (
        <View
          style={[
            middle,
            {
              position: 'absolute',
              right: -3,
              top: -4,
              backgroundColor: '#cc286a',
              borderRadius: 12,
              minWidth: 21,
              height: 21,
              borderWidth: 1.5,
              borderColor: '#fff',
            },
          ]}
        >
          <T color="white" variant="caption">
            {badge}
          </T>
        </View>
      )}
    </Hit>
  );
}
const portraits = {
  me: require('../../assets/bia.jpg'),
  lia: require('../../assets/lia.jpg'),
  leo: require('../../assets/leo.jpg'),
  gui: require('../../assets/gui.jpg'),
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
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <View
      style={[
        {
          paddingHorizontal: 16,
          paddingVertical: 5,
          borderRadius: 24,
          borderCurve: 'continuous',
          backgroundColor: c.surface,
          borderColor: c.border,
          borderWidth: StyleSheet.hairlineWidth,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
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
export function Row({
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
    <View style={[row, { gap: 12, minHeight: 62, paddingVertical: 10 }]}>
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
export function Button({
  title,
  onPress,
  icon,
  secondary,
  danger,
  disabled,
}: {
  title: string;
  onPress: () => void;
  icon?: IconName;
  secondary?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  const c = useColors(),
    fg = secondary ? (danger ? c.danger : c.accent) : 'white';
  return (
    <Hit
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={title}
      style={[
        row,
        middle,
        {
          backgroundColor: secondary ? (danger ? c.danger + '14' : c.tint) : danger ? '#CB2850' : '#6841DF',
          borderRadius: 28,
          minHeight: 52,
          gap: 9,
          paddingHorizontal: 14,
          paddingVertical: 9,
        },
      ]}
    >
      {icon && <Icon name={icon} color={fg} size={19} />}
      <T variant="value" color={fg} style={{ textAlign: 'center' }}>
        {title}
      </T>
    </Hit>
  );
}
export function Input(props: TextInputProps) {
  const c = useColors();
  return (
    <TextInput
      placeholderTextColor={c.textSecondary}
      selectionColor={c.accent}
      accessibilityLabel={props.placeholder}
      maxLength={60}
      {...props}
      style={[
        {
          borderRadius: 19,
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: c.surface,
          color: c.text,
          paddingHorizontal: 16,
          paddingVertical: 13,
          minHeight: 51,
          fontSize: 16,
          fontFamily: 'Poppins_400Regular',
        },
        props.style,
      ]}
    />
  );
}
export function Pick({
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
              minHeight: 42,
              borderRadius: 23,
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
export function Label({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <T variant="value" color={c.text} style={{ marginTop: 6, marginLeft: 4 }}>
      {children}
    </T>
  );
}
export function Page({
  title,
  sub,
  children,
  action,
}: {
  title: string;
  sub: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const c = useColors(),
    i = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: i.top + 18,
          paddingBottom: i.bottom + 108,
          gap: 13,
        }}
      >
        <View style={[row, { justifyContent: 'space-between' }]}>
          <T variant="title">{title}</T>
          {action}
        </View>
        <T variant="secondary" style={{ marginTop: -9, marginBottom: 7 }}>
          {sub}
        </T>
        {children}
      </ScrollView>
      <LinearGradient
        pointerEvents="none"
        colors={horizontalFadeColors(c.background, true)}
        locations={FADE_STOPS}
        style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 90 }}
      />
    </View>
  );
}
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
