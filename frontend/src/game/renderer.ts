import { drawSnakeFace } from './snakeFace';
import { headRadii, headScale, segmentFill, segmentRadius } from './skinUtils';
import { SKINS, type GameState, type SnakeState } from '../types/game';

const FOOD_COLORS = ['#4d96ff', '#ffd93d', '#6bcb77'];
const ARENA_GLASS = {
  base: ['rgba(62, 82, 104, 0.55)', 'rgba(50, 68, 88, 0.62)', 'rgba(44, 58, 76, 0.58)'],
  shine: 'rgba(255, 255, 255, 0.1)',
  rim: 'rgba(255, 255, 255, 0.28)',
  edge: 'rgba(17, 17, 17, 0.45)',
};

/** Matches .btn-outset / .btn-pause (--btn-dark) at reduced opacity */
const GLASS_NAV = {
  bg: 'rgba(26, 31, 54, 0.72)',
  highlight: 'rgba(255, 255, 255, 0.1)',
  border: 'rgba(255, 255, 255, 0.08)',
};
const VIEW_MARGIN = 60;
const NAME_TAG_MAX_DIST = 700;
const MINIMAP_SIZE = 148;
const MINIMAP_MARGIN = 14;

function getFoodRadius(value: number): number {
  if (value <= 2) return 5;
  if (value <= 4) return 8;
  if (value <= 7) return 12;
  return 14 + Math.min(10, value - 8);
}

function getSkin(skinId: string) {
  return SKINS.find((s) => s.id === skinId) ?? SKINS[0];
}

function formatTime(ms: number): string {
  const sec = Math.floor(ms / 1000);
  const min = Math.floor(sec / 60);
  const s = sec % 60;
  return `${min}:${s.toString().padStart(2, '0')}`;
}

/**
 * How many physics segments to skip per drawn circle.
 * Skipped segments get a larger radius so circles still overlap like the preview.
 */
