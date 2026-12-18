const key = 'orbita.v1';
export const load = () => (typeof window === 'undefined' ? null : window.localStorage.getItem(key));
export const save = (v: string) => window.localStorage.setItem(key, v);
