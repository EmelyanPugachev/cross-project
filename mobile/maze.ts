export type Point = { x: number; y: number };
export type Wall = Point & { w: number; h: number };
export const BOARD = 320;
export const neutral = (): Point => ({ x: 0, y: 0 });

// Same deterministic random stream as the demo so a board can be replayed in tests.
function seeded(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function makeMaze(seed: number) {
  const size = 4,
    pad = 14,
    cell = (BOARD - 2 * pad) / size,
    thick = 6;
  const random = seeded(seed);
  // North, east, south, west. Each new cell gets one open edge to a visited cell.
  const cells = Array.from({ length: size * size }, () => [
    true,
    true,
    true,
    true,
  ]);
  const stack = [0],
    seen = new Set([0]),
    offsets = [-size, 1, size, -1];
  while (stack.length) {
    const current = stack[stack.length - 1],
      x = current % size,
      y = Math.floor(current / size);
    const available = [y > 0, x < size - 1, y < size - 1, x > 0];
    const choices = offsets
      .map((_, i) => i)
      .filter((i) => available[i] && !seen.has(current + offsets[i]));
    if (!choices.length) {
      stack.pop();
      continue;
    }
    const dir = choices[Math.floor(random() * choices.length)],
      next = current + offsets[dir];
    cells[current][dir] = false;
    cells[next][(dir + 2) % 4] = false;
    seen.add(next);
    stack.push(next);
  }
  const walls: Wall[] = [];
  function wall(x: number, y: number, width: number, height: number) {
    walls.push({
      x: x - thick / 2,
      y: y - thick / 2,
      w: width + thick,
      h: height + thick,
    });
  }
  cells.forEach((edges, id) => {
    const x = pad + (id % size) * cell,
      y = pad + Math.floor(id / size) * cell;
    if (edges[0]) wall(x, y, cell, 0);
    if (edges[3]) wall(x, y, 0, cell);
  });
  wall(pad, BOARD - pad, BOARD - 2 * pad, 0);
  wall(BOARD - pad, pad, 0, BOARD - 2 * pad);
  const origin = pad + cell / 2;
  return {
    size,
    cells,
    walls,
    pad,
    cell,
    radius: 10,
    start: { x: origin, y: origin },
    goal: { x: BOARD - origin, y: BOARD - origin },
  };
}
export type Maze = ReturnType<typeof makeMaze>;
export const initialBall = (maze: Maze) => ({
  ...maze.start,
  vx: 0,
  vy: 0,
  hold: 0,
  complete: false,
});
export type Ball = ReturnType<typeof initialBall>;
const clamp = (n: number, low = -1, high = 1) =>
  Math.min(high, Math.max(low, n));
export function collides(maze: Maze, x: number, y: number) {
  return maze.walls.some((w) => {
    const dx = x - clamp(x, w.x, w.x + w.w),
      dy = y - clamp(y, w.y, w.y + w.h);
    return dx * dx + dy * dy < maze.radius ** 2;
  });
}
// Mutates only the active ball. Separate axes preserve motion parallel to a wall.
export function step(maze: Maze, b: Ball, input: Point, seconds: number) {
  if (b.complete) return;
  const dt = clamp(seconds, 0, 0.024),
    friction = Math.exp(-7 * dt);
  b.vx = (b.vx + clamp(input.x) * 900 * dt) * friction;
  b.vy = (b.vy + clamp(input.y) * 900 * dt) * friction;
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 145) {
    b.vx *= 145 / speed;
    b.vy *= 145 / speed;
  }
  const x = b.x + b.vx * dt;
  if (collides(maze, x, b.y)) b.vx = 0;
  else b.x = x;
  const y = b.y + b.vy * dt;
  if (collides(maze, b.x, y)) b.vy = 0;
  else b.y = y;
  b.hold =
    Math.hypot(b.x - maze.goal.x, b.y - maze.goal.y) < 14 ? b.hold + dt : 0;
  b.complete = b.hold >= 0.25;
}
export type Attitude = { beta: number; gamma: number; orientation: number };
const degrees = (angle: number) =>
  (Math.atan2(Math.sin(angle), Math.cos(angle)) * 180) / Math.PI;
const normalize = (v: number) => (Math.abs(v) < 2 ? 0 : clamp(v / 20));
export function tilt(base: Attitude, now: Attitude, prev: Point): Point {
  const dx = degrees(now.gamma - base.gamma),
    dy = degrees(now.beta - base.beta);
  const angle = (now.orientation * Math.PI) / 180;
  const x = dx * Math.cos(angle) + dy * Math.sin(angle);
  const y = -dx * Math.sin(angle) + dy * Math.cos(angle);
  return {
    x: 0.7 * prev.x + 0.3 * normalize(x),
    y: 0.7 * prev.y + 0.3 * normalize(y),
  };
}
export const nextDelay = () => 90000 + Math.floor(Math.random() * 60001);
