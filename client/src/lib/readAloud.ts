export type ReadAloudHandlers = {
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
};

export type ReadAloudState = "idle" | "speaking" | "paused";

export function startReadAloud(text: string, language: string, handlers: ReadAloudHandlers): boolean {
  if (!text.trim() || typeof window === "undefined" || !("speechSynthesis" in window)) return false;

  const synthesizer = window.speechSynthesis;
  if (!synthesizer) return false;

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  utterance.rate = 0.92;
  utterance.onend = handlers.onEnd;
  utterance.onerror = handlers.onEnd;

  synthesizer.cancel();
  synthesizer.speak(utterance);
  handlers.onStart();
  return true;
}

export function toggleReadAloud(state: ReadAloudState, text: string, language: string, handlers: ReadAloudHandlers): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !window.speechSynthesis) return false;
  if (state === "speaking") { window.speechSynthesis.pause(); handlers.onPause(); return true; }
  if (state === "paused") { window.speechSynthesis.resume(); handlers.onResume(); return true; }
  return startReadAloud(text, language, handlers);
}

export function stopReadAloud(onStop: () => void): void {
  window.speechSynthesis?.cancel();
  onStop();
}
