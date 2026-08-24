import { describe, expect, it } from "vitest";
import { createDocumentSnapshotHash } from "./documentSignature";
import { createInstitutionalDocumentPdf } from "./institutionalDocumentPdf";
import { createInstitutionalDocumentSnapshot } from "./institutionalDocumentTemplates";

describe("PDF institucional verificável", () => {
  it("gera um PDF A4 com identificação e dados de verificação", async () => {
    const snapshot = createInstitutionalDocumentSnapshot({ documentType: "declaracao", caseCode: "matricula", recipientName: "Teste Automatizado", issueDate: "2026-08-21", issuerName: "Administração CEED", subject: "Comprovação de matrícula", facts: "Documento criado exclusivamente no teste automatizado de geração do PDF institucional.", legalBasis: "Registro acadêmico de teste.", actionText: "Gerar o arquivo institucional verificável." });
    const hash = createDocumentSnapshotHash(JSON.stringify(snapshot));
    const pdf = await createInstitutionalDocumentPdf({ protocol: "DOC-2026-TESTE", snapshot, snapshotHash: hash, verificationCode: "abcdef.012345", verificationUrl: "https://ceed.example/verificar-documento?codigo=abcdef.012345" });
    expect(Buffer.isBuffer(pdf)).toBe(true);
    expect(pdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
    expect(pdf.length).toBeGreaterThan(1000);
  });
});
