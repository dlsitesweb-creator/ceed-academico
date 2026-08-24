import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { COOKIE_NAME } from "@shared/const";
import {
  assertTeacherAssignment,
  createAccessInvite,
  authenticateLocalUser,
  createAnnouncement,
  createClass,
  createClassMaterial,
  createLocalUser,
  createOnlineAssessment,
  createReportCardExport,
  createConversationExportRecord,
  createInstitutionalDocumentRecord,
  closeSupportTicket,
  createEnrollment,
  createSchedule,
  createStudentLocal,
  createSubject,
  createTeachingAssignment,
  deleteAnnouncement,
  deleteClass,
  deleteClassMaterial,
  deleteClassPermanently,
  deleteTeachingAssignment,
  deleteLocalUser,
  deleteSchedule,
  deleteSubject,
  getAdminMetrics,
  getMaterialDownloadUrl,
  getOnlineAssessmentAttemptForReview,
  getSupportAdminMetrics,
  getClosedSupportHistorySnapshot,
  getSupportAttachmentDownloadUrl,
  getSupportConversation,
  getConversationExportByCode,
  getConversationExportSnapshot,
  getInstitutionalDocumentForExport,
  getInstitutionalDocumentVerification,
  getAcademicSettings,
  getReportCardExportByCode,
  getStudentAttempt,
  getStudentPortalData,
  getStudentReportCardSnapshot,
  getSystemMaintenanceStatus,
  listAdminMaterials,
  listAdminOnlineAssessments,
  listAllAnnouncements,
  listAnnouncementRecipients,
  listClasses,
  listClassStudentsForTeacher,
  listEnrollments,
  listSchedules,
  listSecretaryStudents,
  listStudentMaterials,
  listStudentOnlineAssessments,
  listStudentSupportTickets,
  listClosedSupportTicketsForAdmin,
  listSubjects,
  listTeacherActivities,
  listTeacherAssignments,
  listTeacherMaterials,
  listSecretarySupportTickets,
  listSecretaryQuickReplies,
  listTeacherAssessmentAttempts,
  listTeacherOnlineAssessments,
  listUserNotifications,
  listTeachingAssignments,
  listUsersAndInvites,
  listInstitutionalDocuments,
  listVisibleAnnouncements,
  markAnnouncementRead,
  markAllUserNotificationsRead,
  markUserNotificationRead,
  revokeAccessInvite,
  resetLocalPassword,
  resetStudentPassword,
  reviewOnlineAssessmentAttempt,
  rateSupportTicket,
  saveActivity,
  saveAttendance,
  saveGrade,
  saveOnlineAssessmentAnswers,
  sendSupportMessage,
  setUserActive,
  setStudentActive,
  setReportCardDownloadEnabled,
  setSystemMaintenanceStatus,
  setUserRole,
  startOnlineAssessmentAttempt,
  openSupportTicket,
  submitOnlineAssessmentAttempt,
  updateClass,
  updateAnnouncement,
  updateSubject,
  createSecretaryQuickReply,
  updateSecretaryQuickReply,
  deleteSecretaryQuickReply,
} from "./db";
import { createConversationPdf } from "./conversationPdf";
import { createClosedSupportHistoryPdf } from "./closedSupportHistoryPdf";
import { createSnapshotHash, createVerificationCode, verifyVerificationCode } from "./conversationSignature";
import { createInstitutionalDocumentPdf } from "./institutionalDocumentPdf";
import { createInstitutionalDocumentSnapshot, institutionalDocumentTemplates } from "./institutionalDocumentTemplates";
import { createDocumentSnapshotHash, createDocumentVerificationCode, verifyDocumentVerificationCode } from "./documentSignature";
import { createReportCardPdf } from "./reportCardPdf";
import { createReportCardSnapshotHash, createReportCardVerificationCode, verifyReportCardVerificationCode } from "./reportCardSignature";
import { getSessionCookieOptions } from "./_core/cookies";
import { sdk } from "./_core/sdk";
import { getBootstrapSecretStatus } from "./secretConfig";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router, secretaryProcedure, studentProcedure, teacherProcedure } from "./_core/trpc";

const classInput = z.object({
  name: z.string().trim().min(3).max(160),
  level: z.string().trim().min(3).max(120),
  schoolYear: z.number().int().min(2020).max(2100),
  scheduleText: z.string().trim().max(2000).optional(),
});

const subjectInput = z.object({
  name: z.string().trim().min(2).max(160),
  code: z.string().trim().max(32).optional(),
  description: z.string().trim().max(3000).optional(),
});

