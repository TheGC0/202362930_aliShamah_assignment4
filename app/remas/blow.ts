/* Blow out candles with the microphone. Written for iPhone and iPad Safari:
   - the audio context is created and resumed inside the tap, before any await, or iOS keeps it paused;
   - iOS voice processing is turned off where allowed, since it filters out blowing as noise;
   - the trigger adapts to the room's noise level instead of using one fixed loudness. */
export async function startBlow({ onBlow, onLevel, onNote, onStop }: {
  onBlow: () => void; onLevel: (v: number) => void; onNote: (text: string) => void; onStop: () => void;
}): Promise<(() => void) | null> {
  if (!navigator.mediaDevices?.getUserMedia) { onNote("المايك مو متاح هنا. اضغطي على الشموع بإصبعك 🕯️"); return null; }
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  const resumed = ctx.resume().catch(() => {});
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch (e) {
    ctx.close().catch(() => {});
    const denied = e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");
    onNote(denied
      ? "المايك مقفول. اسمحي له من إعدادات المتصفح (Safari ← إعدادات الموقع ← الميكروفون)، أو اضغطي على الشموع بإصبعك 🕯️"
      : "ما اشتغل المايك. اضغطي على الشموع بإصبعك 🕯️");
    return null;
  }
  await resumed;
  if (ctx.state !== "running") await ctx.resume().catch(() => {});
  const an = ctx.createAnalyser();
  an.fftSize = 1024;
  ctx.createMediaStreamSource(stream).connect(an);
  const buf = new Float32Array(an.fftSize);
  let raf = 0, lastBlow = 0, loud = 0, floor = 0.01, lastLevel = 0, stopped = false;
  const loop = () => {
    an.getFloatTimeDomainData(buf);
    let sum = 0;
    for (const v of buf) sum += v * v;
    const rms = Math.sqrt(sum / buf.length);
    const t = performance.now();
    const threshold = Math.max(0.045, floor * 4);
    if (rms > threshold) loud++;
    else { loud = 0; floor = floor * 0.95 + rms * 0.05; }
    if (loud >= 3 && t - lastBlow > 350) { lastBlow = t; loud = 0; onBlow(); }
    if (t - lastLevel > 90) { lastLevel = t; onLevel(Math.min(1, rms / (threshold * 1.6))); }
    if (!stopped) raf = requestAnimationFrame(loop);
  };
  loop();
  return () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    stream.getTracks().forEach(tr => tr.stop());
    ctx.close().catch(() => {});
    onLevel(0);
    onStop();
  };
}
