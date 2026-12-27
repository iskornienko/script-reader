import assert from "node:assert/strict";
import { studio } from "../src/production.js";
import { parse, rate } from "../src/script.js";
import { wav } from "../src/audio.js";
let calls = 0;
const render = studio(async () => {
  calls++;
  return new Float32Array(rate).fill(0.7);
});
const result = await render("startMs,text\n0,one\n500,two");
assert(result.cues.every((c) => c.overlap));
assert.equal(Math.max(...result.samples), 1);
assert.equal(wav(result.samples).length, 44 + rate * 3);
assert.equal(
  (await render("startMs,text\n0,one\n1000,two")).cues[0].overlap,
  false,
);
assert.equal(calls, 2);
await render("startMs,text\n0,one\n1200,three");
assert.equal(calls, 3);
assert.throws(() => parse("startMs,text\n-1,hello"));
assert.equal(parse('startMs,text\n0,"a, b"')[0].text, "a, b");
