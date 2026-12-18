import type { AtlasProps } from './Atlas.types';
import { Atlas as LocalAtlas } from './LocalAtlas';
export function Atlas(props: AtlasProps) {
  return <LocalAtlas {...props} />;
}
