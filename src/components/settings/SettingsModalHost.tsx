import React, { useState, useEffect, useRef } from 'react';
import { View, Keyboard, Linking, Platform } from 'react-native';
import { SheetFrame } from '../native/SheetFrame';
import { Spacing } from '@/constants/theme';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import {
  open,
  close,
  back,
  useApp,
  get,
  set,
  notice,
  commit,
  showTrip,
  focus,
  edit,
  update,
  type Page,
  type ModalName,
} from '@/store/store';
import {
  active,
  own,
  send,
  titleFor,
  checkIn,
  triggerSOS,
  people,
  historyDays,
  when,
  clock,
  type Person,
  type Prefs,
} from '@/domains/model';
import { places } from '@/domains/geo';
import { trip } from '@/data/trips';
import { restore } from '@/store/store';
import { ObjectEditor, Circles } from './Editors';
import {
  T,
  Row,
  Label,
  Hit,
  Icon,
  Avatar,
  Toast,
  Pick,
  Input,
  Card,
  Mark,
  Button,
  Float,
  useColors,
  middle,
  row,
  type IconName,
} from '../ui';
const titles: Record<ModalName, string> = {
  circles: 'Círculos',
  settings: 'Ajustes',
  messages: 'Mensagens',
  chat: 'Conversa',
  profile: 'Meu perfil',
  add: 'Adicionar',
  group: 'Novo círculo',
  invite: 'Convidar',
  join: 'Entrar no círculo',
  layers: 'Mapa',
  task: 'Missão',
  tag: 'Rastreador',
  fence: 'Local',
  sos: 'Configurar SOS',
  countdown: 'Simular SOS',
  result: 'Simulação',
  notify: 'Notificações',
  placeAlerts: 'Alertas de local',
  call: 'Ligação simulada',
  history: 'Histórico',
  privacy: 'Privacidade',
  credits: 'Créditos',
  reset: 'Restaurar',
  checkin: 'Check-in',
  safety: 'Proteção',
  arrive: 'Aviso de chegada',
  editCircle: 'Gerenciar círculo',
  demo: 'Sobre o Órbita',
  remove: 'Remover',
  crash: 'Alerta de acidente',
};
export function SettingsModalHost() {
  const stack = useApp((s) => s.stack),
    page = stack.at(-1);
  if (!page) return null;
  return (
    <SheetFrame
      visible
      title={titles[page.name]}
      onClose={close}
      size="full"
      headerLeading={stack.length > 1 ? <Float name="left" label="Anterior" onPress={back} /> : undefined}
      overlay={<Toast />}
    >
      <View key={stack.length + page.name} style={{ gap: Spacing.four }}>
        <Body page={page} />
      </View>
    </SheetFrame>
  );
}
function Chat({ p }: { p: Person }) {
  const s = useApp((s) => s.data),
    c = useColors(),
    [value, write] = useState('');
  const items = s.inbox.filter((m) => m.group === s.current && m.to === p);
  useEffect(() => {
    if (items.some((m) => !m.read))
      commit((v) => ({
        ...v,
        inbox: v.inbox.map((m) => (m.group === v.current && m.to === p ? { ...m, read: true } : m)),
      }));
  }, [p]);
  function submit() {
    if (commit((d) => send(d, p, value))) {
      write('');
      Keyboard.dismiss();
    }
  }
  return (
    <>
      <View style={[row, { gap: 12 }]}>
        <Avatar id={p} />
        <View>
          <T variant="heading">{titleFor(p, s)}</T>
          <T variant="caption">Conversa de demonstração</T>
        </View>
      </View>
      <View style={[row, { gap: 8 }]}>
        <Input
          value={value}
          placeholder="Escrever mensagem"
          style={{ flex: 1 }}
          maxLength={360}
          onChangeText={write}
          onSubmitEditing={submit}
          returnKeyType="send"
        />
        <Float name="share" color={c.accent} label="Enviar mensagem" onPress={submit} />
      </View>
      <Pick
        list={['Estou bem', 'Já cheguei', 'Me liga?']}
        selected=""
        onSelect={(i) => commit((v) => send(v, p, ['Estou bem', 'Já cheguei', 'Me liga?'][i]))}
      />
      {items.length === 0 && <T variant="secondary">As mensagens ficarão só neste dispositivo.</T>}
      {items.map((m) => (
        <View
          key={m.id}
          style={{
            alignSelf: m.mine ? 'flex-end' : 'flex-start',
            maxWidth: '85%',
            backgroundColor: m.mine ? '#6c47e6' : c.surface,
            borderRadius: 21,
            padding: 14,
            gap: 4,
          }}
        >
          <T style={{ fontSize: 16 }} color={m.mine ? 'white' : c.text}>
            {m.body}
          </T>
          <T variant="caption" color={m.mine ? '#e3dbfd' : c.textSecondary}>
            {clock(m.date)}
          </T>
        </View>
      ))}
    </>
  );
}
function Countdown() {
  const [remaining, show] = useState(5),
    sent = useRef(false),
    c = useColors();
  useEffect(() => {
    const timer = setInterval(() => show((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (remaining !== 0 || sent.current || get().stack.at(-1)?.name !== 'countdown') return;
    sent.current = true;
    if (commit((s) => triggerSOS(s))) set({ stack: [{ name: 'result' }] });
  }, [remaining]);
  return (
    <View style={[middle, { gap: 20, paddingTop: 35 }]}>
      <Mark name="sos" size={95} color={c.danger} />
      <T variant="metric" color={c.danger} style={{ fontSize: 75 }}>
        {remaining}
      </T>
      <T variant="secondary" style={{ textAlign: 'center' }}>
        Simulação local. Nenhuma mensagem, ligação ou solicitação de socorro será enviada.
      </T>
      <Button danger title="Cancelar simulação" onPress={close} />
    </View>
  );
}
function Body({ page }: { page: Page }) {
  const s = useApp((s) => s.data),
    f = useApp((s) => s.focus),
    g = own(s),
    current = active(s),
    c = useColors(),
    p = page.p ?? 'me';
  const peers = current.members.filter((id) => id !== 'me'),
    name = titleFor(p, s);
  const pref = (key: keyof Prefs, value: boolean) => edit({ prefs: { ...g.prefs, [key]: value } });
  const quick = (icon: IconName, title: string, action: ModalName, sub?: string) => (
    <Row key={action + title} name={icon} title={title} sub={sub} action={() => open(action)} />
  );
  switch (page.name) {
    case 'tag':
    case 'task':
    case 'fence':
      return <ObjectEditor page={page} />;
    case 'profile':
    case 'join':
    case 'invite':
    case 'circles':
    case 'group':
    case 'editCircle':
      return <Circles page={page} />;
    case 'add':
      return (
        <Card>
          {quick('addPerson', 'Adicionar pessoa', 'invite')}
          {quick('place', 'Salvar local', 'fence')}
          <Row name="paw" title="Cadastrar pet" action={() => open('tag', { kind: 'pet' })} />
          <Row name="key" title="Cadastrar item" action={() => open('tag', { kind: 'item' })} />
          {quick('flag', 'Criar missão', 'task')}
          {quick('users', 'Novo círculo', 'group')}
          {quick('check', 'Fazer check-in', 'checkin')}
        </Card>
      );
    case 'settings':
      return (
        <>
          <Card>
            <Row
              title={s.name}
              sub="Meu perfil · Demonstração"
              action={() => open('profile')}
              icon={<Avatar id="me" />}
            />
          </Card>
          <Card>
            {quick('users', 'Meus círculos', 'circles', current.title)}
            {quick('layers', 'Aparência do mapa', 'layers')}
            {quick('bell', 'Notificações inteligentes', 'notify')}
            {quick('shield', 'Privacidade', 'privacy')}
            {quick('sos', 'Ajuda SOS', 'sos')}
          </Card>
          <Card>
            <Row
              name="mobile"
              title="Resposta tátil"
              toggle={[g.prefs.vibrate, (b) => pref('vibrate', b)]}
            />
            {quick('info', 'Sobre o Órbita', 'demo')}
            {quick('map', 'Fontes do mapa', 'credits')}
            {quick('reset', 'Restaurar demonstração', 'reset')}
          </Card>
        </>
      );
    case 'demo':
      return (
        <>
          <View style={[middle, { gap: 12 }]}>
            <Image
              source={
                c.dark
                  ? require('../../../assets/images/orbita/dark-icon.png')
                  : require('../../../assets/images/orbita/light-icon.png')
              }
              style={{ height: 95, width: 95, borderRadius: 24 }}
            />
            <T variant="title">Órbita</T>
            <T variant="caption">{Constants.expoConfig?.version} · MODO DEMONSTRAÇÃO</T>
          </View>
          <Card style={{ gap: 13, padding: 18 }}>
            <T variant="value">Tudo fica neste iPhone</T>
            <T variant="secondary">
              Explore os perfis, arraste o mapa e abra a bandeira para ver a missão do dia. Toque na alça
              para expandir o painel.
            </T>
            <T variant="secondary">
              Os nomes, as posições, os percursos e os eventos são exemplos. O mapa offline cobre parte da
              região de Porto Alegre. O app não coleta GPS, envia mensagens, cobra ou aciona ajuda.
            </T>
          </Card>
          <Button title="Explorar mapa" onPress={close} />
          <Button secondary title="Fontes e créditos" onPress={() => open('credits')} />
        </>
      );
    case 'credits':
      return (
        <>
          <T variant="heading">Cartografia</T>
          <T variant="secondary">
            Mapas da Apple no iPhone. Globo com dados de Natural Earth. Área offline com OpenFreeMap · ©
            OpenMapTiles · Dados © colaboradores do OpenStreetMap, ODbL 1.0. Trajetos de demonstração
            calculados com OSRM. Estilos Dia e Noite do Órbita.
          </T>
          <Card>
            {[
              ['Natural Earth', 'https://www.naturalearthdata.com/'],
              ['OpenStreetMap e licença', 'https://www.openstreetmap.org/copyright'],
              ['OpenFreeMap', 'https://openfreemap.org/'],
              ['OpenMapTiles', 'https://openmaptiles.org/'],
              ['OSRM', 'https://project-osrm.org/'],
              ['Perfis de exemplo · Random User', 'https://randomuser.me/photos/'],
              ['Corrigir o mapa', 'https://www.openstreetmap.org/fixthemap'],
            ].map(([name, url]) => (
              <Row
                key={name}
                name="info"
                title={name}
                action={() => void Linking.openURL(url).catch(() => notice('Link indisponível'))}
              />
            ))}
          </Card>
        </>
      );
    case 'layers':
      return (
        <>
          <Label>Aparência</Label>
          <View style={[row, { gap: 12 }]}>
            {(['day', 'night'] as const).map((style, i) => (
              <Hit
                key={style}
                onPress={() => update({ style })}
                style={{
                  flex: 1,
                  borderRadius: 22,
                  overflow: 'hidden',
                  borderWidth: 3,
                  borderColor: style === s.style ? c.accent : c.border,
                  backgroundColor: c.surface,
                }}
              >
                <Image
                  source={
                    i
                      ? require('../../../assets/casa-night.webp')
                      : require('../../../assets/casa-day.webp')
                  }
                  style={{ height: 122, width: '100%' }}
                />
                <View style={[row, middle, { padding: 12, gap: 7 }]}>
                  <Icon name={i ? 'moon' : 'sun'} />
                  <T variant="value">{i ? 'Noite' : 'Dia'}</T>
                </View>
              </Hit>
            ))}
          </View>
          <Card>
            <Row
              name="auto"
              title="Seguir o iPhone"
              toggle={[s.style === 'auto', (v) => update({ style: v ? 'auto' : c.dark ? 'night' : 'day' })]}
            />
          </Card>
          {Platform.OS === 'ios' && (
            <>
              <Label>Tipo de mapa</Label>
              <Card>
                <Row
                  name="map"
                  title="Ruas"
                  sub="Mapas da Apple"
                  selected={!s.mapLayer || s.mapLayer === 'standard'}
                  action={() => update({ mapLayer: 'standard' })}
                />
                <Row
                  name="globe"
                  title="Satélite"
                  sub="Imagens e ruas do Apple Maps"
                  selected={s.mapLayer === 'satellite'}
                  action={() => update({ mapLayer: 'satellite' })}
                />
                <Row
                  name="cloud"
                  title="Área offline"
                  sub="Porto Alegre e região · sem internet"
                  selected={s.mapLayer === 'local'}
                  action={() => update({ mapLayer: 'local' })}
                />
              </Card>
              <T variant="secondary">
                Afaste dois dedos para aproximar. Junte-os para ver o globo nos mapas da Apple.
              </T>
            </>
          )}
          <Label>Camadas</Label>
          <Card>
            <Row
              name="pin"
              title={
                Platform.OS !== 'ios' || s.mapLayer === 'local'
                  ? 'Nomes das cidades'
                  : s.mapLayer === 'satellite'
                    ? 'Nomes e ruas'
                    : 'Pontos de interesse'
              }
              toggle={[g.prefs.labels, (v) => pref('labels', v)]}
            />
            <Row name="route" title="Rota da missão" toggle={[g.prefs.roads, (v) => pref('roads', v)]} />
            <Row
              name="flag"
              title="Bandeira de missão"
              toggle={[g.prefs.missions, (v) => pref('missions', v)]}
            />
          </Card>
          <Button title="Ver mapa" onPress={close} />
        </>
      );
    case 'privacy':
      return (
        <>
          <Card>
            <Row
              name="navigation"
              title="Compartilhar localização"
              sub={current.title + ' · Posição simulada'}
              toggle={[
                !g.pause,
                (b) => {
                  if (edit({ pause: !b, bubbleUntil: 0 }) && !b && f?.kind === 'profile' && f.p === 'me')
                    set({ focus: null });
                },
              ]}
            />
          </Card>
          <Label>Bolha de privacidade</Label>
          <T variant="secondary">
            A bolha substitui o seu ponto exato por uma área aproximada. O check-in fica indisponível
            enquanto ela estiver ativa.
          </T>
          {g.bubbleUntil > Date.now() ? (
            <Button
              title={'Encerrar bolha · até ' + clock(g.bubbleUntil)}
              onPress={() => edit({ bubbleUntil: 0 })}
            />
          ) : (
            <Card>
              {[15, 60, 180].map((min) => (
                <Row
                  key={min}
                  name="bubble"
                  title={min === 15 ? '15 minutos' : min / 60 + ' h'}
                  action={() => {
                    if (edit({ pause: false, bubbleUntil: Date.now() + min * 60000 })) {
                      close();
                      notice('Bolha ativada');
                    }
                  }}
                />
              ))}
            </Card>
          )}
        </>
      );
    case 'messages':
      return (
        <>
          <View style={[row, { gap: 15 }]}>
            {peers.map((v) => (
              <Hit key={v} style={middle} onPress={() => open('chat', { p: v })}>
                <Avatar id={v} size={60} />
                <T variant="label">{titleFor(v, s)}</T>
              </Hit>
            ))}
          </View>
          <Label>Atualizações de {current.title}</Label>
          {s.inbox.some((n) => n.group === s.current) ? (
            <Card>
              {s.inbox
                .filter((n) => n.group === s.current)
                .map((n) => (
                  <Row
                    key={n.id}
                    name={n.read ? 'chat' : 'inbox'}
                    title={
                      (n.mine ? 'Você' : n.to === 'todos' ? current.title : titleFor(n.to, s)) +
                      ' · ' +
                      clock(n.date)
                    }
                    sub={n.body}
                    color={!n.read ? c.accent : undefined}
                    action={() => {
                      if (n.to !== 'todos') open('chat', { p: n.to });
                      else update({ inbox: s.inbox.map((v) => (v === n ? { ...v, read: true } : v)) });
                    }}
                  />
                ))}
            </Card>
          ) : (
            <T variant="secondary">Nenhuma mensagem neste círculo.</T>
          )}
          <Button
            secondary
            title="Marcar todas como lidas"
            onPress={() =>
              update({ inbox: s.inbox.map((n) => (n.group === s.current ? { ...n, read: true } : n)) })
            }
          />
        </>
      );
    case 'chat':
      return <Chat p={p} />;
    case 'call':
      return (
        <View style={[middle, { gap: 20, paddingTop: 50 }]}>
          <Avatar id={p} size={125} />
          <T variant="title">{name}</T>
          <T variant="secondary">Prévia local. Nenhuma ligação em curso.</T>
          <Button icon="end" title="Encerrar" onPress={close} danger />
        </View>
      );
    case 'notify':
      return (
        <>
          <Card>
            {(
              [
                ['low', 'Bateria fraca', 'power'],
                ['driving', 'Fim do trajeto', 'car'],
                ['weather', 'Mau tempo', 'cloud'],
              ] as const
            ).map(([k, t, i]) => (
              <Row key={k} name={i} title={t} toggle={[g.prefs[k], (v) => pref(k, v)]} />
            ))}
          </Card>
          <Label>Alertas de local</Label>
          <Card>
            {peers.length
              ? peers.map((id) => (
                  <Row
                    key={id}
                    title={titleFor(id, s)}
                    icon={<Avatar id={id} size={40} />}
                    toggle={[!!g.alerts[id], (v) => edit({ alerts: { ...g.alerts, [id]: v } })]}
                  />
                ))
              : quick('person', 'Adicionar alguém', 'invite')}
          </Card>
          <Button
            title="Simular avisos ativos"
            secondary
            onPress={() => {
              const messages = [
                g.prefs.low && peers.includes('lia') && 'Lia está com 10% de bateria.',
                g.prefs.driving && 'Percurso finalizado em Porto Alegre.',
                g.prefs.weather && 'Previsão de chuva na região.',
                ...peers
                  .filter((id) => g.alerts[id])
                  .map((id) => {
                    const fence = g.fences.find((v) => v.key === people[id].place);
                    return fence && (fence.arrive || fence.depart)
                      ? titleFor(id, s) + (fence.arrive ? ' chegou a ' : ' saiu de ') + fence.title + '.'
                      : false;
                  }),
              ].filter(Boolean) as string[];
              if (!messages.length) return notice('Nenhum aviso aplicável.');
              if (commit((d) => messages.reduce((v, msg) => send(v, 'todos', msg, Date.now(), false), d)))
                open('messages');
            }}
          />
        </>
      );
    case 'placeAlerts':
    case 'arrive':
      return (
        <>
          <T variant="value">{name}</T>
          <Card>
            <Row
              name="bell"
              title="Receber alertas"
              toggle={[!!g.alerts[p], (v) => edit({ alerts: { ...g.alerts, [p]: v } })]}
            />
          </Card>
          <T variant="secondary">Controle os avisos de chegada e saída nos locais do círculo.</T>
          <Card>
            {g.fences.map((v) => (
              <Row
                key={v.id}
                name="place"
                title={v.title}
                sub={
                  [v.arrive ? 'Chegada' : '', v.depart ? 'Saída' : ''].filter(Boolean).join(' · ') ||
                  'Sem alertas'
                }
                action={() => open('fence', { key: v.key, id: v.id })}
              />
            ))}
          </Card>
          <Button title="Adicionar local" onPress={() => open('fence')} />
        </>
      );
    case 'checkin':
      return (
        <>
          <Card>
            <Row name="place" title={places.casa.title} sub={places.casa.area} />
          </Card>
          <T variant="secondary">O check-in de teste aparecerá nas mensagens de {current.title}.</T>
          <Button
            title="Confirmar check-in"
            onPress={() => {
              if (commit((s) => checkIn(s))) {
                close();
                notice('Check-in salvo');
              }
            }}
          />
        </>
      );
    case 'history':
      return (
        <>
          <View style={[row, { gap: 12 }]}>
            <Avatar id={p} />
            <T variant="heading">{name}</T>
          </View>
          <T variant="secondary">
            Últimos {historyDays[s.plan]} dias · {s.plan}
          </T>
          <Card>
            {Array.from({ length: historyDays[s.plan] }, (_, i) => {
              const t = trip(p, i);
              return (
                <Row
                  key={i}
                  name="route"
                  title={when(i) + ' · ' + t.minutes + ' min'}
                  sub={
                    places[t.start].title +
                    ' → ' +
                    places[t.end].title +
                    ' · ' +
                    t.km.toLocaleString('pt-BR') +
                    ' km'
                  }
                  action={() => showTrip(p, i)}
                />
              );
            })}
          </Card>
        </>
      );
    case 'crash':
      return (
        <>
          <Card>
            <Row name="car" title="Simular detecção" toggle={[g.prefs.crash, (b) => pref('crash', b)]} />
          </Card>
          <T variant="secondary">
            Esta demonstração não detecta colisões reais. O evento de teste aparece apenas nas mensagens do
            círculo.
          </T>
          <Button
            title="Simular acidente"
            danger
            disabled={!g.prefs.crash}
            onPress={() => {
              if (
                commit((d) =>
                  send(d, 'todos', 'Acidente simulado. Nenhum serviço foi chamado.', Date.now(), false),
                )
              )
                open('messages');
            }}
          />
        </>
      );
    case 'sos':
      return (
        <>
          <T variant="secondary">
            Escolha quem receberia o alerta. O teste é local e não faz chamadas de emergência.
          </T>
          <Card>
            {peers.length
              ? peers.map((id) => (
                  <Row
                    key={id}
                    title={titleFor(id, s)}
                    icon={<Avatar id={id} />}
                    action={() => edit({ contact: id })}
                    selected={g.contact === id}
                  />
                ))
              : quick('person', 'Adicionar contato', 'invite')}
          </Card>
          <Card>
            <Row name="bell" title="Alerta silencioso" toggle={[g.silent, (v) => edit({ silent: v })]} />
          </Card>
          <Button
            title="Iniciar simulação de 5 s"
            danger
            icon="sos"
            disabled={!g.contact}
            onPress={() => open('countdown')}
          />
        </>
      );
    case 'countdown':
      return <Countdown />;
    case 'result':
      return (
        <>
          <Mark name="check" color={c.good} size={72} />
          <T variant="heading">Teste concluído</T>
          <T variant="secondary">O registro de SOS ficou nesta demonstração. Ninguém recebeu um alerta.</T>
          <Button title="Concluir" onPress={close} />
        </>
      );
    case 'remove':
      return (
        <>
          <T variant="secondary">Remover este registro do círculo?</T>
          <Button
            danger
            title="Confirmar remoção"
            onPress={() => {
              if (
                f?.kind === 'spot' &&
                edit({
                  fences: g.fences.filter((v) => v.id !== f.fenceId),
                  tags: g.tags.filter((v) => v.id !== f.tagId),
                  tasks: g.tasks.filter((v) => v.id !== f.taskId),
                })
              )
                focus(null);
            }}
          />
          <Button secondary title="Cancelar" onPress={back} />
        </>
      );
    case 'reset':
      return (
        <>
          <T variant="secondary">
            Esta ação substitui as alterações locais pelos exemplos originais, inclusive as conversas.
          </T>
          <Button danger title="Restaurar exemplos" onPress={restore} />
          <Button secondary title="Cancelar" onPress={back} />
        </>
      );
    default:
      return null;
  }
}