const announcementInput = z.object({
  title: z.string().trim().min(3).max(180),
  content: z.string().trim().min(4).max(7000),
  targetRole: z.enum(["todos", "professor", "aluno"]),
  targetClassId: z.number().int().positive().optional(),
  priority: z.enum(["normal", "importante"]),
  isPublished: z.boolean(),
});

const scheduleInput = z.object({
  classId: z.number().int().positive(),
  subjectId: z.number().int().positive(),
  teacherId: z.number().int().positive().optional(),
  weekday: z.enum(["segunda", "terca", "quarta", "quinta", "sexta", "sabado"]),
  startsAt: z.string().regex(/^\d{2}:\d{2}$/, "Informe o horário no formato HH:MM."),
  endsAt: z.string().regex(/^\d{2}:\d{2}$/, "Informe o horário no formato HH:MM."),
  room: z.string().trim().max(100).optional(),
});

const materialInput = z.object({
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().max(3000).optional(),
  classId: z.number().int().positive(),
  subjectId: z.number().int().positive().optional(),
  category: z.enum(["licao", "atividade", "comunicado", "apoio", "outro"]),
  originalName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(3).max(180),
  fileBase64: z.string().min(4).max(12_000_000),
  dueAt: z.coerce.date().optional(),
  isPublished: z.boolean(),
});

const supportAttachmentInput = z.object({
  originalName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(3).max(180),
  fileBase64: z.string().min(4).max(12_000_000),
});

const supportCategoryInput = z.enum(["academico", "financeiro", "documentacao", "acesso", "pedagogico", "outro"]);

const onlineQuestionInput = z.object({
  questionType: z.enum(["multipla_escolha", "resposta_curta", "dissertativa"]),
  prompt: z.string().trim().min(3).max(7000),
  options: z.array(z.string().trim().min(1).max(500)).min(2).max(8).optional(),
  answerKey: z.string().trim().min(1).max(500).optional(),
  weight: z.number().positive().max(1000),
});

const onlineAssessmentInput = z.object({
  title: z.string().trim().min(3).max(180),
  instructions: z.string().trim().min(3).max(7000),
  classId: z.number().int().positive(),
  subjectId: z.number().int().positive(),
  opensAt: z.coerce.date(),
  closesAt: z.coerce.date(),
  durationMinutes: z.number().int().min(1).max(360),
  maximumScore: z.number().positive().max(1000),
  isPublished: z.boolean(),
  questions: z.array(onlineQuestionInput).min(1).max(40),
});

const attemptAnswerInput = z.object({ questionId: z.number().int().positive(), answerText: z.string().max(7000) });
const attemptReviewInput = z.object({ questionId: z.number().int().positive(), manualScore: z.number().min(0).max(1000), feedback: z.string().trim().max(3000).optional() });

const documentDateInput = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida.");
const institutionalDocumentInput = z.object({
  documentType: z.enum(["advertencia", "suspensao", "uso_imagem", "ocorrencia", "declaracao", "autorizacao_saida", "ata", "compromisso"]),
  caseCode: z.string().trim().min(1, "Selecione um caso escolar."),
  recipientName: z.string().trim().min(3).max(240),
  guardianName: z.string().trim().max(240).optional(),
  className: z.string().trim().max(180).optional(),
  issueDate: documentDateInput,
  eventDate: documentDateInput.optional(),
  place: z.string().trim().max(180).optional(),
  issuerName: z.string().trim().min(3).max(240),
  subject: z.string().trim().min(3, "Informe o assunto.").max(240),
  facts: z.string().trim().min(20, "Descreva o caso com pelo menos 20 caracteres.").max(12000),
  legalBasis: z.string().trim().min(5, "Informe a base institucional.").max(6000),
  actionText: z.string().trim().min(5, "Informe a providência ou condição.").max(6000),
  startDate: documentDateInput.optional(),
  endInfo: z.string().trim().max(240).optional(),
  notes: z.string().trim().max(6000).optional(),
});

const documentProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (!ctx.user || (ctx.user.role !== "admin" && ctx.user.role !== "secretaria")) throw new TRPCError({ code: "FORBIDDEN", message: "A central de documentos é restrita à Administração e à Secretaria." });
  return next({ ctx: { ...ctx, user: ctx.user } });
});

function requestOrigin(req: any) {
  const protocol = (req.headers["x-forwarded-proto"] as string | undefined)?.split(",")[0] || req.protocol || "https";
  const host = (req.headers["x-forwarded-host"] as string | undefined)?.split(",")[0] || req.get("host") || "estrelacad-dezcgf3y.manus.space";
  return `${protocol}://${host}`;
}

