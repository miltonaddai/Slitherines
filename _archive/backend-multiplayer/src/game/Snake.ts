import { v4 as uuid } from 'uuid';
import {
  BASE_SPEED,
  BOOST_SPEED,
  EAT_RADIUS,
  getFoodRadius,
  HEAD_RADIUS,
  BODY_RADIUS,
  INITIAL_SEGMENTS,
  SEGMENT_SPACING,
  SHRINK_PERCENT_PER_MINUTE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type Food,
  type Point,
  type SnakeSegment,
  type SnakeState,
} from '../shared/types.js';

export class Snake {
  id: string;
  name: string;
  skinId: string;
  segments: SnakeSegment[] = [];
  angle = 0;
  targetAngle = 0;
  alive = true;
  score = 0;
  boosting = false;
  lastEatTime: number;
  spawnTime: number;
  spawnInvincibleUntil: number;
  private speed = BASE_SPEED;
  private boostTick = 0;
  private targetSegmentCount = INITIAL_SEGMENTS;

  constructor(
    name: string,
    skinId: string,
    spawnPoint?: Point,
    initialSegments?: number,
    spawnAngle?: number,
  ) {
    this.id = uuid();
    this.name = name;
    this.skinId = skinId;
    const x = spawnPoint?.x ?? Math.random() * (WORLD_WIDTH - 400) + 200;
    const y = spawnPoint?.y ?? Math.random() * (WORLD_HEIGHT - 400) + 200;
    this.angle = spawnAngle ?? Math.random() * Math.PI * 2;
    this.targetAngle = this.angle;
    const now = Date.now();
    this.lastEatTime = now;
    this.spawnTime = now;
    this.spawnInvincibleUntil = now + 2500;

    const segmentCount = initialSegments ?? INITIAL_SEGMENTS;
    this.targetSegmentCount = segmentCount;
    this.score = Math.floor(segmentCount * 1.5);

    for (const seg of Snake.buildSegments(x, y, this.angle, segmentCount)) {
      this.segments.push(seg);
    }
  }

  static buildSegments(x: number, y: number, angle: number, count: number): SnakeSegment[] {
    const segments: SnakeSegment[] = [];
    for (let i = 0; i < count; i++) {
      segments.push({
        x: x - Math.cos(angle) * SEGMENT_SPACING * i,
        y: y - Math.sin(angle) * SEGMENT_SPACING * i,
      });
    }
    return segments;
  }

  isInvincible(now: number): boolean {
    return now < this.spawnInvincibleUntil;
  }

  get head(): SnakeSegment {
    return this.segments[0];
  }

  get length(): number {
    return this.segments.length;
  }

  get survivalMs(): number {
    return Date.now() - this.spawnTime;
  }

  setAngle(angle: number): void {
    this.targetAngle = angle;
  }

  setBoosting(boosting: boolean): void {
    this.boosting = boosting;
  }

  toState(): SnakeState {
    return {
      id: this.id,
      name: this.name,
      skinId: this.skinId,
      segments: this.segments.map((s) => ({ x: s.x, y: s.y })),
      angle: this.angle,
      alive: this.alive,
      score: this.score,
      length: this.segments.length,
      survivalMs: this.survivalMs,
      boosting: this.boosting,
    };
  }

  update(now: number): void {
    if (!this.alive) return;

    // Smooth angle interpolation
    let angleDiff = this.targetAngle - this.angle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    this.angle += angleDiff * 0.15;

    this.speed = this.boosting ? BOOST_SPEED : BASE_SPEED;

    // Boosting costs length over time
    if (this.boosting && this.targetSegmentCount > 8) {
      this.boostTick++;
      if (this.boostTick % 8 === 0) {
        this.targetSegmentCount--;
      }
    }

    const head = this.head;
    const newHead: SnakeSegment = {
      x: head.x + Math.cos(this.angle) * this.speed,
      y: head.y + Math.sin(this.angle) * this.speed,
    };

    // World bounds — die on wall collision
    if (
      newHead.x < HEAD_RADIUS ||
      newHead.x > WORLD_WIDTH - HEAD_RADIUS ||
      newHead.y < HEAD_RADIUS ||
      newHead.y > WORLD_HEIGHT - HEAD_RADIUS
    ) {
      this.alive = false;
      return;
    }

    this.segments.unshift(newHead);

    // Trail: pull segments only when stretched — avoids tail bunching on curves
    for (let i = 1; i < this.segments.length; i++) {
      const prev = this.segments[i - 1];
      const curr = this.segments[i];
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > SEGMENT_SPACING) {
        const ratio = SEGMENT_SPACING / dist;
        curr.x = prev.x + dx * ratio;
        curr.y = prev.y + dy * ratio;
      }
    }

