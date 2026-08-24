import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getInitialAdminUsername } from "./localAuth";

function createContext() {
  const cookies: Array<{ name: string; value: string; options: Record<string, unknown> }> = [];
  const ctx: TrpcContext = {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      cookie: (name: string, value: string, options: Record<string, unknown>) => cookies.push({ name, value, options }),
      clearCookie: () => undefined,
    } as TrpcContext["res"],
  };
  return { ctx, cookies };
}

describe("auth.login local", () => {
  it("cria sessão httpOnly para o administrador inicial com credenciais corretas", async () => {
    const { ctx, cookies } = createContext();
    const result = await appRouter.createCaller(ctx).auth.login({
      username: getInitialAdminUsername(),
      password: process.env.INITIAL_ADMIN_PASSWORD || "",
    });
    expect(result.role).toBe("admin");
    expect(cookies).toHaveLength(1);
    expect(cookies[0]?.options).toMatchObject({ httpOnly: true, sameSite: "none", secure: true });
  });

  it("rejeita uma senha incorreta", async () => {
    const { ctx } = createContext();
    await expect(appRouter.createCaller(ctx).auth.login({ username: getInitialAdminUsername(), password: "senha-incorreta" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
