import { describe, expect, it } from "vitest";
import { getInitialAdminUsername, verifyInitialAdminCredentials } from "./localAuth";

describe("endpoint interno de credenciais iniciais", () => {
  it("valida as credenciais administrativas configuradas por segredo", () => {
    const username = getInitialAdminUsername();
    const password = process.env.INITIAL_ADMIN_PASSWORD || "";
    expect(username).toBeTruthy();
    expect(password).toBeTruthy();
    expect(verifyInitialAdminCredentials(username, password)).toBe(true);
    expect(verifyInitialAdminCredentials(username, `${password}x`)).toBe(false);
  });
});
