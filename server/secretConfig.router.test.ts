import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

describe("auth.bootstrapStatus", () => {
  it("confirma que as configurações protegidas da Secretaria e da assinatura de conversas estão disponíveis", async () => {
    const caller = appRouter.createCaller({
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: {} as TrpcContext["res"],
    });
    await expect(caller.auth.bootstrapStatus()).resolves.toEqual({ secretaryConfigured: true, conversationSigningConfigured: true });
  });
});