    // Remove tail so length only grows when eating increases targetSegmentCount
    while (this.segments.length > this.targetSegmentCount) {
      this.segments.pop();
    }

    // Shrink 5% per minute without eating
    const timeSinceEat = now - this.lastEatTime;
    const minutesWithoutEat = Math.floor(timeSinceEat / 60000);
    if (minutesWithoutEat > 0) {
      const minSegments = 5;
      const shrinkAmount = Math.max(1, Math.floor(this.targetSegmentCount * SHRINK_PERCENT_PER_MINUTE));
      this.targetSegmentCount = Math.max(
        minSegments,
        this.targetSegmentCount - shrinkAmount * minutesWithoutEat
      );
      this.lastEatTime = now - (timeSinceEat % 60000);
      while (this.segments.length > this.targetSegmentCount) {
        this.segments.pop();
      }
    }
  }

  eatFood(food: Food): number {
    this.lastEatTime = Date.now();
    const growth = Math.max(1, Math.ceil(food.value * 0.65));
    this.targetSegmentCount += growth;
    this.score += food.value;
    return growth;
  }

  checkFoodCollision(food: Food[]): Food | null {
    const head = this.head;
    for (const f of food) {
      const dx = head.x - f.x;
      const dy = head.y - f.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < EAT_RADIUS + getFoodRadius(f.value)) {
        return f;
      }
    }
    return null;
  }

  checkBodyCollision(other: Snake, now: number): boolean {
    if (!this.alive || !other.alive || this.id === other.id) return false;
    if (this.isInvincible(now) || other.isInvincible(now)) return false;

    const head = this.head;
    const otherSegments = other.segments;

    // Skip first few segments of other snake (can't die hitting their head area immediately)
    for (let i = 3; i < otherSegments.length; i++) {
      const seg = otherSegments[i];
      const dx = head.x - seg.x;
      const dy = head.y - seg.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < HEAD_RADIUS + BODY_RADIUS - 2) {
        return true;
      }
    }
    return false;
  }

  /** Head-to-head collision — bigger snake wins, equal = both die */
  checkHeadCollision(other: Snake, now: number): 'self' | 'other' | 'both' | null {
    if (!this.alive || !other.alive || this.id === other.id) return null;
    if (this.isInvincible(now) || other.isInvincible(now)) return null;

    const dx = this.head.x - other.head.x;
    const dy = this.head.y - other.head.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < HEAD_RADIUS * 2 - 4) {
      if (this.segments.length > other.segments.length) return 'other';
      if (other.segments.length > this.segments.length) return 'self';
      return 'both';
    }
    return null;
  }

  getFoodFromBody(): Omit<Food, 'id'>[] {
    const pellets: Omit<Food, 'id'>[] = [];
    const step = Math.max(1, Math.floor(this.segments.length / 30));

    for (let i = 0; i < this.segments.length; i += step) {
      const seg = this.segments[i];
      const jitter = () => (Math.random() - 0.5) * 30;
      pellets.push({
        x: seg.x + jitter(),
        y: seg.y + jitter(),
        value: Math.max(3, Math.floor(this.segments.length / 8)),
        color: this.getPelletColor(i),
      });
    }

    // Bigger snakes drop more food
    const bonusCount = Math.floor(this.segments.length / 5);
    for (let i = 0; i < bonusCount; i++) {
      const seg = this.segments[Math.floor(Math.random() * this.segments.length)];
      pellets.push({
        x: seg.x + (Math.random() - 0.5) * 50,
        y: seg.y + (Math.random() - 0.5) * 50,
        value: 5 + Math.floor(Math.random() * 4),
        color: this.getPelletColor(i),
      });
    }

    return pellets;
  }

  private getPelletColor(index: number): string {
    const colors = ['#4d96ff', '#ffd93d', '#6bcb77'];
    return colors[index % colors.length];
  }
}
