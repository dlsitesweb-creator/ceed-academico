import { describe, expect, it } from "vitest";
import { assertAccountDeletionAllowed, assertClassDeletionAllowed, hasLinkedDeletionRecords } from "./deletionRules";

describe("regras de exclusão administrativa", () => {
  it("bloqueia contas institucionais protegidas e a última administração ativa", () => {
    expect(() => assertAccountDeletionAllowed({ username: "adminsks", role: "admin", protectedUsernames: ["adminsks"], activeAdminCount: 2 })).toThrow("conta institucional protegida");
    expect(() => assertAccountDeletionAllowed({ username: "outro-admin", role: "admin", protectedUsernames: [], activeAdminCount: 1 })).toThrow("última conta administrativa");
  });

  it("identifica registros vinculados que bloqueiam a exclusão de perfil ou turma", () => {
    expect(hasLinkedDeletionRecords([[], []])).toBe(false);
    expect(hasLinkedDeletionRecords([[], [{ id: 1 }]])).toBe(true);
  });

  it("permite excluir uma turma sem vínculos e bloqueia turmas com histórico acadêmico ou atendimento", () => {
    expect(() => assertClassDeletionAllowed([[], [], []])).not.toThrow();
    expect(() => assertClassDeletionAllowed([[], [{ id: 21 }], []])).toThrow("Não é possível excluir uma turma com dados acadêmicos ou de atendimento vinculados");
  });
});
