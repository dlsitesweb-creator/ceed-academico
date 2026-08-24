import { describe, expect, it } from "vitest";
import { createReportCardSnapshotHash, createReportCardVerificationCode, verifyReportCardVerificationCode } from "./reportCardSignature";

describe("assinatura de boletim verificável", () => {
  it("assina e valida um snapshot congelado de boletim", () => {
    const snapshot = JSON.stringify({ classId: 12, studentName: "Teste CEED", grades: [{ term: "1º Bimestre", score: "8.00" }] });
    const hash = createReportCardSnapshotHash(snapshot);
    const code = createReportCardVerificationCode(hash, "segredo-de-teste");
    expect(verifyReportCardVerificationCode(hash, code, "segredo-de-teste")).toBe(true);
  });

  it("rejeita assinatura em snapshot alterado", () => {
    const originalHash = createReportCardSnapshotHash("snapshot original");
    const code = createReportCardVerificationCode(originalHash, "segredo-de-teste");
    const alteredHash = createReportCardSnapshotHash("snapshot alterado");
    expect(verifyReportCardVerificationCode(alteredHash, code, "segredo-de-teste")).toBe(false);
  });
});
