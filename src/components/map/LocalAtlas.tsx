import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  interpolate,
  Extrapolation,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Polyline } from 'react-native-svg';
import { Hit, Avatar, Icon, T, useColors, lift, middle, row } from '../ui';
import { useApp, focus, showPerson, open } from '@/store/store';
import { active, own, people, titleFor, type Person } from '@/domains/model';
import { project, locate, along, places, type PlaceKey, type Point } from '@/domains/geo';
import { route, trip } from '@/data/trips';
const AnimatedLine = Animated.createAnimatedComponent(Polyline);
function LocalLine({ points, scale }: { points: string; scale: SharedValue<number> }) {
  const line = useAnimatedProps(() => ({ strokeWidth: (4.5 * extent) / Math.max(1, scale.value) }));
  return (
    <AnimatedLine
      animatedProps={line}
      points={points}
      stroke="#F33584"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  );
}
const backgrounds = {
  metro: [require('../../../assets/metro-day.webp'), require('../../../assets/metro-night.webp')],
  casa: [require('../../../assets/casa-day.webp'), require('../../../assets/casa-night.webp')],
  cafe: [require('../../../assets/cafe-day.webp'), require('../../../assets/cafe-night.webp')],
  parque: [require('../../../assets/parque-day.webp'), require('../../../assets/parque-night.webp')],
  studio: [require('../../../assets/studio-day.webp'), require('../../../assets/studio-night.webp')],
};
const labels = [
  ['Canoas', -51.194, -29.929],
  ['Cachoeirinha', -51.097, -29.944],
  ['Gravataí', -51.011, -29.958],
  ['Alvorada', -51.077, -30.004],
  ['Porto Alegre', -51.202, -30.056],
  ['Viamão', -51.088, -30.093],
  ['GUAÍBA', -51.259, -30.109],
  ['Esteio', -51.167, -29.872],
  ['BR-290', -51.197, -29.971],
  ['RS-118', -51.009, -30.02],
] as const;
const extent = 960;
type Camera = { x: SharedValue<number>; y: SharedValue<number>; k: SharedValue<number>; base: number };
function Anchor({
  cam,
  p,
  children,
  label = false,
  pass = false,
}: {
  cam: Camera;
  p: Point;
  children: React.ReactNode;
  label?: boolean;
  pass?: boolean;
}) {
  const { x, y, k, base } = cam;
  const style = useAnimatedStyle(() => ({
    opacity: label ? interpolate(k.value / base, [1.35, 2.7], [1, 0], Extrapolation.CLAMP) : 1,
    transform: [{ translateX: x.value + p.x * k.value }, { translateY: y.value + p.y * k.value }],
  }));
  return (
    <Animated.View
      pointerEvents={pass ? 'none' : 'box-none'}
      style={[{ position: 'absolute', left: -80, top: -80, width: 160, height: 160 }, middle, style]}
    >
      {children}
    </Animated.View>
  );
}
function Pin({ id, selected, hidden = false }: { id: Person; selected: boolean; hidden?: boolean }) {
  const c = useColors(),
    data = useApp((s) => s.data),
    p = people[id],
    size = selected ? 72 : 54;
  return (
    <Hit
      accessibilityLabel={'Ver ' + titleFor(id, data)}
      onPress={() => showPerson(id)}
      style={[middle, { marginBottom: size + 12 }]}
    >
      <View
        style={[
          middle,
          lift,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: selected ? p.color : 'white',
          },
        ]}
      >
        <View
          style={{
            position: 'absolute',
            bottom: -5,
            width: 18,
            height: 18,
            backgroundColor: selected ? p.color : 'white',
            borderRadius: 3,
            transform: [{ rotate: '45deg' }],
          }}
        />
        <Avatar id={id} size={size - 6} />
        {p.level <= 15 && (
          <View
            style={[
              middle,
              {
                position: 'absolute',
                right: -4,
                bottom: 0,
                width: 21,
                height: 21,
                borderWidth: 2,
                borderColor: '#fff',
                borderRadius: 11,
                backgroundColor: '#d52951',
              },
            ]}
          >
            <Icon name="power" color="white" size={11} />
          </View>
        )}
      </View>
      <View
        style={{
          position: 'absolute',
          bottom: -14,
          borderColor: '#fff',
          borderWidth: 2,
          width: 10,
          height: 10,
          borderRadius: 6,
          backgroundColor: p.color,
        }}
      />
      {selected && (
        <View
          style={[
            lift,
            row,
            {
              position: 'absolute',
              top: -35,
              backgroundColor: c.surface,
              borderRadius: 18,
              gap: 6,
              paddingVertical: 6,
              paddingHorizontal: 12,
            },
          ]}
        >
          <Icon name={hidden ? 'bubble' : 'pin'} color={p.color} size={15} />
          <T variant="caption" color={c.text} numberOfLines={1}>
            {hidden ? 'Bolha ativa' : places[p.place].title}
          </T>
        </View>
      )}
    </Hit>
  );
}
const limit = (v: number, cap: number) => {
  'worklet';
  return Math.min(cap, Math.max(-cap, v));
};
function AtlasImage({ cam, dark, point }: { cam: Camera; dark: boolean; point?: PlaceKey }) {
  const { x, y, k, base } = cam;
  const transform = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: k.value / extent }],
  }));
  const detailStyle = useAnimatedStyle(() => ({
    opacity: interpolate(k.value / base, [1.7, 3], [0, 1], Extrapolation.CLAMP),
  }));
  const key = point && point in backgrounds ? (point as 'casa' | 'parque' | 'cafe' | 'studio') : null;
  const d = key && locate(key);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', top: -extent / 2, left: -extent / 2, width: extent, height: extent },
        transform,
      ]}
    >
      <Image
        contentFit="fill"
        allowDownscaling={false}
        source={backgrounds.metro[dark ? 1 : 0]}
        style={StyleSheet.absoluteFill}
      />
      {key && d && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: (d.x + 0.5 - 0.0625) * extent,
              top: (d.y + 0.5 - 0.0625) * extent,
              width: extent / 8,
              height: extent / 8,
            },
            detailStyle,
          ]}
        >
          <Image
            source={backgrounds[key][dark ? 1 : 0]}
            allowDownscaling={false}
            contentFit="fill"
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
    </Animated.View>
  );
}
export function Atlas({
  top,
  bottom,
  zoom,
  progress,
}: {
  top: number;
  bottom: number;
  zoom: { step: number; tick: number };
  progress: number;
}) {
  const { width: w, height: h } = useWindowDimensions(),
    c = useColors(),
    data = useApp((s) => s.data),
    f = useApp((s) => s.focus),
    track = useApp((s) => s.track),
    reset = useApp((s) => s.resetCamera);
  const g = own(data),
    members = active(data).members,
    center = (h - bottom + top) / 2;
  const compact = h < 720;
  const base = Math.max(w * (compact ? 1.25 : 1.48), (h - bottom - top) * 1.2);
  const k = useSharedValue(base),
    x = useSharedValue(w / 2),
    y = useSharedValue(center);
  const cam = { x, y, k, base },
    startX = useSharedValue(0),
    startY = useSharedValue(0),
    startK = useSharedValue(0);
  const motion = useReducedMotion();
  const point = f?.kind === 'profile' ? people[f.p].place : f?.kind === 'spot' ? f.key : undefined;
  const line = useMemo(() => {
    if (f?.kind === 'route') return f.fromMe ? route('casa', people[f.p].place) : trip(f.p, f.day);
    if (!f && g.prefs.roads && track === 'Pessoas' && !g.pause && !g.bubbleUntil) {
      const mission = g.tasks.find((m) => !m.done);
      if (mission) return route('casa', mission.place);
    }
    return null;
  }, [f, g, track]);
  const pos = f?.kind === 'route' && line ? along(line.points, progress) : null;
  const a = point ? locate(point) : { x: 0, y: 0 };
  const bounds = useMemo(() => {
    if (!line || f?.kind !== 'route') return null;
    const xs = line.points.map((p) => p.x),
      ys = line.points.map((p) => p.y);
    const l = Math.min(...xs),
      r = Math.max(...xs),
      t = Math.min(...ys),
      b = Math.max(...ys);
    return { x: (l + r) / 2, y: (t + b) / 2, width: r - l, height: b - t };
  }, [line, f]);
  useEffect(() => {
    const target = point
      ? base * 5.2
      : bounds
        ? Math.max(
            base,
            Math.min((w - 119) / bounds.width, (h - bottom - top - 120) / bounds.height, base * 4),
          )
        : base;
    const duration = motion ? 0 : 430;
    k.value = withTiming(target, { duration });
    x.value = withTiming(w / 2 - (bounds?.x ?? a.x) * target, { duration });
    y.value = withTiming(
      center -
        (bounds?.y ?? a.y) * target +
        (point ? (compact ? 7 : 28) : !bounds ? (compact ? -6 : 16) : 10),
      { duration },
    );
  }, [point, bounds, reset, base, w, h, center, motion]);
  useEffect(() => {
    if (!zoom.tick) return;
    const newK = Math.max(base, Math.min(base * 9, k.value * (zoom.step > 0 ? 1.6 : 1 / 1.6))),
      factor = newK / k.value;
    x.value = withTiming(w / 2 + (x.value - w / 2) * factor);
    y.value = withTiming(center + (y.value - center) * factor);
    k.value = withTiming(newK);
  }, [zoom.tick]);
  const pan = Gesture.Pan()
    .maxPointers(1)
    .minDistance(4)
    .onStart(() => {
      startX.value = x.value;
      startY.value = y.value;
    })
    .onUpdate((e) => {
      x.value = w / 2 + limit(startX.value + e.translationX - w / 2, (k.value - w) / 2);
      y.value =
        center +
        limit(startY.value + e.translationY - center, Math.max(0, (k.value - (h - bottom + top)) / 2));
    });
  const pinch = Gesture.Pinch()
    .onStart((e) => {
      startK.value = k.value;
      startX.value = (e.focalX - x.value) / k.value;
      startY.value = (e.focalY - y.value) / k.value;
    })
    .onUpdate((e) => {
      k.value = Math.max(base, Math.min(base * 9, startK.value * e.scale));
      x.value = w / 2 + limit(e.focalX - startX.value * k.value - w / 2, (k.value - w) / 2);
      y.value =
        center +
        limit(e.focalY - startY.value * k.value - center, Math.max(0, (k.value - (h - bottom + top)) / 2));
    });
  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((e) => {
      const z = k.value > base * 6 ? base : k.value * 1.65;
      x.value = withTiming(w / 2 + limit(((x.value - e.x) * z) / k.value, (z - w) / 2));
      y.value = withTiming(center + limit(((y.value - e.y) * z) / k.value, (z - h + bottom) / 2));
      k.value = withTiming(z);
    });
  const tr = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: k.value / extent }],
  }));
  const bubble = g.bubbleUntil > Date.now();
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { overflow: 'hidden', backgroundColor: c.dark ? '#172e38' : '#bed2be' },
      ]}
    >
      <GestureDetector gesture={Gesture.Race(pinch, pan, doubleTap)}>
        <View style={StyleSheet.absoluteFill} collapsable={false}>
          <AtlasImage cam={cam} point={point} dark={c.dark} />
          {line && (
            <Animated.View
              pointerEvents="none"
              style={[
                {
                  position: 'absolute',
                  top: -extent / 2,
                  left: -extent / 2,
                  width: extent,
                  height: extent,
                },
                tr,
              ]}
            >
              <Svg width={extent} height={extent}>
                <LocalLine
                  scale={k}
                  points={line.points
                    .map((p) => [(p.x + 0.5) * extent, (p.y + 0.5) * extent].join(','))
                    .join(' ')}
                />
              </Svg>
            </Animated.View>
          )}
          {g.prefs.labels &&
            labels
              .filter(([name]) => !compact || ['Canoas', 'Alvorada', 'Viamão', 'Gravataí'].includes(name))
              .map(([name, lon, lat], index) => (
                <Anchor key={name} p={project(lon, lat)} cam={cam} label pass>
                  <T
                    variant="label"
                    color={c.dark ? '#d1deef' : index === 6 ? '#d3edff' : '#303f5d'}
                    style={{
                      fontSize: index >= 8 ? 9 : name === 'Porto Alegre' ? 15 : 12,
                      letterSpacing: index === 6 ? 2 : 0.1,
                      textShadowColor: c.dark ? '#000d28' : '#f8fbff',
                      textShadowRadius: 4,
                      textShadowOffset: { width: 0, height: 1 },
                      ...(index >= 8
                        ? {
                            backgroundColor: c.dark ? '#243251' : '#edf1f8',
                            paddingHorizontal: 5,
                            borderRadius: 5,
                            overflow: 'hidden',
                          }
                        : {}),
                    }}
                  >
                    {name}
                  </T>
                </Anchor>
              ))}
        </View>
      </GestureDetector>
      {!f &&
        track === 'Locais' &&
        g.fences.map((v) => (
          <Anchor key={v.id} cam={cam} p={locate(v.key)}>
            <Hit
              accessibilityLabel={v.title}
              style={[
                middle,
                lift,
                { height: 43, width: 43, borderRadius: 22, backgroundColor: '#7043f0' },
              ]}
              onPress={() => focus({ kind: 'spot', key: v.key, title: v.title, fenceId: v.id })}
            >
              <Icon name="place" color="white" />
            </Hit>
          </Anchor>
        ))}
      {!f &&
        track === 'Agenda' &&
        g.tasks
          .filter((v) => !v.done)
          .map((v) => (
            <Anchor key={v.id} cam={cam} p={locate(v.place)}>
              <Hit
                accessibilityLabel={v.title}
                style={[
                  middle,
                  lift,
                  { height: 43, width: 43, borderRadius: 22, backgroundColor: '#222645' },
                ]}
                onPress={() => focus({ kind: 'spot', key: v.place, title: v.title, taskId: v.id })}
              >
                <Icon name="flag" color="#ff86ad" />
              </Hit>
            </Anchor>
          ))}
      {!f &&
        (track === 'Pets' || track === 'Itens') &&
        g.tags
          .filter((t) => t.type === (track === 'Pets' ? 'pet' : 'item'))
          .map((t) => (
            <Anchor key={t.id} p={locate(t.place)} cam={cam}>
              <Hit
                accessibilityLabel={t.title}
                style={[
                  middle,
                  lift,
                  { height: 46, width: 46, borderRadius: 23, backgroundColor: c.surface },
                ]}
                onPress={() => focus({ kind: 'spot', key: t.place, title: t.title, tagId: t.id })}
              >
                <Icon name={t.type === 'pet' ? 'paw' : 'key'} color={c.accent} />
              </Hit>
            </Anchor>
          ))}
      {(!f ? track === 'Pessoas' : f.kind === 'profile') &&
        members.map((p) =>
          (p === 'me' && g.pause) || (f?.kind === 'profile' && p !== f.p) ? null : (
            <Anchor
              key={p}
              cam={cam}
              p={
                p === 'me' && bubble
                  ? { x: locate('casa').x + 0.018, y: locate('casa').y - 0.015 }
                  : locate(people[p].place)
              }
            >
              {(f || (p === 'me' && bubble)) && (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    width: bubble && p === 'me' ? 158 : 79,
                    aspectRatio: 1,
                    borderRadius: 90,
                    borderWidth: 1.5,
                    borderColor: people[p].color + '88',
                    backgroundColor: people[p].color + '35',
                  }}
                />
              )}
              {p === 'me' && bubble ? (
                <Hit
                  accessibilityLabel="Bolha ativa"
                  onPress={() => open('privacy')}
                  style={[middle, { width: 45, height: 45, backgroundColor: c.surface, borderRadius: 24 }]}
                >
                  <Icon name="bubble" color={c.accent} />
                </Hit>
              ) : (
                <Pin id={p} selected={!!f} />
              )}
            </Anchor>
          ),
        )}
      {f?.kind === 'spot' && (
        <Anchor cam={cam} p={locate(f.key)} pass>
          {f.fenceId && (
            <View
              style={{
                position: 'absolute',
                backgroundColor: '#8765ed33',
                borderWidth: 1.5,
                borderColor: '#8765edbb',
                width: Math.max(
                  80,
                  ((g.fences.find((v) => v.id === f.fenceId)?.radius ?? 150) * 2 * base * 5.2) / 54200,
                ),
                aspectRatio: 1,
                borderRadius: 300,
              }}
            />
          )}
          <View
            style={[
              lift,
              middle,
              {
                width: 60,
                height: 60,
                borderWidth: 3,
                borderColor: 'white',
                borderRadius: 34,
                backgroundColor: '#222741',
              },
            ]}
          >
            <Icon name={f.taskId ? 'flag' : f.tagId ? 'key' : 'place'} color="#ff90b8" size={30} />
          </View>
        </Anchor>
      )}
      {pos && line && (
        <>
          {[line.points[0], line.points[line.points.length - 1]].map((p, i) => (
            <Anchor key={i} cam={cam} p={p} pass>
              <View
                style={[
                  middle,
                  lift,
                  {
                    width: 27,
                    height: 27,
                    borderRadius: 15,
                    backgroundColor: i ? '#ef4589' : '#27314a',
                    borderWidth: 3,
                    borderColor: '#fff',
                  },
                ]}
              >
                <Icon name={i ? 'flag' : 'place'} color="white" size={12} />
              </View>
            </Anchor>
          ))}
          <Anchor cam={cam} p={pos} pass>
            <View
              style={[
                middle,
                lift,
                {
                  transform: [{ rotate: pos.heading - 45 + 'deg' }],
                  backgroundColor: '#171a2e',
                  width: 37,
                  height: 37,
                  borderRadius: 19,
                  borderColor: 'white',
                  borderWidth: 2,
                },
              ]}
            >
              <Icon name="navigation" size={19} color="#fff" />
            </View>
          </Anchor>
        </>
      )}
      <View style={{ position: 'absolute', left: 11, bottom: bottom + 5 }}>
        <Hit accessibilityLabel="Fontes do mapa" hitSlop={7} onPress={() => open('credits')}>
          <T
            variant="caption"
            color="white"
            style={{
              fontSize: 9,
              paddingHorizontal: 6,
              backgroundColor: '#192840ac',
              borderRadius: 6,
              overflow: 'hidden',
            }}
          >
            OpenFreeMap · © OpenMapTiles · © OpenStreetMap
          </T>
        </Hit>
      </View>
    </View>
  );
}
