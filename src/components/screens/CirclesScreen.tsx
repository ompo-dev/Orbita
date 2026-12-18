import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, View, ScrollView, useWindowDimensions, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import { useApp, open, notice, focus, set, showPerson, commit, showTrip } from '@/store/store';
import { active, own, titleFor, send, people } from '@/domains/model';
import { Atlas } from '@/components/map/Atlas';
import { FamilyHeader, FamilyList, DetailHeader, DetailBody, Actions } from '@/components/map/Panel';
import { Float, Hit, Glass, T, Icon, row, lift, middle, useColors } from '@/components/ui';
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
  const sheet = useRef(new Animated.Value(0)).current;
  const start = useRef(0),
    scroll = useRef<ScrollView>(null);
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
  const height = heights[snap];
  const mission = g.tasks.find((t) => !t.done);
  const normal = snap !== 2,
    unread = data.inbox.filter((n) => n.group === data.current && !n.read).length;
  const change = (n: number) => {
    setSnap(n);
    if (n < 2) scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const animate = (n: number) => {
    Animated.spring(sheet, {
      toValue: heights[n],
      mass: 1,
      stiffness: 370,
      damping: 36,
      useNativeDriver: false,
      overshootClamping: true,
    }).start();
  };
  useEffect(() => {
    sheet.setValue(height);
  }, [h, w]);
  useEffect(() => {
    if (reduced) sheet.setValue(height);
    else animate(snap);
  }, [height, reduced]);
  useEffect(() => {
    seek(0);
    play(false);
    setBanner(false);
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
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, s) => Math.abs(s.dy) > 6 && Math.abs(s.dy) > Math.abs(s.dx),
        onPanResponderGrant: () => {
          start.current = height;
          sheet.stopAnimation();
        },
        onPanResponderMove: (_, s) =>
          sheet.setValue(Math.min(expanded, Math.max(heights[0], start.current - s.dy))),
        onPanResponderRelease: (_, s) => {
          const n =
            Math.abs(s.dy) > 40 || Math.abs(s.vy) > 0.45
              ? Math.min(2, Math.max(0, snap + (s.dy < 0 ? 1 : -1)))
              : snap;
          if (n === snap) animate(n);
          else change(n);
        },
        onPanResponderTerminate: () => animate(snap),
      }),
    [height, snap, expanded, mid],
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
  const controlsBottom = height + 28;
  const room = h - controlsBottom - top - 60;
  const addZoom = (delta: number) => setZoom({ step: delta, tick: Date.now() });
  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      <Atlas top={top + 62} bottom={Math.min(height, mid)} zoom={zoom} progress={progress} />
      <LinearGradient
        pointerEvents="none"
        colors={c.dark ? ['#05091ca0', '#05091c00'] : ['#f7f8ff99', '#ffffff00']}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, height: top + 80 }}
      />
      <View
        pointerEvents="box-none"
        style={[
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
      </View>
      {normal && (
        <>
          {!f && (
            <View style={{ position: 'absolute', top: top + 61, left: 15 }}>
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
            </View>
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
          <View
            style={{ position: 'absolute', right: 14, bottom: controlsBottom + (quick ? 54 : 0), gap: 9 }}
          >
            {!f && h >= 720 && room > 230 && g.prefs.missions && mission && (
              <Float name="flag" label="Ver missão" color={c.pink} onPress={() => setBanner((v) => !v)} />
            )}
            {f?.kind === 'profile' && room > 215 && (
              <Float name="route" label="Último percurso" onPress={() => showTrip(f.p)} />
            )}
            {room > 203 && h >= 720 && (
              <Float name="target" label="Centralizar" onPress={() => set({ resetCamera: Date.now() })} />
            )}
            <Float name="layers" label="Camadas" onPress={() => open('layers')} />
            {!f && <Float name="plus" label="Adicionar" onPress={() => open('add')} />}
          </View>
          {!f && (
            <View style={{ position: 'absolute', bottom: controlsBottom, left: 14 }}>
              <Float
                name="sos"
                label="Configurar SOS"
                caption={h < 720 ? 'SOS' : g.contact ? 'SOS · Teste' : 'Configurar SOS'}
                color={c.text}
                onPress={() => open(g.contact ? 'countdown' : 'sos')}
              />
            </View>
          )}
          {room > 245 && snap === 0 && (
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
          {quick && (
            <View style={{ position: 'absolute', bottom: controlsBottom, left: 0, right: 0 }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 14, gap: 9 }}
              >
                {[
                  ['power', 'Carregue o celular'],
                  ['heart', 'Estou bem'],
                  ['chat', 'Te espero aqui'],
                ].map(([name, msg]) => (
                  <Float
                    key={msg}
                    name={name as 'power' | 'heart' | 'chat'}
                    caption={msg}
                    label={msg}
                    onPress={() => {
                      if (commit((s) => send(s, quick, msg)))
                        notice('Mensagem simulada para ' + titleFor(quick, data));
                    }}
                  />
                ))}
              </ScrollView>
            </View>
          )}
        </>
      )}
      <Animated.View
        style={[
          lift,
          {
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: sheet,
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
        <View
          style={{
            paddingHorizontal: 19,
            paddingTop: 3,
            ...(Platform.OS === 'web' ? { touchAction: 'none' as const } : {}),
          }}
          {...pan.panHandlers}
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
    </View>
  );
}
