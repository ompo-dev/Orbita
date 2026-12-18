import { useMemo, useEffect, useState } from 'react';
import { StyleSheet, View, type ViewProps, type NativeSyntheticEvent } from 'react-native';
import { requireNativeViewManager } from 'expo-modules-core';
import { useColors } from '@/hooks/use-colors';
import { active, own } from '@/domains/model';
import { makeScene } from '@/domains/mapScene';
import { focus, get, open, showPerson, useApp, update, set } from '@/store/store';
import { Hit, T } from '@/components/ui';
import { grid } from '@/data/earth.json';
import { Atlas as LocalAtlas } from './LocalAtlas';
import type { AtlasProps } from './Atlas.types';

interface MapProps extends ViewProps {
  sceneJSON: string;
  command: string;
  progress: number;
  onAction: (event: NativeSyntheticEvent<{ kind: string; id: string }>) => void;
}
const NativeMap = requireNativeViewManager<MapProps>('OrbitaMap');
function select(id: string) {
  const data = get().data,
    g = own(data);
  const person = active(data).members.find((p) => 'p:' + p === id);
  if (person) {
    showPerson(person);
    return;
  }
  if (id === 'privacy') {
    open('privacy');
    return;
  }
  const fence = g.fences.find((x) => 'f:' + x.id === id),
    tag = g.tags.find((x) => 't:' + x.id === id),
    task = g.tasks.find((x) => 'q:' + x.id === id);
  if (fence) focus({ kind: 'spot', key: fence.key, title: fence.title, fenceId: fence.id });
  else if (tag) focus({ kind: 'spot', key: tag.place, title: tag.title, tagId: tag.id });
  else if (task) focus({ kind: 'spot', key: task.place, title: task.title, taskId: task.id });
  else if (id === 'start' || id === 'end') set({ resetCamera: get().resetCamera + 1 });
}
export function Atlas(props: AtlasProps) {
  const { top, bottom, zoom, progress, footer = 72, onMotion, onGlobe } = props;
  const data = useApp((s) => s.data),
    track = useApp((s) => s.track),
    f = useApp((s) => s.focus),
    reset = useApp((s) => s.resetCamera);
  const [offline, setOffline] = useState(false);
  const c = useColors();
  const local = data.mapLayer === 'local';
  const sceneJSON = useMemo(() => {
    const scene = makeScene(data, track, f, reset);
    const prefs = own(data).prefs;
    return JSON.stringify({
      ...scene,
      grid,
      top,
      bottom: footer,
      dark: c.dark,
      labels: prefs.labels,
      satellite: data.mapLayer === 'satellite',
      haptics: prefs.vibrate,
    });
  }, [data, track, f, reset, footer, top, c.dark]);
  useEffect(() => {
    if (local) {
      onGlobe?.(false);
      onMotion?.(false);
      setOffline(false);
    }
  }, [local, onGlobe, onMotion]);
  if (local) return <LocalAtlas {...props} />;
  const command = zoom.tick
    ? (zoom.step === -9 ? 'globe' : zoom.step === 0 ? 'home' : zoom.step > 0 ? 'in' : 'out') +
      ':' +
      zoom.tick
    : '';
  return (
    <View style={[StyleSheet.absoluteFill, { bottom, backgroundColor: c.soft }]}>
      <NativeMap
        style={StyleSheet.absoluteFill}
        sceneJSON={sceneJSON}
        progress={progress}
        command={command}
        onAction={({ nativeEvent: { kind, id } }) => {
          switch (kind) {
            case 'select':
              select(id);
              break;
            case 'moving':
              onMotion?.(true);
              break;
            case 'settled':
              onMotion?.(false);
              break;
            case 'globe':
              onGlobe?.(true);
              break;
            case 'map':
              onGlobe?.(false);
              break;
            case 'invalid':
            case 'offline':
              setOffline(true);
              break;
            case 'loaded':
              setOffline(false);
              break;
          }
        }}
      />
      {offline && (
        <Hit
          accessibilityLabel="Usar mapa offline"
          onPress={() => update({ mapLayer: 'local' })}
          style={{
            position: 'absolute',
            alignSelf: 'center',
            top: top + 32,
            borderRadius: 22,
            padding: 12,
            backgroundColor: c.surface,
          }}
        >
          <T variant="label" color={c.accent}>
            Sem mapas? Usar a área offline
          </T>
        </Hit>
      )}
    </View>
  );
}
