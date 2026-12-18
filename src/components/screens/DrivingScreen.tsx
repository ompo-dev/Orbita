import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Page, Avatar, Label, T, Hit, Row, Card, Float, useColors, Pick, Icon, row } from '@/components/ui';
import { useApp, open, showTrip } from '@/store/store';
import { summary, trip } from '@/data/trips';
import { active, titleFor, type Person, historyDays, when } from '@/domains/model';
import { places } from '@/domains/geo';
import { LinearGradient } from 'expo-linear-gradient';
export function Report({ who }: { who?: Person }) {
  const s = useApp((s) => s.data),
    c = useColors(),
    members = who ? [who] : active(s).members;
  const r = summary(members);
  const total = Array.from({ length: 7 }, (_, i) => members.reduce((n, p) => n + trip(p, 6 - i).km, 0));
  return (
    <>
      <LinearGradient
        colors={['#252E59', '#352558', '#553365']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ padding: 20, borderRadius: 28, gap: 10 }}
      >
        <T variant="label" color="#ded6ff">
          ÚLTIMOS 7 DIAS
        </T>
        <View style={[row, { justifyContent: 'space-between' }]}>
          <T variant="metric" color="white">
            {r.distance} km
          </T>
          <Icon name="car" color="#FF91BC" size={36} />
        </View>
        <T variant="secondary" color="#ded6ff">
          {r.count} percursos · {Math.floor(r.minutes / 60)} h {r.minutes % 60} min
        </T>
        <View style={[row, { alignItems: 'flex-end', gap: 10, marginTop: 6 }]}>
          {total.map((v, i) => (
            <View key={i} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
              <View
                style={{
                  backgroundColor: i === 6 ? '#ff7bad' : '#a594e3',
                  borderRadius: 7,
                  width: '76%',
                  height: 8 + (v / Math.max(...total)) * 49,
                }}
              />
              <T variant="caption" color="#efeaff">
                {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][new Date(Date.now() - (6 - i) * 86400000).getDay()]}
              </T>
            </View>
          ))}
        </View>
      </LinearGradient>
      <Card>
        {(
          [
            ['speed', 'Excesso de velocidade', r.speed, c.pink],
            ['mobile', 'Distração ao volante', r.phone, c.accent],
            ['stop', 'Frenagens bruscas', r.brake, c.danger],
            ['power', 'Acelerações rápidas', r.accel, c.good],
          ] as const
        ).map(([icon, title, value, color]) => (
          <Row key={icon} name={icon} title={title} color={color}>
            <T variant="value">{value}</T>
          </Row>
        ))}
      </Card>
    </>
  );
}
export default function DrivingScreen() {
  const s = useApp((s) => s.data),
    g = active(s),
    [person, setPerson] = useState<Person | null>(null),
    ps = g.members,
    who = person && ps.includes(person) ? person : undefined;
  const list = who ? [who] : ps;
  return (
    <Page
      title="Direção"
      sub={g.title + ' · Relatório de demonstração'}
      action={<Float label="Configurar avisos" name="bell" onPress={() => open('notify')} />}
    >
      <Pick
        list={['Todos', ...ps.map((p) => titleFor(p, s))]}
        selected={who ? titleFor(who, s) : 'Todos'}
        onSelect={(i) => setPerson(ps[i - 1] ?? null)}
      />
      <Report who={who} />
      <Label>Percursos recentes</Label>
      <Card>
        {Array.from({ length: Math.min(3, historyDays[s.plan]) }, (_, i) =>
          list.map((p) => {
            const t = trip(p, i);
            return (
              <Row
                key={p + i}
                icon={<Avatar id={p} size={39} />}
                title={titleFor(p, s) + ' · ' + when(i)}
                sub={places[t.start].title + ' → ' + places[t.end].title + ' · ' + t.km + ' km'}
                action={() => {
                  showTrip(p, i);
                  router.navigate('/');
                }}
              >
                <T variant="caption">{t.minutes} min</T>
              </Row>
            );
          }),
        )}
      </Card>
    </Page>
  );
}