async function createInstitutionalDocumentDownload(record: any, req: any) {
  const verificationUrl = `${requestOrigin(req)}/verificar-documento?codigo=${encodeURIComponent(record.verificationCode)}`;
  const pdf = await createInstitutionalDocumentPdf({ protocol: record.protocol, snapshot: record.snapshot, snapshotHash: record.snapshotHash, verificationCode: record.verificationCode, verificationUrl });
  return { filename: `${record.protocol.toLowerCase()}.pdf`, pdfBase64: pdf.toString("base64"), verificationCode: record.verificationCode, verificationUrl };
}

async function createReportCardDownload(studentId: number, req: any) {
  const settings = await getAcademicSettings();
  if (!settings?.reportCardDownloadEnabled) throw new TRPCError({ code: "FORBIDDEN", message: "O download de boletins ainda não foi liberado pela Administração." });
  const secret = process.env.CONVERSATION_SIGNING_SECRET || "";
  if (!secret) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "A assinatura verificável ainda não foi configurada." });
  const snapshot = await getStudentReportCardSnapshot(studentId);
  const snapshotHash = createReportCardSnapshotHash(JSON.stringify(snapshot));
  const verificationCode = createReportCardVerificationCode(snapshotHash, secret);
  const protocol = `BOL-${new Date().getFullYear()}-${randomBytes(4).toString("hex").toUpperCase()}`;
  const verificationUrl = `${requestOrigin(req)}/verificar-boletim?codigo=${encodeURIComponent(verificationCode)}`;
  const pdf = await createReportCardPdf({ protocol, snapshot, snapshotHash, verificationCode, verificationUrl });
  await createReportCardExport({ protocol, studentId, classId: snapshot.classId, snapshot, snapshotHash, verificationCode });
  return { filename: `${protocol.toLowerCase()}.pdf`, pdfBase64: pdf.toString("base64"), verificationCode, verificationUrl };
}

