import { useEffect, useRef } from 'react';
import { drawSnakeFace } from '../game/snakeFace';
import { segmentFill, segmentRadius } from '../game/skinUtils';
import { SKINS, type SkinId } from '../types/game';

interface AnimatedSkinPreviewProps {
  skinId: SkinId;
}

export function AnimatedSkinPreview({ skinId }: AnimatedSkinPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const skin = SKINS.find((s) => s.id === skinId) ?? SKINS[0];
    let frame = 0;
    let animId: number;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const segments = 10;
      const points: { x: number; y: number }[] = [];
      for (let i = 0; i < segments; i++) {
        const t = i / (segments - 1);
        points.push({
          x: w * 0.18 + t * w * 0.72,
          y: h / 2 + Math.sin(i * 0.65 + frame * 0.055) * (h * 0.14),
        });
      }

      // Body segments (tail → neck)
      for (let i = segments - 1; i >= 1; i--) {
        const radius = segmentRadius(i, segments);
        ctx.beginPath();
        ctx.arc(points[i].x, points[i].y, radius, 0, Math.PI * 2);
        ctx.fillStyle = segmentFill(skin.pattern, i, skin.head, skin.body);
        ctx.fill();
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Head
      const head = points[0];
      const next = points[1];
      const angle = Math.atan2(head.y - next.y, head.x - next.x);

      ctx.save();
      ctx.translate(head.x, head.y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 15, 0, 0, Math.PI * 2);
      ctx.fillStyle = skin.head;
      ctx.fill();
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 3;
      ctx.stroke();
      drawSnakeFace(ctx);
      ctx.restore();

      frame++;
      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, [skinId]);

  return (
    <canvas
      ref={canvasRef}
      className="skin-preview-canvas"
      width={280}
      height={100}
      aria-hidden
    />
  );
}
