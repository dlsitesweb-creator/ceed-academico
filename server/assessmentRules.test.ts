import { describe, expect, it } from "vitest";
import { calculateAttemptDeadline, isAttemptExpired, scoreAutomaticAnswers } from "./assessmentRules";

describe("regras de avaliações temporizadas", () => {
  it("limita o prazo individual ao fechamento da avaliação", () => {
    const start = new Date("2026-08-20T12:00:00.000Z");
    const closing = new Date("2026-08-20T12:25:00.000Z");
    expect(calculateAttemptDeadline(start, closing, 40)).toEqual(closing);
    expect(calculateAttemptDeadline(start, new Date("2026-08-20T14:00:00.000Z"), 40)).toEqual(new Date("2026-08-20T12:40:00.000Z"));
  });

  it("trata o instante limite como expiração", () => {
    const deadline = new Date("2026-08-20T12:30:00.000Z");
    expect(isAttemptExpired(deadline, deadline)).toBe(true);
    expect(isAttemptExpired(deadline, new Date("2026-08-20T12:29:59.999Z"))).toBe(false);
  });

  it("atribui nota automática somente às questões de múltipla escolha", () => {
    const result = scoreAutomaticAnswers([
      { id: 1, questionType: "multipla_escolha", answerKey: "Brasil", weight: 2 },
      { id: 2, questionType: "resposta_curta", answerKey: "texto", weight: 3 },
    ], new Map([[1, "brásil"], [2, "texto"]]));
    expect(result.score).toBe(2);
    expect(result.correctness.get(1)).toBe(true);
    expect(result.correctness.get(2)).toBeNull();
  });
});
