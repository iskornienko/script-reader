import Papa from "papaparse";
export function parse(raw) {
  const csv = !raw.trim().startsWith("[");
  let rows;
  if (csv) {
    const result = Papa.parse(raw.trim(), {
      header: true,
      skipEmptyLines: true,
      delimiter: ",",
    });
    if (result.errors.length) throw Error(result.errors[0].message);
    rows = result.data;
  } else rows = JSON.parse(raw);
  if (!Array.isArray(rows) || !rows.length || rows.length > 200)
    throw Error("Use 1–200 cues.");
  return rows.map(({ startMs, text }, i) => {
    if (csv && /^\d+$/.test(startMs)) startMs = Number(startMs);
    if (
      !Number.isInteger(startMs) ||
      startMs < 0 ||
      startMs > 600000 ||
      typeof text !== "string" ||
      !text.trim() ||
      text.length > 1000
    )
      throw Error(
        "Check cue " +
          (i + 1) +
          ". Use integer milliseconds and 1–1000 characters.",
      );
    return { startMs, text: text.trim() };
  });
}
export const rate = 22050;
export function schedule(rows, clips) {
  const cues = rows.map((r, i) => ({
    ...r,
    endMs: r.startMs + Math.ceil((clips[i].length * 1000) / rate),
  }));
  return cues.map((c, i) => ({
    ...c,
    overlap: cues.some(
      (d, j) => i !== j && d.startMs < c.endMs && c.startMs < d.endMs,
    ),
  }));
}
export const sheet = (cues) => Papa.unparse(cues, { escapeFormulae: true });
