import { describe, expect, it } from "vitest";
import { shouldBlockForMaintenance } from "./maintenanceRules";
import { assertSupportMessageContent } from "./supportRules";

describe("regras de manutenção e mensagens do atendimento", () => {
  it("mantém a Administração disponível durante a manutenção e bloqueia os demais perfis", () => {
    expect(shouldBlockForMaintenance({ maintenanceEnabled: true, role: "admin" })).toBe(false);
    expect(shouldBlockForMaintenance({ maintenanceEnabled: true, role: "aluno" })).toBe(true);
    expect(shouldBlockForMaintenance({ maintenanceEnabled: true, role: "professor" })).toBe(true);
    expect(shouldBlockForMaintenance({ maintenanceEnabled: true, role: "secretaria" })).toBe(true);
  });

  it("não bloqueia nenhum perfil quando a manutenção está desativada", () => {
    expect(shouldBlockForMaintenance({ maintenanceEnabled: false, role: "aluno" })).toBe(false);
  });

  it("exige texto ou anexo no atendimento", () => {
    expect(() => assertSupportMessageContent("   ", false)).toThrow("Escreva uma mensagem ou selecione um anexo.");
    expect(() => assertSupportMessageContent("Mensagem", false)).not.toThrow();
    expect(() => assertSupportMessageContent(null, true)).not.toThrow();
  });
});
