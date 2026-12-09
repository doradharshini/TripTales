// Optional soft sounds + tiny vibration. Off by default; toggled in the theme menu.
let audio;

export function playFeedback(kind = "success") {
  try {
    navigator.vibrate?.(kind === "error" ? [20, 40, 20] : 12);
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio ||= new Ctx();
    const now = audio.currentTime;
    const notes = kind === "error" ? [330, 247] : [784, 1175];
    notes.forEach((freq, i) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.08, now + i * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.22);
      osc.connect(gain).connect(audio.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.25);
    });
  } catch {
    /* audio not available - ignore */
  }
}
