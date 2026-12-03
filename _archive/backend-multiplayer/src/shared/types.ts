export const WORLD_WIDTH = 6000;
export const WORLD_HEIGHT = 6000;
export const TICK_RATE = 20;
export const SEGMENT_SPACING = 16;
export const BASE_SPEED = 3.5;
export const BOOST_SPEED = 6;
export const INITIAL_SEGMENTS = 15;
export const FOOD_COUNT = 650;
export const FOOD_RADIUS = 6;

/** Visual/collision radius scales with pellet value */
export function getFoodRadius(value: number): number {
  if (value <= 2) return 5;
  if (value <= 4) return 8;
  if (value <= 7) return 12;
  return 14 + Math.min(10, value - 8);
}
export const HEAD_RADIUS = 14;
export const BODY_RADIUS = 11;
export const SHRINK_PERCENT_PER_MINUTE = 0.05;
export const EAT_RADIUS = 20;

export interface Point {
  x: number;
  y: number;
}

export interface Food {
  id: string;
  x: number;
  y: number;
  value: number;
  color: string;
}

export interface SnakeSegment {
  x: number;
  y: number;
}

export interface SnakeState {
  id: string;
  name: string;
  skinId: string;
  segments: SnakeSegment[];
  angle: number;
  alive: boolean;
  score: number;
  length: number;
  survivalMs: number;
  boosting: boolean;
}

export interface GameState {
  snakes: SnakeState[];
  food: Food[];
  worldWidth: number;
  worldHeight: number;
  tick: number;
}

export interface ClientMessage {
  type: 'join' | 'input' | 'boost';
  name?: string;
  skinId?: string;
  angle?: number;
  boosting?: boolean;
}

export interface ServerMessage {
  type: 'welcome' | 'state' | 'died' | 'error';
  playerId?: string;
  state?: GameState;
  reason?: string;
  rank?: number;
  survivalMs?: number;
}

export const SKINS = [
  { id: 'neon-green', head: '#39ff14', body: '#1a8f0a', glow: '#39ff14' },
  { id: 'cyber-blue', head: '#00d4ff', body: '#0066aa', glow: '#00d4ff' },
  { id: 'plasma-pink', head: '#ff2d95', body: '#aa1060', glow: '#ff2d95' },
  { id: 'solar-gold', head: '#ffd700', body: '#b8860b', glow: '#ffd700' },
  { id: 'void-purple', head: '#bf5fff', body: '#5a189a', glow: '#bf5fff' },
  { id: 'inferno-red', head: '#ff4500', body: '#8b0000', glow: '#ff4500' },
  { id: 'arctic-white', head: '#e8f4ff', body: '#7eb8da', glow: '#ffffff' },
  { id: 'toxic-lime', head: '#ccff00', body: '#669900', glow: '#ccff00' },
] as const;

export type SkinId = (typeof SKINS)[number]['id'];
