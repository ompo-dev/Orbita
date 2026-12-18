const key = 'orbita.v1';
// Resolve SQLite inside the store's recovery path, including first launch.
function storage() {
  return (require('expo-sqlite/kv-store') as typeof import('expo-sqlite/kv-store')).default;
}
export const load = () => storage().getItemSync(key);
export const save = (value: string) => storage().setItemSync(key, value);
