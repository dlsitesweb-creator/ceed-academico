import { describe, expect, it } from "vitest";
import { createReportCardPdf } from "./reportCardPdf";

describe("PDF de boletim verificável", () => {
  it("gera um PDF A4 com dados acadêmicos e informações de verificação", async () => {
    const pdf = await createReportCardPdf({
      protocol: "BOL-2026-TESTE",
      snapshot: { classId: 1, studentName: "Aluno de Teste", registrationCode: "2026-001", className: "7º Ano A", level: "Fundamental", schoolYear: 2026, issuedAt: "2026-08-21T12:00:00.000Z", grades: [{ subjectName: "Matemática", assessmentName: "Prova", term: "1º Bimestre", score: "8.50", maximumScore: "10.00", notes: null }] },
      snapshotHash: "a".repeat(64),
      verificationCode: "abcdef.012345",
      verificationUrl: "https://ceed.example/verificar-boletim?codigo=abcdef.012345",
    });
    expect(Buffer.isBuffer(pdf)).toBe(true);
    expect(pdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
    expect(pdf.length).toBeGreaterThan(1000);
  });
});
