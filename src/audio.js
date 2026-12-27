import { rate } from "./script.js";
import { MPEGDecoder } from "mpg123-decoder";
export async function decode(bytes) {
  const decoder = new MPEGDecoder();
  await decoder.ready;
  try {
    const { channelData, sampleRate, errors } = decoder.decode(bytes);
    if (errors.length || !channelData[0]?.length) throw Error("Invalid MP3");
    const input = channelData[0];
    return Float32Array.from(
      { length: Math.floor((input.length * rate) / sampleRate) },
      (_, i) => input[Math.floor((i * sampleRate) / rate)],
    );
  } finally {
    decoder.free();
  }
}
export function mix(cues, clips, bed) {
  const length = Math.ceil(
    (Math.max(...cues.map((c) => c.endMs)) * rate) / 1000,
  );
  const output = new Float32Array(length);
  if (bed?.length)
    for (let i = 0; i < length; i++) output[i] = bed[i % bed.length] * 0.12;
  cues.forEach((c, i) => {
    const offset = Math.round((c.startMs * rate) / 1000);
    clips[i].forEach((value, j) => (output[offset + j] += value));
  });
  let peak = 1;
  for (const x of output) peak = Math.max(peak, Math.abs(x));
  if (peak > 1) for (let i = 0; i < length; i++) output[i] /= peak;
  return output;
}
export function wav(samples) {
  const bytes = new Uint8Array(44 + samples.length * 2),
    view = new DataView(bytes.buffer);
  for (const [pos, text] of [
    [0, "RIFF"],
    [8, "WAVEfmt "],
    [36, "data"],
  ])
    bytes.set(new TextEncoder().encode(text), pos);
  for (const [pos, value] of [
    [4, bytes.length - 8],
    [16, 16],
    [24, rate],
    [28, rate * 2],
    [40, bytes.length - 44],
  ])
    view.setUint32(pos, value, true);
  for (const [pos, value] of [
    [20, 1],
    [22, 1],
    [32, 2],
    [34, 16],
  ])
    view.setUint16(pos, value, true);
  samples.forEach((x, i) =>
    view.setInt16(44 + i * 2, Math.round(x * 32767), true),
  );
  return bytes;
}
