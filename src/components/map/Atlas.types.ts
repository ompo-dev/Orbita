export type AtlasProps = {
  top: number;
  bottom: number;
  zoom: { step: number; tick: number };
  progress: number;
  footer?: number;
  onMotion?: (moving: boolean) => void;
  onGlobe?: (globe: boolean) => void;
};
