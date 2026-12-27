# Script Reader

Turn a timed CSV or JSON script into a spoken recording, a cue sheet and editable playback metadata.

**[▶ Open the narration editor](https://iskornienko.github.io/script-reader/)** · [Still preview](preview.png)

[![Moving a narration cue reveals an overlap, then the playhead advances across the waveform.](preview.gif)](https://iskornienko.github.io/script-reader/)

> **Just for fun** · I created this repo on May 28, 2018, before I used generative AI. I gave it a quick AI-assisted cleanup for fun, without checking whether the idea is still relevant or useful. Treat it as a playground.

Press Play to hear the seven original guided-practice clips. Change the second cue to 6000 ms to see an overlap. Move it back to 10000 ms and export WAV, CSV or JSON. New lines use an offline synthetic voice.

## Run locally

Use Node 22.12+ and npm. From the repository root run

```sh
npm ci
npm start
```

Open [localhost on port 4173](http://127.0.0.1:4173).

### Render without a browser

```sh
node src/cli.js examples/session.json output
node src/cli.js examples/breath.csv output/breath
```

The first command writes `mix.wav`, `cues.csv` and `session.json` for seven cues with zero overlaps. The second renders two new lines locally. An optional third argument supplies your own MP3 bed. It loops at 12% gain, uses its first channel and stops at the final speech sample.

### Write a script

```csv
startMs,text
0,"Take a breath, slowly."
4200,Now release.
```

JSON takes an array of objects with the same two fields. Use absolute integer milliseconds from zero through 600000. Silence is the time between clips. Clip lengths come from the audio. Touching edges are allowed. Overlaps are flagged and mixed together. The desk accepts up to 200 cues and 1,000 characters per line, with a 15-minute total speech limit.

[Parsing and scheduling](src/script.js) use the same rules in both interfaces. [Production](src/production.js) accepts an async `speak(text, voice)` returning mono Float32 samples at 22,050 Hz. Call `studio(speak)` once and reuse the returned renderer. Its in-memory cache keys on voice and text. The CLI also saves synthesized speech under `.cache/voice` across runs. Delete that folder to clear local recordings. The seven original MP3s are persistent across sessions. Editing a line switches that line to eSpeak NG, which sounds different from the recorded voice. Select eSpeak only for a consistent synthetic take. [Mixing and WAV encoding](src/audio.js) normalize peaks above unity and write 16-bit PCM. The original SSML is archived in [script.csv](script.csv) for reference.

## Verify and publish

```sh
npx playwright install chromium
npm test
```

The suite builds `dist/`, checks core behavior and runs Chromium against the built application. Use `CAPTURE=1 npm test` to refresh the still preview. Pull requests run verification. The published demo uses the static build on `gh-pages`. To switch to automatic deployment on default-branch updates, select GitHub Actions as the Pages source and run the experience workflow.

[Earlier implementation · AWS Polly and Google voice adapters](https://github.com/iskornienko/script-reader/tree/d0be1c8e6f20be5e640b98255aa89bd12ea1bc14) · Original code is covered by [MIT](LICENSE). Cached speech remains subject to the original provider terms. The separately loaded [eSpeak NG package](https://github.com/echogarden-project/espeak-ng-emscripten) is GPL-3.0. Its license ships with the browser build.
