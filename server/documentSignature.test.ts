import { describe, expect, it } from "vitest";
import { createDocumentSnapshotHash, createDocumentVerificationCode, verifyDocumentVerificationCode } from "./documentSignature";
import { createInstitutionalDocumentSnapshot } from "./institutionalDocumentTemplates";

describe("documentos institucionais verificáveis", () => {
  it("aplica o modelo institucional e preserva campos informados no snapshot", () => {
    const snapshot = createInstitutionalDocumentSnapshot({ documentType: "declaracao", caseCode: "matricula", recipientName: "Ana Souza", issueDate: "2026-08-21", issuerName: "Secretaria CEED", className: "7º Ano A", subject: "Comprovação de matrícula", facts: "Declaração emitida a pedido da responsável para apresentar à instituição parceira.", legalBasis: "Registro escolar atualizado.", actionText: "Emitir declaração para a finalidade indicada." });
    expect(snapshot.title).toBe("Declaração Institucional");
    expect(snapshot.className).toBe("7º Ano A");
    expect(snapshot.caseLabel).toBe("Matrícula e vínculo");
    expect(snapshot.facts).toContain("Declaração emitida a pedido da responsável para apresentar à instituição parceira.");
  });

  it("valida a assinatura HMAC do documento e rejeita conteúdo alterado", () => {
    const secret = "segredo-de-teste";
    const hash = createDocumentSnapshotHash('{"documento":"original"}');
    const code = createDocumentVerificationCode(hash, secret);
    expect(verifyDocumentVerificationCode(hash, code, secret)).toBe(true);
    expect(verifyDocumentVerificationCode(createDocumentSnapshotHash('{"documento":"alterado"}'), code, secret)).toBe(false);
  });

  it("não aceita código de verificação produzido sem o contexto de documento", () => {
    const hash = createDocumentSnapshotHash("snapshot");
    expect(verifyDocumentVerificationCode(hash, "nonce.assinatura-invalida", "segredo")).toBe(false);
  });
});
