// Run from repo root after npm ci in mobile. No device or network required.
const assert = require("node:assert/strict");
const ts = require("./mobile/node_modules/typescript");
const fs = require("node:fs");
const source = fs.readFileSync(require.resolve("./mobile/maze.ts"), "utf8");
const api = {};
new Function(
  "exports",
  ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    },
  }).outputText,
)(api);
const { makeMaze, initialBall, collides, neutral, tilt, step, nextDelay } = api;

function path(maze) {
  const { size, cells } = maze;
  const prev = new Map([[0, null]]),
    queue = [0];
  let edges = 0;
  for (const id of queue) {
    cells[id].forEach((closed, d) => {
      if (closed) return;
      const next = id + [-size, 1, size, -1][d];
      assert(next >= 0 && next < cells.length);
      if (d % 2) assert.equal(Math.floor(next / size), Math.floor(id / size));
      assert.equal(cells[next][(d + 2) % 4], false);
      edges++;
      if (!prev.has(next)) {
        prev.set(next, id);
        queue.push(next);
      }
    });
  }
  assert.equal(queue.length, 16);
  assert.equal(edges, 30);
  const route = [];
  for (let i = 15; i != null; i = prev.get(i)) route.unshift(i);
  return route;
}
const base = { beta: 0, gamma: 0, orientation: 0 };
const rad = (d) => (d * Math.PI) / 180;
const near = (a, b) => assert(Math.abs(a - b) < 1e-8);
assert.deepEqual(
  tilt(base, { ...base, beta: rad(1.9), gamma: rad(-1.9) }, neutral()),
  neutral(),
);
near(tilt(base, { ...base, gamma: rad(10) }, neutral()).x, 0.15);
near(tilt(base, { ...base, beta: rad(35) }, neutral()).y, 0.3);
near(
  tilt(base, { ...base, gamma: rad(20), orientation: 90 }, neutral()).y,
  -0.3,
);
near(
  tilt(base, { ...base, gamma: rad(20), orientation: -90 }, neutral()).y,
  0.3,
);
near(
  tilt({ ...base, gamma: rad(179) }, { ...base, gamma: rad(-178) }, neutral())
    .x,
  0.045,
);
let frames = 0;
for (let seed = 1; seed <= 500; seed++) {
  const delay = nextDelay();
  assert(delay >= 90000 && delay <= 150000);
  const maze = makeMaze(seed),
    b = initialBall(maze);
  assert.deepEqual(maze, makeMaze(seed));
  const route = path(maze);
  let control = neutral();
  for (const id of route.slice(1)) {
    const x = maze.start.x + (id % 4) * maze.cell,
      y = maze.start.y + Math.floor(id / 4) * maze.cell;
    for (let frame = 0; frame < 300 && !b.complete; frame++) {
      const dx = x - b.x,
        dy = y - b.y;
      if (id !== 15 && Math.hypot(dx, dy) < 2) break;
      // A virtual player steers using only measured angles, including braking.
      control = tilt(
        base,
        { ...base, gamma: rad(dx - 0.11 * b.vx), beta: rad(dy - 0.11 * b.vy) },
        control,
      );
      step(maze, b, control, 1 / [60, 90, 120][seed % 3]);
      frames++;
      assert(!collides(maze, b.x, b.y));
      assert(Math.hypot(b.vx, b.vy) <= 145.000001);
    }
    assert(b.complete || Math.hypot(x - b.x, y - b.y) < 2);
  }
  assert(b.complete, "failed to finish seed " + seed);
}
const maze = makeMaze(42),
  ball = initialBall(maze);
for (let i = 0; i < 100; i++) step(maze, ball, { x: -1, y: -1 }, 1);
assert(ball.x >= 27 && ball.y >= 27);
assert.equal(ball.vx, 0);
assert.equal(ball.vy, 0);
Object.assign(ball, maze.goal);
for (let i = 0; i < 12; i++) step(maze, ball, neutral(), 0.02);
assert(!ball.complete);
Object.assign(ball, maze.start);
step(maze, ball, neutral(), 0.02);
assert.equal(ball.hold, 0);
Object.assign(ball, maze.goal);
for (let i = 0; i < 13; i++) step(maze, ball, neutral(), 0.02);
assert(ball.complete);
console.log(
  "PASS 500 mazes,",
  frames,
  "simulated frames, tilt, collisions, speed cap, continuous finish hold and delay range",
);
