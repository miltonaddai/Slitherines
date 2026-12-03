export const SKINS = [
  { id: 'neon-green', name: 'Neon Viper', head: '#39ff14', body: '#1a8f0a', glow: '#39ff14', pattern: 'solid' },
  { id: 'cyber-blue', name: 'Cyber Serpent', head: '#00d4ff', body: '#0066aa', glow: '#00d4ff', pattern: 'striped' },
  { id: 'plasma-pink', name: 'Plasma Fang', head: '#ff2d95', body: '#aa1060', glow: '#ff2d95', pattern: 'dotted' },
  { id: 'solar-gold', name: 'Solar Coil', head: '#ffd700', body: '#b8860b', glow: '#ffd700', pattern: 'solid' },
  { id: 'void-purple', name: 'Void Striker', head: '#bf5fff', body: '#5a189a', glow: '#bf5fff', pattern: 'striped' },
  { id: 'inferno-red', name: 'Inferno Scale', head: '#ff4500', body: '#8b0000', glow: '#ff4500', pattern: 'dotted' },
  { id: 'arctic-white', name: 'Arctic Ghost', head: '#e8f4ff', body: '#7eb8da', glow: '#ffffff', pattern: 'solid' },
  { id: 'toxic-lime', name: 'Toxic Slither', head: '#ccff00', body: '#669900', glow: '#ccff00', pattern: 'striped' },
] as const;

export type SkinId = (typeof SKINS)[number]['id'];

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

export type Screen = 'welcome' | 'skin' | 'game';

export interface PlayerProfile {
  name: string;
  skinId: SkinId;
}
