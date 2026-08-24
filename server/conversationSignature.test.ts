import { describe, expect, it } from "vitest";
import { createSnapshotHash, createVerificationCode, verifyVerificationCode } from "./conversationSignature";

describe("assinatura verificável de fichas", () => {
  it("valida uma assinatura HMAC SHA-256 e rejeita alterações no conteúdo", () => {
    const secret = "chave-de-teste-de-conversa";
    const hash = createSnapshotHash('{"protocolo":"CEED-2026-TESTE"}');
    const code = createVerificationCode(hash, secret);
    expect(verifyVerificationCode(hash, code, secret)).toBe(true);
    expect(verifyVerificationCode(createSnapshotHash('{"protocolo":"alterado"}'), code, secret)).toBe(false);
  });
});
