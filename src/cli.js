import { readFile, writeFile, mkdir } from "node:fs/promises";
import { studio, voiceProvider } from "./production.js";
import { decode, wav } from "./audio.js";
import { sheet } from "./script.js";
const [input, out = "output", background] = process.argv.slice(2);
if (!input) throw Error("node src/cli.js script.csv output [bed.mp3]");
import { cachedVoice } from "./cache.js";
const render = studio(
  cachedVoice(
    voiceProvider(
      (name) =>
        readFile(new URL("../public/audio-files/" + name, import.meta.url)),
      async () => (await import("@echogarden/espeak-ng-emscripten")).default(),
    ),
    ".cache/voice",
    "archive-v1+espeak-0.3.5-145",
  ),
);
const { samples, cues } = await render(
  await readFile(input, "utf8"),
  "archive",
  background && (await decode(await readFile(background))),
);
await mkdir(out, { recursive: true });
for (const [name, data] of Object.entries({
  "mix.wav": wav(samples),
  "cues.csv": sheet(cues),
  "session.json": JSON.stringify(cues, null, 2),
}))
  await writeFile(out + "/" + name, data);
console.log(
  cues.length +
    " cues, " +
    cues.filter((c) => c.overlap).length +
    " overlapping",
);
