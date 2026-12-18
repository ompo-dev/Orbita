import { useEffect, useRef } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { LoggedPressable } from '../atoms/Logged';
import { Glass, T, row, lift, useColors } from '../ui';
import { type Person, own, send, titleFor } from '@/domains/model';
import { get, commit, notice } from '@/store/store';

const options = [
  ['☀️', 'Bom dia!'],
  ['🌧️', 'Estou bem'],
  ['❤️', 'Te amo!'],
  ['🔋', 'Carregue o celular'],
  ['🤗', 'Saudade!'],
  ['📍', 'Te espero aqui'],
  ['🎉', 'Cheguei!'],
  ['👏', 'Boa!'],
] as const;
export type Burst = { emoji: string; id: number; x: number; y: number; owner: Person };
export function ReactionBar({ person, fire }: { person: Person; fire: (v: Burst) => void }) {
  const c = useColors(),
    last = useRef(0);
  function react(emoji: string, text: string, x: number, y: number) {
    const now = Date.now();
    if (now - last.current < 240) return;
    last.current = now;
    const ok = commit((s) => send(s, person, emoji + ' ' + text, now));
    const data = get().data;
    if (Platform.OS === 'ios' && own(data).prefs.vibrate) {
      void Haptics.notificationAsync(
        ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error,
      ).catch(() => {});
    }
    if (!ok) return;
    fire({ emoji, id: now, x, y, owner: person });
    notice('Reação enviada para ' + titleFor(person, data) + ' · Demo');
  }
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 14, gap: 9, paddingVertical: 5 }}
    >
      {options.map(([emoji, text]) => (
        <LoggedPressable
          key={emoji}
          diagnosticLabel="reaction"
          accessibilityRole="button"
          accessibilityLabel={'Reagir: ' + text}
          onPress={(e) => react(emoji, text, e.nativeEvent.pageX, e.nativeEvent.pageY)}
          style={[lift, { borderRadius: 26 }]}
        >
          <Glass interactive r={24} style={[row, { height: 46, paddingHorizontal: 15, gap: 7 }]}>
            <Text allowFontScaling={false} style={{ fontSize: 22 }}>
              {emoji}
            </Text>
            <T variant="value" color={c.text} style={{ fontSize: 15 }}>
              {text}
            </T>
          </Glass>
        </LoggedPressable>
      ))}
    </ScrollView>
  );
}
function Particle({
  i,
  burst,
  time,
  width,
  height,
}: {
  i: number;
  burst: Burst;
  time: SharedValue<number>;
  width: number;
  height: number;
}) {
  const u = ((i * 47 + (burst.id % 67)) % 97) / 97;
  const v = ((i * 61 + 17) % 89) / 89;
  const size = i % 5 === 0 ? 102 : i % 3 === 0 ? 66 : 30 + 26 * v;
  const endX = width * (0.09 + u * 0.82),
    endY = height * (0.16 + v * 0.67);
  const startX = burst.x || width / 2,
    startY = burst.y || height * 0.52;
  const delta = i % 2 === 0 ? 1 : -1;
  const style = useAnimatedStyle(() => {
    const t = Math.max(0, Math.min(1, (time.value - i * 0.012) / 0.81));
    const ease = 1 - Math.pow(1 - t, 3);
    return {
      opacity: interpolate(t, [0, 0.07, 0.7, 1], [0, 1, 1, 0], Extrapolation.CLAMP),
      transform: [
        { translateX: (endX - startX) * ease + delta * 18 * Math.sin(t * Math.PI * 1.55) },
        { translateY: (endY - startY) * ease - Math.sin(t * Math.PI) * 58 - t * t * 38 },
        {
          scale: interpolate(t, [0, 0.27, 0.49, 0.85, 1], [0.12, 1.18, 1, 1.05, 0.63], Extrapolation.CLAMP),
        },
        { rotate: delta * 15 * Math.sin(t * Math.PI) + 'deg' },
      ],
    };
  });
  return (
    <Animated.Text
      allowFontScaling={false}
      style={[
        {
          position: 'absolute',
          left: startX - size * 0.72,
          top: startY - size * 0.75,
          fontSize: size,
          width: size * 1.45,
          lineHeight: size * 1.5,
          textAlign: 'center',
        },
        style,
      ]}
    >
      {burst.emoji}
    </Animated.Text>
  );
}
export function ReactionBurst({ burst, finish }: { burst: Burst; finish: () => void }) {
  const time = useSharedValue(0),
    reduced = useReducedMotion(),
    { width, height } = useWindowDimensions();
  const done = useRef(finish);
  done.current = finish;
  useEffect(() => {
    if (!reduced) time.value = withTiming(1, { duration: 1640, easing: Easing.linear });
    const timer = setTimeout(() => done.current(), reduced ? 680 : 1710);
    return () => clearTimeout(timer);
  }, [time, reduced]);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        StyleSheet.absoluteFill,
        { zIndex: 40, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
      ]}
    >
      {reduced ? (
        <Text style={{ fontSize: 76 }}>{burst.emoji}</Text>
      ) : (
        Array.from({ length: 15 }, (_, i) => (
          <Particle key={i} i={i} time={time} burst={burst} width={width} height={height} />
        ))
      )}
    </View>
  );
}
