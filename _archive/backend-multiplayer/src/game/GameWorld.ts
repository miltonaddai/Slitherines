import { v4 as uuid } from 'uuid';
import {
  FOOD_COUNT,
  HEAD_RADIUS,
  INITIAL_SEGMENTS,
  SKINS,
  TICK_RATE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type Food,
  type GameState,
  type Point,
} from '../shared/types.js';
import { BotController } from './BotController.js';
import { Snake } from './Snake.js';

const FOOD_COLORS = ['#4d96ff', '#ffd93d', '#6bcb77'];

const BOT_NAMES = [
  'Viper', 'Cobra', 'Slither', 'Naga', 'Python', 'Mamba', 'Rattler',
  'Asp', 'Boa', 'Adder', 'Krait', 'Anaconda', 'Serpent', 'Fang',
  'Hiss', 'Scale', 'Coil', 'Strike', 'Venom', 'Glide',
];

export class GameWorld {
  snakes = new Map<string, Snake>();
  food: Food[] = [];
  tick = 0;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private onStateUpdate: ((state: GameState) => void) | null = null;
  private botControllers = new Map<string, BotController>();
  private pendingBotRespawns: { at: number; avoid: Point }[] = [];
  private targetBotCount: number;

  private static readonly BOT_RESPAWN_DELAY_MS = 2500;
  private static readonly MIN_SEGMENT_CLEARANCE = HEAD_RADIUS + 12;
  private static readonly ACTIVITY_GRID = 12;

  constructor() {
    this.targetBotCount = 20 + Math.floor(Math.random() * 21);
    this.spawnInitialFood();
  }

