import type { ReactNode } from 'react';
import { useColors } from '@/hooks/use-colors';
import { AppText as T } from '../atoms/AppText';
export function Label({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <T variant="value" color={c.text} style={{ marginTop: 6, marginLeft: 4 }}>
      {children}
    </T>
  );
}
