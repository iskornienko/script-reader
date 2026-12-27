import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
// Keep the key independent of cue position and background audio.
export function cachedVoice(speak, dir, providerVersion) {
  return async (text, voice) => {
    const id = createHash("sha256")
      .update(JSON.stringify([providerVersion, voice, text]))
      .digest("hex");
    const file = dir + "/" + id + ".pcm";
    try {
      const data = await readFile(file);
      return new Float32Array(
        data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
      );
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
    const clip = await speak(text, voice);
    await mkdir(dir, { recursive: true });
    await writeFile(file, clip);
    return clip;
  };
}
