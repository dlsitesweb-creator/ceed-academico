import { describe, expect, it } from "vitest";
import { shouldShowStudentTour } from "./studentTour";

describe("tutorial do portal do aluno", () => {
  it("é exibido no primeiro acesso e deixa de abrir automaticamente após conclusão", () => {
    expect(shouldShowStudentTour(null)).toBe(true);
    expect(shouldShowStudentTour("seen")).toBe(false);
  });

  it("trata valores inválidos como primeiro acesso para não ocultar a ajuda", () => {
    expect(shouldShowStudentTour("valor-antigo")).toBe(true);
  });
});
