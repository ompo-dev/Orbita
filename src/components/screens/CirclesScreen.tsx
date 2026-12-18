import { useEffect, useMemo, useRef, useState } from 'react';
import { View, ScrollView, useWindowDimensions, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  cancelAnimation,
  FadeIn,
  FadeOut,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { useLocalSearchParams } from 'expo-router';
import { ReactionBar, ReactionBurst, type Burst } from '../map/Reactions';
import { useApp, open, focus, set, showPerson, showTrip, get } from '@/store/store';
import { active, own, titleFor } from '@/domains/model';
import { Atlas } from '@/components/map/Atlas';
import { FamilyHeader, FamilyList, DetailHeader, DetailBody, Actions } from '@/components/map/Panel';
import { Avatar, Float, Hit, Glass, T, Icon, row, lift, middle, useColors, pulse } from '@/components/ui';
import { LinearGradient } from 'expo-linear-gradient';
export default function CirclesScreen() {
  const data = useApp((s) => s.data),
    f = useApp((s) => s.focus),
    track = useApp((s) => s.track);
  const g = own(data),
    current = active(data),
    c = useColors(),
    insets = useSafeAreaInsets(),
    { height: h, width: w } = useWindowDimensions();
  const top = Math.max(insets.top, Platform.OS === 'web' ? 26 : 12) + 7;
  const [snap, setSnap] = useState(1),
    [zoom, setZoom] = useState({ step: 0, tick: 0 }),
    [banner, setBanner] = useState(false);
  const [progress, seek] = useState(0),
    [playing, play] = useState(false);
  const reduced = useReducedMotion();
  const [burst, fire] = useState<Burst | null>(null);
  const [moving, setMoving] = useState(false),
    [globe, setGlobe] = useState(false);
  const isNative = Platform.OS === 'ios' && data.mapLayer !== 'local';
  const scroll = useRef<ScrollView>(null);
  const query = useLocalSearchParams<{ perfil?: string; viagem?: string; mapa?: string }>();
  const chrome = useSharedValue(1);
  const start = useSharedValue(0);
  useEffect(() => {
    chrome.value = withTiming(moving ? 0.1 : 1, { duration: reduced ? 0 : moving ? 145 : 235 });
  }, [moving, reduced, chrome]);
  const fade = useAnimatedStyle(() => ({ opacity: chrome.value }));
  const expanded = h - top - 57;
  const mid = Math.min(
    expanded - 30,
    f?.kind === 'profile'
      ? Math.min(h * 0.44, 336) + insets.bottom / 2
      : f
        ? Math.min(330, h * 0.41)
        : Math.min(348, h * 0.4),
  );
  const heights = [f ? 137 : 174, mid, expanded];
  const height = heights[snap],
    collapsed = heights[0];
  const sheet = useSharedValue(height);
  const sheetStyle = useAnimatedStyle(() => ({ height: sheet.value }));
  const atlasStyle = useAnimatedStyle(() => ({ bottom: Math.max(0, Math.min(sheet.value, mid)) }));
  const controlStyle = useAnimatedStyle(() => ({
    opacity: chrome.value,
    transform: [{ translateY: height - sheet.value }],
  }));
  const mission = g.tasks.find((t) => !t.done);
  const normal = snap !== 2,
    unread = data.inbox.filter((n) => n.group === data.current && !n.read).length;
  const change = (n: number) => {
    setSnap(n);
    if (n < 2) scroll.current?.scrollTo({ y: 0, animated: false });
  };
  useEffect(() => {
    sheet.value = reduced
      ? height
      : withSpring(height, { mass: 1, stiffness: 385, damping: 37, overshootClamping: true });
  }, [height, sheet, reduced]);
  useEffect(() => {
    const profile = active(get().data).members.find((p) => p === (query.perfil ?? query.viagem));
    if (profile && !(profile === 'me' && own(get().data).pause)) {
      if (query.viagem) showTrip(profile);
      else showPerson(profile);
    }
    if (query.mapa === 'globo' || query.mapa === 'rua') {
      if (query.mapa === 'globo') focus(null);
      const timer = setTimeout(
        () => setZoom({ step: query.mapa === 'globo' ? -9 : 1, tick: Date.now() }),
        850,
      );
      return () => clearTimeout(timer);
    }
  }, [query.perfil, query.viagem, query.mapa]);
  useEffect(() => {
    seek(0);
    play(false);
    setBanner(false);
    setMoving(false);
    fire(null);
    change(1);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [f, data.current]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => seek((t) => Math.min(1, t + 0.01)), 115);
    return () => clearInterval(timer);
  }, [playing]);
  useEffect(() => {
    if (progress >= 1) play(false);
  }, [progress]);
  const arrived = (next: number) => {
    if (next !== snap) pulse();
    change(next);
  };
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-6, 6])
        .failOffsetX([-25, 25])
        .onStart(() => {
          cancelAnimation(sheet);
          start.value = sheet.value;
        })
        .onUpdate((e) => {
          sheet.value = Math.min(expanded, Math.max(collapsed, start.value - e.translationY));
        })
        .onEnd((e) => {
          const predicted = sheet.value - e.velocityY * 0.135;
          const next =
            Math.abs(e.velocityY) > 630
              ? Math.min(2, Math.max(0, snap + (e.velocityY < 0 ? 1 : -1)))
              : predicted < (collapsed + mid) / 2
                ? 0
                : predicted > (mid + expanded) / 2
                  ? 2
                  : 1;
          const to = next === 2 ? expanded : next === 1 ? mid : collapsed;
          sheet.value = reduced
            ? to
            : withSpring(to, { mass: 1, stiffness: 385, damping: 37, overshootClamping: true });
          scheduleOnRN(arrived, next);
        })
        .onFinalize((_, ok) => {
          if (!ok) sheet.value = reduced ? height : withTiming(height);
        }),
    [snap, height, expanded, mid, collapsed, reduced],
  );
  const home = () => {
    focus(null);
    set({ track: 'Pessoas' });
    change(1);
  };
  const goBack = () => {
    if (f?.kind === 'route') showPerson(f.p);
    else if (f) focus(null);
    else change(1);
  };
  const route = f?.kind === 'route';
  const quick = f?.kind === 'profile' && f.p !== 'me' && f.p;
  const controlsBottom = height + (isNative ? 35 : 28);
  const room = h - controlsBottom - top - 60;
  const addZoom = (delta: number) => setZoom({ step: delta, tick: Date.now() });
  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      <Animated.View
        style={[{ position: 'absolute', left: 0, right: 0, top: 0 }, isNative ? atlasStyle : { bottom: 0 }]}
      >
        <Atlas
          top={top + 59}
          bottom={isNative ? 0 : Math.min(height, mid)}
          footer={quick ? 88 : f ? 28 : 74}
          zoom={zoom}
          progress={progress}
          onMotion={setMoving}
          onGlobe={setGlobe}
        />
      </Animated.View>
      <LinearGradient
        pointerEvents="none"
        colors={c.dark ? ['#05091ca0', '#05091c00'] : ['#f7f8ff99', '#ffffff00']}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, height: top + 80 }}
      />
      <Animated.View
        pointerEvents={moving ? 'none' : 'box-none'}
        style={[
          fade,
          row,
          { position: 'absolute', top, left: 14, right: 14, gap: 10, justifyContent: 'space-between' },
        ]}
      >
        {f || !normal ? (
          <>
            <Float name="left" label="Voltar" onPress={goBack} />
            {route ? (
              <Glass style={[row, { paddingHorizontal: 15, height: 43, gap: 7 }]}>
                <Icon name="route" size={17} color={c.pink} />
                <T variant="label" color={c.text}>
                  Trajeto simulado
                </T>
              </Glass>
            ) : null}
            <Float
              name={f ? 'x' : 'gear'}
              label={f ? 'Voltar ao mapa' : 'Ajustes'}
              onPress={f ? home : () => open('settings')}
            />
          </>
        ) : (
          <>
            <Float name="gear" label="Ajustes" onPress={() => open('settings')} />
            <Hit
              accessibilityLabel="Trocar círculo"
              onPress={() => open('circles')}
              style={[lift, { flex: 1 }]}
            >
              <Glass
                interactive
                style={[
                  row,
                  { paddingHorizontal: 17, gap: 5, height: 48, justifyContent: 'space-between' },
                ]}
              >
                <T variant="value" numberOfLines={1} style={{ flexShrink: 1, fontSize: 18 }}>
                  {current.title}
                </T>
                <Icon name="down" size={18} />
              </Glass>
            </Hit>
            <Float name="inbox" label="Mensagens" badge={unread} onPress={() => open('messages')} />
          </>
        )}
      </Animated.View>
      {normal && (
        <>
          {!f && (
            <Animated.View
              pointerEvents={moving ? 'none' : 'box-none'}
              style={[
                fade,
                { position: 'absolute', top: top + 61, left: 15, gap: 10, alignItems: 'flex-start' },
              ]}
            >
              <Hit
                onPress={() => open('demo')}
                style={[
                  row,
                  {
                    gap: 6,
                    paddingHorizontal: 10,
                    height: 26,
                    borderRadius: 14,
                    backgroundColor: '#1b213cd9',
                  },
                ]}
              >
                <View style={{ width: 6, height: 6, borderRadius: 4, backgroundColor: '#ff8fbc' }} />
                <T variant="caption" color="#fff" style={{ fontSize: 10, letterSpacing: 0.8 }}>
                  DEMO
                </T>
              </Hit>
              {isNative && h >= 670 && (
                <Float
                  size={40}
                  name={globe ? 'map' : 'globe'}
                  label={globe ? 'Voltar à região' : 'Abrir globo'}
                  onPress={() => addZoom(-9)}
                />
              )}
            </Animated.View>
          )}
          {banner && mission && !f && (
            <Hit
              accessibilityLabel="Abrir missão"
              style={[
                lift,
                {
                  position: 'absolute',
                  left: 16,
                  top: top + 96,
                  right: 72,
                  backgroundColor: '#19213aee',
                  borderTopWidth: 3,
                  borderTopColor: '#ff6ba5',
                  borderRadius: 16,
                  padding: 14,
                  gap: 5,
                },
              ]}
              onPress={() =>
                focus({ kind: 'spot', key: mission.place, title: mission.title, taskId: mission.id })
              }
            >
              <View style={[row, { gap: 7 }]}>
                <Icon name="flag" size={14} color="#ff89b4" />
                <T variant="caption" color="#FF9FC3">
                  MISSÃO · {mission.when}
                </T>
              </View>
              <T variant="value" color="white">
                {mission.title}
              </T>
              <T variant="caption" color="#c0cce1">
                Com {titleFor(mission.who, data)} · Ver no mapa
              </T>
            </Hit>
          )}
          <Animated.View
            pointerEvents={moving ? 'none' : 'box-none'}
            style={[
              controlStyle,
              { position: 'absolute', right: 14, bottom: controlsBottom + (quick ? 61 : 0), gap: 9 },
            ]}
          >
            {!globe && !f && h >= 720 && room > 230 && g.prefs.missions && mission && (
              <Float name="flag" label="Ver missão" color={c.pink} onPress={() => setBanner((v) => !v)} />
            )}
            {!globe && f?.kind === 'profile' && room > 215 && (
              <Float name="route" label="Último percurso" onPress={() => showTrip(f.p)} />
            )}
            {room > 203 && h >= 720 && (
              <Float name="target" label="Centralizar" onPress={() => set({ resetCamera: Date.now() })} />
            )}
            {globe && <Float name="plus" label="Aproximar continente" onPress={() => addZoom(1)} />}
            <Float name="layers" label="Camadas" onPress={() => open('layers')} />
            {!f && !globe && <Float name="plus" label="Adicionar" onPress={() => open('add')} />}
          </Animated.View>
          {!f && (
            <Animated.View
              pointerEvents={moving ? 'none' : 'box-none'}
              style={[controlStyle, { position: 'absolute', bottom: controlsBottom, left: 14 }]}
            >
              <Float
                name="sos"
                label="Configurar SOS"
                caption={h < 720 ? 'SOS' : g.contact ? 'SOS · Teste' : 'Configurar SOS'}
                color={c.text}
                onPress={() => open(g.contact ? 'countdown' : 'sos')}
              />
            </Animated.View>
          )}
          {!globe && room > 245 && snap === 0 && (
            <View
              style={{
                position: 'absolute',
                left: 14,
                bottom: controlsBottom + (f ? (quick ? 56 : 0) : 61),
                gap: 6,
              }}
            >
              <Float size={39} name="plus" label="Ampliar mapa" onPress={() => addZoom(1)} />
              <Float size={39} name="minus" label="Reduzir mapa" onPress={() => addZoom(-1)} />
            </View>
          )}
          {quick && !globe && (
            <Animated.View
              pointerEvents={moving ? 'none' : 'box-none'}
              style={[controlStyle, { position: 'absolute', bottom: controlsBottom, left: 0, right: 0 }]}
            >
              <ReactionBar person={quick} fire={fire} />
            </Animated.View>
          )}
        </>
      )}
      <Animated.View
        style={[
          lift,
          sheetStyle,
          {
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,

            backgroundColor: c.sheet,
            borderTopLeftRadius: 34,
            borderTopRightRadius: 34,
            borderCurve: 'continuous',
            overflow: 'hidden',
            borderColor: c.dark ? '#ffffff17' : '#ffffffaa',
            borderWidth: 0.6,
            borderBottomWidth: 0,
          },
        ]}
      >
        <GestureDetector gesture={pan}>
          <View
            collapsable={false}
            style={{
              paddingHorizontal: 19,
              paddingTop: f?.kind === 'profile' && snap === 2 ? 12 : 3,
              ...(Platform.OS === 'web' ? { touchAction: 'none' as const } : {}),
            }}
          >
            <Hit
              accessibilityLabel={snap === 2 ? 'Recolher painel' : 'Expandir painel'}
              hitSlop={5}
              onPress={() => change(snap === 2 ? 1 : 2)}
              style={[middle, { height: 22 }]}
            >
              <View
                style={{ width: 36, height: 5, borderRadius: 4, backgroundColor: c.textSecondary + '52' }}
              />
            </Hit>
            {f ? (
              <DetailHeader />
            ) : (
              <FamilyHeader
                expand={() => {
                  if (snap === 0) change(1);
                }}
              />
            )}
          </View>
        </GestureDetector>
        <ScrollView
          ref={scroll}
          key={track}
          scrollEnabled={snap !== 0}
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="never"
          contentContainerStyle={{
            paddingHorizontal: 15,
            paddingBottom: insets.bottom + (f?.kind === 'profile' ? 90 : f ? 30 : 107),
            gap: 12,
          }}
        >
          {f ? (
            <DetailBody
              progress={progress}
              seek={seek}
              playing={playing}
              toggle={() => {
                if (progress >= 1) seek(0);
                play(!playing);
              }}
            />
          ) : (
            <FamilyList />
          )}
        </ScrollView>
        {f?.kind === 'profile' && snap !== 0 && (
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: c.sheet,
              paddingBottom: Math.max(10, insets.bottom),
            }}
          >
            <Actions p={f.p} />
          </View>
        )}
      </Animated.View>
      {snap === 2 && f?.kind === 'profile' && (
        <Animated.View
          entering={reduced ? undefined : FadeIn.duration(245)}
          exiting={reduced ? undefined : FadeOut.duration(120)}
          pointerEvents="none"
          style={[
            lift,
            {
              position: 'absolute',
              top: h - expanded - 35,
              alignSelf: 'center',
              backgroundColor: c.surface,
              borderRadius: 36,
              padding: 3,
            },
          ]}
        >
          <Avatar id={f.p} size={57} />
        </Animated.View>
      )}
      {burst && quick === burst.owner && (
        <ReactionBurst key={burst.id} burst={burst} finish={() => fire(null)} />
      )}
    </View>
  );
}
