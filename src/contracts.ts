/** World-space coordinates, in authored level units. Tuples prevent dimension mixups. */
export type Vec3 = [number, number, number];
export type XZ = [number, number];
export type Biome = 'tree' | 'peak' | 'reef';
export type Frame = { G: Vec3; X: Vec3; D: number; H: number; at: (x: number,y: number,z: number) => Vec3 };
export type CouplingKind = 'mill' | 'tide';
export type CouplingState = 'rest' | 'live' | 'moving' | 'returning' | 'done';
export interface CouplingController {
  type: CouplingKind;
  frame: Frame;
  state: CouplingState;
  result: 'pass' | null;
  retries: number;
  down: boolean;
  time: number;
  x: number;
  v: number;
  step: number;
  phase: number;
  load: number;
  stroke: number;
  notice: string;
  pos: Vec3;
  from: number;
  power: number;
  press(): void;
  release(): void;
  tick(dt: number): void;
  setRoute(): 'main';
}