function accountCreationError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  const allowedMessages = [
    "Use de 3 a 64 caracteres: letras minúsculas, números, ponto, hífen ou sublinhado.",
    "A senha precisa ter pelo menos 10 caracteres.",
    "Este usuário já existe.",
    "Este e-mail já está associado a outra conta local. Use outro e-mail ou redefina a senha da conta existente.",
    "Este usuário ou e-mail já está cadastrado. Revise os dados e tente novamente.",
  ];
  if (allowedMessages.includes(message)) return new TRPCError({ code: "BAD_REQUEST", message });
  console.error("[Accounts] Unable to create local account", { errorType: error instanceof Error ? error.name : typeof error });
  return new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível criar a conta agora. Tente novamente em instantes." });
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    bootstrapStatus: publicProcedure.query(() => getBootstrapSecretStatus()),
    login: publicProcedure
      .input(z.object({ username: z.string().trim().min(3).max(64), password: z.string().min(1).max(256) }))
      .mutation(async ({ ctx, input }) => {
        const user = await authenticateLocalUser(input.username, input.password);
        if (!user) throw new TRPCError({ code: "UNAUTHORIZED", message: "Usuário ou senha inválidos." });
        const sessionToken = await sdk.createSessionToken(user.openId, { name: user.name || user.username || "CEED" });
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: 1000 * 60 * 60 * 12 });
        return { id: user.id, name: user.name, username: user.username, role: user.role };
      }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  notifications: router({
    mine: protectedProcedure.query(({ ctx }) => listUserNotifications(ctx.user.id)),
    markRead: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => markUserNotificationRead(ctx.user.id, input.id)),
    markAllRead: protectedProcedure.mutation(({ ctx }) => markAllUserNotificationsRead(ctx.user.id)),
  }),

  maintenance: router({
    status: publicProcedure.query(() => getSystemMaintenanceStatus()),
    update: adminProcedure.input(z.object({ enabled: z.boolean(), message: z.string().trim().max(1000).optional() })).mutation(({ ctx, input }) => setSystemMaintenanceStatus({ ...input, updatedBy: ctx.user.id })),
  }),

  admin: router({
    dashboard: adminProcedure.query(() => getAdminMetrics()),
    users: adminProcedure.query(() => listUsersAndInvites()),
    createLocalUser: adminProcedure
      .input(z.object({
        username: z.string().trim().min(3).max(64),
        password: z.string().min(10).max(256),
        name: z.string().trim().min(3).max(180),
        email: z.string().trim().email().max(320).optional(),
        role: z.enum(["admin", "professor", "aluno"]),
        registrationCode: z.string().trim().max(64).optional(),
        employeeCode: z.string().trim().max(64).optional(),
      }))
      .mutation(async ({ input }) => {
        try {
          return await createLocalUser(input);
        } catch (error) {
          throw accountCreationError(error);
        }
      }),
    resetUserPassword: adminProcedure
      .input(z.object({ id: z.number().int().positive(), password: z.string().min(10).max(256) }))
      .mutation(({ input }) => resetLocalPassword(input.id, input.password)),
    createInvite: adminProcedure
      .input(z.object({
        fullName: z.string().trim().min(3).max(180),
        email: z.string().trim().email().max(320),
        role: z.enum(["professor", "aluno"]),
        registrationCode: z.string().trim().max(64).optional(),
      }))
      .mutation(({ ctx, input }) => createAccessInvite({ ...input, createdBy: ctx.user.id })),
    revokeInvite: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => revokeAccessInvite(input.id)),
    setUserStatus: adminProcedure
      .input(z.object({ id: z.number().int().positive(), isActive: z.boolean() }))
      .mutation(({ ctx, input }) => {
        if (ctx.user.id === input.id && !input.isActive) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Não é possível desativar a própria conta." });
        }
        return setUserActive(input.id, input.isActive);
      }),
    setUserRole: adminProcedure
      .input(z.object({ id: z.number().int().positive(), role: z.enum(["professor", "aluno"]) }))
      .mutation(({ ctx, input }) => {
        if (ctx.user.id === input.id) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "A função da própria conta administrativa não pode ser alterada por esta tela." });
        }
        return setUserRole(input.id, input.role);
      }),
    deleteUser: adminProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(({ ctx, input }) => {
        if (ctx.user.id === input.id) throw new TRPCError({ code: "BAD_REQUEST", message: "Não é possível excluir a própria conta." });
        return deleteLocalUser(input.id);
      }),

    classes: adminProcedure.query(() => listClasses()),
    createClass: adminProcedure.input(classInput).mutation(({ input }) => createClass(input)),
    updateClass: adminProcedure
      .input(classInput.extend({ id: z.number().int().positive(), isActive: z.boolean() }))
      .mutation(({ input }) => updateClass(input.id, input)),
    deleteClass: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteClass(input.id)),
    deleteClassPermanently: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteClassPermanently(input.id)),

    subjects: adminProcedure.query(() => listSubjects()),
    createSubject: adminProcedure.input(subjectInput).mutation(({ input }) => createSubject(input)),
    updateSubject: adminProcedure
      .input(subjectInput.extend({ id: z.number().int().positive(), isActive: z.boolean() }))
      .mutation(({ input }) => updateSubject(input.id, input)),
    deleteSubject: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteSubject(input.id)),

    assignments: adminProcedure.query(() => listTeachingAssignments()),
    createAssignment: adminProcedure
      .input(z.object({ teacherId: z.number().int().positive(), subjectId: z.number().int().positive() }))
      .mutation(async ({ input }) => {
        try {
          return await createTeachingAssignment(input);
        } catch (error) {
          if (error instanceof Error && error.message.startsWith("Esta disciplina já está atribuída")) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível registrar a atribuição agora." });
        }
      }),
    deleteAssignment: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteTeachingAssignment(input.id)),

    enrollments: adminProcedure.query(() => listEnrollments()),
    createEnrollment: adminProcedure
      .input(z.object({ studentId: z.number().int().positive(), classId: z.number().int().positive() }))
      .mutation(({ input }) => createEnrollment(input)),

    schedules: adminProcedure.query(() => listSchedules()),
    createSchedule: adminProcedure.input(scheduleInput).mutation(({ input }) => createSchedule(input)),
    deleteSchedule: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteSchedule(input.id)),

    announcements: adminProcedure.query(() => listAllAnnouncements()),
    createAnnouncement: adminProcedure.input(announcementInput).mutation(async ({ ctx, input }) => {
      const id = await createAnnouncement({ ...input, authorId: ctx.user.id });
      const recipients = input.isPublished && input.priority === "importante" ? await listAnnouncementRecipients(id) : [];
      return { id, recipientsPrepared: recipients.length };
    }),
    updateAnnouncement: adminProcedure.input(announcementInput.extend({ id: z.number().int().positive() })).mutation(({ ctx, input }) => updateAnnouncement(input.id, ctx.user.id, input)),
    deleteAnnouncement: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteAnnouncement(input.id)),
    materials: adminProcedure.query(() => listAdminMaterials()),
    createMaterial: adminProcedure.input(materialInput).mutation(({ ctx, input }) => createClassMaterial({ ...input, authorId: ctx.user.id, authorRole: "admin" })),
    deleteMaterial: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => deleteClassMaterial(input.id, { id: ctx.user.id, role: "admin" })),
    materialDownload: adminProcedure.input(z.object({ id: z.number().int().positive() })).query(({ ctx, input }) => getMaterialDownloadUrl(input.id, { id: ctx.user.id, role: "admin" })),
    onlineAssessments: adminProcedure.query(() => listAdminOnlineAssessments()),
    createOnlineAssessment: adminProcedure.input(onlineAssessmentInput).mutation(({ ctx, input }) => createOnlineAssessment({ ...input, authorId: ctx.user.id, authorRole: "admin" })),
    reportCardSettings: adminProcedure.query(() => getAcademicSettings()),
    setReportCardDownloadEnabled: adminProcedure.input(z.object({ enabled: z.boolean() })).mutation(({ ctx, input }) => setReportCardDownloadEnabled(input.enabled, ctx.user.id)),
  }),

  secretary: router({
    students: secretaryProcedure.query(() => listSecretaryStudents()),
    classes: secretaryProcedure.query(() => listClasses()),
    subjects: secretaryProcedure.query(() => listSubjects()),
    enrollments: secretaryProcedure.query(() => listEnrollments()),
    schedules: secretaryProcedure.query(() => listSchedules()),
    createSchedule: secretaryProcedure.input(scheduleInput.omit({ teacherId: true })).mutation(({ input }) => createSchedule(input)),
    deleteSchedule: secretaryProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteSchedule(input.id)),
    createStudent: secretaryProcedure
      .input(z.object({
        username: z.string().trim().min(3).max(64),
        password: z.string().min(10).max(256),
        name: z.string().trim().min(3).max(180),
        email: z.string().trim().email().max(320).optional(),
        registrationCode: z.string().trim().min(2).max(64),
      }))
      .mutation(async ({ input }) => {
        try {
          return await createStudentLocal(input);
        } catch (error) {
          throw accountCreationError(error);
        }
      }),
    createEnrollment: secretaryProcedure
      .input(z.object({ studentId: z.number().int().positive(), classId: z.number().int().positive() }))
      .mutation(({ input }) => createEnrollment(input)),
    setStudentStatus: secretaryProcedure
      .input(z.object({ id: z.number().int().positive(), isActive: z.boolean() }))
      .mutation(({ input }) => setStudentActive(input.id, input.isActive)),
    resetStudentPassword: secretaryProcedure
      .input(z.object({ id: z.number().int().positive(), password: z.string().min(10).max(256) }))
      .mutation(({ input }) => resetStudentPassword(input.id, input.password)),
  }),

  teacher: router({
    assignments: teacherProcedure.query(({ ctx }) => listTeacherAssignments(ctx.user.id)),
    students: teacherProcedure
      .input(z.object({ classId: z.number().int().positive(), subjectId: z.number().int().positive() }))
      .query(({ ctx, input }) => listClassStudentsForTeacher(ctx.user.id, input.classId, input.subjectId)),
    activities: teacherProcedure.query(({ ctx }) => listTeacherActivities(ctx.user.id)),
    saveActivity: teacherProcedure
      .input(z.object({
        id: z.number().int().positive().optional(),
        title: z.string().trim().min(3).max(180),
        description: z.string().trim().min(4).max(7000),
        classId: z.number().int().positive(),
        subjectId: z.number().int().positive(),
        dueAt: z.coerce.date().optional(),
        materialUrl: z.string().url().max(2048).optional(),
      }))
      .mutation(({ ctx, input }) => saveActivity({ ...input, teacherId: ctx.user.id })),
    saveGrade: teacherProcedure
      .input(z.object({
        studentId: z.number().int().positive(),
        classId: z.number().int().positive(),
        subjectId: z.number().int().positive(),
        activityId: z.number().int().positive().optional(),
        assessmentName: z.string().trim().min(2).max(160),
        term: z.string().trim().min(1).max(48),
        score: z.number().min(0).max(1000),
        maximumScore: z.number().positive().max(1000),
        notes: z.string().trim().max(500).optional(),
      }))
      .mutation(({ ctx, input }) => saveGrade({ ...input, teacherId: ctx.user.id })),
    saveAttendance: teacherProcedure
      .input(z.object({
        classId: z.number().int().positive(),
        subjectId: z.number().int().positive(),
        attendanceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida."),
        records: z.array(z.object({
          studentId: z.number().int().positive(),
          status: z.enum(["presente", "ausente"]),
          notes: z.string().trim().max(500).optional(),
        })).min(1),
      }))
      .mutation(({ ctx, input }) => saveAttendance({ ...input, teacherId: ctx.user.id })),
    announcements: teacherProcedure.query(({ ctx }) => listVisibleAnnouncements(ctx.user)),
    materials: teacherProcedure.query(({ ctx }) => listTeacherMaterials(ctx.user.id)),
    createMaterial: teacherProcedure.input(materialInput).mutation(({ ctx, input }) => createClassMaterial({ ...input, authorId: ctx.user.id, authorRole: "professor" })),
    deleteMaterial: teacherProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => deleteClassMaterial(input.id, { id: ctx.user.id, role: "professor" })),
    materialDownload: teacherProcedure.input(z.object({ id: z.number().int().positive() })).query(({ ctx, input }) => getMaterialDownloadUrl(input.id, { id: ctx.user.id, role: "professor" })),
    onlineAssessments: teacherProcedure.query(({ ctx }) => listTeacherOnlineAssessments(ctx.user.id)),
    createOnlineAssessment: teacherProcedure.input(onlineAssessmentInput).mutation(({ ctx, input }) => createOnlineAssessment({ ...input, authorId: ctx.user.id, authorRole: "professor" })),
    assessmentAttempts: teacherProcedure.input(z.object({ assessmentId: z.number().int().positive() })).query(({ ctx, input }) => listTeacherAssessmentAttempts(input.assessmentId, ctx.user.id)),
    assessmentAttemptDetails: teacherProcedure.input(z.object({ attemptId: z.number().int().positive() })).query(({ ctx, input }) => getOnlineAssessmentAttemptForReview(input.attemptId, ctx.user.id, "professor")),
    reviewAssessmentAttempt: teacherProcedure.input(z.object({ attemptId: z.number().int().positive(), answers: z.array(attemptReviewInput).max(40) })).mutation(({ ctx, input }) => reviewOnlineAssessmentAttempt({ ...input, reviewerId: ctx.user.id, reviewerRole: "professor" })),
  }),

  student: router({
    portal: studentProcedure.query(({ ctx }) => getStudentPortalData(ctx.user.id)),
    announcements: studentProcedure.query(({ ctx }) => listVisibleAnnouncements(ctx.user)),
    materials: studentProcedure.query(({ ctx }) => listStudentMaterials(ctx.user.id)),
    materialDownload: studentProcedure.input(z.object({ id: z.number().int().positive() })).query(({ ctx, input }) => getMaterialDownloadUrl(input.id, { id: ctx.user.id, role: "aluno" })),
    onlineAssessments: studentProcedure.query(({ ctx }) => listStudentOnlineAssessments(ctx.user.id)),
    startAssessment: studentProcedure.input(z.object({ assessmentId: z.number().int().positive() })).mutation(({ ctx, input }) => startOnlineAssessmentAttempt(input.assessmentId, ctx.user.id)),
    assessmentAttempt: studentProcedure.input(z.object({ assessmentId: z.number().int().positive() })).query(({ ctx, input }) => getStudentAttempt(input.assessmentId, ctx.user.id)),
    saveAssessmentAnswers: studentProcedure.input(z.object({ assessmentId: z.number().int().positive(), answers: z.array(attemptAnswerInput).max(40) })).mutation(({ ctx, input }) => saveOnlineAssessmentAnswers({ ...input, studentId: ctx.user.id })),
    submitAssessment: studentProcedure.input(z.object({ assessmentId: z.number().int().positive() })).mutation(({ ctx, input }) => submitOnlineAssessmentAttempt(input.assessmentId, ctx.user.id)),
    reportCardStatus: studentProcedure.query(async () => ({ enabled: Boolean((await getAcademicSettings())?.reportCardDownloadEnabled) })),
    downloadReportCard: studentProcedure.mutation(({ ctx }) => createReportCardDownload(ctx.user.id, ctx.req)),
  }),

  reportCards: router({
    verify: publicProcedure.input(z.object({ code: z.string().trim().min(20).max(128) })).query(async ({ input }) => {
      const record = await getReportCardExportByCode(input.code);
      if (!record) return { valid: false, reason: "Código de verificação não encontrado." };
      const valid = verifyReportCardVerificationCode(record.snapshotHash, record.verificationCode, process.env.CONVERSATION_SIGNING_SECRET || "");
      return { valid, protocol: record.protocol, studentName: record.studentName, className: record.className, issuedAt: record.createdAt, reason: valid ? null : "A assinatura do boletim não é válida." };
    }),
  }),

  documents: router({
    templates: documentProcedure.query(() => Object.entries(institutionalDocumentTemplates).map(([value, template]) => ({ value, ...template }))),
    list: documentProcedure.query(() => listInstitutionalDocuments()),
    issue: documentProcedure.input(institutionalDocumentInput).mutation(async ({ ctx, input }) => {
      const secret = process.env.CONVERSATION_SIGNING_SECRET || "";
      if (!secret) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "A assinatura verificável ainda não foi configurada." });
      const snapshot = createInstitutionalDocumentSnapshot(input);
      const snapshotHash = createDocumentSnapshotHash(JSON.stringify(snapshot));
      const verificationCode = createDocumentVerificationCode(snapshotHash, secret);
      const protocol = `DOC-${new Date().getFullYear()}-${randomBytes(4).toString("hex").toUpperCase()}`;
      const created = await createInstitutionalDocumentRecord({ protocol, snapshot, snapshotHash, verificationCode, createdBy: ctx.user.id });
      return createInstitutionalDocumentDownload({ ...created, snapshot, snapshotHash, verificationCode }, ctx.req);
    }),
    download: documentProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => createInstitutionalDocumentDownload(await getInstitutionalDocumentForExport(input.id), ctx.req)),
    verify: publicProcedure.input(z.object({ code: z.string().trim().min(20).max(128) })).query(async ({ input }) => {
      const record = await getInstitutionalDocumentVerification(input.code);
      if (!record) return { valid: false, reason: "Código de verificação não encontrado." };
      const valid = verifyDocumentVerificationCode(record.snapshotHash, record.verificationCode, process.env.CONVERSATION_SIGNING_SECRET || "");
      return { valid, protocol: record.protocol, title: record.title, issuedAt: record.createdAt, reason: valid ? null : "A assinatura do documento não é válida." };
    }),
  }),

  support: router({
    adminClosedTickets: adminProcedure.query(() => listClosedSupportTicketsForAdmin()),
    adminMetrics: adminProcedure.query(() => getSupportAdminMetrics()),
    adminConversation: adminProcedure.input(z.object({ ticketId: z.number().int().positive() })).query(({ ctx, input }) => getSupportConversation(input.ticketId, ctx.user.id, "admin")),
    exportConversationPdf: adminProcedure.input(z.object({ ticketId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const secret = process.env.CONVERSATION_SIGNING_SECRET || "";
      if (!secret) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "A assinatura verificável ainda não foi configurada." });
      const snapshot = await getConversationExportSnapshot(input.ticketId);
      const snapshotJson = JSON.stringify(snapshot);
      const snapshotHash = createSnapshotHash(snapshotJson);
      const verificationCode = createVerificationCode(snapshotHash, secret);
      const protocol = (ctx.req.headers["x-forwarded-proto"] as string | undefined)?.split(",")[0] || ctx.req.protocol || "https";
      const host = (ctx.req.headers["x-forwarded-host"] as string | undefined)?.split(",")[0] || ctx.req.get("host") || "estrelacad-dezcgf3y.manus.space";
      const verificationUrl = `${protocol}://${host}/verificar-conversa?codigo=${encodeURIComponent(verificationCode)}`;
      const pdf = await createConversationPdf({ snapshot: { ...snapshot, studentName: snapshot.studentName || "Aluno não identificado" }, snapshotHash, verificationCode, verificationUrl });
      await createConversationExportRecord({ ticketId: input.ticketId, exportedBy: ctx.user.id, snapshotHash, verificationCode });
      return { filename: `ficha-${snapshot.protocol}.pdf`, pdfBase64: pdf.toString("base64"), verificationCode, verificationUrl };
    }),
    exportClosedHistoryPdf: adminProcedure.mutation(async () => {
      const snapshot = await getClosedSupportHistorySnapshot();
      const pdf = await createClosedSupportHistoryPdf(snapshot);
      const date = new Intl.DateTimeFormat("pt-BR", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "America/Sao_Paulo" }).format(snapshot.generatedAt).replace(/\//g, "-");
      return { filename: `historico-chamados-encerrados-${date}.pdf`, pdfBase64: pdf.toString("base64"), count: snapshot.tickets.length };
    }),
    verifyConversationExport: publicProcedure.input(z.object({ code: z.string().trim().min(20).max(128) })).query(async ({ input }) => {
      const record = await getConversationExportByCode(input.code);
      if (!record) return { valid: false, reason: "Código de verificação não encontrado." };
      const valid = verifyVerificationCode(record.snapshotHash, record.verificationCode, process.env.CONVERSATION_SIGNING_SECRET || "");
      return { valid, exportedAt: record.exportedAt, ticketId: record.ticketId, reason: valid ? null : "A assinatura do registro não é válida." };
    }),
    studentTickets: studentProcedure.query(({ ctx }) => listStudentSupportTickets(ctx.user.id)),
    openTicket: studentProcedure
      .input(z.object({ classId: z.number().int().positive().optional(), subject: z.string().trim().min(3).max(180), category: supportCategoryInput.optional(), openingMessage: z.string().trim().max(5000).optional(), attachment: supportAttachmentInput.optional() }).refine(value => Boolean(value.openingMessage?.trim() || value.attachment), { message: "Escreva uma mensagem ou selecione um anexo." }))
      .mutation(({ ctx, input }) => openSupportTicket({ ...input, openingMessage: input.openingMessage || "", studentId: ctx.user.id })),
    studentConversation: studentProcedure
      .input(z.object({ ticketId: z.number().int().positive() }))
      .query(({ ctx, input }) => getSupportConversation(input.ticketId, ctx.user.id, "aluno")),
    sendStudentMessage: studentProcedure
      .input(z.object({ ticketId: z.number().int().positive(), body: z.string().trim().max(5000).optional(), attachment: supportAttachmentInput.optional() }).refine(value => Boolean(value.body?.trim() || value.attachment), { message: "Escreva uma mensagem ou selecione um anexo." }))
      .mutation(({ ctx, input }) => sendSupportMessage({ ...input, senderId: ctx.user.id, senderRole: "aluno" })),
    rateTicket: studentProcedure
      .input(z.object({ ticketId: z.number().int().positive(), score: z.number().int().min(0).max(5), comment: z.string().trim().max(3000).optional() }))
      .mutation(({ ctx, input }) => rateSupportTicket({ ...input, studentId: ctx.user.id })),
    secretaryTickets: secretaryProcedure
      .input(z.object({ status: z.enum(["aberto", "em_atendimento", "encerrado"]).optional() }).optional())
      .query(({ ctx, input }) => listSecretarySupportTickets(ctx.user.id, input?.status)),
    quickReplies: secretaryProcedure.query(() => listSecretaryQuickReplies(true)),
    activeQuickReplies: secretaryProcedure.query(() => listSecretaryQuickReplies(false)),
    createQuickReply: secretaryProcedure.input(z.object({ title: z.string().trim().min(2).max(120), content: z.string().trim().min(2).max(1200) })).mutation(({ ctx, input }) => createSecretaryQuickReply({ ...input, secretaryId: ctx.user.id })),
    updateQuickReply: secretaryProcedure.input(z.object({ id: z.number().int().positive(), title: z.string().trim().min(2).max(120), content: z.string().trim().min(2).max(1200), isActive: z.boolean() })).mutation(({ ctx, input }) => updateSecretaryQuickReply({ ...input, secretaryId: ctx.user.id })),
    deleteQuickReply: secretaryProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteSecretaryQuickReply(input.id)),
    secretaryConversation: secretaryProcedure
      .input(z.object({ ticketId: z.number().int().positive() }))
      .query(({ ctx, input }) => getSupportConversation(input.ticketId, ctx.user.id, "secretaria")),
    sendSecretaryMessage: secretaryProcedure
      .input(z.object({ ticketId: z.number().int().positive(), body: z.string().trim().max(5000).optional(), attachment: supportAttachmentInput.optional() }).refine(value => Boolean(value.body?.trim() || value.attachment), { message: "Escreva uma mensagem ou selecione um anexo." }))
      .mutation(({ ctx, input }) => sendSupportMessage({ ...input, senderId: ctx.user.id, senderRole: "secretaria" })),
    attachmentDownload: protectedProcedure.input(z.object({ attachmentId: z.number().int().positive() })).query(({ ctx, input }) => {
      const role = ctx.user.role;
      if (role !== "admin" && role !== "secretaria" && role !== "aluno") throw new TRPCError({ code: "FORBIDDEN", message: "Você não tem acesso a anexos de atendimento." });
      return getSupportAttachmentDownloadUrl(input.attachmentId, { id: ctx.user.id, role });
    }),
    closeTicket: secretaryProcedure
      .input(z.object({ ticketId: z.number().int().positive() }))
      .mutation(({ ctx, input }) => closeSupportTicket(input.ticketId, ctx.user.id)),
  }),

  communications: router({
    markRead: protectedProcedure.input(z.object({ announcementId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const visible = await listVisibleAnnouncements(ctx.user);
      if (!visible.some(item => item.id === input.announcementId)) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Você não tem acesso a este comunicado." });
      }
      await markAnnouncementRead(input.announcementId, ctx.user.id);
      return { success: true } as const;
    }),
  }),
});

export type AppRouter = typeof appRouter;
