import { describe, expect, it } from "vitest";
import { isAnnouncementTargetedToRole, isAnnouncementVisibleForClasses, validateAttendanceRoster, validateEnrollmentCandidate, validateGradeValues } from "./academicRules";

describe("regras acadêmicas", () => {
  it("aceita notas dentro do intervalo e rejeita valores fora da avaliação", () => {
    expect(() => validateGradeValues(7.5, 10)).not.toThrow();
    expect(() => validateGradeValues(10.1, 10)).toThrow("nota válida");
  });

  it("impede frequência de aluno fora da turma", () => {
    expect(() => validateAttendanceRoster([1, 2], [1, 2])).not.toThrow();
    expect(() => validateAttendanceRoster([1, 2], [1, 3])).toThrow("não pertence");
  });

  it("aceita apenas alunos ativos para matrícula", () => {
    expect(() => validateEnrollmentCandidate("aluno", true)).not.toThrow();
    expect(() => validateEnrollmentCandidate("professor", true)).toThrow("não está disponível");
    expect(() => validateEnrollmentCandidate("aluno", false)).toThrow("não está disponível");
  });

  it("segmenta comunicados por papel", () => {
    expect(isAnnouncementTargetedToRole("todos", "aluno")).toBe(true);
    expect(isAnnouncementTargetedToRole("professor", "aluno")).toBe(false);
    expect(isAnnouncementTargetedToRole("aluno", "professor")).toBe(false);
    expect(isAnnouncementVisibleForClasses(12, [12, 14])).toBe(true);
    expect(isAnnouncementVisibleForClasses(12, [14])).toBe(false);
  });
});
