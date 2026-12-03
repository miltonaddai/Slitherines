import type { SKINS } from '../types/game';

type SkinPattern = (typeof SKINS)[number]['pattern'];

export function segmentFill(
  pattern: SkinPattern,
  index: number,
  head: string,
  body: string
): string {
  if (pattern === 'striped' && index % 2 === 0) return head;
  if (pattern === 'dotted' && index % 2 === 0) return head;
  return body;
}

/** Body radius — thicker near the head, matches skin preview proportions */
export function segmentRadius(index: number, totalSegments: number): number {
  return 10 + (1 - index / totalSegments) * 4;
}

const BASE_HEAD_RX = 20;
const BASE_HEAD_RY = 15;
const BASE_LENGTH = 15;

/** Head scale grows gently with length — sublinear so big snakes don't look top-heavy */
export function headScale(totalSegments: number): number {
  const extra = Math.max(0, totalSegments - BASE_LENGTH);
  const growth = Math.sqrt(extra) / 30;
  return Math.min(1.38, 1 + growth);
}

export function headRadii(totalSegments: number): { rx: number; ry: number } {
  const scale = headScale(totalSegments);
  return { rx: BASE_HEAD_RX * scale, ry: BASE_HEAD_RY * scale };
}
