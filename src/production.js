import { parse, schedule, rate } from "./script.js";
import { mix, decode } from "./audio.js";
import bank from "./bank.json" with { type: "json" };
export function voiceProvider(loadClip, loadEngine) {
  let synth;
  return async (text, voice) => {
    if (voice === "archive" && Object.hasOwn(bank, text))
      return decode(await loadClip(bank[text]));
    if (!synth) {
      const engine = await loadEngine();
      synth = new engine.eSpeakNGWorker();
      synth.set_rate(145);
    }
    const samples = [];
    synth.synthesize(text, (chunk) => {
      for (const x of chunk) samples.push(x / 32768);
      return 0;
    });
    return Float32Array.from(samples);
  };
}
export function studio(speak) {
  const cache = new Map();
  return async (raw, voice = "archive", bed) => {
    const rows = parse(raw),
      clips = [];
    let size = 0;
    for (const { text } of rows) {
      const key = JSON.stringify([voice, text]);
      if (!cache.has(key)) {
        const clip = await speak(text, voice);
        if (!clip.length) throw Error("Voice returned no sound");
        cache.set(key, clip);
        if (cache.size > 200) cache.delete(cache.keys().next().value);
      }
      const clip = cache.get(key);
      size += clip.length;
      if (size > rate * 900) throw Error("Keep speech below 15 minutes");
      clips.push(clip);
    }
    const cues = schedule(rows, clips);
    return { cues, samples: mix(cues, clips, bed) };
  };
}
