// Record a video of a walk or a jam, with its music: the live camera (or the sky on a laptop), the colours and the
// style drawn into an Instagram-size frame (Story 9:16 = 1080 x 1920, Post 4:5 = 1080 x 1350), plus the music from
// Our music engine. Record, pause, resume, stop; then watch it, save it to the device, or share it (Instagram, Photos …).
// Controls are icons only, like Instagram's. Nothing is uploaded: the video stays on the phone until you share it.

const FORMATS = { story: { w: 1080, h: 1920 }, post: { w: 1080, h: 1350 } };
const TYPES = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1,mp4a", "video/mp4",
  "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];

// icons (24 px, stroke = currentColor)
const svg = (d, fill = "none") => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="${fill}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICON = {
  rec: svg('<circle cx="12" cy="12" r="7" fill="#ff3b30" stroke="none"/>'),
  story: svg('<rect x="7" y="2.5" width="10" height="19" rx="2.5"/>'),
  post: svg('<rect x="4.5" y="3" width="15" height="18" rx="2.5"/>'),
  pause: svg('<rect x="6.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/>'),
  resume: svg('<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>'),
  stop: svg('<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  save: svg('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>'),
  share: svg('<path d="M12 15V3M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
};

export function makeRecorder({ video, sky, getAudio, getLook }) {
  const FADE_MS = 900;   // when the camera changes hands in a jam: the colours and the camera cross-fade, no cut
  const R = { state: "idle", format: "story", rec: null, chunks: [], t0: 0, paid: 0, pausedAt: 0, raf: 0, canvas: null, blob: null, type: "" };
  const serif = getComputedStyle(document.documentElement).getPropertyValue("--serif") || "Georgia, serif";
  const sans = getComputedStyle(document.documentElement).getPropertyValue("--sans") || "system-ui, sans-serif";

  function cover(ctx, src, sw, sh, W, H, mirror) {
    const s = Math.max(W / sw, H / sh), dw = sw * s, dh = sh * s;
    ctx.save();
    if (mirror) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    ctx.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
    ctx.restore();
  }
  function draw() {
    const c = R.canvas, ctx = c.getContext("2d"), W = c.width, H = c.height, v = video();
    // the picture: my camera when I hold it, otherwise the live colours (in a jam: the colours the driver's camera sees)
    const src = v?.videoWidth ? "cam" : "sky";
    const b = R.base.getContext("2d");
    if (R.src && src !== R.src) { R.prev.getContext("2d").drawImage(R.base, 0, 0); R.fadeAt = performance.now(); }
    R.src = src;
    b.fillStyle = "#111"; b.fillRect(0, 0, W, H);
    if (src === "cam") cover(b, v, v.videoWidth, v.videoHeight, W, H, v.classList.contains("mirror"));
    else { const s = sky(); if (s?.width) cover(b, s, s.width, s.height, W, H, false); }
    const f = R.fadeAt ? Math.min(1, (performance.now() - R.fadeAt) / FADE_MS) : 1;
    if (f < 1) { ctx.drawImage(R.prev, 0, 0); ctx.globalAlpha = f * f * (3 - 2 * f); }
    ctx.drawImage(R.base, 0, 0); ctx.globalAlpha = 1;
    if (f >= 1) R.fadeAt = 0;
    const look = getLook();   // {genre, colours[], tag}
    // a soft shade at the bottom, then the style and the colours of the view (like the walk screen's dock)
    const g = ctx.createLinearGradient(0, H * 0.7, 0, H); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.45)");
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.7, W, H * 0.3);
    const pad = 64, barH = 22, barY = H - pad - barH;
    if (look.colours.length) {
      const bw = (W - pad * 2) / look.colours.length;
      ctx.save(); ctx.beginPath(); ctx.roundRect(pad, barY, W - pad * 2, barH, barH / 2); ctx.clip();
      look.colours.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(pad + i * bw, barY, bw + 1, barH); });
      ctx.restore();
    }
    ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 12;
    if (look.genre) { ctx.font = `400 64px ${serif}`; ctx.fillText(look.genre, pad, barY - 28); }
    ctx.font = `500 40px ${serif}`; ctx.fillText("Chroma", pad, pad + 40);
    if (look.tag) { ctx.font = `500 30px ${sans}`; ctx.fillText(look.tag, pad, pad + 88); }   // in a jam: whose camera it is
    ctx.shadowBlur = 0;
    R.raf = requestAnimationFrame(draw);
  }

  R.elapsed = () => (R.state === "idle" ? 0 : ((R.state === "paused" ? R.pausedAt : performance.now()) - R.t0 - R.paid) / 1000);

  R.start = () => {
    const f = FORMATS[R.format];
    const make = () => Object.assign(document.createElement("canvas"), { width: f.w, height: f.h });
    R.canvas = make(); R.base = make(); R.prev = make(); R.src = null; R.fadeAt = 0;
    cancelAnimationFrame(R.raf); draw();
    const stream = R.canvas.captureStream(30);
    try { for (const t of getAudio()?.getAudioTracks() || []) stream.addTrack(t); } catch {}
    R.type = TYPES.find((t) => window.MediaRecorder?.isTypeSupported?.(t)) || "";
    R.rec = new MediaRecorder(stream, { ...(R.type ? { mimeType: R.type } : {}), videoBitsPerSecond: 6_000_000, audioBitsPerSecond: 128_000 });
    R.chunks = []; R.blob = null;
    R.rec.ondataavailable = (e) => { if (e.data.size) R.chunks.push(e.data); };
    R.done = new Promise((ok) => { R.rec.onstop = ok; });
    R.rec.start(1000);
    R.t0 = performance.now(); R.paid = 0; R.state = "recording";
  };
  R.pause = () => { if (R.state !== "recording") return; R.rec.pause(); R.pausedAt = performance.now(); R.state = "paused"; };
  R.resume = () => { if (R.state !== "paused") return; R.rec.resume(); R.paid += performance.now() - R.pausedAt; R.state = "recording"; };
  R.stop = async () => {
    if (R.state === "idle") return null;
    R.rec.stop(); await R.done; cancelAnimationFrame(R.raf); R.state = "idle";
    const type = (R.type || R.chunks[0]?.type || "video/webm").split(";")[0];
    R.blob = new Blob(R.chunks, { type }); R.chunks = [];
    return R.blob;
  };
  R.fileName = () => {
    const d = new Date(), p = (n) => String(n).padStart(2, "0");
    return `chroma-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.${R.blob?.type.includes("mp4") ? "mp4" : "webm"}`;
  };
  return R;
}
