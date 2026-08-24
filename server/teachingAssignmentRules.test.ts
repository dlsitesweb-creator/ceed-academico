import { describe, expect, it } from "vitest";
import { assertTeacherScopeAssignment, assertTeachingAssignmentAvailable } from "./teachingAssignmentRules";

describe("exclusividade de atribuições docentes", () => {
  it("permite atribuir uma disciplina que ainda não pertence a professor", () => {
    expect(() => assertTeachingAssignmentAvailable({ subjectId: 3 }, undefined)).not.toThrow();
  });

  it("bloqueia dois professores na mesma disciplina", () => {
    expect(() => assertTeachingAssignmentAvailable({ subjectId: 3 }, { subjectId: 3, teacherName: "Prof. Helena" })).toThrow("Prof. Helena");
  });

  it("bloqueia a atuação do professor fora de sua disciplina atribuída", () => {
    expect(() => assertTeacherScopeAssignment(false)).toThrow("Você não tem permissão para atuar nesta disciplina.");
    expect(() => assertTeacherScopeAssignment(true)).not.toThrow();
  });
});
