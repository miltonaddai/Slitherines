export const WORLD_WIDTH = 6000;
export const WORLD_HEIGHT = 6000;
export const TICK_RATE = 20;
export const SEGMENT_SPACING = 16;
export const BASE_SPEED = 3.5;
export const BOOST_SPEED = 6;
export const INITIAL_SEGMENTS = 15;
export const FOOD_COUNT = 650;

/** Visual/collision radius scales with pellet value */
export function getFoodRadius(value: number): number {
  if (value <= 2) return 5;
  if (value <= 4) return 8;
  if (value <= 7) return 12;
  return 14 + Math.min(10, value - 8);
}
export const HEAD_RADIUS = 14;
export const SHRINK_PERCENT_PER_MINUTE = 0.05;
export const EAT_RADIUS = 20;

export type { Food, GameState, Point, SnakeSegment, SnakeState } from '../../types/game';