function bodyRenderStep(totalSegments: number, isPlayer: boolean, distToCamera: number): number {
  if (isPlayer) {
    if (totalSegments <= 55) return 1;
    if (totalSegments <= 90) return 2;
    return 3;
  }

  if (distToCamera > 600) {
    if (totalSegments <= 25) return 2;
    return 3;
  }

  if (totalSegments <= 35) return 1;
  if (totalSegments <= 65) return 2;
  return 3;
}

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;
  private camera = { x: 0, y: 0 };
  private smoothCamera = { x: 0, y: 0 };

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');
    this.ctx = ctx;
    this.width = canvas.width;
    this.height = canvas.height;
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  render(state: GameState, playerId: string | null): void {
    const player = state.snakes.find((s) => s.id === playerId);
    if (player) {
      this.camera.x = player.segments[0].x;
      this.camera.y = player.segments[0].y;
    }

    this.smoothCamera.x += (this.camera.x - this.smoothCamera.x) * 0.12;
    this.smoothCamera.y += (this.camera.y - this.smoothCamera.y) * 0.12;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    this.drawBackground(state);
    this.drawFood(state);
    this.drawSnakes(state, playerId);
    if (player) {
      this.drawHUD(player, state);
      this.drawMinimap(state, playerId);
    }
  }

  private worldToScreen(wx: number, wy: number): { x: number; y: number } {
    return {
      x: wx - this.smoothCamera.x + this.width / 2,
      y: wy - this.smoothCamera.y + this.height / 2,
    };
  }

  private isOnScreen(x: number, y: number, margin = VIEW_MARGIN): boolean {
    return x >= -margin && x <= this.width + margin && y >= -margin && y <= this.height + margin;
  }

  private distToCamera(wx: number, wy: number): number {
    const dx = wx - this.smoothCamera.x;
    const dy = wy - this.smoothCamera.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  private drawBackground(state: GameState): void {
    const ctx = this.ctx;
    const topLeft = this.worldToScreen(0, 0);
    const bottomRight = this.worldToScreen(state.worldWidth, state.worldHeight);
    const arenaW = bottomRight.x - topLeft.x;
    const arenaH = bottomRight.y - topLeft.y;

    // Soft vignette outside the arena — gradient shows through the canvas
    const vignette = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      Math.min(this.width, this.height) * 0.2,
      this.width / 2,
      this.height / 2,
      Math.max(this.width, this.height) * 0.75,
    );
    vignette.addColorStop(0, 'rgba(0, 45, 80, 0.04)');
    vignette.addColorStop(1, 'rgba(0, 35, 65, 0.18)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, this.width, this.height);

    // Frosted glass play surface
    const base = ctx.createLinearGradient(topLeft.x, topLeft.y, topLeft.x + arenaW, topLeft.y + arenaH);
    base.addColorStop(0, ARENA_GLASS.base[0]);
    base.addColorStop(0.55, ARENA_GLASS.base[1]);
    base.addColorStop(1, ARENA_GLASS.base[2]);
    ctx.fillStyle = base;
    ctx.fillRect(topLeft.x, topLeft.y, arenaW, arenaH);

    const shine = ctx.createLinearGradient(
      topLeft.x,
      topLeft.y,
      topLeft.x + arenaW * 0.45,
      topLeft.y + arenaH * 0.45,
    );
    shine.addColorStop(0, ARENA_GLASS.shine);
    shine.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = shine;
    ctx.fillRect(topLeft.x, topLeft.y, arenaW, arenaH);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(topLeft.x + 2, topLeft.y + 2, arenaW - 4, arenaH - 4);

    ctx.strokeStyle = ARENA_GLASS.rim;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(topLeft.x, topLeft.y, arenaW, arenaH);

    ctx.strokeStyle = ARENA_GLASS.edge;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(topLeft.x, topLeft.y, arenaW, arenaH);
  }

  private drawFood(state: GameState): void {
    const ctx = this.ctx;
    for (const f of state.food) {
      const { x, y } = this.worldToScreen(f.x, f.y);
      if (!this.isOnScreen(x, y, 24)) continue;

      const colorIndex = Math.abs(f.id.charCodeAt(0)) % FOOD_COLORS.length;
      const color = f.color || FOOD_COLORS[colorIndex];
      const radius = getFoodRadius(f.value);

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      if (f.value >= 8) {
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  private drawSnakes(state: GameState, playerId: string | null): void {
    const sorted = [...state.snakes].sort((a, b) => {
      if (a.id === playerId) return 1;
      if (b.id === playerId) return -1;
      return 0;
    });

    for (const snake of sorted) {
      this.drawSnake(snake, snake.id === playerId);
    }
  }

  /** Body + head rendering — matches AnimatedSkinPreview circle style */
  private drawSnake(snake: SnakeState, isPlayer: boolean): void {
    const ctx = this.ctx;
    const skin = getSkin(snake.skinId);
    const segments = snake.segments;

    if (segments.length === 0) return;

    const head = segments[0];
    const { x: hx, y: hy } = this.worldToScreen(head.x, head.y);
    if (!this.isOnScreen(hx, hy, 80) && !isPlayer) return;

    const total = segments.length;
    const dist = this.distToCamera(head.x, head.y);
    const step = bodyRenderStep(total, isPlayer, dist);

    // Body segments (tail → neck) — same loop order and style as skin preview
    ctx.strokeStyle = '#111';
    for (let i = total - 1; i >= 1; i -= step) {
      const seg = segments[i];
      const { x, y } = this.worldToScreen(seg.x, seg.y);
      if (!this.isOnScreen(x, y, 40)) continue;

      const radius = segmentRadius(i, total) + (step - 1) * 4;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = segmentFill(skin.pattern, i, skin.head, skin.body);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Head — scales up with snake length (face drawn in design coords + uniform scale)
    const { rx: headRx, ry: headRy } = headRadii(total);
    const scale = headScale(total);

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(snake.angle);
    ctx.scale(scale, scale);

    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 15, 0, 0, Math.PI * 2);
    ctx.fillStyle = skin.head;
    ctx.fill();
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 3;
    ctx.stroke();

    drawSnakeFace(ctx);
    ctx.restore();

    if (isPlayer || dist < NAME_TAG_MAX_DIST) {
      ctx.font = '12px "ADLaM Display", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(snake.name, hx, hy - headRy - 10);
    }
  }

  private drawMinimap(state: GameState, playerId: string | null): void {
    const ctx = this.ctx;
    const mapX = MINIMAP_MARGIN;
    const mapY = this.height - MINIMAP_SIZE - MINIMAP_MARGIN - 22;
    const mapW = MINIMAP_SIZE;
    const mapH = MINIMAP_SIZE;

    ctx.save();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(mapX, mapY, mapW, mapH);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(mapX, mapY, mapW, mapH);

    const scaleX = mapW / state.worldWidth;
    const scaleY = mapH / state.worldHeight;

    ctx.fillStyle = 'rgba(50, 68, 88, 0.75)';
    ctx.fillRect(mapX + 2, mapY + 2, mapW - 4, mapH - 4);

    for (const snake of state.snakes) {
      const head = snake.segments[0];
      if (!head) continue;

      const sx = mapX + head.x * scaleX;
      const sy = mapY + head.y * scaleY;
      const isPlayer = snake.id === playerId;
      const skin = getSkin(snake.skinId);

      ctx.beginPath();
      ctx.arc(sx, sy, isPlayer ? 3.5 : 2, 0, Math.PI * 2);
      ctx.fillStyle = isPlayer ? skin.head : 'rgba(30, 30, 30, 0.55)';
      ctx.fill();

      if (isPlayer) {
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    const viewLeft = this.smoothCamera.x - this.width / 2;
    const viewTop = this.smoothCamera.y - this.height / 2;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      mapX + viewLeft * scaleX,
      mapY + viewTop * scaleY,
      this.width * scaleX,
      this.height * scaleY,
    );

    ctx.font = '10px "ADLaM Display", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillText('MAP', mapX + 6, mapY + 12);

    ctx.restore();
  }

  private drawHUD(player: SnakeState, state: GameState): void {
    const ctx = this.ctx;
    const navH = 44;

    ctx.fillStyle = GLASS_NAV.bg;
    ctx.fillRect(0, 0, this.width, navH);

    const highlight = ctx.createLinearGradient(0, 0, 0, navH);
    highlight.addColorStop(0, GLASS_NAV.highlight);
    highlight.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = highlight;
    ctx.fillRect(0, 0, this.width, navH);

    ctx.strokeStyle = GLASS_NAV.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, navH);
    ctx.lineTo(this.width, navH);
    ctx.stroke();

    ctx.font = '14px "ADLaM Display", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.fillText(`Survived: ${formatTime(player.survivalMs)}`, 16, 28);
    ctx.fillText(`Score: ${player.score}`, 180, 28);
    ctx.fillText(`Length: ${player.length}`, 310, 28);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.font = '13px "ADLaM Display", sans-serif';
    ctx.fillText(`${state.snakes.length} snakes`, this.width - 16, 28);

    ctx.textAlign = 'center';
    ctx.font = '12px "ADLaM Display", sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillText('Move mouse to steer  •  Hold SPACE or click to boost', this.width / 2, this.height - 10);
  }
}