  start(onStateUpdate: (state: GameState) => void): void {
    this.onStateUpdate = onStateUpdate;
    this.spawnBots();
    this.intervalId = setInterval(() => this.tickGame(), 1000 / TICK_RATE);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  addPlayer(name: string, skinId: string): Snake {
    const spawn = this.findSafeSpawn(INITIAL_SEGMENTS, { forPlayer: true });
    const snake = new Snake(name, skinId, spawn, INITIAL_SEGMENTS, spawn.angle);
    this.snakes.set(snake.id, snake);
    return snake;
  }

  addBot(avoidPoints: Point[] = []): Snake {
    const baseName = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
    const name = `${baseName}${Math.floor(Math.random() * 90) + 10}`;
    const skinId = SKINS[Math.floor(Math.random() * SKINS.length)].id;
    const size = this.rollBotSize();
    const spawn = this.findSafeSpawn(size, { avoidPoints, preferLowActivity: true });
    const snake = new Snake(name, skinId, spawn, size, spawn.angle);
    const personality = Math.random() < 0.5 ? 'aggressive' : 'passive';
    this.snakes.set(snake.id, snake);
    this.botControllers.set(snake.id, new BotController(snake, personality));
    return snake;
  }

  private rollBotSize(): number {
    const roll = Math.random();
    if (roll < 0.3) return 8 + Math.floor(Math.random() * 8);
    if (roll < 0.58) return 16 + Math.floor(Math.random() * 16);
    if (roll < 0.82) return 32 + Math.floor(Math.random() * 30);
    return 62 + Math.floor(Math.random() * 55);
  }

  isBot(id: string): boolean {
    return this.botControllers.has(id);
  }

  getBotCount(): number {
    return this.targetBotCount;
  }

  private spawnBots(): void {
    for (let i = 0; i < this.targetBotCount; i++) {
      this.addBot();
    }
  }

  removePlayer(id: string): void {
    const snake = this.snakes.get(id);
    if (snake && snake.alive) {
      this.scatterSnakeFood(snake);
      snake.alive = false;
    }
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

    for (const [id, controller] of this.botControllers) {
      const snake = this.snakes.get(id);
      if (!snake?.alive) continue;
      const { angle, boosting } = controller.think(this);
      snake.setAngle(angle);
      snake.setBoosting(boosting);
    }

    const aliveSnakes = Array.from(this.snakes.values()).filter((s) => s.alive);

    // Update all snakes
    for (const snake of aliveSnakes) {
      snake.update(now);
    }

    // Food collisions
    for (const snake of aliveSnakes) {
      if (!snake.alive) continue;
      const eaten = snake.checkFoodCollision(this.food);
      if (eaten) {
        snake.eatFood(eaten);
        this.food = this.food.filter((f) => f.id !== eaten.id);
      }
    }

    // Snake-vs-snake collisions
    const toKill = new Set<string>();
    for (let i = 0; i < aliveSnakes.length; i++) {
      for (let j = i + 1; j < aliveSnakes.length; j++) {
        const a = aliveSnakes[i];
        const b = aliveSnakes[j];
        if (!a.alive || !b.alive) continue;

        // Head-to-head
        const headResult = a.checkHeadCollision(b, now);
        if (headResult === 'self') toKill.add(a.id);
        else if (headResult === 'other') toKill.add(b.id);
        else if (headResult === 'both') {
          toKill.add(a.id);
          toKill.add(b.id);
        }

        // Body collisions — you die when YOUR head hits THEIR body
        if (a.checkBodyCollision(b, now)) toKill.add(a.id);
        if (b.checkBodyCollision(a, now)) toKill.add(b.id);
      }
    }

    for (const id of toKill) {
      const snake = this.snakes.get(id);
      if (snake?.alive) {
        snake.alive = false;
        if (!this.botControllers.has(id)) {
          this.scatterSnakeFood(snake);
        }
      }
    }

    this.handleDeadBots(now);

    // Maintain food count
    while (this.food.length < FOOD_COUNT) {
      this.food.push(this.createFood());
    }

    this.onStateUpdate?.(this.getState());
  }

  private handleDeadBots(now: number): void {
    for (const id of [...this.botControllers.keys()]) {
      const snake = this.snakes.get(id);
      if (!snake || snake.alive) continue;
      const deathPoint = { x: snake.head.x, y: snake.head.y };
      this.scatterSnakeFood(snake);
      this.botControllers.delete(id);
      this.snakes.delete(id);
      this.pendingBotRespawns.push({
        at: now + GameWorld.BOT_RESPAWN_DELAY_MS,
        avoid: deathPoint,
      });
    }

    const ready: Point[] = [];
    this.pendingBotRespawns = this.pendingBotRespawns.filter((pending) => {
      if (now >= pending.at) {
        ready.push(pending.avoid);
        return false;
      }
      return true;
    });

    for (const avoid of ready) {
      this.addBot([avoid]);
    }
  }

  private scatterSnakeFood(snake: Snake): void {
    const pellets = snake.getFoodFromBody();
    for (const pellet of pellets) {
      this.food.push({ ...pellet, id: uuid() });
    }
  }

  private spawnInitialFood(): void {
    for (let i = 0; i < FOOD_COUNT; i++) {
      this.food.push(this.createFood());
    }
  }

  private createFood(): Food {
    return {
      id: uuid(),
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

  private findSafeSpawn(
    segmentCount: number,
    options: { forPlayer?: boolean; avoidPoints?: Point[]; preferLowActivity?: boolean } = {},
  ): Point & { angle: number } {
    const { forPlayer = false, avoidPoints = [], preferLowActivity = false } = options;
    const headClearance = forPlayer ? 420 : 320;
    const avoidRadius = forPlayer ? 500 : 450;
    const segmentClearance = GameWorld.MIN_SEGMENT_CLEARANCE;

    const tryAt = (x: number, y: number): (Point & { angle: number }) | null => {
      if (x < 200 || x > WORLD_WIDTH - 200 || y < 200 || y > WORLD_HEIGHT - 200) return null;
      if (avoidPoints.some((p) => this.dist(x, y, p.x, p.y) < avoidRadius)) return null;

      const angle = this.findSpawnAngle(x, y);
      const prospective = Snake.buildSegments(x, y, angle, segmentCount);
      if (!this.isSpawnClear(prospective, headClearance, segmentClearance)) return null;

      return { x, y, angle };
    };

    if (preferLowActivity) {
      for (const candidate of this.getLowActivitySpawnCandidates(avoidPoints, avoidRadius)) {
        for (let jitter = 0; jitter < 6; jitter++) {
          const x = candidate.x + (Math.random() - 0.5) * 120;
          const y = candidate.y + (Math.random() - 0.5) * 120;
          const spawn = tryAt(x, y);
          if (spawn) return spawn;
        }
      }
    }

    for (let attempt = 0; attempt < 80; attempt++) {
      const x = Math.random() * (WORLD_WIDTH - 400) + 200;
      const y = Math.random() * (WORLD_HEIGHT - 400) + 200;
      const spawn = tryAt(x, y);
      if (spawn) return spawn;
    }

    // Grid fallback — never spawn blindly on top of another snake
    const step = 350;
    for (let gx = 300; gx < WORLD_WIDTH - 300; gx += step) {
      for (let gy = 300; gy < WORLD_HEIGHT - 300; gy += step) {
        const spawn = tryAt(gx + (Math.random() - 0.5) * 80, gy + (Math.random() - 0.5) * 80);
        if (spawn) return spawn;
      }
    }

    const x = WORLD_WIDTH / 2;
    const y = WORLD_HEIGHT / 2;
    return { x, y, angle: this.findSpawnAngle(x, y) };
  }

  private getLowActivitySpawnCandidates(avoidPoints: Point[], avoidRadius: number): Point[] {
    const n = GameWorld.ACTIVITY_GRID;
    const cellW = WORLD_WIDTH / n;
    const cellH = WORLD_HEIGHT / n;
    const activity = Array.from({ length: n }, () => Array<number>(n).fill(0));

    const addActivity = (wx: number, wy: number, weight: number) => {
      const cx = Math.min(n - 1, Math.max(0, Math.floor(wx / cellW)));
      const cy = Math.min(n - 1, Math.max(0, Math.floor(wy / cellH)));
      activity[cy][cx] += weight;
    };

    for (const snake of this.snakes.values()) {
      if (!snake.alive) continue;
      addActivity(snake.head.x, snake.head.y, 10);
      for (let i = 4; i < snake.segments.length; i += 5) {
        addActivity(snake.segments[i].x, snake.segments[i].y, 1.5);
      }
    }

    for (const f of this.food) {
      addActivity(f.x, f.y, 0.2);
    }

    for (const avoid of avoidPoints) {
      addActivity(avoid.x, avoid.y, 50);
    }

    const cells: { cx: number; cy: number; score: number }[] = [];
    const padding = 100;

    for (let cy = 0; cy < n; cy++) {
      for (let cx = 0; cx < n; cx++) {
        const x = cx * cellW + cellW / 2;
        const y = cy * cellH + cellH / 2;
        let score = activity[cy][cx];

        if (avoidPoints.some((p) => this.dist(x, y, p.x, p.y) < avoidRadius)) {
          score += 1000;
        }

        cells.push({ cx, cy, score });
      }
    }

    cells.sort((a, b) => a.score - b.score);

    return cells.slice(0, 20).map(({ cx, cy }) => ({
      x: cx * cellW + padding + Math.random() * (cellW - padding * 2),
      y: cy * cellH + padding + Math.random() * (cellH - padding * 2),
    }));
  }

  private isSpawnClear(
    prospective: Point[],
    headClearance: number,
    segmentClearance: number,
  ): boolean {
    const head = prospective[0];

    for (const snake of this.snakes.values()) {
      if (!snake.alive) continue;

      for (const seg of snake.segments) {
        if (this.dist(head.x, head.y, seg.x, seg.y) < headClearance) return false;

        for (const p of prospective) {
          if (this.dist(p.x, p.y, seg.x, seg.y) < segmentClearance) return false;
        }
      }
    }

    return true;
  }

  private findSpawnAngle(x: number, y: number): number {
    let nearestX = x;
    let nearestY = y;
    let nearestDist = Infinity;

    for (const snake of this.snakes.values()) {
      if (!snake.alive) continue;
      for (const seg of snake.segments) {
        const d = this.dist(x, y, seg.x, seg.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearestX = seg.x;
          nearestY = seg.y;
        }
      }
    }

    if (nearestDist === Infinity) return Math.random() * Math.PI * 2;
    return Math.atan2(y - nearestY, x - nearestX);
  }

  private dist(ax: number, ay: number, bx: number, by: number): number {
    const dx = ax - bx;
    const dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }

  getLeaderboard(): { name: string; survivalMs: number; score: number }[] {
    return Array.from(this.snakes.values())
      .sort((a, b) => b.survivalMs - a.survivalMs)
      .slice(0, 10)
      .map((s) => ({ name: s.name, survivalMs: s.survivalMs, score: s.score }));
  }
}
