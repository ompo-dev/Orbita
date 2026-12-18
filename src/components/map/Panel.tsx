import React, { useEffect, useState } from 'react';
import { View, ScrollView } from 'react-native';
import {
  Icon,
  Avatar,
  Label,
  Mark,
  Row,
  Card,
  Hit,
  T,
  Button,
  Battery,
  row,
  middle,
  useColors,
  type IconName,
} from '../ui';
import { useApp, focus, showPerson, showTrip, open, edit, notice, set } from '@/store/store';
import {
  people,
  own,
  active,
  titleFor,
  tracks,
  ago,
  clock,
  when,
  type Person,
  type Task,
} from '@/domains/model';
import { places } from '@/domains/geo';
import { summary, route, trip } from '@/data/trips';
const trackIcons: IconName[] = ['users', 'paw', 'key', 'place', 'calendar'];
export function FamilyHeader({ expand }: { expand: () => void }) {
  const data = useApp((s) => s.data),
    g = active(data),
    track = useApp((s) => s.track),
    c = useColors();
  return (
    <>
      <View style={[row, { justifyContent: 'space-between', paddingBottom: 12, gap: 6 }]}>
        <T variant="title" numberOfLines={1} style={{ flexShrink: 1, fontSize: 26 }}>
          {track === 'Pessoas' ? g.title : track}
        </T>
        <Hit
          style={[
            row,
            { paddingHorizontal: 10, minHeight: 37, borderRadius: 21, backgroundColor: c.tint, gap: 5 },
          ]}
          onPress={() =>
            open(
              track === 'Pessoas'
                ? 'invite'
                : track === 'Locais'
                  ? 'fence'
                  : track === 'Agenda'
                    ? 'task'
                    : 'tag',
              { kind: track === 'Pets' ? 'pet' : 'item' },
            )
          }
        >
          <Icon name={track === 'Pessoas' ? 'addPerson' : 'plus'} size={15} color={c.accent} />
          <T variant="caption" color={c.accent}>
            {track === 'Pessoas' ? 'Convidar' : 'Adicionar'}
          </T>
        </Hit>
      </View>
      <View style={[row, { gap: 7, paddingBottom: 9 }]}>
        {tracks.map((item, i) => (
          <Hit
            accessibilityLabel={item}
            accessibilityRole="tab"
            accessibilityState={{ selected: item === track }}
            key={item}
            style={[
              row,
              middle,
              {
                height: 42,
                flex: item === track ? 2.15 : 1,
                borderWidth: 0.6,
                borderColor: item === track ? 'transparent' : c.border,
                borderRadius: 19,
                gap: 5,
                backgroundColor: item === track ? (c.dark ? '#e8dfff' : '#2a273b') : c.surface,
              },
            ]}
            onPress={() => {
              set({ track: item, resetCamera: Date.now() });
              expand();
            }}
          >
            <Icon
              name={trackIcons[i]}
              size={20}
              color={item === track ? (c.dark ? '#1b172c' : '#fff') : c.text}
            />
            {item === track && (
              <T
                variant="caption"
                numberOfLines={1}
                color={c.dark ? '#1b172c' : '#fff'}
                style={{ fontSize: 11, flexShrink: 1 }}
              >
                {item}
              </T>
            )}
          </Hit>
        ))}
      </View>
    </>
  );
}
export function FamilyList() {
  const data = useApp((s) => s.data),
    group = active(data),
    g = own(data),
    track = useApp((s) => s.track),
    c = useColors();
  const members = group.members.slice().sort((a, b) => Number(a === 'me') - Number(b === 'me'));
  const tags = g.tags.filter((t) => (track === 'Pets') === (t.type === 'pet'));
  const tasks = [...g.tasks].sort((a, b) => a.when.localeCompare(b.when));
  const empty =
    track === 'Locais'
      ? !g.fences.length
      : track === 'Pets' || track === 'Itens'
        ? !tags.length
        : track === 'Agenda'
          ? !tasks.length
          : false;
  return (
    <>
      {empty ? (
        <Card style={{ padding: 20, gap: 5 }}>
          <T variant="value">Nada por aqui ainda</T>
          <T variant="secondary">Toque em Adicionar para criar o primeiro registro deste círculo.</T>
        </Card>
      ) : track === 'Pessoas' ? (
        <>
          <Card>
            {members.map((id, i) => {
              const p = people[id],
                pause = id === 'me' && g.pause,
                bubble = id === 'me' && g.bubbleUntil > Date.now();
              return (
                <Hit
                  key={id}
                  accessibilityLabel={'Perfil de ' + titleFor(id, data)}
                  onPress={() => (pause || bubble ? open('privacy') : showPerson(id))}
                  style={[
                    row,
                    {
                      gap: 12,
                      minHeight: 77,
                      paddingVertical: 10,
                      borderTopWidth: i ? 0.65 : 0,
                      borderTopColor: c.border,
                    },
                  ]}
                >
                  <View>
                    <Avatar id={id} size={50} />
                    <View
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        right: 0,
                        width: 14,
                        height: 14,
                        borderRadius: 8,
                        borderWidth: 2,
                        borderColor: c.surface,
                        backgroundColor: pause ? '#979ab3' : bubble ? '#a88af6' : '#38cd8b',
                      }}
                    />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T variant="value" numberOfLines={1}>
                      {titleFor(id, data)}
                    </T>
                    <T variant="secondary" numberOfLines={1} style={{ fontSize: 13 }}>
                      {pause
                        ? 'Localização pausada'
                        : bubble
                          ? 'Bolha ativa'
                          : places[p.place].title + ' · ' + ago(p.since)}
                    </T>
                  </View>
                  <Battery level={p.level} />
                  <Icon name="right" size={14} color={c.textSecondary} />
                </Hit>
              );
            })}
          </Card>
          <Card>
            <Row
              name="flag"
              title="Fazer check-in"
              sub={data.checkedAt ? 'Último às ' + clock(data.checkedAt) : 'Avise que chegou bem'}
              action={() => open('checkin')}
            />
            <Row
              name="users"
              title="Gerenciar círculo"
              sub={members.length + ' participantes'}
              action={() => open('editCircle')}
            />
          </Card>
          <Button secondary title="Convidar alguém" icon="addPerson" onPress={() => open('invite')} />
        </>
      ) : track === 'Locais' ? (
        <Card>
          {g.fences.map((v) => (
            <Row
              key={v.id}
              name="place"
              title={v.title}
              sub={places[v.key].area + ' · ' + v.radius + ' m'}
              action={() => focus({ kind: 'spot', key: v.key, title: v.title, fenceId: v.id })}
            />
          ))}
        </Card>
      ) : track === 'Agenda' ? (
        <Card>
          {tasks.map((t) => (
            <Row
              key={t.id}
              name={t.done ? 'check' : 'flag'}
              title={t.title}
              sub={t.when + ' · ' + titleFor(t.who, data) + (t.done ? ' · Concluída' : '')}
              action={() => focus({ kind: 'spot', key: t.place, title: t.title, taskId: t.id })}
            />
          ))}
        </Card>
      ) : (
        <Card>
          {tags.map((t) => (
            <Row
              key={t.id}
              name={t.type === 'pet' ? 'paw' : 'key'}
              title={t.title}
              sub={places[t.place].title}
              action={() => focus({ kind: 'spot', key: t.place, title: t.title, tagId: t.id })}
            >
              <Battery level={t.battery} />
            </Row>
          ))}
        </Card>
      )}
      <Hit onPress={() => open('demo')} style={[row, middle, { gap: 6, minHeight: 40 }]}>
        <Icon name="info" color={c.textSecondary} size={14} />
        <T variant="caption">Dados simulados · Órbita</T>
      </Hit>
    </>
  );
}
export function DetailHeader() {
  const data = useApp((s) => s.data),
    f = useApp((s) => s.focus),
    c = useColors();
  if (!f) return null;
  if (f.kind === 'spot')
    return (
      <View style={{ gap: 6, paddingBottom: 15 }}>
        <T variant="heading" numberOfLines={2}>
          {f.title}
        </T>
        <T variant="secondary">
          {places[f.key].title} · {places[f.key].area}
        </T>
      </View>
    );
  const p = people[f.p];
  if (f.kind === 'route') {
    const t = f.fromMe ? route('casa', p.place) : trip(f.p, f.day);
    return (
      <View style={[row, { justifyContent: 'space-between', paddingBottom: 10, gap: 9 }]}>
        <View style={{ flex: 1 }}>
          <T variant="heading">
            {t?.minutes} min · {t?.km.toLocaleString('pt-BR')} km
          </T>
          <T variant="secondary" numberOfLines={2}>
            {f.fromMe ? 'Até ' + titleFor(f.p, data) : titleFor(f.p, data) + ' · ' + when(f.day)} ·{' '}
            {places[p.place].title}
          </T>
        </View>
        <Avatar id={f.p} />
      </View>
    );
  }
  const approx = f.p === 'me' && own(data).bubbleUntil > Date.now();
  return (
    <View style={{ gap: 5, paddingBottom: 16 }}>
      <View style={[row, { justifyContent: 'space-between', gap: 5 }]}>
        <T variant="title" numberOfLines={1} style={{ flexShrink: 1 }}>
          {titleFor(f.p, data)}
        </T>
        <View
          style={{
            backgroundColor: c.surface,
            borderRadius: 15,
            borderWidth: 1,
            borderColor: c.border,
            padding: 10,
          }}
        >
          <Battery level={p.level} />
        </View>
      </View>
      <View style={[row, { gap: 8 }]}>
        <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: '#26c77b' }} />
        <T variant="value">{approx ? 'Localização aproximada' : places[p.place].title}</T>
      </View>
      <T variant="secondary">
        {places[p.place].area} · há {ago(p.since)}
      </T>
    </View>
  );
}
export function DetailBody({
  playing,
  toggle,
  progress,
  seek,
}: {
  playing: boolean;
  toggle: () => void;
  progress: number;
  seek: (v: number) => void;
}) {
  const data = useApp((s) => s.data),
    g = own(data),
    f = useApp((s) => s.focus),
    c = useColors();
  const [seekWidth, measureSeek] = useState(210);
  if (!f) return null;
  if (f.kind === 'spot') {
    const tag = g.tags.find((t) => t.id === f.tagId),
      task = g.tasks.find((t) => t.id === f.taskId),
      fence = g.fences.find((t) => t.id === f.fenceId);
    return (
      <>
        {task && (
          <>
            <Card>
              <Row
                name="flag"
                title={task.done ? 'Missão concluída' : 'Missão de hoje'}
                sub={task.when + ' · ' + titleFor(task.who, data)}
              />
            </Card>
            <Button
              title={task.done ? 'Reabrir missão' : 'Concluir missão'}
              icon="check"
              onPress={() => {
                if (edit({ tasks: g.tasks.map((t) => (t === task ? { ...t, done: !t.done } : t)) }))
                  notice(task.done ? 'Missão reaberta' : 'Missão concluída');
              }}
            />
          </>
        )}
        {tag && (
          <>
            <Card>
              <Row name={tag.type === 'pet' ? 'paw' : 'key'} title="Última posição" sub="Agora · Simulação">
                <Battery level={tag.battery} />
              </Row>
            </Card>
            <Button
              title="Simular busca"
              icon="target"
              onPress={() => notice('Simulação · ' + tag.title + ' perto de ' + places[tag.place].title)}
            />
          </>
        )}
        {fence && (
          <Card>
            <Row name="target" title={'Raio de ' + fence.radius + ' m'} sub="Alerta de local" />
            <Row
              title="Na chegada"
              toggle={[
                fence.arrive,
                (v) => edit({ fences: g.fences.map((a) => (a === fence ? { ...a, arrive: v } : a)) }),
              ]}
            />
            <Row
              title="Na saída"
              toggle={[
                fence.depart,
                (v) => edit({ fences: g.fences.map((a) => (a === fence ? { ...a, depart: v } : a)) }),
              ]}
            />
          </Card>
        )}
        <Button
          secondary
          title="Editar"
          icon="pencil"
          onPress={() =>
            open(fence ? 'fence' : task ? 'task' : 'tag', {
              id: (task ?? fence ?? tag)?.id,
              kind: tag?.type,
              key: f.key,
            })
          }
        />
        <Button secondary danger title="Remover" icon="trash" onPress={() => open('remove')} />
      </>
    );
  }
  const p = people[f.p],
    r = summary([f.p]);
  if (f.kind === 'route') {
    const t = trip(f.p, f.day),
      start = f.fromMe ? 'casa' : t.start;
    return (
      <>
        <Card>
          <View style={[row, { gap: 16, paddingVertical: 8 }]}>
            <Hit
              onPress={toggle}
              accessibilityLabel={playing ? 'Pausar reprodução' : 'Reproduzir percurso'}
              style={[middle, { backgroundColor: '#6e48e3', height: 49, width: 49, borderRadius: 26 }]}
            >
              <Icon name={playing ? 'pause' : 'play'} color="white" />
            </Hit>
            <Hit
              accessibilityLabel="Posição no percurso"
              onLayout={(e) => measureSeek(e.nativeEvent.layout.width)}
              style={{ flex: 1, justifyContent: 'center', height: 42 }}
              onPress={(e) =>
                seek(Math.min(1, Math.max(0, (e.nativeEvent.locationX ?? 0) / Math.max(1, seekWidth))))
              }
            >
              <View pointerEvents="none" style={{ height: 7, backgroundColor: c.soft, borderRadius: 9 }}>
                <View
                  style={{
                    width: (progress * 100 + '%') as `${number}%`,
                    height: 7,
                    borderRadius: 9,
                    backgroundColor: '#ee5999',
                  }}
                />
              </View>
            </Hit>
            <T variant="caption">{Math.round(progress * 100)}%</T>
          </View>
        </Card>
        <Card>
          <Row name="place" title={places[start].title} sub={places[start].area} />
          <Row name="flag" title={places[p.place].title} sub={places[p.place].area} />
        </Card>
        {!f.fromMe && (
          <Card>
            <Row name="speed" title="Velocidade máxima" sub={t.top + ' km/h'} />
            <Row name="mobile" title="Distrações" sub={String(t.phone)} />
            <Row name="stop" title="Frenagens bruscas" sub={String(t.brake)} />
            <Row name="power" title="Acelerações rápidas" sub={String(t.accel)} />
          </Card>
        )}
        <T variant="caption">Reprodução de um trajeto simulado. Não use para navegar.</T>
      </>
    );
  }
  return (
    <>
      <Card>
        {f.p === 'me' ? (
          <Row name="bubble" title="Minha privacidade" action={() => open('privacy')} />
        ) : (
          <Row
            name="bell"
            title="Alerta de local"
            sub={g.alerts[f.p] ? 'Chegadas e saídas' : 'Receber atualizações'}
            toggle={[!!g.alerts[f.p], (v) => edit({ alerts: { ...g.alerts, [f.p]: v } })]}
          />
        )}
      </Card>
      <Card>
        <Row
          name="history"
          title="Histórico de localização"
          sub="Confira as paradas e os percursos"
          action={() => open('history', { p: f.p })}
        />
        {f.p !== 'me' && (
          <Row name="time" title="Aviso de chegada" action={() => open('arrive', { p: f.p })} />
        )}
      </Card>
      <Label>Direção nesta semana</Label>
      <Card>
        <Row
          name="car"
          title={r.distance + ' km em ' + r.count + ' percursos'}
          sub={'Velocidade máxima de ' + r.top + ' km/h'}
          action={() => showTrip(f.p)}
        />
        <Row name="speed" title="Excesso de velocidade">
          <T variant="value">{r.speed}</T>
        </Row>
        <Row name="mobile" title="Distrações">
          <T variant="value">{r.phone}</T>
        </Row>
      </Card>
    </>
  );
}
export function Actions({ p }: { p: Person }) {
  const t = route('casa', people[p].place);
  const list: [IconName, string, () => void][] =
    p === 'me'
      ? [
          ['history', 'Histórico', () => open('history', { p })],
          ['bubble', 'Privacidade', () => open('privacy')],
          ['flag', 'Check-in', () => open('checkin')],
        ]
      : [
          ['route', t?.minutes + ' min', () => showTrip(p, 0, true)],
          ['phone', 'Ligar', () => open('call', { p })],
          ['chat', 'Texto', () => open('chat', { p })],
          ['bell', 'Alertas', () => open('placeAlerts', { p })],
        ];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 9, paddingHorizontal: 15, paddingVertical: 9 }}
    >
      {list.map(([name, title, fn]) => (
        <Hit
          key={title}
          onPress={fn}
          style={[
            row,
            middle,
            { gap: 7, minHeight: 45, paddingHorizontal: 15, backgroundColor: '#292639', borderRadius: 24 },
          ]}
        >
          <Icon name={name} color="white" size={18} />
          <T variant="label" color="white">
            {title}
          </T>
        </Hit>
      ))}
    </ScrollView>
  );
}
