import React, { useState } from 'react';
import { View } from 'react-native';
import { useApp, open, close, notice, commit, edit, update, focus, type Page } from '@/store/store';
import {
  people,
  active,
  own,
  all,
  member,
  selectGroup,
  titleFor,
  createGroup,
  join,
  type Person,
} from '@/domains/model';
import { places, type PlaceKey } from '@/domains/geo';
import { T, Row, Card, Avatar, Button, Input, Pick, Label, Mark, useColors, row } from '../ui';
export function ObjectEditor({ page }: { page: Page }) {
  const data = useApp((s) => s.data),
    circle = own(data),
    members = active(data).members;
  const fence = circle.fences.find((v) => v.id === page.id),
    tag = circle.tags.find((v) => v.id === page.id),
    task = circle.tasks.find((v) => v.id === page.id);
  const [title, setTitle] = useState((fence ?? tag ?? task)?.title ?? '');
  const [pos, setPos] = useState<PlaceKey>(page.key ?? 'casa'),
    [who, setWho] = useState<Person>(task?.who ?? members[0]);
  const [arrive, onArrive] = useState(fence?.arrive ?? true),
    [depart, onDepart] = useState(fence?.depart ?? true),
    [radius, setRadius] = useState(fence?.radius ?? 150);
  const [time, setTime] = useState(task?.when ?? '18:30');
  const [kind, setKind] = useState(page.kind ?? 'pet');
  const keys = Object.keys(places) as PlaceKey[],
    radii = [100, 150, 300, 500, 1000];
  function finish() {
    const name = title.trim();
    if (!name) return notice('Preencha o nome.');
    const id = page.id ?? String(Date.now());
    let ok = false;
    if (page.name === 'task') {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return notice('Use um horário válido, como 18:30.');
      ok = edit({
        tasks: [
          { id, title: name, who, when: time, place: pos, done: task?.done ?? false },
          ...circle.tasks.filter((v) => v !== task),
        ],
      });
    } else if (page.name === 'tag') {
      ok = edit({
        tags: [
          { id, title: name, place: pos, type: kind, battery: tag?.battery ?? 100 },
          ...circle.tags.filter((v) => v !== tag),
        ],
      });
    } else {
      const max = data.plan === 'Gold' ? Infinity : data.plan === 'Silver' ? 5 : 2;
      if (!fence && circle.fences.length >= max) return notice('Limite deste plano. Veja Assinatura.');
      ok = edit({
        fences: [
          { id, title: name, key: pos, radius, arrive, depart },
          ...circle.fences.filter((v) => v !== fence),
        ],
      });
    }
    if (ok) {
      focus({
        kind: 'spot',
        key: pos,
        title: name,
        ...(page.name === 'tag' ? { tagId: id } : page.name === 'task' ? { taskId: id } : { fenceId: id }),
      });
      notice('Salvo no círculo');
    }
  }
  return (
    <>
      {page.name === 'tag' && (
        <Pick
          list={['Pet', 'Item']}
          selected={kind === 'pet' ? 'Pet' : 'Item'}
          onSelect={(i) => setKind(i ? 'item' : 'pet')}
        />
      )}
      <Input
        placeholder={page.name === 'task' ? 'Nome da missão' : 'Nome'}
        maxLength={38}
        value={title}
        onChangeText={setTitle}
      />
      <Label>Posição de demonstração</Label>
      <Pick
        list={keys.map((k) => places[k].title)}
        selected={places[pos].title}
        onSelect={(i) => setPos(keys[i])}
      />
      <T variant="secondary">{places[pos].area}</T>
      {page.name === 'task' && (
        <>
          <Label>Participante</Label>
          <Pick
            list={members.map((p) => titleFor(p, data))}
            selected={titleFor(who, data)}
            onSelect={(i) => setWho(members[i])}
          />
          <Label>Horário de hoje</Label>
          <Input placeholder="HH:MM" value={time} maxLength={5} onChangeText={setTime} />
        </>
      )}
      {page.name === 'fence' && (
        <>
          <Label>Raio do local</Label>
          <Pick
            list={radii.map((v) => v + ' m')}
            selected={radius + ' m'}
            onSelect={(i) => setRadius(radii[i])}
          />
          <Card>
            <Row title="Avisar na chegada" toggle={[arrive, onArrive]} />
            <Row title="Avisar na saída" toggle={[depart, onDepart]} />
          </Card>
        </>
      )}
      <Button title="Salvar" onPress={finish} icon="check" />
    </>
  );
}
export function Circles({ page }: { page: Page }) {
  const data = useApp((s) => s.data),
    g = active(data),
    c = useColors();
  const [value, write] = useState(
    page.name === 'editCircle' ? g.title : page.name === 'profile' ? data.name : '',
  );
  const [temporary, toggle] = useState(false);
  function finish() {
    if (!value.trim()) return notice('Preencha o campo.');
    if (
      page.name === 'editCircle' &&
      data.groups.some((v) => v.id !== g.id && v.title.toLowerCase() === value.trim().toLowerCase())
    )
      return notice('Já existe um círculo com esse nome.');
    const ok = commit((s) =>
      page.name === 'group'
        ? createGroup(s, value, temporary)
        : page.name === 'join'
          ? join(s, value)
          : page.name === 'editCircle'
            ? { ...s, groups: s.groups.map((v) => (v.id === g.id ? { ...v, title: value.trim() } : v)) }
            : { ...s, name: value.trim() },
    );
    if (ok) {
      close();
      notice('Dados atualizados');
    }
  }
  if (page.name === 'circles')
    return (
      <>
        <Card>
          {data.groups.map((v) => (
            <Row
              key={v.id}
              name="users"
              title={v.title}
              sub={v.members.length + ' pessoas' + (v.expires ? ' · 24 horas' : '')}
              selected={g.id === v.id}
              action={() => {
                if (commit((s) => selectGroup(s, v.id))) close();
              }}
            />
          ))}
        </Card>
        <Button title="Criar círculo" onPress={() => open('group')} icon="plus" />
        <Button secondary title="Entrar com código" onPress={() => open('join')} />
        <Button secondary title="Gerenciar círculo" onPress={() => open('editCircle')} />
      </>
    );
  if (page.name === 'invite')
    return (
      <>
        <Card style={{ padding: 20, gap: 12, alignItems: 'center' }}>
          <Mark name="users" size={64} />
          <T variant="value">{g.title}</T>
          <T variant="title" selectable color={c.accent} style={{ letterSpacing: 3 }}>
            {g.code}
          </T>
          <T variant="secondary" style={{ textAlign: 'center' }}>
            Código local do círculo. O convite funciona apenas nesta demonstração.
          </T>
        </Card>
        <Label>Adicionar perfis de teste</Label>
        <Card>
          {all
            .filter((v) => v !== 'me')
            .map((p) => (
              <Row
                key={p}
                title={titleFor(p, data)}
                icon={<Avatar id={p} size={39} />}
                selected={g.members.includes(p)}
                action={
                  g.members.includes(p)
                    ? undefined
                    : () => {
                        if (commit((s) => member(s, p))) notice('Perfil adicionado');
                      }
                }
              />
            ))}
        </Card>
      </>
    );
  return (
    <>
      {page.name === 'join' && (
        <T variant="secondary">Use o código PRAIA7 para experimentar um círculo temporário por 24 horas.</T>
      )}
      {page.name === 'profile' && <Avatar id="me" size={83} />}
      <Input
        placeholder={
          page.name === 'join'
            ? 'Código de convite'
            : page.name === 'profile'
              ? 'Seu nome'
              : 'Nome do círculo'
        }
        maxLength={page.name === 'join' ? 6 : 30}
        value={value}
        autoCapitalize={page.name === 'join' ? 'characters' : 'words'}
        onChangeText={write}
      />
      {page.name === 'group' && (
        <Card>
          <Row
            name="clock"
            title="Círculo temporário"
            sub="Expira em 24 horas"
            toggle={[temporary, toggle]}
          />
        </Card>
      )}
      {page.name === 'editCircle' && (
        <>
          <Card>
            {g.members.map((p) => (
              <Row
                key={p}
                icon={<Avatar id={p} size={40} />}
                title={titleFor(p, data)}
                sub={p === 'me' ? 'Administrador' : 'Participante'}
              />
            ))}
          </Card>
          <Button secondary title="Convidar participante" icon="addPerson" onPress={() => open('invite')} />
        </>
      )}
      <Button
        title={page.name === 'join' ? 'Entrar' : page.name === 'group' ? 'Criar círculo' : 'Salvar'}
        onPress={finish}
      />
    </>
  );
}
