import { createId } from './id';
import {
  FOOD_COUNT,
  INITIAL_SEGMENTS,
  TICK_RATE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type Food,
  type GameState,
} from './constants';
import { Snake } from './Snake';

const FOOD_COLORS = ['#4d96ff', '#ffd93d', '#6bcb77'];
const SPAWN_MARGIN = 600;

/** Local single-player world: one snake and food. */
export class GameWorld {
  snakes = new Map<string, Snake>();
  food: Food[] = [];
  tick = 0;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private onStateUpdate: ((state: GameState) => void) | null = null;
  private pausedAt: number | null = null;

  constructor() {
    for (let i = 0; i < FOOD_COUNT; i++) {
      this.food.push(this.createFood());
    }
  }

  start(onStateUpdate: (state: GameState) => void): void {
    this.onStateUpdate = onStateUpdate;
    this.intervalId = setInterval(() => this.tickGame(), 1000 / TICK_RATE);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  /** Freeze the simulation. */
  pause(): void {
    if (this.pausedAt !== null || !this.intervalId) return;
    this.pausedAt = Date.now();
    this.stop();
  }

  /** Resume after pause, shifting time-based state so paused time doesn't count. */
  resume(): void {
    if (this.pausedAt === null) return;
    const pausedFor = Date.now() - this.pausedAt;
    this.pausedAt = null;
    for (const snake of this.snakes.values()) {
      snake.spawnTime += pausedFor;
      snake.lastEatTime += pausedFor;
    }
    this.intervalId = setInterval(() => this.tickGame(), 1000 / TICK_RATE);
  }

  addPlayer(name: string, skinId: string): Snake {
    const x = SPAWN_MARGIN + Math.random() * (WORLD_WIDTH - SPAWN_MARGIN * 2);
    const y = SPAWN_MARGIN + Math.random() * (WORLD_HEIGHT - SPAWN_MARGIN * 2);
    // Face roughly toward the centre so the player doesn't start heading at a wall
    const angle = Math.atan2(WORLD_HEIGHT / 2 - y, WORLD_WIDTH / 2 - x) + (Math.random() - 0.5);
    const snake = new Snake(name, skinId, { x, y }, INITIAL_SEGMENTS, angle);
    this.snakes.set(snake.id, snake);
    return snake;
  }

  removePlayer(id: string): void {
    const snake = this.snakes.get(id);
    if (snake) this.scatterSnakeFood(snake);
    this.snakes.delete(id);
  }

  setPlayerInput(id: string, angle: number, boosting: boolean): void {
    const snake = this.snakes.get(id);
    if (snake?.alive) {
      snake.setAngle(angle);
      snake.setBoosting(boosting);
    }
  }

  getState(): GameState {
    return {
      snakes: Array.from(this.snakes.values())
        .filter((s) => s.alive)
        .map((s) => s.toState()),
      food: this.food,
      worldWidth: WORLD_WIDTH,
      worldHeight: WORLD_HEIGHT,
      tick: this.tick,
    };
  }

  private tickGame(): void {
    this.tick++;
    const now = Date.now();

    for (const snake of this.snakes.values()) {
      if (!snake.alive) continue;
      snake.update(now);
      if (!snake.alive) continue;
      const eaten = snake.checkFoodCollision(this.food);
      if (eaten) {
        snake.eatFood(eaten);
        this.food = this.food.filter((f) => f.id !== eaten.id);
      }
    }

    while (this.food.length < FOOD_COUNT) {
      this.food.push(this.createFood());
    }

    this.onStateUpdate?.(this.getState());
  }

  private scatterSnakeFood(snake: Snake): void {
    for (const pellet of snake.getFoodFromBody()) {
      this.food.push({ ...pellet, id: createId() });
    }
  }

  private createFood(): Food {
    return {
      id: createId(),
      x: Math.random() * (WORLD_WIDTH - 100) + 50,
      y: Math.random() * (WORLD_HEIGHT - 100) + 50,
      value: this.rollFoodValue(),
      color: FOOD_COLORS[Math.floor(Math.random() * FOOD_COLORS.length)],
    };
  }

  private rollFoodValue(): number {
    const roll = Math.random();
    if (roll < 0.4) return 1 + Math.floor(Math.random() * 2);
    if (roll < 0.7) return 3 + Math.floor(Math.random() * 2);
    if (roll < 0.9) return 5 + Math.floor(Math.random() * 3);
    return 8 + Math.floor(Math.random() * 5);
  }
}
