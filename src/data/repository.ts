import storage from 'expo-sqlite/kv-store';
const key = 'orbita.v1';
export const load = () => storage.getItemSync(key);
export const save = (value: string) => storage.setItemSync(key, value);
