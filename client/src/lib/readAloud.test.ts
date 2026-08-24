import { afterEach, describe, expect, it, vi } from "vitest";
import { startReadAloud, stopReadAloud, toggleReadAloud } from "./readAloud";

class FakeUtterance {
  lang = "";
  rate = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(public text: string) {}
}

afterEach(() => vi.unstubAllGlobals());

describe("startReadAloud", () => {
  it("envia o conteúdo ao mecanismo nativo com idioma, velocidade e estados corretos", () => {
    const cancel = vi.fn();
    const speak = vi.fn();
    const onStart = vi.fn();
    const onEnd = vi.fn();
    vi.stubGlobal("window", { speechSynthesis: { cancel, speak } });
    vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);

    expect(startReadAloud("Conteúdo da página", "pt-BR", { onStart, onPause: vi.fn(), onResume: vi.fn(), onEnd })).toBe(true);
    expect(cancel).toHaveBeenCalledOnce();
    expect(speak).toHaveBeenCalledOnce();
    expect(onStart).toHaveBeenCalledOnce();

    const utterance = speak.mock.calls[0]?.[0] as FakeUtterance;
    expect(utterance.text).toBe("Conteúdo da página");
    expect(utterance.lang).toBe("pt-BR");
    expect(utterance.rate).toBe(0.92);
    utterance.onend?.();
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it("não inicia leitura quando o navegador não oferece síntese de fala", () => {
    vi.stubGlobal("window", {});
    expect(startReadAloud("Conteúdo", "pt-BR", { onStart: vi.fn(), onPause: vi.fn(), onResume: vi.fn(), onEnd: vi.fn() })).toBe(false);
  });

  it("controla os estados visíveis de pausar, retomar e encerrar a leitura", () => {
    const cancel = vi.fn();
    const pause = vi.fn();
    const resume = vi.fn();
    const handlers = { onStart: vi.fn(), onPause: vi.fn(), onResume: vi.fn(), onEnd: vi.fn() };
    vi.stubGlobal("window", { speechSynthesis: { cancel, pause, resume } });

    expect(toggleReadAloud("speaking", "", "pt-BR", handlers)).toBe(true);
    expect(pause).toHaveBeenCalledOnce();
    expect(handlers.onPause).toHaveBeenCalledOnce();

    expect(toggleReadAloud("paused", "", "pt-BR", handlers)).toBe(true);
    expect(resume).toHaveBeenCalledOnce();
    expect(handlers.onResume).toHaveBeenCalledOnce();

    stopReadAloud(handlers.onEnd);
    expect(cancel).toHaveBeenCalledOnce();
    expect(handlers.onEnd).toHaveBeenCalledOnce();
  });
});
