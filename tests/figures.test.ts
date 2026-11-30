import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { CURRICULUM } from "../src/questions/index.ts";
import { ScriptedRng } from "../src/questions/kit.ts";
import { py1 } from "../src/questions/figures.ts";
import { levels } from "../src/questions/s14-geometry.ts";
import type { Examples } from "./support/fixtures.ts";

test("figures round and print coordinates the way figures.py does", () => {
  assert.equal(py1(131.25), "131.2");
  assert.equal(py1(0.25), "0.2");
  assert.equal(py1(0.35), "0.3");
  assert.equal(py1(95), "95.0");
  assert.equal(py1(254.99999999999997), "255.0");
  assert.equal(py1(-12.25), "-12.2");
});

test("transversal labels stay inside their angles for every generated configuration", () => {
  const cross = (ax: number, ay: number, bx: number, by: number) =>
    ax * by - ay * bx;
  let count = 0;
  for (const rel of [
    "corresponding",
    "alternate interior",
    "alternate exterior",
    "co-interior",
    "vertically opposite",
  ])
    for (let d = 15; d <= 165; d++) {
      if ((d > 75 && d < 105) || d === 45 || d === 135) continue;
      for (let pos = 0; pos < 4; pos++) {
        const where = `${rel}, ${d}°, position ${pos}`;
        const { figure } = levels[4].make(new ScriptedRng({ rel, d, pos }));
        assert.ok(figure, where);
        const sectors = [
          ...figure.matchAll(
            /<path d="M ([\d.]+),([\d.]+) L ([\d.]+),([\d.]+) A 26,26 0 0 ([01]) ([\d.]+),([\d.]+) Z"/g,
          ),
        ].map((m) => m.slice(1).map(Number));
        const labels = [
          ...figure.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>/g),
        ].map((m) => [Number(m[1]), Number(m[2]) - 5]);
        const lines = [
          ...figure.matchAll(
            /<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/g,
          ),
        ].map((m) => m.slice(1).map(Number));
        assert.equal(sectors.length, 2, where);
        assert.equal(labels.length, 2, where);
        assert.equal(lines.length, 3, where);
        for (const [i, [ox, oy, hx, hy, sweep, tx, ty]] of sectors.entries()) {
          const [x, y] = labels[i];
          const direction = sweep ? 1 : -1;
          const angle =
            (Math.atan2(
              Math.abs(cross(hx - ox, hy - oy, tx - ox, ty - oy)),
              (hx - ox) * (tx - ox) + (hy - oy) * (ty - oy),
            ) *
              180) /
            Math.PI;
          const expected = i === 1 && rel === "co-interior" ? 180 - d : d;
          assert.ok(Math.abs(angle - expected) < 0.3, `${where}: angle ${i}`);
          const corners = [-8, 8].flatMap((dx) =>
            [-10, 10].map((dy) => [x + dx, y + dy]),
          );
          for (const [px, py] of corners) {
            assert.ok(
              direction * cross(hx - ox, hy - oy, px - ox, py - oy) > 0 &&
                direction * cross(px - ox, py - oy, tx - ox, ty - oy) > 0,
              `${where}: label ${i} leaves its angle`,
            );
            assert.ok(
              px >= 20 && px <= 380 && py >= 2 && py <= 298,
              `${where}: label ${i} leaves the drawing`,
            );
          }
          for (const [x1, y1, x2, y2] of lines) {
            const sides = corners.map(([px, py]) =>
              cross(x2 - x1, y2 - y1, px - x1, py - y1),
            );
            assert.ok(
              sides.every((s) => s > 0) || sides.every((s) => s < 0),
              `${where}: a line crosses label ${i}`,
            );
          }
        }
        assert.ok(
          Math.abs(labels[0][0] - labels[1][0]) >= 16 ||
            Math.abs(labels[0][1] - labels[1][1]) >= 20,
          `${where}: labels overlap`,
        );
        count++;
      }
    }
  assert.equal(count, 2400);
});

const folder = new URL("./fixtures/figures/", import.meta.url);
for (const file of readdirSync(folder).sort()) {
  const [, stage, level, index] = /^(\d{2})-L(\d+)-(\d)\.svg$/.exec(file)!;
  const built = CURRICULUM.find(([n]) => n === Number(stage));
  test(
    `figure ${file} is reproduced byte for byte`,
    { skip: built ? false : `stage ${stage} is not built yet` },
    async () => {
      const data: Examples = (await import(`./examples/s${stage}.ts`)).default;
      const vars = data.levels[Number(level)][Number(index) - 1];
      const draft = built![1].levels[Number(level) - 1].make(
        new ScriptedRng(vars),
      );
      const expected = readFileSync(new URL(file, folder), "utf8");
      assert.equal(draft.figure, expected.replace(/\r\n/g, "\n"));
    },
  );
}
