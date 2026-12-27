import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const cwd = mkdtempSync(tmpdir() + "/script-reader-");
try {
  for (const [input, count] of [
    ["session.json", 7],
    ["breath.csv", 2],
  ]) {
    execFileSync(
      process.execPath,
      [resolve("src/cli.js"), resolve("examples/" + input), "take"],
      { cwd },
    );
    const read = (name) => readFileSync(cwd + "/take/" + name);
    assert.equal(read("mix.wav").toString("ascii", 0, 4), "RIFF");
    assert.equal(JSON.parse(read("session.json")).length, count);
    assert.match(read("cues.csv").toString(), /startMs,text,endMs,overlap/);
  }
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
