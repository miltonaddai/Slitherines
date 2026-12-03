import { useEffect, useRef } from 'react';
import { drawSnakeFace } from '../game/snakeFace';

/** Decorative wavy snake animation for the welcome screen */
export function SnakeAnimation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
    let animId: number;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const segments = 18;
      const points: { x: number; y: number }[] = [];
      for (let i = 0; i < segments; i++) {
        const t = i / segments;
        points.push({
          x: w * 0.1 + t * w * 0.8,
          y: h / 2 + Math.sin(t * Math.PI * 3 + frame * 0.04) * (h * 0.28),
        });
      }

      // Body path
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = points.length - 1; i >= 1; i--) {
        const radius = 6 + (1 - i / segments) * 8;
        ctx.beginPath();
        ctx.arc(points[i].x, points[i].y, radius, 0, Math.PI * 2);
        ctx.fillStyle = '#d4d4d4';
        ctx.fill();
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 3;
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
      ctx.ellipse(0, 0, 16, 13, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#d4d4d4';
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
  }, []);

  return <canvas ref={canvasRef} className="snake-animation-canvas" width={320} height={120} />;
}
