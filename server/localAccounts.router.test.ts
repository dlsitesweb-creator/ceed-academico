import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const stubs = vi.hoisted(() => ({
  createLocalUser: vi.fn(),
  resetLocalPassword: vi.fn(),
  setUserActive: vi.fn(),
  deleteLocalUser: vi.fn(),
  deleteClassPermanently: vi.fn(),
  createTeachingAssignment: vi.fn(),
  deleteTeachingAssignment: vi.fn(),
}));

vi.mock("./db", async importOriginal => ({
  ...(await importOriginal<typeof import("./db")>()),
  createLocalUser: stubs.createLocalUser,
  resetLocalPassword: stubs.resetLocalPassword,
  setUserActive: stubs.setUserActive,
  deleteLocalUser: stubs.deleteLocalUser,
  deleteClassPermanently: stubs.deleteClassPermanently,
  createTeachingAssignment: stubs.createTeachingAssignment,
  deleteTeachingAssignment: stubs.deleteTeachingAssignment,
}));

import { appRouter } from "./routers";

function adminContext(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "local:adminsks",
      username: "adminsks",
      passwordHash: "hash",
      name: "Administrador CEED",
      email: null,
      loginMethod: "local",
      role: "admin",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { cookie: () => undefined, clearCookie: () => undefined } as TrpcContext["res"],
  };
}

describe("administração de contas locais", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each(["admin", "professor", "aluno"] as const)("permite criar perfil local de %s", async role => {
    stubs.createLocalUser.mockResolvedValue({ id: 22, role });
    const caller = appRouter.createCaller(adminContext());
    await expect(caller.admin.createLocalUser({ username: `conta-${role}`, password: "senha-segura-2026", name: `Conta ${role}`, role })).resolves.toMatchObject({ id: 22, role });
    expect(stubs.createLocalUser).toHaveBeenCalledWith(expect.objectContaining({ role, username: `conta-${role}` }));
  });

  it("altera o estado de outra conta, mas impede a desativação da própria conta", async () => {
    const caller = appRouter.createCaller(adminContext());
    await caller.admin.setUserStatus({ id: 22, isActive: false });
    expect(stubs.setUserActive).toHaveBeenCalledWith(22, false);
    await expect(caller.admin.setUserStatus({ id: 1, isActive: false })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("encaminha a redefinição de senha ao procedimento administrativo", async () => {
    const caller = appRouter.createCaller(adminContext());
    await caller.admin.resetUserPassword({ id: 22, password: "nova-senha-forte" });
    expect(stubs.resetLocalPassword).toHaveBeenCalledWith(22, "nova-senha-forte");
  });

  it("permite excluir outro perfil, mas impede a autoexclusão administrativa", async () => {
    const caller = appRouter.createCaller(adminContext());
    await caller.admin.deleteUser({ id: 22 });
    expect(stubs.deleteLocalUser).toHaveBeenCalledWith(22);
    await expect(caller.admin.deleteUser({ id: 1 })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("encaminha a exclusão permanente de turma somente pelo procedimento administrativo", async () => {
    const caller = appRouter.createCaller(adminContext());
    await caller.admin.deleteClassPermanently({ id: 12 });
    expect(stubs.deleteClassPermanently).toHaveBeenCalledWith(12);
  });

  it("cria e remove atribuição docente somente pela disciplina", async () => {
    const caller = appRouter.createCaller(adminContext());
    await caller.admin.createAssignment({ teacherId: 22, subjectId: 9 });
    expect(stubs.createTeachingAssignment).toHaveBeenCalledWith({ teacherId: 22, subjectId: 9 });
    await caller.admin.deleteAssignment({ id: 31 });
    expect(stubs.deleteTeachingAssignment).toHaveBeenCalledWith(31);
  });

  it("descarta qualquer campo de turma enviado ao contrato de atribuição", async () => {
    const caller = appRouter.createCaller(adminContext());
    await caller.admin.createAssignment({ teacherId: 22, subjectId: 9, classId: 4 } as never);
    expect(stubs.createTeachingAssignment).toHaveBeenLastCalledWith({ teacherId: 22, subjectId: 9 });
  });

  it("propaga o conflito de disciplina já atribuída no contrato administrativo", async () => {
    stubs.createTeachingAssignment.mockRejectedValue(new Error("Esta disciplina já está atribuída a outro professor."));
    const caller = appRouter.createCaller(adminContext());
    await expect(caller.admin.createAssignment({ teacherId: 23, subjectId: 9 })).rejects.toMatchObject({ code: "BAD_REQUEST", message: "Esta disciplina já está atribuída a outro professor." });
  });

  it("oculta detalhes internos de banco ao falhar durante a criação", async () => {
    stubs.createLocalUser.mockRejectedValue(new Error("Failed query: insert into users ..."));
    const caller = appRouter.createCaller(adminContext());
    await expect(caller.admin.createLocalUser({ username: "nova-conta", password: "senha-segura-2026", name: "Nova Conta", role: "aluno" })).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível criar a conta agora. Tente novamente em instantes." });
  });

  it("informa de forma amigável quando o usuário já está cadastrado", async () => {
    stubs.createLocalUser.mockRejectedValue(new Error("Este usuário já existe."));
    const caller = appRouter.createCaller(adminContext());
    await expect(caller.admin.createLocalUser({ username: "conta-existente", password: "senha-segura-2026", name: "Conta Existente", role: "professor" })).rejects.toMatchObject({ code: "BAD_REQUEST", message: "Este usuário já existe." });
  });
});
