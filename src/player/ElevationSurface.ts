export interface ElevationSurface {
  kind: 'box';
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
  topY: number;
  rotation?: number;
}
