/**
 * One voice for every Chinese line on the site. Each call stops what is playing and speaks the new text, so a tap
 * always plays (also on repeat) and lines never overlap. Uses the browser's Mandarin voice; no audio files exist yet.
 */
type Listener = (text: string) => void;
const listeners = new Set<Listener>();
let chosen: SpeechSynthesisVoice | null | undefined;

// Prefer natural Mandarin voices that ship with Windows, macOS/iOS, Android/Chrome, in that order.
const preferred = [/Xiaoxiao/i, /Yunxi/i, /Tingting/i, /Google 普通话/, /Google.*Mandarin/i, /Huihui/i, /Yaoyao/i];

function voice() {
  if (chosen !== undefined && chosen !== null) return chosen;
  const voices = window.speechSynthesis.getVoices().filter((v) => /^zh[-_](CN|Hans)/i.test(v.lang) || v.lang === "zh");
  chosen = preferred.map((p) => voices.find((v) => p.test(v.name))).find(Boolean) ?? voices[0] ?? null;
  return chosen;
}

export function say(text: string) {
  const clean = text.trim();
  if (!clean || typeof window === "undefined" || !window.speechSynthesis) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const line = new SpeechSynthesisUtterance(clean);
  line.lang = "zh-CN";
  line.rate = 0.88;
  const v = voice();
  if (v) line.voice = v;
  synth.speak(line);
  listeners.forEach((listener) => listener(clean));
}

export function stopSpeaking() {
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}

/** Research hook: called with each line the player chose to hear. */
export function onSay(listener: Listener) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

if (typeof window !== "undefined" && window.speechSynthesis) {
  window.speechSynthesis.addEventListener?.("voiceschanged", () => (chosen = undefined));
}
