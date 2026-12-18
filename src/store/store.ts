import { create } from 'zustand';
import { load, save } from '@/data/repository';
import {
  type Data,
  type Person,
  type Track,
  validate,
  seed,
  expire,
  own,
  change,
  type CircleData,
} from '@/domains/model';
import { type PlaceKey } from '@/domains/geo';
export type ModalName =
  | 'circles'
  | 'settings'
  | 'messages'
  | 'chat'
  | 'profile'
  | 'add'
  | 'group'
  | 'invite'
  | 'join'
  | 'layers'
  | 'task'
  | 'tag'
  | 'fence'
  | 'sos'
  | 'countdown'
  | 'result'
  | 'notify'
  | 'placeAlerts'
  | 'call'
  | 'history'
  | 'privacy'
  | 'credits'
  | 'reset'
  | 'checkin'
  | 'safety'
  | 'arrive'
  | 'editCircle'
  | 'demo'
  | 'remove'
  | 'crash';
export type Page = { name: ModalName; p?: Person; id?: string; kind?: 'item' | 'pet'; key?: PlaceKey };
export type Focus =
  | { kind: 'profile'; p: Person }
  | { kind: 'route'; p: Person; day: number; fromMe?: boolean }
  | { kind: 'spot'; key: PlaceKey; title: string; tagId?: string; taskId?: string; fenceId?: string };
type State = {
  data: Data;
  error: string;
  ready: boolean;
  stack: Page[];
  focus: Focus | null;
  track: Track;
  toast: string;
  resetCamera: number;
};
const initial = (): State => ({
  data: seed(),
  error: '',
  ready: false,
  stack: [],
  focus: null,
  track: 'Pessoas',
  toast: '',
  resetCamera: 0,
});
export const useApp = create<State>(initial);
export const get = useApp.getState;
export const set = useApp.setState;
export function boot() {
  try {
    const raw = load(),
      data = raw ? expire(validate(JSON.parse(raw))) : seed();
    if (!raw) save(JSON.stringify(data));
    set({ data, ready: true, error: '' });
  } catch {
    set({ error: 'Não foi possível abrir os dados locais. Tente de novo ou restaure os exemplos.' });
  }
}
export function restore() {
  try {
    const data = seed();
    save(JSON.stringify(data));
    set({ ...initial(), data, ready: true, resetCamera: get().resetCamera + 1 });
    notice('Demonstração restaurada');
  } catch {
    set({ error: 'Armazenamento indisponível.' });
  }
}
let timer: ReturnType<typeof setTimeout>;
export function notice(toast: string) {
  clearTimeout(timer);
  set({ toast });
  timer = setTimeout(() => set({ toast: '' }), 2500);
}
export function commit(fn: (s: Data) => Data) {
  try {
    const old = get().data,
      next = validate(fn(old));
    if (next === old) return true;
    try {
      save(JSON.stringify(next));
    } catch {
      notice('Não foi possível salvar. Verifique o espaço disponível.');
      return false;
    }
    set({
      data: next,
      ...(old.current !== next.current
        ? { focus: null, stack: [], track: 'Pessoas' as const, resetCamera: get().resetCamera + 1 }
        : {}),
    });
    return true;
  } catch (err) {
    notice(err instanceof Error ? err.message : 'Não foi possível salvar.');
    return false;
  }
}
export const update = (values: Partial<Data>) => commit((s) => ({ ...s, ...values }));
export const edit = (values: Partial<CircleData>) => commit((s) => change(s, values));
export const groupData = () => own(get().data);
export const open = (name: ModalName, props: Omit<Page, 'name'> = {}) =>
  set({ toast: '', stack: [...get().stack, { name, ...props }] });
export const close = () => set({ stack: [], toast: '' });
export const back = () => set({ stack: get().stack.slice(0, -1), toast: '' });
export const focus = (value: Focus | null) =>
  set({ focus: value, stack: [], toast: '', resetCamera: get().resetCamera + 1 });
export const showPerson = (p: Person) => focus({ kind: 'profile', p });
export const showTrip = (p: Person, day = 0, fromMe = false) => focus({ kind: 'route', p, day, fromMe });
