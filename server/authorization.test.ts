import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type Role = "admin" | "professor" | "aluno" | "secretaria";

function contextFor(role: Role, isActive = true): TrpcContext {
  const now = new Date();
  return {
    user: {
      id: 14,
      openId: `test-${role}`,
      name: "Conta de teste",
      email: "teste@ceed.local",
      loginMethod: "manus",
      role,
      isActive,
      createdAt: now,
      updatedAt: now,
      lastSignedIn: now,
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as TrpcContext["res"],
  };
}

describe("controle de acesso acadêmico", () => {
  it("bloqueia aluno no dashboard administrativo antes de consultar dados", async () => {
    const caller = appRouter.createCaller(contextFor("aluno"));
    await expect(caller.admin.dashboard()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("bloqueia professor em operação administrativa", async () => {
    const caller = appRouter.createCaller(contextFor("professor"));
    await expect(caller.admin.createClass({ name: "Turma A", level: "Ensino Médio", schoolYear: 2026 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("bloqueia aluno em lançamento de nota docente", async () => {
    const caller = appRouter.createCaller(contextFor("aluno"));
    await expect(caller.teacher.saveGrade({ studentId: 2, classId: 4, subjectId: 5, assessmentName: "Prova", term: "1º bimestre", score: 8, maximumScore: 10 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("bloqueia Secretaria em operações exclusivas da administração", async () => {
    const caller = appRouter.createCaller(contextFor("secretaria"));
    await expect(caller.admin.createClass({ name: "Turma A", level: "Ensino Médio", schoolYear: 2026 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("bloqueia aluno no cadastro operacional da Secretaria", async () => {
    const caller = appRouter.createCaller(contextFor("aluno"));
    await expect(caller.secretary.createStudent({ username: "novo.aluno", password: "senha-segura-2026", name: "Novo Aluno", registrationCode: "CEED-01" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("bloqueia aluno e professor na definição de horários da Secretaria", async () => {
    const student = appRouter.createCaller(contextFor("aluno"));
    const teacher = appRouter.createCaller(contextFor("professor"));
    const schedule = { classId: 4, subjectId: 5, weekday: "segunda" as const, startsAt: "08:00", endsAt: "09:00" };
    await expect(student.secretary.createSchedule(schedule)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(teacher.secretary.createSchedule(schedule)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("bloqueia aluno no controle administrativo de liberação de boletins", async () => {
    const caller = appRouter.createCaller(contextFor("aluno"));
    await expect(caller.admin.setReportCardDownloadEnabled({ enabled: true })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("bloqueia aluno no controle administrativo da manutenção", async () => {
    const caller = appRouter.createCaller(contextFor("aluno"));
    await expect(caller.maintenance.update({ enabled: true, message: "Atualização" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("bloqueia aluno nas respostas rápidas e na exportação consolidada de atendimento", async () => {
    const caller = appRouter.createCaller(contextFor("aluno"));
    await expect(caller.support.quickReplies()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.support.exportClosedHistoryPdf()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("bloqueia professor no download de anexos privados do atendimento", async () => {
    const caller = appRouter.createCaller(contextFor("professor"));
    await expect(caller.support.attachmentDownload({ attachmentId: 1 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("bloqueia aluno no encerramento exclusivo de um chamado", async () => {
    const caller = appRouter.createCaller(contextFor("aluno"));
    await expect(caller.support.closeTicket({ ticketId: 1 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("bloqueia Secretaria na abertura de chamados em nome de alunos", async () => {
    const caller = appRouter.createCaller(contextFor("secretaria"));
    await expect(caller.support.openTicket({ subject: "Teste", openingMessage: "Mensagem de teste" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("restringe a central de documentos à Administração e à Secretaria", async () => {
    const student = appRouter.createCaller(contextFor("aluno"));
    const teacher = appRouter.createCaller(contextFor("professor"));
    const secretary = appRouter.createCaller(contextFor("secretaria"));
    await expect(student.documents.templates()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(teacher.documents.templates()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(secretary.documents.templates()).resolves.toHaveLength(8);
  });

  it("bloqueia contas desativadas em qualquer operação protegida", async () => {
    const caller = appRouter.createCaller(contextFor("admin", false));
    await expect(caller.admin.dashboard()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
