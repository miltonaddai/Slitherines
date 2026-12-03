/** Draw eyes and nose (dot) in head-local coords (+x = forward). */
export function drawSnakeFace(ctx: CanvasRenderingContext2D): void {
  const eyes: [number, number][] = [
    [4, -5],
    [4, 5],
  ];

  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 1.5;
  for (const [x, y] of eyes) {
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = '#111';
  for (const [x, y] of eyes) {
    ctx.beginPath();
    ctx.arc(x + 3, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nose — single dot at snout tip
  ctx.beginPath();
  ctx.arc(15, 0, 2, 0, Math.PI * 2);
  ctx.fill();
}
