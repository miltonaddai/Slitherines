import { WORLD_HEIGHT, WORLD_WIDTH, type Food, type Point } from '../shared/types.js';
import type { GameWorld } from './GameWorld.js';
import type { Snake } from './Snake.js';

const FOOD_SEEK_RADIUS = 800;
const WALL_MARGIN = 180;
const DANGER_RADIUS = 100;
const HUNT_RADIUS = 950;

export type BotPersonality = 'passive' | 'aggressive';

export class BotController {
  private wanderOffset = 0;
  private nextWanderChange = 0;

  constructor(
    private snake: Snake,
    private personality: BotPersonality,
  ) {}

  think(world: GameWorld): { angle: number; boosting: boolean } {
    const head = this.snake.head;
    let targetAngle = this.snake.angle;
    let boosting = false;

    const huntTarget =
      this.personality === 'aggressive' ? this.findHuntTarget(world) : null;

    if (this.isNearWall(head)) {
      targetAngle = Math.atan2(WORLD_HEIGHT / 2 - head.y, WORLD_WIDTH / 2 - head.x);
    } else {
      const avoidAngle = this.getAvoidanceAngle(world, huntTarget?.id);
      if (avoidAngle !== null) {
        targetAngle = avoidAngle;
      } else if (huntTarget) {
        const intercept = this.getInterceptPoint(huntTarget);
        targetAngle = Math.atan2(intercept.y - head.y, intercept.x - head.x);
        const distToPrey = this.distance(head, huntTarget.head);
        boosting =
          this.snake.length > 10 &&
          distToPrey < 220 &&
          this.snake.length > huntTarget.segments.length + 2;
      } else {
        const food = this.findNearestFood(head, world.food, FOOD_SEEK_RADIUS);
        if (food) {
          targetAngle = Math.atan2(food.y - head.y, food.x - head.x);
        }
      }
    }

    const now = Date.now();
    if (now > this.nextWanderChange) {
      this.wanderOffset = (Math.random() - 0.5) * 0.5;
      this.nextWanderChange = now + 400 + Math.random() * 800;
    }
    targetAngle += this.wanderOffset * 0.15;

    if (!boosting) {
      const nearbyFood = this.findNearestFood(head, world.food, 140);
      boosting =
        this.snake.length > 12 &&
        nearbyFood !== null &&
        this.distance(head, nearbyFood) < 100;
    }

    return { angle: targetAngle, boosting };
  }

  private findHuntTarget(world: GameWorld): Snake | null {
    const head = this.snake.head;
    let best: Snake | null = null;
    let bestScore = Infinity;

    for (const [id, other] of world.snakes) {
      if (id === this.snake.id || !other.alive) continue;

      const sizeAdvantage = this.snake.segments.length - other.segments.length;
      if (sizeAdvantage < 4) continue;

      const dist = this.distance(head, other.head);
      if (dist > HUNT_RADIUS) continue;

      const score = dist - sizeAdvantage * 20;
      if (score < bestScore) {
        bestScore = score;
        best = other;
      }
    }

    return best;
  }

  private getInterceptPoint(target: Snake): Point {
    const th = target.head;
    const leadDist = 60 + Math.min(160, this.snake.length * 1.2);
    return {
      x: th.x + Math.cos(target.angle) * leadDist,
      y: th.y + Math.sin(target.angle) * leadDist,
    };
  }

  private isNearWall(head: Point): boolean {
    return (
      head.x < WALL_MARGIN ||
      head.x > WORLD_WIDTH - WALL_MARGIN ||
      head.y < WALL_MARGIN ||
      head.y > WORLD_HEIGHT - WALL_MARGIN
    );
  }

  private getAvoidanceAngle(world: GameWorld, huntTargetId?: string): number | null {
    const head = this.snake.head;
    let closestDist = Infinity;
    let avoidFrom: Point | null = null;

    for (const [id, other] of world.snakes) {
      if (id === this.snake.id || !other.alive) continue;
      if (id === huntTargetId) continue;

      const isThreat = other.segments.length >= this.snake.segments.length - 2;
      const dangerRadius = isThreat ? DANGER_RADIUS + 40 : DANGER_RADIUS;

      for (let i = 3; i < other.segments.length; i++) {
        const seg = other.segments[i];
        const dist = this.distance(head, seg);
        if (dist < dangerRadius && dist < closestDist) {
          closestDist = dist;
          avoidFrom = seg;
        }
      }

      const otherHead = other.head;
      const headDist = this.distance(head, otherHead);
      if (isThreat && headDist < dangerRadius + 30 && headDist < closestDist) {
        closestDist = headDist;
        avoidFrom = otherHead;
      }
    }

    if (!avoidFrom) return null;
    return Math.atan2(head.y - avoidFrom.y, head.x - avoidFrom.x);
  }

  private findNearestFood(head: Point, food: Food[], maxDist: number): Food | null {
    let nearest: Food | null = null;
    let nearestDist = maxDist;

    for (const f of food) {
      const dist = this.distance(head, f);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = f;
      }
    }

    return nearest;
  }

  private distance(a: Point, b: Point): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
}
