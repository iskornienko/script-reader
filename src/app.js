import initial from "../examples/session.json";
import { studio, voiceProvider } from "./production.js";
import { parse, rate, sheet } from "./script.js";
import { decode, wav } from "./audio.js";
const $ = (q) => document.querySelector(q),
  audio = $("audio"),
  canvas = $("canvas"),
  state = $("#state");
const render = studio(
  voiceProvider(
    async (name) =>
      new Uint8Array(await (await fetch("audio/" + name)).arrayBuffer()),
    async () =>
      (
        await import(new URL("voice/espeak-ng.js", document.baseURI).href)
      ).default(),
  ),
);
let rows = structuredClone(initial),
  bed,
  session,
  version = 0;
function draw() {
  const ctx = canvas.getContext("2d"),
    { samples, cues } = session;
  ctx.fillStyle = "#171d19";
  ctx.fillRect(0, 0, 1800, 240);
  const scale = (1800 * rate) / samples.length;
  ctx.font = "22px monospace";
  for (let i = 0; i < 1800; i += scale) {
    ctx.fillStyle = "#4d5548";
    ctx.fillRect(i, 50, 1, 180);
  }
  ctx.fillStyle = "#c6d59c";
  for (let x = 0; x < 1800; x += 3) {
    let peak = 0;
    for (
      let i = Math.floor((x * samples.length) / 1800);
      i < ((x + 3) * samples.length) / 1800;
      i++
    )
      peak = Math.max(peak, Math.abs(samples[i]));
    ctx.fillRect(x, 140 - peak * 95, 2, 1 + peak * 190);
  }
  cues.forEach((cue, i) => {
    const x = (cue.startMs * scale) / 1000;
    ctx.fillStyle = cue.overlap ? "#ff6556" : "#efb060";
    ctx.fillRect(x, 40, ((cue.endMs - cue.startMs) * scale) / 1000, 6);
    ctx.fillText(String(i + 1).padStart(2, "0"), x, 29);
  });
  ctx.fillStyle = "#fff";
  ctx.fillRect(audio.currentTime * scale, 0, 3, 240);
}
function status(message) {
  state.textContent = message;
}
async function refresh() {
  const token = ++version;
  audio.pause();
  $("#play").textContent = "▶ Play";
  audio.hidden = true;
  for (const b of document.querySelectorAll("section button"))
    b.disabled = true;
  status("Rendering…");
  try {
    const next = await render(JSON.stringify(rows), $("#voice").value, bed);
    if (token !== version) return;
    session = next;
    if (audio.src) URL.revokeObjectURL(audio.src);
    audio.src = URL.createObjectURL(
      new Blob([wav(session.samples)], { type: "audio/wav" }),
    );
    audio.hidden = false;
    session.cues.forEach(
      (c, i) =>
        ($(".row:nth-child(" + (i + 1) + ")").dataset.overlap = c.overlap),
    );
    for (const b of document.querySelectorAll("section button"))
      b.disabled = false;
    status(
      session.cues.some((c) => c.overlap)
        ? "Overlap · check red cues"
        : rows.length + " cues · ready",
    );
    draw();
  } catch (e) {
    if (token === version) {
      session = null;
      canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
      status(e.message);
    }
  }
}
function edit() {
  $("article").replaceChildren();
  rows.forEach((r, i) => {
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML =
      '<button title="Jump to cue"></button><input type=number min=0 aria-label="Start ms"><textarea aria-label="Narration"></textarea><button title="Remove cue">×</button>';
    const [jump, start, text, remove] = row.children;
    jump.textContent = String(i + 1).padStart(2, "0");
    jump.onclick = () => {
      if (Number.isFinite(r.startMs) && audio.duration)
        audio.currentTime = r.startMs / 1000;
    };
    start.value = r.startMs;
    text.value = r.text;
    start.onchange = () => {
      r.startMs = start.valueAsNumber;
      refresh();
    };
    text.onchange = () => {
      r.text = text.value;
      refresh();
    };
    remove.onclick = () => {
      rows.splice(i, 1);
      edit();
    };
    $("article").append(row);
  });
  refresh();
}
audio.ontimeupdate = () => {
  if (!session) return;
  const t = audio.currentTime;
  $("#clock").textContent = new Date(t * 1000).toISOString().slice(14, 22);
  document.querySelectorAll(".row").forEach((row, i) => {
    const c = session.cues[i];
    row.classList.toggle(
      "active",
      !!c && t * 1000 >= c.startMs && t * 1000 < c.endMs,
    );
  });
  draw();
};
canvas.onclick = (e) => {
  if (audio.duration)
    audio.currentTime = (e.offsetX / canvas.clientWidth) * audio.duration;
};
$("#play").onclick = () => (audio.paused ? audio.play() : audio.pause());
audio.onplay = () => ($("#play").textContent = "Ⅱ Pause");
audio.onpause = () => ($("#play").textContent = "▶ Play");
$("#back").onclick = () => (audio.currentTime = 0);
$("#voice").onchange = refresh;
$("#add").onclick = () => {
  rows.push({
    startMs: Math.max(0, ...(session?.cues || []).map((c) => c.endMs)) + 500,
    text: "Breathe.",
  });
  edit();
};
$("#example").onclick = () => {
  rows = structuredClone(initial);
  $("#title").textContent = "Guided practice";
  $("#voice").value = "archive";
  bed = null;
  $("#bed").value = "";
  edit();
};
$("#load").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    rows = parse(await file.text());
    $("#title").textContent = file.name;
    edit();
  } catch (e) {
    status(e.message);
  }
  e.target.value = "";
};
$("#bed").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    bed = await decode(new Uint8Array(await file.arrayBuffer()));
    refresh();
  } catch (e) {
    status(e.message);
  }
};
$("#clear").onclick = () => {
  bed = null;
  $("#bed").value = "";
  refresh();
};
for (const ext of ["csv", "json", "wav"])
  $("#" + ext).onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([
        ext === "wav"
          ? wav(session.samples)
          : ext === "csv"
            ? sheet(session.cues)
            : JSON.stringify(session.cues, null, 2),
      ]),
    );
    a.download = "session." + ext;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };
edit();
