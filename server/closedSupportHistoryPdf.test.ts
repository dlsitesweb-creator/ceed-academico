import { describe, expect, it } from "vitest";
import { createClosedSupportHistoryPdf } from "./closedSupportHistoryPdf";

describe("PDF consolidado de chamados encerrados", () => {
  it("gera um PDF interno válido mesmo quando não há chamados encerrados", async () => {
    const pdf = await createClosedSupportHistoryPdf({ generatedAt: new Date("2026-08-21T15:00:00.000Z"), tickets: [] });
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    expect(pdf.length).toBeGreaterThan(500);
  });

  it("inclui uma conversa encerrada com avaliação e mensagens", async () => {
    const pdf = await createClosedSupportHistoryPdf({ generatedAt: new Date("2026-08-21T15:00:00.000Z"), tickets: [{ protocol: "ATD-2026-0001", subject: "Acesso ao portal", category: "acesso", studentName: "Aluno CEED", registrationCode: "2026-001", className: "9º Ano", openedAt: new Date("2026-08-20T12:00:00.000Z"), closedAt: new Date("2026-08-20T13:00:00.000Z"), ratingScore: 5, ratingComment: "Atendimento resolvido", messages: [{ senderName: "Aluno CEED", senderRole: "aluno", body: "Preciso de ajuda.", createdAt: new Date("2026-08-20T12:00:00.000Z") }, { senderName: "Secretaria CEED", senderRole: "secretaria", body: "Acesso restabelecido.", createdAt: new Date("2026-08-20T12:30:00.000Z") }] }] });
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    expect(pdf.length).toBeGreaterThan(1_000);
  });
});
