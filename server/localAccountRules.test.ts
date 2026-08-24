import { describe, expect, it } from "vitest";
import { resolveLocalAccountAction } from "./localAccountRules";

describe("resolveLocalAccountAction", () => {
  it("cria uma conta quando o e-mail não existe", () => {
    expect(resolveLocalAccountAction(undefined)).toBe("create");
  });

  it("converte com segurança uma conta anterior sem credenciais locais", () => {
    expect(resolveLocalAccountAction({ username: null, passwordHash: null })).toBe("convert");
  });

  it("impede que um e-mail assuma uma conta local existente", () => {
    expect(() => resolveLocalAccountAction({ username: "perfil-existente", passwordHash: "hash" })).toThrow("já está associado");
  });
});
