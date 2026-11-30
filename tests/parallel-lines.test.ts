import test from "node:test";
import assert from "node:assert/strict";
import { makeQuestion } from "../src/questions/index.ts";
import checks from "./answers/s15.ts";

test("the parallel-line checker rejects a coincident line", () => {
  assert.throws(
    () =>
      checks[10]({
        prompt:
          "Which line is parallel to y = (3/2)x − 9 and passes through (6, 0)?",
        choices: ["y = (3/2)x − 9", "y = (2/3)x − 4", "y = (−2/3)x + 4"],
      }),
    /0 choices fit/,
  );
});

for (const seed of [0x34, 0x169])
  test(`parallel-line seed ${seed} produces a distinct parallel answer`, () => {
    const q = makeQuestion(15, 10, seed);
    assert.match(q.prompt, /^Which line is parallel/);
    assert.equal(checks[10](q), q.correct);
    assert.equal(q.reseeds, 0);
  });

test("a perpendicular line can pass through a point on the original line", () => {
  const q = makeQuestion(15, 10, 2);
  assert.equal(
    q.prompt,
    "Which line is perpendicular to y = (2/5)x − 1 and passes through (10, 3)?",
  );
  assert.equal(q.choices[q.correct], "y = (−5/2)x + 28");
  assert.equal(checks[10](q), q.correct);
});
