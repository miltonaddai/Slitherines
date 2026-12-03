let nextId = 0;

/** Locally unique id for snakes and food (no server, so a counter is enough). */
export function createId(): string {
  nextId += 1;
  return `id-${nextId}`;
}
