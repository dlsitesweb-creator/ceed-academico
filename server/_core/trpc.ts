import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from '@shared/const';
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";
import { getSystemMaintenanceStatus } from "../db";
import { shouldBlockForMaintenance } from "../maintenanceRules";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;

const requireUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  if (!ctx.user.isActive) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Sua conta está desativada. Procure a administração." });
  }

  const maintenance = await getSystemMaintenanceStatus();
  if (shouldBlockForMaintenance({ maintenanceEnabled: maintenance.enabled, role: ctx.user.role })) {
    throw new TRPCError({ code: "FORBIDDEN", message: maintenance.message });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(requireUser);

const procedureForRole = (role: "admin" | "professor" | "aluno" | "secretaria", message: string) =>
  protectedProcedure.use(
    t.middleware(async opts => {
      const { ctx, next } = opts;

      if (!ctx.user || ctx.user.role !== role) {
        throw new TRPCError({ code: "FORBIDDEN", message });
      }

      return next({
        ctx: {
          ...ctx,
          user: ctx.user,
        },
      });
    }),
  );

export const adminProcedure = procedureForRole("admin", NOT_ADMIN_ERR_MSG);
export const teacherProcedure = procedureForRole("professor", "Acesso restrito ao corpo docente.");
export const studentProcedure = procedureForRole("aluno", "Acesso restrito aos alunos.");
export const secretaryProcedure = procedureForRole("secretaria", "Acesso restrito à Secretaria.");
