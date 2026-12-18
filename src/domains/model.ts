import { places, type PlaceKey } from './geo.ts';
export const people = {
  me: { name: 'Você', place: 'casa', level: 84, since: 32, color: '#7055ee' },
  lia: { name: 'Lia', place: 'cafe', level: 10, since: 110, color: '#e63b83' },
  leo: { name: 'Léo', place: 'parque', level: 65, since: 22, color: '#11776d' },
  gui: { name: 'Gui', place: 'studio', level: 48, since: 55, color: '#3463bb' },
} as const;
export type Person = keyof typeof people;
export const all = Object.keys(people) as Person[];
export const tracks = ['Pessoas', 'Pets', 'Itens', 'Locais', 'Agenda'] as const;
export type Track = (typeof tracks)[number];
export type Group = { id: string; title: string; members: Person[]; code: string; expires?: number };
export type Note = {
  id: string;
  group: string;
  to: Person | 'todos';
  body: string;
  mine: boolean;
  date: number;
  read: boolean;
};
export type Tag = { id: string; title: string; type: 'pet' | 'item'; place: PlaceKey; battery: number };
export type Fence = {
  id: string;
  title: string;
  key: PlaceKey;
  radius: number;
  arrive: boolean;
  depart: boolean;
};
export type Task = { id: string; title: string; place: PlaceKey; who: Person; when: string; done: boolean };
export type Prefs = {
  low: boolean;
  driving: boolean;
  weather: boolean;
  crash: boolean;
  vibrate: boolean;
  labels: boolean;
  roads: boolean;
  missions: boolean;
};
export type CircleData = {
  fences: Fence[];
  tags: Tag[];
  tasks: Task[];
  pause: boolean;
  bubbleUntil: number;
  alerts: Partial<Record<Person, boolean>>;
  prefs: Prefs;
  contact: Person | null;
  silent: boolean;
};
export type Data = {
  version: 1;
  groups: Group[];
  current: string;
  circles: Record<string, CircleData>;
  inbox: Note[];
  style: 'auto' | 'day' | 'night';
  mapLayer?: 'standard' | 'satellite' | 'local';
  plan: 'Grátis' | 'Silver' | 'Gold';
  checkedAt: number;
  name: string;
};
export const titleFor = (p: Person, s: Data) => (p === 'me' ? s.name : people[p].name);
export function newCircle(): CircleData {
  return {
    fences: [],
    tags: [],
    tasks: [],
    pause: false,
    bubbleUntil: 0,
    alerts: {},
    prefs: {
      low: true,
      driving: true,
      weather: true,
      crash: false,
      vibrate: true,
      labels: true,
      roads: true,
      missions: true,
    },
    contact: null,
    silent: true,
  };
}
export function seed(now = Date.now()): Data {
  const family = newCircle(),
    friends = newCircle();
  family.fences = (['casa', 'cafe', 'parque'] as const).map((key, i) => ({
    id: key,
    key,
    title: places[key].title,
    radius: [150, 300, 500][i],
    arrive: true,
    depart: i === 0,
  }));
  family.tags = [
    { id: 'pet1', type: 'pet', title: 'Milo', place: 'faculdade', battery: 92 },
    { id: 'keys', type: 'item', title: 'Chaves', place: 'casa', battery: 81 },
    { id: 'bag', type: 'item', title: 'Mochila', place: 'cafe', battery: 62 },
  ];
  family.tasks = [
    { id: 'q1', title: 'Buscar café para a Lia', place: 'cafe', who: 'lia', when: '17:30', done: false },
    { id: 'q2', title: 'Passear com o Milo', place: 'parque', who: 'leo', when: '18:45', done: false },
  ];
  family.alerts.lia = true;
  friends.tasks = [
    { id: 'q3', title: 'Ver o pôr do sol', place: 'orla', who: 'gui', when: '18:30', done: false },
  ];
  return {
    version: 1,
    groups: [
      { id: 'home', title: 'Família', members: ['me', 'lia', 'leo'], code: 'CASA24' },
      { id: 'crew', title: 'Amigos', members: ['me', 'gui', 'lia'], code: 'TURMA7' },
    ],
    current: 'home',
    circles: { home: family, crew: friends },
    inbox: [
      {
        id: 'a',
        group: 'home',
        to: 'lia',
        body: 'Cheguei ao café! Te espero aqui.',
        mine: false,
        date: now - 4 * 60000,
        read: false,
      },
      {
        id: 'b',
        group: 'home',
        to: 'todos',
        body: 'Léo chegou ao parque.',
        mine: false,
        date: now - 22 * 60000,
        read: true,
      },
      {
        id: 'c',
        group: 'crew',
        to: 'gui',
        body: 'Vamos nos encontrar na orla?',
        mine: false,
        date: now - 34 * 60000,
        read: false,
      },
    ],
    style: 'auto',
    plan: 'Gold',
    checkedAt: 0,
    name: 'Você',
  };
}
export function validate(s: Data) {
  if (s?.version !== 1 || !s.groups?.some((g) => g.id === s.current) || !Array.isArray(s.inbox))
    throw Error('Os dados locais não puderam ser abertos.');
  for (const g of s.groups) {
    const c = s.circles[g.id];
    if (
      !g.members.includes('me') ||
      g.members.some((p) => !all.includes(p)) ||
      !c?.prefs ||
      !c.alerts ||
      c.tags.some((t) => !places[t.place]) ||
      c.tasks.some((t) => !places[t.place] || !g.members.includes(t.who)) ||
      c.fences.some((f) => !places[f.key])
    )
      throw Error('Círculo inválido.');
  }
  return s;
}
export function active(s: Data) {
  return s.groups.find((g) => g.id === s.current)!;
}
export const own = (s: Data) => s.circles[s.current];
export const change = (s: Data, partial: Partial<CircleData>): Data => ({
  ...s,
  circles: { ...s.circles, [s.current]: { ...own(s), ...partial } },
});
export function selectGroup(s: Data, id: string, now = Date.now()) {
  const group = s.groups.find((g) => g.id === id);
  if (!group || (group.expires && group.expires <= now)) throw Error('Convite expirado.');
  return { ...s, current: id };
}
export function createGroup(s: Data, label: string, temporary: boolean, now = Date.now()): Data {
  const title = label.trim();
  if (!title || title.length > 30 || s.groups.some((g) => g.title.toLowerCase() === title.toLowerCase()))
    throw Error('Escolha um nome diferente para o círculo.');
  const id = 'g' + now,
    code = now.toString(36).slice(-6).padStart(6, '0').toUpperCase();
  if (s.groups.some((g) => g.code === code)) throw Error('Tente de novo.');
  return {
    ...s,
    groups: [
      ...s.groups,
      { id, title, code, members: ['me'], expires: temporary ? now + 86400000 : undefined },
    ],
    current: id,
    circles: { ...s.circles, [id]: newCircle() },
  };
}
export function join(s: Data, input: string, now = Date.now()): Data {
  const code = input.trim().toUpperCase(),
    g = s.groups.find((g) => g.code === code);
  if (g) return selectGroup(s, g.id, now);
  if (code !== 'PRAIA7') throw Error('Código inválido. Experimente PRAIA7.');
  const next = createGroup(s, 'Praia', true, now);
  return {
    ...next,
    groups: next.groups.map((v) =>
      v.id === next.current ? { ...v, code, members: ['me', 'gui', 'leo'] } : v,
    ),
  };
}
export function expire(s: Data, now = Date.now()): Data {
  const groups = s.groups.filter((g) => !g.expires || g.expires > now);
  for (const g of groups) {
    const c = s.circles[g.id];
    if (c.bubbleUntil > 0 && c.bubbleUntil <= now)
      s = { ...s, circles: { ...s.circles, [g.id]: { ...c, bubbleUntil: 0 } } };
  }
  if (groups.length === s.groups.length) return s;
  const valid = (id: string) => groups.some((g) => g.id === id);
  return {
    ...s,
    current: valid(s.current) ? s.current : 'home',
    groups,
    circles: Object.fromEntries(Object.entries(s.circles).filter(([id]) => valid(id))),
    inbox: s.inbox.filter((n) => valid(n.group)),
  };
}
export function member(s: Data, p: Person): Data {
  const g = active(s);
  if (p === 'me' || g.members.includes(p)) return s;
  return { ...s, groups: s.groups.map((v) => (v.id === g.id ? { ...v, members: [...v.members, p] } : v)) };
}
export function send(s: Data, to: Person | 'todos', text: string, date = Date.now(), mine = true): Data {
  const body = text.trim();
  if (!body || body.length > 360) throw Error('Escreva de 1 a 360 caracteres.');
  if (to !== 'todos' && !active(s).members.includes(to)) throw Error('Contato fora do círculo.');
  const note = { id: date + '-' + s.inbox.length, body, group: s.current, read: mine, to, date, mine };
  return { ...s, inbox: [note, ...s.inbox].slice(0, 300) };
}
export function checkIn(s: Data, now = Date.now()) {
  if (own(s).pause || own(s).bubbleUntil > now)
    throw Error('Ative a localização precisa antes de fazer check-in.');
  return {
    ...send(s, 'todos', 'Check-in em ' + places.casa.title + ' · ' + places.casa.area, now),
    checkedAt: now,
  };
}
export function triggerSOS(s: Data, now = Date.now()) {
  const who = own(s).contact;
  if (!who || !active(s).members.includes(who)) throw Error('Escolha um contato primeiro.');
  return send(
    s,
    who,
    'Simulação de SOS' + (own(s).silent ? ' silencioso' : '') + ' · Nenhum alerta externo foi enviado.',
    now,
  );
}
export const historyDays = { Grátis: 2, Silver: 7, Gold: 30 };
export function tripFor(p: Person, day: number) {
  const pool = ['casa', 'parque', 'cafe', 'studio'] as const;
  const end = people[p].place;
  const starts = pool.filter((k) => k !== end);
  return {
    start: starts[day % starts.length],
    end,
    day,
    p,
    top: 68 + ((day * 13 + p.length * 5) % 31),
    speed: (day + p.length) % 3,
    brake: day % 2,
    phone: (day + 1) % 2,
    accel: day % 3 === 0 ? 1 : 0,
  };
}
export const clock = (d: number) =>
  new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
export const ago = (minutes: number) =>
  minutes < 60
    ? minutes + ' min'
    : Math.floor(minutes / 60) + ' h ' + (minutes % 60 ? (minutes % 60) + ' min' : '');
export const when = (day: number) =>
  day === 0
    ? 'Hoje'
    : day === 1
      ? 'Ontem'
      : new Date(Date.now() - day * 86400000).toLocaleDateString('pt-BR', {
          day: 'numeric',
          month: 'short',
        });
