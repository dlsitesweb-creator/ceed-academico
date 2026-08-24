import {
  and,
  asc,
  avg,
  count,
  desc,
  eq,
  inArray,
  isNull,
  ne,
  or,
} from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  academicSettings,
  classMaterials,
  conversationExports,
  accessInvites,
  activities,
  announcements,
  announcementReads,
  auditLogs,
  attendance,
  classSchedules,
  enrollments,
  grades,
  institutionalDocuments,
  onlineAssessmentAnswers,
  onlineAssessmentAttempts,
  onlineAssessmentQuestions,
  onlineAssessments,
  reportCardExports,
  schoolClasses,
  studentProfiles,
  subjects,
  supportMessageAttachments,
  supportQuickReplies,
  supportMessages,
  supportRatings,
  supportTickets,
  systemSettings,
  teacherProfiles,
  teachingAssignments,
  type InsertUser,
  type User,
  userNotifications,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";
import { isAnnouncementVisibleForClasses, validateAttendanceRoster, validateEnrollmentCandidate, validateGradeValues } from "./academicRules";
import { calculateAttemptDeadline, isAttemptExpired, scoreAutomaticAnswers, type AssessmentQuestionForScoring } from "./assessmentRules";
import { getInitialAdminPassword, getInitialAdminUsername, getInitialSecretaryPassword, getInitialSecretaryUsername, hashPassword, verifyPassword } from "./localAuth";
import { resolveLocalAccountAction } from "./localAccountRules";
import { assertAccountDeletionAllowed, assertClassDeletionAllowed, hasLinkedDeletionRecords } from "./deletionRules";
import { assertTeacherScopeAssignment, assertTeachingAssignmentAvailable } from "./teachingAssignmentRules";
import type { InstitutionalDocumentSnapshot } from "./institutionalDocumentTemplates";
import type { ReportCardSnapshot } from "./reportCardSignature";
import { storageGetSignedUrl, storagePut } from "./storage";
import { assertSupportMessageContent } from "./supportRules";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível.");
  return db;
}

const normalizeEmail = (email: string | null | undefined) => email?.trim().toLowerCase() || null;
const normalizeUsername = (username: string) => username.trim().toLowerCase();

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function getUserByUsername(username: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.username, normalizeUsername(username))).limit(1);
  return result[0];
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return undefined;
  const result = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
  return result[0];
}

export async function ensureInitialAdminAccount() {
  const username = getInitialAdminUsername();
  const password = getInitialAdminPassword();
  if (!username || !password) throw new Error("A conta administrativa inicial não foi configurada.");
  const existing = await getUserByUsername(username);
  if (existing) return existing;
  const db = await requireDb();
  await db.insert(users).values({
    openId: `local:${username}`,
    username,
    passwordHash: await hashPassword(password),
    name: "Administrador CEED",
    loginMethod: "local",
    role: "admin",
    isActive: true,
    lastSignedIn: new Date(),
  });
  const created = await getUserByUsername(username);
  if (!created) throw new Error("Não foi possível inicializar a conta administrativa.");
  return created;
}

export async function ensureInitialSecretaryAccount() {
  const username = getInitialSecretaryUsername();
  const password = getInitialSecretaryPassword();
  if (!username || !password) throw new Error("A conta inicial da Secretaria não foi configurada.");
  const existing = await getUserByUsername(username);
  if (existing) {
    if (existing.role !== "secretaria") throw new Error("O usuário configurado para a Secretaria está associado a outro perfil.");
    return existing;
  }
  const db = await requireDb();
  await db.insert(users).values({
    openId: `local:${username}`,
    username,
    passwordHash: await hashPassword(password),
    name: "Secretaria CEED",
    loginMethod: "local",
    role: "secretaria",
    isActive: true,
    lastSignedIn: new Date(),
  });
  const created = await getUserByUsername(username);
  if (!created) throw new Error("Não foi possível inicializar a conta da Secretaria.");
  return created;
}

export async function authenticateLocalUser(username: string, password: string) {
  await Promise.all([ensureInitialAdminAccount(), ensureInitialSecretaryAccount()]);
  const user = await getUserByUsername(username);
  if (!user || !user.isActive || !user.passwordHash || !(await verifyPassword(password, user.passwordHash))) return undefined;
  const db = await requireDb();
  await db.update(users).set({ lastSignedIn: new Date() }).where(eq(users.id, user.id));
  return getUserByUsername(username);
}

export async function createLocalUser(input: { username: string; password: string; name: string; email?: string; role: "admin" | "professor" | "aluno"; registrationCode?: string; employeeCode?: string }) {
  const db = await requireDb();
  const username = normalizeUsername(input.username);
  const email = normalizeEmail(input.email);
  if (!/^[a-z0-9._-]{3,64}$/.test(username)) throw new Error("Use de 3 a 64 caracteres: letras minúsculas, números, ponto, hífen ou sublinhado.");
  if (input.password.length < 10) throw new Error("A senha precisa ter pelo menos 10 caracteres.");
  if (await getUserByUsername(username)) throw new Error("Este usuário já existe.");
  const existingEmailUser = email ? await getUserByEmail(email) : undefined;
  const passwordHash = await hashPassword(input.password);

  const action = resolveLocalAccountAction(existingEmailUser);
  if (action === "convert" && existingEmailUser) {
    await db.update(users).set({ openId: `local:${username}`, username, passwordHash, name: input.name.trim(), loginMethod: "local", role: input.role, isActive: true, lastSignedIn: new Date() }).where(eq(users.id, existingEmailUser.id));
  } else {
    try {
      await db.insert(users).values({ openId: `local:${username}`, username, passwordHash, name: input.name.trim(), email, loginMethod: "local", role: input.role, isActive: true, lastSignedIn: new Date() });
    } catch (error) {
      const code = (error as { cause?: { code?: string }; code?: string }).cause?.code || (error as { code?: string }).code;
      if (code === "ER_DUP_ENTRY") throw new Error("Este usuário ou e-mail já está cadastrado. Revise os dados e tente novamente.");
      console.error("[Accounts] Failed to create local user", { code });
      throw new Error("Não foi possível criar a conta agora. Tente novamente em instantes.");
    }
  }

  const created = await getUserByUsername(username);
  if (!created) throw new Error("Não foi possível criar a conta.");
  if (input.role === "professor") await db.insert(teacherProfiles).values({ userId: created.id, employeeCode: input.employeeCode?.trim() || null });
  if (input.role === "aluno") await db.insert(studentProfiles).values({ userId: created.id, registrationCode: input.registrationCode?.trim() || `CEED-${created.id}` });
  return created;
}

export async function resetLocalPassword(id: number, password: string) {
  if (password.length < 10) throw new Error("A senha precisa ter pelo menos 10 caracteres.");
  const db = await requireDb();
  await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, id));
}

async function requireStudentAccount(id: number) {
  const db = await requireDb();
  const student = (await db.select({ id: users.id }).from(users).where(and(eq(users.id, id), eq(users.role, "aluno"))).limit(1))[0];
  if (!student) throw new Error("O aluno informado não está disponível.");
  return student;
}

export async function listSecretaryStudents() {
  const db = await requireDb();
  return db
    .select({
      id: users.id,
      username: users.username,
      name: users.name,
      email: users.email,
      isActive: users.isActive,
      lastSignedIn: users.lastSignedIn,
      registrationCode: studentProfiles.registrationCode,
    })
    .from(users)
    .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
    .where(eq(users.role, "aluno"))
    .orderBy(asc(users.name));
}

export async function createStudentLocal(input: { username: string; password: string; name: string; email?: string; registrationCode: string }) {
  return createLocalUser({ ...input, role: "aluno" });
}

export async function setStudentActive(id: number, isActive: boolean) {
  await requireStudentAccount(id);
  return setUserActive(id, isActive);
}

export async function resetStudentPassword(id: number, password: string) {
  await requireStudentAccount(id);
  return resetLocalPassword(id, password);
}

/** Sincroniza o usuário OAuth sem substituir papéis concedidos pela administração. */
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await requireDb();
  const existing = await getUserByOpenId(user.openId);
  const email = normalizeEmail(user.email);

  if (existing) {
    await db
      .update(users)
      .set({
        name: user.name ?? existing.name,
        email: email ?? existing.email,
        loginMethod: user.loginMethod ?? existing.loginMethod,
        lastSignedIn: new Date(),
      })
      .where(eq(users.id, existing.id));
    return;
  }

  const pendingInvite = email
    ? (
        await db
          .select()
          .from(accessInvites)
          .where(and(eq(accessInvites.email, email), eq(accessInvites.status, "pendente")))
          .limit(1)
      )[0]
    : undefined;
  const isProjectOwner = user.openId === ENV.ownerOpenId;
  const role = isProjectOwner ? "admin" : pendingInvite?.role ?? "aluno";

  await db.insert(users).values({
    openId: user.openId,
    name: user.name ?? null,
    email,
    loginMethod: user.loginMethod ?? null,
    role,
    isActive: isProjectOwner || Boolean(pendingInvite),
    lastSignedIn: new Date(),
  });

  const created = await getUserByOpenId(user.openId);
  if (!created || !pendingInvite) return;

  await db
    .update(accessInvites)
    .set({ status: "vinculado", linkedUserId: created.id })
    .where(eq(accessInvites.id, pendingInvite.id));

  if (pendingInvite.role === "professor") {
    await db.insert(teacherProfiles).values({ userId: created.id });
  } else {
    await db.insert(studentProfiles).values({
      userId: created.id,
      registrationCode: pendingInvite.registrationCode || `CEED-${created.id}`,
    });
  }
}

export async function getAdminMetrics() {
  const db = await requireDb();
  const [studentCount] = await db.select({ value: count() }).from(users).where(eq(users.role, "aluno"));
  const [teacherCount] = await db.select({ value: count() }).from(users).where(eq(users.role, "professor"));
  const [classCount] = await db.select({ value: count() }).from(schoolClasses).where(eq(schoolClasses.isActive, true));
  const [subjectCount] = await db.select({ value: count() }).from(subjects).where(eq(subjects.isActive, true));
  const [gradeAverage] = await db.select({ value: avg(grades.score) }).from(grades);
  const recentAnnouncements = await db
    .select({ id: announcements.id, title: announcements.title, priority: announcements.priority, publishedAt: announcements.publishedAt })
    .from(announcements)
    .where(eq(announcements.isPublished, true))
    .orderBy(desc(announcements.publishedAt))
    .limit(5);

  return {
    students: Number(studentCount?.value ?? 0),
    teachers: Number(teacherCount?.value ?? 0),
    classes: Number(classCount?.value ?? 0),
    subjects: Number(subjectCount?.value ?? 0),
    gradeAverage: Number(gradeAverage?.value ?? 0),
    recentAnnouncements,
  };
}

export async function listUsersAndInvites() {
  const db = await requireDb();
  const [registered, pending] = await Promise.all([
    db
      .select({
        id: users.id,
        username: users.username,
        name: users.name,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
        lastSignedIn: users.lastSignedIn,
      })
      .from(users)
      .orderBy(asc(users.role), asc(users.name)),
    db.select().from(accessInvites).orderBy(desc(accessInvites.createdAt)),
  ]);
  return { registered, pending };
}

export async function createAccessInvite(input: {
  fullName: string;
  email: string;
  role: "professor" | "aluno";
  registrationCode?: string;
  createdBy: number;
}) {
  const db = await requireDb();
  const email = normalizeEmail(input.email);
  if (!email) throw new Error("Informe um e-mail válido.");
  if (input.role === "aluno" && !input.registrationCode?.trim()) {
    throw new Error("A matrícula é obrigatória para o cadastro de aluno.");
  }
  await db.insert(accessInvites).values({
    fullName: input.fullName.trim(),
    email,
    role: input.role,
    registrationCode: input.registrationCode?.trim() || null,
    createdBy: input.createdBy,
  });
}

export async function revokeAccessInvite(id: number) {
  const db = await requireDb();
  await db.update(accessInvites).set({ status: "revogado" }).where(eq(accessInvites.id, id));
}

export async function setUserActive(id: number, isActive: boolean) {
  const db = await requireDb();
  await db.update(users).set({ isActive }).where(eq(users.id, id));
}

export async function deleteLocalUser(id: number) {
  const db = await requireDb();
  const user = (await db.select().from(users).where(eq(users.id, id)).limit(1))[0];
  if (!user) throw new Error("O perfil informado não foi encontrado.");
  const protectedUsernames = [getInitialAdminUsername(), getInitialSecretaryUsername()].filter(Boolean).map(normalizeUsername);
  const activeAdmins = user.role === "admin" ? await db.select({ id: users.id }).from(users).where(and(eq(users.role, "admin"), eq(users.isActive, true))).limit(2) : [];
  assertAccountDeletionAllowed({ username: user.username ? normalizeUsername(user.username) : null, role: user.role, protectedUsernames, activeAdminCount: activeAdmins.length });
  const linked = await Promise.all([
    db.select({ id: teachingAssignments.id }).from(teachingAssignments).where(eq(teachingAssignments.teacherId, id)).limit(1),
    db.select({ id: classSchedules.id }).from(classSchedules).where(eq(classSchedules.teacherId, id)).limit(1),
    db.select({ id: enrollments.id }).from(enrollments).where(eq(enrollments.studentId, id)).limit(1),
    db.select({ id: activities.id }).from(activities).where(eq(activities.teacherId, id)).limit(1),
    db.select({ id: grades.id }).from(grades).where(or(eq(grades.studentId, id), eq(grades.teacherId, id))).limit(1),
    db.select({ id: attendance.id }).from(attendance).where(or(eq(attendance.studentId, id), eq(attendance.recordedBy, id))).limit(1),
    db.select({ id: announcements.id }).from(announcements).where(eq(announcements.authorId, id)).limit(1),
    db.select({ id: announcementReads.id }).from(announcementReads).where(eq(announcementReads.userId, id)).limit(1),
    db.select({ id: classMaterials.id }).from(classMaterials).where(eq(classMaterials.authorId, id)).limit(1),
    db.select({ id: onlineAssessments.id }).from(onlineAssessments).where(eq(onlineAssessments.authorId, id)).limit(1),
    db.select({ id: onlineAssessmentAttempts.id }).from(onlineAssessmentAttempts).where(or(eq(onlineAssessmentAttempts.studentId, id), eq(onlineAssessmentAttempts.reviewedBy, id))).limit(1),
    db.select({ id: supportTickets.id }).from(supportTickets).where(or(eq(supportTickets.studentId, id), eq(supportTickets.assignedSecretaryId, id))).limit(1),
    db.select({ id: supportMessages.id }).from(supportMessages).where(eq(supportMessages.senderId, id)).limit(1),
    db.select({ id: supportRatings.id }).from(supportRatings).where(eq(supportRatings.studentId, id)).limit(1),
    db.select({ id: conversationExports.id }).from(conversationExports).where(eq(conversationExports.exportedBy, id)).limit(1),
    db.select({ id: auditLogs.id }).from(auditLogs).where(eq(auditLogs.actorId, id)).limit(1),
  ]);
  if (hasLinkedDeletionRecords(linked)) throw new Error("Não é possível excluir este perfil porque ele possui histórico acadêmico, atendimento ou auditoria vinculado. Desative-o para bloquear o acesso.");
  await db.delete(teacherProfiles).where(eq(teacherProfiles.userId, id));
  await db.delete(studentProfiles).where(eq(studentProfiles.userId, id));
  await db.delete(users).where(eq(users.id, id));
}

export async function setUserRole(id: number, role: "professor" | "aluno") {
  const db = await requireDb();
  await db.update(users).set({ role }).where(eq(users.id, id));
}

export async function listClasses() {
  const db = await requireDb();
  return db.select().from(schoolClasses).orderBy(desc(schoolClasses.schoolYear), asc(schoolClasses.name));
}

export async function createClass(input: { name: string; level: string; schoolYear: number; scheduleText?: string }) {
  const db = await requireDb();
  await db.insert(schoolClasses).values({
    name: input.name.trim(),
    level: input.level.trim(),
    schoolYear: input.schoolYear,
    scheduleText: input.scheduleText?.trim() || null,
  });
}

export async function updateClass(id: number, input: { name: string; level: string; schoolYear: number; scheduleText?: string; isActive: boolean }) {
  const db = await requireDb();
  await db.update(schoolClasses).set({
    name: input.name.trim(),
    level: input.level.trim(),
    schoolYear: input.schoolYear,
    scheduleText: input.scheduleText?.trim() || null,
    isActive: input.isActive,
  }).where(eq(schoolClasses.id, id));
}

export async function deleteClass(id: number) {
  const db = await requireDb();
  await db.update(schoolClasses).set({ isActive: false }).where(eq(schoolClasses.id, id));
}

export async function deleteClassPermanently(id: number) {
  const db = await requireDb();
  const schoolClass = (await db.select({ id: schoolClasses.id }).from(schoolClasses).where(eq(schoolClasses.id, id)).limit(1))[0];
  if (!schoolClass) throw new Error("A turma informada não foi encontrada.");
  const linked = await Promise.all([
    db.select({ id: classSchedules.id }).from(classSchedules).where(eq(classSchedules.classId, id)).limit(1),
    db.select({ id: enrollments.id }).from(enrollments).where(eq(enrollments.classId, id)).limit(1),
    db.select({ id: activities.id }).from(activities).where(eq(activities.classId, id)).limit(1),
    db.select({ id: grades.id }).from(grades).where(eq(grades.classId, id)).limit(1),
    db.select({ id: attendance.id }).from(attendance).where(eq(attendance.classId, id)).limit(1),
    db.select({ id: announcements.id }).from(announcements).where(eq(announcements.targetClassId, id)).limit(1),
    db.select({ id: classMaterials.id }).from(classMaterials).where(eq(classMaterials.classId, id)).limit(1),
    db.select({ id: onlineAssessments.id }).from(onlineAssessments).where(eq(onlineAssessments.classId, id)).limit(1),
    db.select({ id: onlineAssessmentAttempts.id }).from(onlineAssessmentAttempts).where(eq(onlineAssessmentAttempts.classId, id)).limit(1),
    db.select({ id: supportTickets.id }).from(supportTickets).where(eq(supportTickets.classId, id)).limit(1),
  ]);
  assertClassDeletionAllowed(linked);
  await db.delete(schoolClasses).where(eq(schoolClasses.id, id));
}

export async function listSubjects() {
  const db = await requireDb();
  return db.select().from(subjects).orderBy(asc(subjects.name));
}

export async function createSubject(input: { name: string; code?: string; description?: string }) {
  const db = await requireDb();
  await db.insert(subjects).values({
    name: input.name.trim(),
    code: input.code?.trim().toUpperCase() || null,
    description: input.description?.trim() || null,
  });
}

export async function updateSubject(id: number, input: { name: string; code?: string; description?: string; isActive: boolean }) {
  const db = await requireDb();
  await db.update(subjects).set({
    name: input.name.trim(),
    code: input.code?.trim().toUpperCase() || null,
    description: input.description?.trim() || null,
    isActive: input.isActive,
  }).where(eq(subjects.id, id));
}

export async function deleteSubject(id: number) {
  const db = await requireDb();
  await db.update(subjects).set({ isActive: false }).where(eq(subjects.id, id));
}

export async function createTeachingAssignment(input: { teacherId: number; subjectId: number }) {
  const db = await requireDb();
  const teacher = (await db.select().from(users).where(and(eq(users.id, input.teacherId), eq(users.role, "professor"), eq(users.isActive, true))).limit(1))[0];
  if (!teacher) throw new Error("O professor informado não está disponível.");
  const conflict = (await db.select({ id: teachingAssignments.id, teacherName: users.name }).from(teachingAssignments).innerJoin(users, eq(teachingAssignments.teacherId, users.id)).where(eq(teachingAssignments.subjectId, input.subjectId)).limit(1))[0];
  assertTeachingAssignmentAvailable(input, conflict ? { subjectId: input.subjectId, teacherName: conflict.teacherName } : undefined);
  await db.insert(teachingAssignments).values(input);
}

export async function deleteTeachingAssignment(id: number) {
  const db = await requireDb();
  await db.delete(teachingAssignments).where(eq(teachingAssignments.id, id));
}

export async function createEnrollment(input: { studentId: number; classId: number }) {
  const db = await requireDb();
  const student = (await db.select().from(users).where(and(eq(users.id, input.studentId), eq(users.role, "aluno"))).limit(1))[0];
  if (!student) throw new Error("O aluno informado não está disponível.");
  validateEnrollmentCandidate(student.role, student.isActive);
  await db.insert(enrollments).values(input);
}

export async function listTeachingAssignments() {
  const db = await requireDb();
  return db
    .select({
      id: teachingAssignments.id,
      teacherId: users.id,
      teacherName: users.name,
      subjectId: subjects.id,
      subjectName: subjects.name,
      className: subjects.name,
    })
    .from(teachingAssignments)
    .innerJoin(users, eq(teachingAssignments.teacherId, users.id))
    .innerJoin(subjects, eq(teachingAssignments.subjectId, subjects.id))
    .orderBy(asc(users.name), asc(subjects.name));
}

export async function listSchedules() {
  const db = await requireDb();
  return db
    .select({
      id: classSchedules.id,
      classId: schoolClasses.id,
      className: schoolClasses.name,
      subjectId: subjects.id,
      subjectName: subjects.name,
      teacherId: classSchedules.teacherId,
      teacherName: users.name,
      weekday: classSchedules.weekday,
      startsAt: classSchedules.startsAt,
      endsAt: classSchedules.endsAt,
      room: classSchedules.room,
    })
    .from(classSchedules)
    .innerJoin(schoolClasses, eq(classSchedules.classId, schoolClasses.id))
    .innerJoin(subjects, eq(classSchedules.subjectId, subjects.id))
    .leftJoin(users, eq(classSchedules.teacherId, users.id))
    .orderBy(asc(classSchedules.weekday), asc(classSchedules.startsAt));
}

export async function createSchedule(input: { classId: number; subjectId: number; teacherId?: number; weekday: "segunda" | "terca" | "quarta" | "quinta" | "sexta" | "sabado"; startsAt: string; endsAt: string; room?: string }) {
  if (input.startsAt >= input.endsAt) throw new Error("O horário de início precisa ser anterior ao horário de término.");
  if (input.teacherId) await assertTeacherAssignment(input.teacherId, input.subjectId);
  const db = await requireDb();
  await db.insert(classSchedules).values({ ...input, teacherId: input.teacherId ?? null, room: input.room?.trim() || null });
}

export async function deleteSchedule(id: number) {
  const db = await requireDb();
  await db.delete(classSchedules).where(eq(classSchedules.id, id));
}

export async function listEnrollments() {
  const db = await requireDb();
  return db
    .select({
      id: enrollments.id,
      studentId: users.id,
      studentName: users.name,
      registrationCode: studentProfiles.registrationCode,
      classId: schoolClasses.id,
      className: schoolClasses.name,
      status: enrollments.status,
    })
    .from(enrollments)
    .innerJoin(users, eq(enrollments.studentId, users.id))
    .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
    .innerJoin(schoolClasses, eq(enrollments.classId, schoolClasses.id))
    .orderBy(asc(schoolClasses.name), asc(users.name));
}

export async function assertTeacherAssignment(teacherId: number, subjectId: number) {
  const db = await requireDb();
  const assignment = await db
    .select({ id: teachingAssignments.id })
    .from(teachingAssignments)
    .where(and(eq(teachingAssignments.teacherId, teacherId), eq(teachingAssignments.subjectId, subjectId)))
    .limit(1);
  assertTeacherScopeAssignment(Boolean(assignment[0]));
}

export async function listTeacherAssignments(teacherId: number) {
  const db = await requireDb();
  const subjectsForTeacher = await db
    .select({
      id: teachingAssignments.id,
      subjectId: subjects.id,
      subjectName: subjects.name,
    })
    .from(teachingAssignments)
    .innerJoin(subjects, eq(teachingAssignments.subjectId, subjects.id))
    .where(eq(teachingAssignments.teacherId, teacherId))
    .orderBy(asc(subjects.name));
  const activeClasses = (await listClasses()).filter(item => item.isActive);
  return subjectsForTeacher.flatMap(subject => activeClasses.map(schoolClass => ({
    ...subject,
    id: `${subject.id}-${schoolClass.id}`,
    assignmentId: subject.id,
    classId: schoolClass.id,
    className: schoolClass.name,
    level: schoolClass.level,
  })));
}

export async function listClassStudentsForTeacher(teacherId: number, classId: number, subjectId: number) {
  await assertTeacherAssignment(teacherId, subjectId);
  const db = await requireDb();
  return db
    .select({ id: users.id, name: users.name, email: users.email, registrationCode: studentProfiles.registrationCode })
    .from(enrollments)
    .innerJoin(users, eq(enrollments.studentId, users.id))
    .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
    .where(and(eq(enrollments.classId, classId), eq(enrollments.status, "ativa")))
    .orderBy(asc(users.name));
}

export async function saveActivity(input: {
  id?: number;
  teacherId: number;
  title: string;
  description: string;
  classId: number;
  subjectId: number;
  dueAt?: Date;
  materialUrl?: string;
}) {
  await assertTeacherAssignment(input.teacherId, input.subjectId);
  const db = await requireDb();
  const payload = {
    title: input.title.trim(),
    description: input.description.trim(),
    classId: input.classId,
    subjectId: input.subjectId,
    dueAt: input.dueAt ?? null,
    materialUrl: input.materialUrl?.trim() || null,
  };
  if (input.id) {
    const owned = (await db.select({ id: activities.id }).from(activities).where(and(eq(activities.id, input.id), eq(activities.teacherId, input.teacherId))).limit(1))[0];
    if (!owned) throw new Error("Atividade não encontrada ou sem permissão de edição.");
    await db.update(activities).set(payload).where(eq(activities.id, input.id));
  } else {
    const result = await db.insert(activities).values({ ...payload, teacherId: input.teacherId });
    await notifyStudentsInClass(input.classId, {
      type: "nova_atividade",
      title: "Você recebeu uma nova atividade",
      message: input.title.trim(),
      targetPath: "/portal/aluno/atividades",
      entityType: "activity",
      entityId: Number(result[0].insertId),
    });
  }
}

export async function listTeacherActivities(teacherId: number) {
  const db = await requireDb();
  return db
    .select({ id: activities.id, title: activities.title, description: activities.description, dueAt: activities.dueAt, className: schoolClasses.name, subjectName: subjects.name })
    .from(activities)
    .innerJoin(schoolClasses, eq(activities.classId, schoolClasses.id))
    .innerJoin(subjects, eq(activities.subjectId, subjects.id))
    .where(eq(activities.teacherId, teacherId))
    .orderBy(desc(activities.createdAt));
}

export async function saveGrade(input: {
  teacherId: number;
  studentId: number;
  classId: number;
  subjectId: number;
  activityId?: number;
  assessmentName: string;
  term: string;
  score: number;
  maximumScore: number;
  notes?: string;
}) {
  validateGradeValues(input.score, input.maximumScore);
  await assertTeacherAssignment(input.teacherId, input.subjectId);
  const db = await requireDb();
  const enrollment = await db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(and(eq(enrollments.studentId, input.studentId), eq(enrollments.classId, input.classId), eq(enrollments.status, "ativa")))
    .limit(1);
  if (!enrollment[0]) throw new Error("O aluno não possui matrícula ativa nesta turma.");
  await db.insert(grades).values({
    studentId: input.studentId,
    classId: input.classId,
    subjectId: input.subjectId,
    activityId: input.activityId ?? null,
    teacherId: input.teacherId,
    assessmentName: input.assessmentName.trim(),
    term: input.term.trim(),
    score: input.score.toFixed(2),
    maximumScore: input.maximumScore.toFixed(2),
    notes: input.notes?.trim() || null,
  }).onDuplicateKeyUpdate({
    set: {
      score: input.score.toFixed(2),
      maximumScore: input.maximumScore.toFixed(2),
      activityId: input.activityId ?? null,
      teacherId: input.teacherId,
      notes: input.notes?.trim() || null,
      recordedAt: new Date(),
    },
  });
  await (async () => {
    await db.insert(userNotifications).values({
      userId: input.studentId,
      type: "nova_nota",
      title: "Nova nota lançada",
      message: `${input.assessmentName.trim()} · ${input.term.trim()}`,
      targetPath: "/portal/aluno/boletim",
      entityType: "grade",
    });
  })();
}

export async function saveAttendance(input: {
  teacherId: number;
  classId: number;
  subjectId: number;
  attendanceDate: string;
  records: Array<{ studentId: number; status: "presente" | "ausente"; notes?: string }>;
}) {
  await assertTeacherAssignment(input.teacherId, input.subjectId);
  const db = await requireDb();
  const activeStudents = await db
    .select({ studentId: enrollments.studentId })
    .from(enrollments)
    .where(and(eq(enrollments.classId, input.classId), eq(enrollments.status, "ativa")));
  validateAttendanceRoster(activeStudents.map(row => row.studentId), input.records.map(row => row.studentId));
  for (const record of input.records) {
    await db.insert(attendance).values({
      studentId: record.studentId,
      classId: input.classId,
      subjectId: input.subjectId,
      recordedBy: input.teacherId,
      attendanceDate: new Date(`${input.attendanceDate}T12:00:00.000Z`),
      status: record.status,
      notes: record.notes?.trim() || null,
    }).onDuplicateKeyUpdate({ set: { status: record.status, notes: record.notes?.trim() || null, recordedBy: input.teacherId } });
  }
}

export async function createAnnouncement(input: {
  authorId: number;
  title: string;
  content: string;
  targetRole: "todos" | "professor" | "aluno";
  targetClassId?: number;
  priority: "normal" | "importante";
  isPublished: boolean;
}) {
  const db = await requireDb();
  const result = await db.insert(announcements).values({
    authorId: input.authorId,
    title: input.title.trim(),
    content: input.content.trim(),
    targetRole: input.targetRole,
    targetClassId: input.targetClassId ?? null,
    priority: input.priority,
    isPublished: input.isPublished,
    publishedAt: input.isPublished ? new Date() : null,
  });
  return Number(result[0].insertId);
}

export async function listAllAnnouncements() {
  const db = await requireDb();
  return db
    .select({
      id: announcements.id,
      title: announcements.title,
      content: announcements.content,
      targetRole: announcements.targetRole,
      targetClassId: announcements.targetClassId,
      priority: announcements.priority,
      isPublished: announcements.isPublished,
      publishedAt: announcements.publishedAt,
      authorName: users.name,
    })
    .from(announcements)
    .innerJoin(users, eq(announcements.authorId, users.id))
    .orderBy(desc(announcements.createdAt));
}

export async function updateAnnouncement(id: number, authorId: number, input: {
  title: string;
  content: string;
  targetRole: "todos" | "professor" | "aluno";
  targetClassId?: number;
  priority: "normal" | "importante";
  isPublished: boolean;
}) {
  const db = await requireDb();
  await db.update(announcements).set({
    title: input.title.trim(),
    content: input.content.trim(),
    targetRole: input.targetRole,
    targetClassId: input.targetClassId ?? null,
    priority: input.priority,
    isPublished: input.isPublished,
    publishedAt: input.isPublished ? new Date() : null,
    authorId,
  }).where(eq(announcements.id, id));
}

export async function deleteAnnouncement(id: number) {
  const db = await requireDb();
  await db.delete(announcementReads).where(eq(announcementReads.announcementId, id));
  await db.delete(announcements).where(eq(announcements.id, id));
}

export async function listAnnouncementRecipients(announcementId: number) {
  const db = await requireDb();
  const announcement = (await db.select().from(announcements).where(eq(announcements.id, announcementId)).limit(1))[0];
  if (!announcement || !announcement.isPublished || announcement.priority !== "importante") return [];
  const roleCondition = announcement.targetRole === "todos"
    ? inArray(users.role, ["professor", "aluno"])
    : eq(users.role, announcement.targetRole);
  const recipients = await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(and(roleCondition, eq(users.isActive, true)));
  if (!announcement.targetClassId) return recipients.filter(person => Boolean(person.email));
  const enrolled = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(enrollments)
    .innerJoin(users, eq(enrollments.studentId, users.id))
    .where(and(eq(enrollments.classId, announcement.targetClassId), eq(enrollments.status, "ativa"), eq(users.isActive, true)));
  return announcement.targetRole === "professor"
    ? recipients.filter(person => Boolean(person.email))
    : enrolled.filter(person => Boolean(person.email));
}

export async function listVisibleAnnouncements(user: User) {
  const db = await requireDb();
  if (user.role === "admin") return listAllAnnouncements();
  if (user.role === "secretaria") return [];
  const base = await db
    .select({
      id: announcements.id,
      title: announcements.title,
      content: announcements.content,
      priority: announcements.priority,
      targetClassId: announcements.targetClassId,
      publishedAt: announcements.publishedAt,
      authorName: users.name,
    })
    .from(announcements)
    .innerJoin(users, eq(announcements.authorId, users.id))
    .where(and(eq(announcements.isPublished, true), or(eq(announcements.targetRole, "todos"), eq(announcements.targetRole, user.role))))
    .orderBy(desc(announcements.publishedAt));
  if (user.role === "professor") {
    const teacherClasses = await db.select({ classId: classSchedules.classId }).from(classSchedules).innerJoin(teachingAssignments, eq(classSchedules.subjectId, teachingAssignments.subjectId)).where(eq(teachingAssignments.teacherId, user.id));
    const ids = teacherClasses.map(row => row.classId);
    return base.filter(item => isAnnouncementVisibleForClasses(item.targetClassId, ids));
  }
  const studentClasses = await db.select({ classId: enrollments.classId }).from(enrollments).where(and(eq(enrollments.studentId, user.id), eq(enrollments.status, "ativa")));
  const ids = studentClasses.map(row => row.classId);
  return base.filter(item => isAnnouncementVisibleForClasses(item.targetClassId, ids));
}

export async function markAnnouncementRead(announcementId: number, userId: number) {
  const db = await requireDb();
  await db.insert(announcementReads).values({ announcementId, userId }).onDuplicateKeyUpdate({ set: { readAt: new Date() } });
}

export async function getStudentPortalData(studentId: number) {
  const db = await requireDb();
  const [currentEnrollments, gradeRows, attendanceRows] = await Promise.all([
    db
      .select({ classId: schoolClasses.id, className: schoolClasses.name, level: schoolClasses.level, scheduleText: schoolClasses.scheduleText })
      .from(enrollments)
      .innerJoin(schoolClasses, eq(enrollments.classId, schoolClasses.id))
      .where(and(eq(enrollments.studentId, studentId), eq(enrollments.status, "ativa"))),
    db
      .select({ id: grades.id, assessmentName: grades.assessmentName, term: grades.term, score: grades.score, maximumScore: grades.maximumScore, notes: grades.notes, subjectName: subjects.name, className: schoolClasses.name, recordedAt: grades.recordedAt })
      .from(grades)
      .innerJoin(subjects, eq(grades.subjectId, subjects.id))
      .innerJoin(schoolClasses, eq(grades.classId, schoolClasses.id))
      .where(eq(grades.studentId, studentId))
      .orderBy(desc(grades.recordedAt)),
    db.select().from(attendance).where(eq(attendance.studentId, studentId)).orderBy(desc(attendance.attendanceDate)),
  ]);
  const classIds = currentEnrollments.map(row => row.classId);
  const activityRows = classIds.length
    ? await db
        .select({ id: activities.id, title: activities.title, description: activities.description, dueAt: activities.dueAt, className: schoolClasses.name, subjectName: subjects.name })
        .from(activities)
        .innerJoin(schoolClasses, eq(activities.classId, schoolClasses.id))
        .innerJoin(subjects, eq(activities.subjectId, subjects.id))
        .where(inArray(activities.classId, classIds))
        .orderBy(asc(activities.dueAt))
    : [];
  const scheduleRows = classIds.length
    ? await db
        .select({ id: classSchedules.id, className: schoolClasses.name, subjectName: subjects.name, weekday: classSchedules.weekday, startsAt: classSchedules.startsAt, endsAt: classSchedules.endsAt, room: classSchedules.room, teacherName: users.name })
        .from(classSchedules)
        .innerJoin(schoolClasses, eq(classSchedules.classId, schoolClasses.id))
        .innerJoin(subjects, eq(classSchedules.subjectId, subjects.id))
        .leftJoin(users, eq(classSchedules.teacherId, users.id))
        .where(inArray(classSchedules.classId, classIds))
        .orderBy(asc(classSchedules.weekday), asc(classSchedules.startsAt))
    : [];
  const present = attendanceRows.filter(row => row.status === "presente").length;
  return {
    enrollments: currentEnrollments,
    grades: gradeRows,
    attendance: attendanceRows,
    activities: activityRows,
    schedule: scheduleRows,
    attendanceRate: attendanceRows.length ? Math.round((present / attendanceRows.length) * 100) : null,
  };
}

export async function getAcademicSettings() {
  const db = await requireDb();
  let settings = (await db.select().from(academicSettings).where(eq(academicSettings.id, 1)).limit(1))[0];
  if (!settings) {
    await db.insert(academicSettings).values({ id: 1, reportCardDownloadEnabled: false });
    settings = (await db.select().from(academicSettings).where(eq(academicSettings.id, 1)).limit(1))[0];
  }
  return settings;
}

export async function setReportCardDownloadEnabled(enabled: boolean, updatedBy: number) {
  const db = await requireDb();
  await db.insert(academicSettings).values({ id: 1, reportCardDownloadEnabled: enabled, updatedBy }).onDuplicateKeyUpdate({ set: { reportCardDownloadEnabled: enabled, updatedBy, updatedAt: new Date() } });
  return getAcademicSettings();
}

export async function getStudentReportCardSnapshot(studentId: number): Promise<ReportCardSnapshot> {
  const db = await requireDb();
  const enrollment = (await db
    .select({ classId: schoolClasses.id, className: schoolClasses.name, level: schoolClasses.level, schoolYear: schoolClasses.schoolYear, studentName: users.name, registrationCode: studentProfiles.registrationCode })
    .from(enrollments)
    .innerJoin(schoolClasses, eq(enrollments.classId, schoolClasses.id))
    .innerJoin(users, eq(enrollments.studentId, users.id))
    .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
    .where(and(eq(enrollments.studentId, studentId), eq(enrollments.status, "ativa")))
    .limit(1))[0];
  if (!enrollment) throw new Error("Você não possui matrícula ativa para emissão do boletim.");
  const gradeRows = await db
    .select({ subjectName: subjects.name, assessmentName: grades.assessmentName, term: grades.term, score: grades.score, maximumScore: grades.maximumScore, notes: grades.notes })
    .from(grades)
    .innerJoin(subjects, eq(grades.subjectId, subjects.id))
    .where(and(eq(grades.studentId, studentId), eq(grades.classId, enrollment.classId)))
    .orderBy(asc(subjects.name), asc(grades.term), asc(grades.assessmentName));
  return { classId: enrollment.classId, studentName: enrollment.studentName || "Aluno(a)", registrationCode: enrollment.registrationCode, className: enrollment.className, level: enrollment.level, schoolYear: enrollment.schoolYear, issuedAt: new Date().toISOString(), grades: gradeRows };
}

export async function createReportCardExport(input: { protocol: string; studentId: number; classId: number; snapshot: ReportCardSnapshot; snapshotHash: string; verificationCode: string }) {
  const db = await requireDb();
  const result = await db.insert(reportCardExports).values({ protocol: input.protocol, studentId: input.studentId, classId: input.classId, snapshotJson: JSON.stringify(input.snapshot), snapshotHash: input.snapshotHash, verificationCode: input.verificationCode });
  return { id: Number(result[0].insertId), protocol: input.protocol };
}

export async function getReportCardExportByCode(verificationCode: string) {
  const db = await requireDb();
  return (await db.select({ protocol: reportCardExports.protocol, snapshotHash: reportCardExports.snapshotHash, verificationCode: reportCardExports.verificationCode, createdAt: reportCardExports.createdAt, studentName: users.name, className: schoolClasses.name }).from(reportCardExports).innerJoin(users, eq(reportCardExports.studentId, users.id)).innerJoin(schoolClasses, eq(reportCardExports.classId, schoolClasses.id)).where(eq(reportCardExports.verificationCode, verificationCode)).limit(1))[0];
}

export type MaterialCategory = "licao" | "atividade" | "comunicado" | "apoio" | "outro";

const allowedMaterialMimeTypes = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
  "text/csv",
]);
const MAX_MATERIAL_SIZE = 8 * 1024 * 1024;

async function assertActiveClass(classId: number) {
  const db = await requireDb();
  const schoolClass = (await db.select({ id: schoolClasses.id }).from(schoolClasses).where(and(eq(schoolClasses.id, classId), eq(schoolClasses.isActive, true))).limit(1))[0];
  if (!schoolClass) throw new Error("A turma selecionada não está disponível.");
}

async function assertStudentEnrollment(studentId: number, classId: number) {
  const db = await requireDb();
  const enrollment = (await db.select({ id: enrollments.id }).from(enrollments).where(and(eq(enrollments.studentId, studentId), eq(enrollments.classId, classId), eq(enrollments.status, "ativa"))).limit(1))[0];
  if (!enrollment) throw new Error("Você não possui matrícula ativa nesta turma.");
}

export type NotificationType = "nova_atividade" | "nova_nota" | "novo_material" | "resposta_secretaria";

async function notifyStudentsInClass(classId: number, notification: {
  type: NotificationType;
  title: string;
  message: string;
  targetPath: string;
  entityType: string;
  entityId?: number;
}) {
  const db = await requireDb();
  const recipients = await db.select({ userId: enrollments.studentId }).from(enrollments).where(and(eq(enrollments.classId, classId), eq(enrollments.status, "ativa")));
  if (!recipients.length) return;
  await db.insert(userNotifications).values(recipients.map(recipient => ({
    userId: recipient.userId,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    targetPath: notification.targetPath,
    entityType: notification.entityType,
    entityId: notification.entityId ?? null,
  })));
}

export async function listUserNotifications(userId: number) {
  const db = await requireDb();
  const items = await db.select().from(userNotifications).where(eq(userNotifications.userId, userId)).orderBy(desc(userNotifications.createdAt)).limit(60);
  return { items, unreadCount: items.filter(item => !item.readAt).length };
}

export async function markUserNotificationRead(userId: number, notificationId: number) {
  const db = await requireDb();
  await db.update(userNotifications).set({ readAt: new Date() }).where(and(eq(userNotifications.id, notificationId), eq(userNotifications.userId, userId)));
  return { success: true } as const;
}

export async function markAllUserNotificationsRead(userId: number) {
  const db = await requireDb();
  await db.update(userNotifications).set({ readAt: new Date() }).where(and(eq(userNotifications.userId, userId), isNull(userNotifications.readAt)));
  return { success: true } as const;
}

export async function getSystemMaintenanceStatus() {
  const db = await requireDb();
  const setting = (await db.select().from(systemSettings).where(eq(systemSettings.id, 1)).limit(1))[0];
  return {
    enabled: setting?.maintenanceEnabled ?? false,
    message: setting?.maintenanceMessage || "Estamos realizando uma atualização programada. Tente novamente em alguns instantes.",
    updatedAt: setting?.updatedAt ?? null,
  };
}

export async function setSystemMaintenanceStatus(input: { enabled: boolean; message?: string; updatedBy: number }) {
  const db = await requireDb();
  const message = input.message?.trim() || null;
  await db.insert(systemSettings).values({ id: 1, maintenanceEnabled: input.enabled, maintenanceMessage: message, updatedBy: input.updatedBy }).onDuplicateKeyUpdate({ set: { maintenanceEnabled: input.enabled, maintenanceMessage: message, updatedBy: input.updatedBy, updatedAt: new Date() } });
  return getSystemMaintenanceStatus();
}

function decodeMaterialFile(fileBase64: string, mimeType: string) {
  if (!allowedMaterialMimeTypes.has(mimeType)) throw new Error("Este tipo de arquivo não é aceito. Envie PDF, documento, planilha, apresentação, imagem ou texto.");
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(fileBase64)) throw new Error("O arquivo enviado é inválido.");
  const buffer = Buffer.from(fileBase64, "base64");
  if (!buffer.length || buffer.length > MAX_MATERIAL_SIZE) throw new Error("O arquivo deve ter até 8 MB.");
  return buffer;
}

function safeMaterialFilename(originalName: string) {
  const normalized = originalName.trim().replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/-+/g, "-");
  if (!normalized || normalized.length > 255) throw new Error("Informe um nome de arquivo válido.");
  return normalized;
}

export async function createClassMaterial(input: {
  authorId: number;
  authorRole: "admin" | "professor";
  title: string;
  description?: string;
  classId: number;
  subjectId?: number;
  category: MaterialCategory;
  originalName: string;
  mimeType: string;
  fileBase64: string;
  dueAt?: Date;
  isPublished: boolean;
}) {
  if (input.authorRole === "professor") {
    if (!input.subjectId) throw new Error("Selecione uma disciplina atribuída para publicar o material.");
    await assertTeacherAssignment(input.authorId, input.subjectId);
  }
  await assertActiveClass(input.classId);
  if (input.authorRole === "professor" && input.category === "licao" && !input.dueAt) throw new Error("Informe o prazo de entrega para publicar uma lição.");
  const file = decodeMaterialFile(input.fileBase64, input.mimeType);
  const originalName = safeMaterialFilename(input.originalName);
  const storage = await storagePut(`class-materials/${input.classId}/${Date.now()}-${originalName}`, file, input.mimeType);
  const db = await requireDb();
  const result = await db.insert(classMaterials).values({
    title: input.title.trim(),
    description: input.description?.trim() || null,
    classId: input.classId,
    subjectId: input.subjectId ?? null,
    authorId: input.authorId,
    category: input.category,
    storageKey: storage.key,
    originalName,
    mimeType: input.mimeType,
    fileSize: file.length,
    dueAt: input.dueAt ?? null,
    isPublished: input.isPublished,
    publishedAt: input.isPublished ? new Date() : null,
  });
  const id = Number(result[0].insertId);
  if (input.isPublished) {
    await notifyStudentsInClass(input.classId, {
      type: "novo_material",
      title: "Professor publicou um arquivo",
      message: input.title.trim(),
      targetPath: "/portal/aluno/materiais",
      entityType: "class_material",
      entityId: id,
    });
  }
  return { id };
}

const materialProjection = {
  id: classMaterials.id,
  title: classMaterials.title,
  description: classMaterials.description,
  classId: classMaterials.classId,
  className: schoolClasses.name,
  subjectId: classMaterials.subjectId,
  subjectName: subjects.name,
  authorId: classMaterials.authorId,
  authorName: users.name,
  category: classMaterials.category,
  originalName: classMaterials.originalName,
  mimeType: classMaterials.mimeType,
  fileSize: classMaterials.fileSize,
  dueAt: classMaterials.dueAt,
  isPublished: classMaterials.isPublished,
  publishedAt: classMaterials.publishedAt,
  createdAt: classMaterials.createdAt,
};

export async function listAdminMaterials() {
  const db = await requireDb();
  return db.select(materialProjection).from(classMaterials).innerJoin(schoolClasses, eq(classMaterials.classId, schoolClasses.id)).leftJoin(subjects, eq(classMaterials.subjectId, subjects.id)).innerJoin(users, eq(classMaterials.authorId, users.id)).orderBy(desc(classMaterials.createdAt));
}

export async function listTeacherMaterials(teacherId: number) {
  const db = await requireDb();
  return db.select(materialProjection).from(classMaterials).innerJoin(schoolClasses, eq(classMaterials.classId, schoolClasses.id)).leftJoin(subjects, eq(classMaterials.subjectId, subjects.id)).innerJoin(users, eq(classMaterials.authorId, users.id)).where(eq(classMaterials.authorId, teacherId)).orderBy(desc(classMaterials.createdAt));
}

export async function listStudentMaterials(studentId: number) {
  const db = await requireDb();
  return db.select(materialProjection).from(classMaterials).innerJoin(enrollments, eq(classMaterials.classId, enrollments.classId)).innerJoin(schoolClasses, eq(classMaterials.classId, schoolClasses.id)).leftJoin(subjects, eq(classMaterials.subjectId, subjects.id)).innerJoin(users, eq(classMaterials.authorId, users.id)).where(and(eq(enrollments.studentId, studentId), eq(enrollments.status, "ativa"), eq(classMaterials.isPublished, true))).orderBy(desc(classMaterials.publishedAt));
}

export async function deleteClassMaterial(materialId: number, requester: { id: number; role: "admin" | "professor" }) {
  const db = await requireDb();
  const material = (await db.select({ id: classMaterials.id, authorId: classMaterials.authorId }).from(classMaterials).where(eq(classMaterials.id, materialId)).limit(1))[0];
  if (!material) throw new Error("Material não encontrado.");
  if (requester.role === "professor" && material.authorId !== requester.id) throw new Error("Você só pode excluir materiais enviados por sua própria conta.");
  await db.delete(classMaterials).where(eq(classMaterials.id, materialId));
}

export async function getMaterialDownloadUrl(materialId: number, requester: { id: number; role: "admin" | "professor" | "aluno" }) {
  const db = await requireDb();
  const material = (await db.select({ id: classMaterials.id, classId: classMaterials.classId, authorId: classMaterials.authorId, storageKey: classMaterials.storageKey, isPublished: classMaterials.isPublished }).from(classMaterials).where(eq(classMaterials.id, materialId)).limit(1))[0];
  if (!material) throw new Error("Material não encontrado.");
  if (requester.role === "professor" && material.authorId !== requester.id) throw new Error("Você não tem acesso a este material.");
  if (requester.role === "aluno") {
    if (!material.isPublished) throw new Error("Este material ainda não foi publicado.");
    await assertStudentEnrollment(requester.id, material.classId);
  }
  return { url: await storageGetSignedUrl(material.storageKey) };
}

export type OnlineQuestionInput = {
  questionType: "multipla_escolha" | "resposta_curta" | "dissertativa";
  prompt: string;
  options?: string[];
  answerKey?: string;
  weight: number;
};

type AssessmentAuthorRole = "admin" | "professor";

function parseQuestionOptions(optionsJson: string | null) {
  if (!optionsJson) return [] as string[];
  try {
    const parsed = JSON.parse(optionsJson);
    return Array.isArray(parsed) && parsed.every(option => typeof option === "string") ? parsed : [];
  } catch {
    return [] as string[];
  }
}

function validateQuestionInput(question: OnlineQuestionInput, position: number) {
  if (question.prompt.trim().length < 3 || question.prompt.trim().length > 7000) throw new Error(`A pergunta ${position} é inválida.`);
  if (!Number.isFinite(question.weight) || question.weight <= 0 || question.weight > 1000) throw new Error(`O peso da pergunta ${position} é inválido.`);
  if (question.questionType === "multipla_escolha") {
    if (!question.options || question.options.length < 2 || question.options.length > 8 || question.options.some(option => option.trim().length < 1 || option.trim().length > 500)) throw new Error(`A pergunta ${position} precisa ter entre duas e oito opções.`);
    if (!question.answerKey || !question.options.some(option => option.trim() === question.answerKey?.trim())) throw new Error(`Defina a resposta correta da pergunta ${position}.`);
  }
}

async function assertAssessmentAuthor(authorId: number, authorRole: AssessmentAuthorRole, classId: number, subjectId: number) {
  if (authorRole === "professor") await assertTeacherAssignment(authorId, subjectId);
  await assertActiveClass(classId);
  const db = await requireDb();
  const subject = (await db.select({ id: subjects.id }).from(subjects).where(and(eq(subjects.id, subjectId), eq(subjects.isActive, true))).limit(1))[0];
  if (!subject) throw new Error("A disciplina selecionada não está disponível.");
}

export async function createOnlineAssessment(input: {
  authorId: number;
  authorRole: AssessmentAuthorRole;
  title: string;
  instructions: string;
  classId: number;
  subjectId: number;
  opensAt: Date;
  closesAt: Date;
  durationMinutes: number;
  maximumScore: number;
  isPublished: boolean;
  questions: OnlineQuestionInput[];
}) {
  if (input.opensAt >= input.closesAt) throw new Error("O encerramento precisa ocorrer depois da abertura da avaliação.");
  calculateAttemptDeadline(input.opensAt, input.closesAt, input.durationMinutes);
  if (!Number.isFinite(input.maximumScore) || input.maximumScore <= 0 || input.maximumScore > 1000) throw new Error("A nota máxima é inválida.");
  if (!input.questions.length || input.questions.length > 40) throw new Error("A avaliação deve ter entre uma e quarenta perguntas.");
  input.questions.forEach((question, index) => validateQuestionInput(question, index + 1));
  await assertAssessmentAuthor(input.authorId, input.authorRole, input.classId, input.subjectId);
  const db = await requireDb();
  const created = await db.insert(onlineAssessments).values({
    title: input.title.trim(),
    instructions: input.instructions.trim(),
    classId: input.classId,
    subjectId: input.subjectId,
    authorId: input.authorId,
    opensAt: input.opensAt,
    closesAt: input.closesAt,
    durationMinutes: input.durationMinutes,
    maximumScore: String(input.maximumScore.toFixed(2)),
    isPublished: input.isPublished,
    publishedAt: input.isPublished ? new Date() : null,
  });
  const assessmentId = Number(created[0].insertId);
  await db.insert(onlineAssessmentQuestions).values(input.questions.map((question, index) => ({
    assessmentId,
    questionType: question.questionType,
    prompt: question.prompt.trim(),
    optionsJson: question.questionType === "multipla_escolha" ? JSON.stringify(question.options?.map(option => option.trim())) : null,
    answerKey: question.questionType === "multipla_escolha" ? question.answerKey?.trim() || null : null,
    weight: String(question.weight.toFixed(2)),
    position: index + 1,
  })));
  return { id: assessmentId };
}

const assessmentProjection = {
  id: onlineAssessments.id,
  title: onlineAssessments.title,
  instructions: onlineAssessments.instructions,
  classId: onlineAssessments.classId,
  className: schoolClasses.name,
  subjectId: onlineAssessments.subjectId,
  subjectName: subjects.name,
  authorId: onlineAssessments.authorId,
  authorName: users.name,
  opensAt: onlineAssessments.opensAt,
  closesAt: onlineAssessments.closesAt,
  durationMinutes: onlineAssessments.durationMinutes,
  maximumScore: onlineAssessments.maximumScore,
  isPublished: onlineAssessments.isPublished,
  publishedAt: onlineAssessments.publishedAt,
  createdAt: onlineAssessments.createdAt,
};

export async function listAdminOnlineAssessments() {
  const db = await requireDb();
  return db.select(assessmentProjection).from(onlineAssessments).innerJoin(schoolClasses, eq(onlineAssessments.classId, schoolClasses.id)).innerJoin(subjects, eq(onlineAssessments.subjectId, subjects.id)).innerJoin(users, eq(onlineAssessments.authorId, users.id)).orderBy(desc(onlineAssessments.createdAt));
}

export async function listTeacherOnlineAssessments(teacherId: number) {
  const db = await requireDb();
  return db.select(assessmentProjection).from(onlineAssessments).innerJoin(schoolClasses, eq(onlineAssessments.classId, schoolClasses.id)).innerJoin(subjects, eq(onlineAssessments.subjectId, subjects.id)).innerJoin(users, eq(onlineAssessments.authorId, users.id)).where(eq(onlineAssessments.authorId, teacherId)).orderBy(desc(onlineAssessments.createdAt));
}

export async function listStudentOnlineAssessments(studentId: number) {
  const db = await requireDb();
  const assessments = await db.select(assessmentProjection).from(onlineAssessments).innerJoin(enrollments, eq(onlineAssessments.classId, enrollments.classId)).innerJoin(schoolClasses, eq(onlineAssessments.classId, schoolClasses.id)).innerJoin(subjects, eq(onlineAssessments.subjectId, subjects.id)).innerJoin(users, eq(onlineAssessments.authorId, users.id)).where(and(eq(enrollments.studentId, studentId), eq(enrollments.status, "ativa"), eq(onlineAssessments.isPublished, true))).orderBy(asc(onlineAssessments.opensAt));
  const attempts = await db.select({ assessmentId: onlineAssessmentAttempts.assessmentId, id: onlineAssessmentAttempts.id, status: onlineAssessmentAttempts.status, startedAt: onlineAssessmentAttempts.startedAt, deadlineAt: onlineAssessmentAttempts.deadlineAt, submittedAt: onlineAssessmentAttempts.submittedAt, finalScore: onlineAssessmentAttempts.finalScore }).from(onlineAssessmentAttempts).where(eq(onlineAssessmentAttempts.studentId, studentId));
  const attemptsByAssessment = new Map(attempts.map(attempt => [attempt.assessmentId, attempt]));
  return assessments.map(assessment => ({ ...assessment, attempt: attemptsByAssessment.get(assessment.id) || null }));
}

async function getAssessmentQuestions(assessmentId: number) {
  const db = await requireDb();
  return db.select().from(onlineAssessmentQuestions).where(eq(onlineAssessmentQuestions.assessmentId, assessmentId)).orderBy(asc(onlineAssessmentQuestions.position));
}

async function expireOrSubmitAttempt(attemptId: number, status: "expirada" | "enviada") {
  const db = await requireDb();
  const attempt = (await db.select().from(onlineAssessmentAttempts).where(eq(onlineAssessmentAttempts.id, attemptId)).limit(1))[0];
  if (!attempt || attempt.status !== "em_andamento") return attempt;
  const [questions, answerRows] = await Promise.all([
    getAssessmentQuestions(attempt.assessmentId),
    db.select().from(onlineAssessmentAnswers).where(eq(onlineAssessmentAnswers.attemptId, attemptId)),
  ]);
  const answerMap = new Map(answerRows.map(answer => [answer.questionId, answer.answerText || ""]));
  const scoringQuestions: AssessmentQuestionForScoring[] = questions.map(question => ({ id: question.id, questionType: question.questionType, answerKey: question.answerKey, weight: Number(question.weight) }));
  const scoring = scoreAutomaticAnswers(scoringQuestions, answerMap);
  for (const answer of answerRows) {
    const automaticCorrect = scoring.correctness.get(answer.questionId);
    await db.update(onlineAssessmentAnswers).set({ automaticCorrect }).where(eq(onlineAssessmentAnswers.id, answer.id));
  }
  await db.update(onlineAssessmentAttempts).set({ status, submittedAt: new Date(), automaticScore: String(scoring.score.toFixed(2)), finalScore: String(scoring.score.toFixed(2)) }).where(eq(onlineAssessmentAttempts.id, attemptId));
  return (await db.select().from(onlineAssessmentAttempts).where(eq(onlineAssessmentAttempts.id, attemptId)).limit(1))[0];
}

export async function startOnlineAssessmentAttempt(assessmentId: number, studentId: number) {
  const db = await requireDb();
  const assessment = (await db.select().from(onlineAssessments).where(eq(onlineAssessments.id, assessmentId)).limit(1))[0];
  const now = new Date();
  if (!assessment || !assessment.isPublished) throw new Error("Avaliação não disponível.");
  if (now < assessment.opensAt || now >= assessment.closesAt) throw new Error("Esta avaliação não está disponível neste horário.");
  await assertStudentEnrollment(studentId, assessment.classId);
  const existing = (await db.select().from(onlineAssessmentAttempts).where(and(eq(onlineAssessmentAttempts.assessmentId, assessmentId), eq(onlineAssessmentAttempts.studentId, studentId))).limit(1))[0];
  if (existing) {
    if (existing.status === "em_andamento" && isAttemptExpired(existing.deadlineAt, now)) await expireOrSubmitAttempt(existing.id, "expirada");
    else if (existing.status === "em_andamento") return getStudentAttempt(assessmentId, studentId);
    else throw new Error("Você já utilizou a única tentativa permitida para esta avaliação.");
  }
  const deadlineAt = calculateAttemptDeadline(now, assessment.closesAt, assessment.durationMinutes);
  await db.insert(onlineAssessmentAttempts).values({ assessmentId, studentId, classId: assessment.classId, startedAt: now, deadlineAt });
  return getStudentAttempt(assessmentId, studentId);
}

export async function getStudentAttempt(assessmentId: number, studentId: number) {
  const db = await requireDb();
  const attempt = (await db.select().from(onlineAssessmentAttempts).where(and(eq(onlineAssessmentAttempts.assessmentId, assessmentId), eq(onlineAssessmentAttempts.studentId, studentId))).limit(1))[0];
  if (!attempt) throw new Error("Inicie a avaliação para acessar as perguntas.");
  if (attempt.status === "em_andamento" && isAttemptExpired(attempt.deadlineAt)) {
    await expireOrSubmitAttempt(attempt.id, "expirada");
    throw new Error("O tempo desta avaliação terminou e as respostas foram enviadas automaticamente.");
  }
  const [assessment, questions, answers] = await Promise.all([
    db.select({ id: onlineAssessments.id, title: onlineAssessments.title, instructions: onlineAssessments.instructions, durationMinutes: onlineAssessments.durationMinutes, maximumScore: onlineAssessments.maximumScore }).from(onlineAssessments).where(eq(onlineAssessments.id, assessmentId)).limit(1),
    getAssessmentQuestions(assessmentId),
    db.select({ questionId: onlineAssessmentAnswers.questionId, answerText: onlineAssessmentAnswers.answerText, manualScore: onlineAssessmentAnswers.manualScore, feedback: onlineAssessmentAnswers.feedback }).from(onlineAssessmentAnswers).where(eq(onlineAssessmentAnswers.attemptId, attempt.id)),
  ]);
  return {
    assessment: assessment[0],
    attempt,
    questions: questions.map(question => ({ id: question.id, questionType: question.questionType, prompt: question.prompt, options: parseQuestionOptions(question.optionsJson), weight: question.weight, position: question.position })),
    answers,
  };
}

export async function saveOnlineAssessmentAnswers(input: { assessmentId: number; studentId: number; answers: Array<{ questionId: number; answerText: string }> }) {
  const db = await requireDb();
  const attempt = (await db.select().from(onlineAssessmentAttempts).where(and(eq(onlineAssessmentAttempts.assessmentId, input.assessmentId), eq(onlineAssessmentAttempts.studentId, input.studentId))).limit(1))[0];
  if (!attempt || attempt.status !== "em_andamento") throw new Error("Esta tentativa não está disponível para alterações.");
  if (isAttemptExpired(attempt.deadlineAt)) {
    await expireOrSubmitAttempt(attempt.id, "expirada");
    throw new Error("O tempo desta avaliação terminou e as respostas foram enviadas automaticamente.");
  }
  const questions = await getAssessmentQuestions(input.assessmentId);
  const allowedQuestionIds = new Set(questions.map(question => question.id));
  if (input.answers.some(answer => !allowedQuestionIds.has(answer.questionId) || answer.answerText.length > 7000)) throw new Error("Uma ou mais respostas são inválidas.");
  for (const answer of input.answers) {
    await db.insert(onlineAssessmentAnswers).values({ attemptId: attempt.id, questionId: answer.questionId, answerText: answer.answerText.trim() }).onDuplicateKeyUpdate({ set: { answerText: answer.answerText.trim() } });
  }
  return { saved: input.answers.length };
}

export async function submitOnlineAssessmentAttempt(assessmentId: number, studentId: number) {
  const db = await requireDb();
  const attempt = (await db.select().from(onlineAssessmentAttempts).where(and(eq(onlineAssessmentAttempts.assessmentId, assessmentId), eq(onlineAssessmentAttempts.studentId, studentId))).limit(1))[0];
  if (!attempt || attempt.status !== "em_andamento") throw new Error("Esta tentativa não está disponível para envio.");
  return expireOrSubmitAttempt(attempt.id, isAttemptExpired(attempt.deadlineAt) ? "expirada" : "enviada");
}

export async function listTeacherAssessmentAttempts(assessmentId: number, teacherId: number) {
  const db = await requireDb();
  const assessment = (await db.select({ id: onlineAssessments.id, classId: onlineAssessments.classId, subjectId: onlineAssessments.subjectId }).from(onlineAssessments).where(and(eq(onlineAssessments.id, assessmentId), eq(onlineAssessments.authorId, teacherId))).limit(1))[0];
  if (!assessment) throw new Error("Avaliação não encontrada ou sem permissão de consulta.");
  await assertTeacherAssignment(teacherId, assessment.subjectId);
  return db.select({ id: onlineAssessmentAttempts.id, studentId: onlineAssessmentAttempts.studentId, studentName: users.name, registrationCode: studentProfiles.registrationCode, status: onlineAssessmentAttempts.status, startedAt: onlineAssessmentAttempts.startedAt, deadlineAt: onlineAssessmentAttempts.deadlineAt, submittedAt: onlineAssessmentAttempts.submittedAt, automaticScore: onlineAssessmentAttempts.automaticScore, manualScore: onlineAssessmentAttempts.manualScore, finalScore: onlineAssessmentAttempts.finalScore }).from(onlineAssessmentAttempts).innerJoin(users, eq(onlineAssessmentAttempts.studentId, users.id)).leftJoin(studentProfiles, eq(studentProfiles.userId, users.id)).where(eq(onlineAssessmentAttempts.assessmentId, assessmentId)).orderBy(asc(users.name));
}

export async function getOnlineAssessmentAttemptForReview(attemptId: number, reviewerId: number, reviewerRole: AssessmentAuthorRole) {
  const db = await requireDb();
  const attempt = (await db.select({ id: onlineAssessmentAttempts.id, assessmentId: onlineAssessmentAttempts.assessmentId, status: onlineAssessmentAttempts.status, automaticScore: onlineAssessmentAttempts.automaticScore, manualScore: onlineAssessmentAttempts.manualScore, finalScore: onlineAssessmentAttempts.finalScore, studentName: users.name, registrationCode: studentProfiles.registrationCode }).from(onlineAssessmentAttempts).innerJoin(users, eq(onlineAssessmentAttempts.studentId, users.id)).leftJoin(studentProfiles, eq(studentProfiles.userId, users.id)).where(eq(onlineAssessmentAttempts.id, attemptId)).limit(1))[0];
  if (!attempt) throw new Error("Tentativa não encontrada.");
  const assessment = (await db.select().from(onlineAssessments).where(eq(onlineAssessments.id, attempt.assessmentId)).limit(1))[0];
  if (!assessment) throw new Error("Avaliação não encontrada.");
  if (reviewerRole === "professor") {
    if (assessment.authorId !== reviewerId) throw new Error("Você não tem permissão para consultar esta tentativa.");
    await assertTeacherAssignment(reviewerId, assessment.subjectId);
  }
  const [questions, answers] = await Promise.all([getAssessmentQuestions(assessment.id), db.select().from(onlineAssessmentAnswers).where(eq(onlineAssessmentAnswers.attemptId, attempt.id))]);
  const answersByQuestion = new Map(answers.map(answer => [answer.questionId, answer]));
  return {
    assessment: { id: assessment.id, title: assessment.title, maximumScore: assessment.maximumScore },
    attempt,
    questions: questions.map(question => {
      const answer = answersByQuestion.get(question.id);
      return { id: question.id, questionType: question.questionType, prompt: question.prompt, weight: question.weight, answerText: answer?.answerText || "", automaticCorrect: answer?.automaticCorrect ?? null, manualScore: answer?.manualScore ?? null, feedback: answer?.feedback ?? null };
    }),
  };
}

export async function reviewOnlineAssessmentAttempt(input: { attemptId: number; reviewerId: number; reviewerRole: AssessmentAuthorRole; answers: Array<{ questionId: number; manualScore: number; feedback?: string }> }) {
  const db = await requireDb();
  const attempt = (await db.select().from(onlineAssessmentAttempts).where(eq(onlineAssessmentAttempts.id, input.attemptId)).limit(1))[0];
  if (!attempt || !["enviada", "expirada", "corrigida"].includes(attempt.status)) throw new Error("A tentativa não está disponível para correção.");
  const assessment = (await db.select().from(onlineAssessments).where(eq(onlineAssessments.id, attempt.assessmentId)).limit(1))[0];
  if (!assessment) throw new Error("Avaliação não encontrada.");
  if (input.reviewerRole === "professor") {
    if (assessment.authorId !== input.reviewerId) throw new Error("Você não tem permissão para corrigir esta avaliação.");
    await assertTeacherAssignment(input.reviewerId, assessment.subjectId);
  }
  const questions = await getAssessmentQuestions(assessment.id);
  const questionsById = new Map(questions.map(question => [question.id, question]));
  let manualTotal = 0;
  for (const answer of input.answers) {
    const question = questionsById.get(answer.questionId);
    if (!question || question.questionType === "multipla_escolha" || !Number.isFinite(answer.manualScore) || answer.manualScore < 0 || answer.manualScore > Number(question.weight) || (answer.feedback?.length || 0) > 3000) throw new Error("Uma das correções informadas é inválida.");
    manualTotal += answer.manualScore;
    await db.insert(onlineAssessmentAnswers).values({ attemptId: attempt.id, questionId: answer.questionId, manualScore: String(answer.manualScore.toFixed(2)), feedback: answer.feedback?.trim() || null }).onDuplicateKeyUpdate({ set: { manualScore: String(answer.manualScore.toFixed(2)), feedback: answer.feedback?.trim() || null } });
  }
  const existingManual = await db.select({ manualScore: onlineAssessmentAnswers.manualScore }).from(onlineAssessmentAnswers).where(eq(onlineAssessmentAnswers.attemptId, attempt.id));
  const persistedManualTotal = existingManual.reduce((total, answer) => total + Number(answer.manualScore || 0), 0);
  const automaticTotal = Number(attempt.automaticScore || 0);
  await db.update(onlineAssessmentAttempts).set({ status: "corrigida", manualScore: String(persistedManualTotal.toFixed(2)), finalScore: String((automaticTotal + persistedManualTotal).toFixed(2)), reviewedBy: input.reviewerId }).where(eq(onlineAssessmentAttempts.id, attempt.id));
  return { automaticScore: automaticTotal, manualScore: persistedManualTotal, finalScore: automaticTotal + persistedManualTotal };
}

type SupportRequesterRole = "aluno" | "secretaria" | "admin";
export type SupportCategory = "academico" | "financeiro" | "documentacao" | "acesso" | "pedagogico" | "outro";
export type SupportAttachmentInput = { originalName: string; mimeType: string; fileBase64: string };

function createSupportProtocol() {
  return `CEED-${new Date().getFullYear()}-${crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

async function getSupportTicket(ticketId: number) {
  const db = await requireDb();
  return (await db.select().from(supportTickets).where(eq(supportTickets.id, ticketId)).limit(1))[0];
}

async function assertSupportTicketAccess(ticketId: number, requesterId: number, requesterRole: SupportRequesterRole) {
  const ticket = await getSupportTicket(ticketId);
  if (!ticket) throw new Error("Chamado não encontrado.");
  if (requesterRole === "aluno" && ticket.studentId !== requesterId) throw new Error("Você não tem acesso a este chamado.");
  return ticket;
}

async function persistSupportAttachment(messageId: number, attachment: SupportAttachmentInput) {
  const buffer = decodeMaterialFile(attachment.fileBase64, attachment.mimeType);
  const originalName = safeMaterialFilename(attachment.originalName);
  const storage = await storagePut(`support-tickets/${messageId}/${Date.now()}-${originalName}`, buffer, attachment.mimeType);
  const db = await requireDb();
  await db.insert(supportMessageAttachments).values({ messageId, storageKey: storage.key, originalName, mimeType: attachment.mimeType, fileSize: buffer.length });
}

async function getTicketUnreadCount(ticketId: number, viewerId: number) {
  const db = await requireDb();
  const result = await db.select({ total: count() }).from(supportMessages).where(and(eq(supportMessages.ticketId, ticketId), isNull(supportMessages.readAt), ne(supportMessages.senderId, viewerId)));
  return Number(result[0]?.total || 0);
}

export async function openSupportTicket(input: { studentId: number; classId?: number; subject: string; openingMessage: string; category?: SupportCategory; attachment?: SupportAttachmentInput }) {
  if (input.classId) await assertStudentEnrollment(input.studentId, input.classId);
  const db = await requireDb();
  const protocol = createSupportProtocol();
  const result = await db.insert(supportTickets).values({ protocol, studentId: input.studentId, classId: input.classId ?? null, subject: input.subject.trim(), category: input.category || "outro", status: "aberto", lastMessageAt: new Date() });
  const ticketId = Number(result[0].insertId);
  const message = await db.insert(supportMessages).values({ ticketId, senderId: input.studentId, body: input.openingMessage.trim() || null });
  if (input.attachment) await persistSupportAttachment(Number(message[0].insertId), input.attachment);
  return { id: ticketId, protocol };
}

export async function listStudentSupportTickets(studentId: number) {
  const db = await requireDb();
  const ratings = supportRatings;
  const tickets = await db.select({ id: supportTickets.id, protocol: supportTickets.protocol, subject: supportTickets.subject, category: supportTickets.category, status: supportTickets.status, openedAt: supportTickets.openedAt, lastMessageAt: supportTickets.lastMessageAt, closedAt: supportTickets.closedAt, className: schoolClasses.name, ratingScore: ratings.score }).from(supportTickets).leftJoin(schoolClasses, eq(supportTickets.classId, schoolClasses.id)).leftJoin(ratings, eq(ratings.ticketId, supportTickets.id)).where(eq(supportTickets.studentId, studentId)).orderBy(desc(supportTickets.lastMessageAt));
  return Promise.all(tickets.map(async ticket => ({ ...ticket, unreadCount: await getTicketUnreadCount(ticket.id, studentId) })));
}

export async function listSecretarySupportTickets(viewerId: number, status?: "aberto" | "em_atendimento" | "encerrado") {
  const db = await requireDb();
  const rating = supportRatings;
  const condition = status ? eq(supportTickets.status, status) : undefined;
  const tickets = await db.select({ id: supportTickets.id, protocol: supportTickets.protocol, subject: supportTickets.subject, category: supportTickets.category, status: supportTickets.status, studentId: supportTickets.studentId, studentName: users.name, registrationCode: studentProfiles.registrationCode, className: schoolClasses.name, assignedSecretaryId: supportTickets.assignedSecretaryId, openedAt: supportTickets.openedAt, lastMessageAt: supportTickets.lastMessageAt, closedAt: supportTickets.closedAt, ratingScore: rating.score }).from(supportTickets).innerJoin(users, eq(supportTickets.studentId, users.id)).leftJoin(studentProfiles, eq(studentProfiles.userId, users.id)).leftJoin(schoolClasses, eq(supportTickets.classId, schoolClasses.id)).leftJoin(rating, eq(rating.ticketId, supportTickets.id)).where(condition).orderBy(desc(supportTickets.lastMessageAt));
  return Promise.all(tickets.map(async ticket => ({ ...ticket, unreadCount: await getTicketUnreadCount(ticket.id, viewerId) })));
}

export async function getSupportConversation(ticketId: number, requesterId: number, requesterRole: SupportRequesterRole) {
  const db = await requireDb();
  const ticket = await assertSupportTicketAccess(ticketId, requesterId, requesterRole);
  const [messages, rating] = await Promise.all([
    db.select({ id: supportMessages.id, senderId: supportMessages.senderId, senderName: users.name, senderRole: users.role, body: supportMessages.body, createdAt: supportMessages.createdAt, readAt: supportMessages.readAt }).from(supportMessages).innerJoin(users, eq(supportMessages.senderId, users.id)).where(eq(supportMessages.ticketId, ticket.id)).orderBy(asc(supportMessages.createdAt)),
    db.select().from(supportRatings).where(eq(supportRatings.ticketId, ticket.id)).limit(1),
  ]);
  const attachments = messages.length ? await db.select().from(supportMessageAttachments).where(inArray(supportMessageAttachments.messageId, messages.map(message => message.id))) : [];
  const attachmentByMessage = new Map(attachments.map(attachment => [attachment.messageId, attachment]));
  await db.update(supportMessages).set({ readAt: new Date() }).where(and(eq(supportMessages.ticketId, ticket.id), isNull(supportMessages.readAt), ne(supportMessages.senderId, requesterId)));
  return { ticket, messages: messages.map(message => ({ ...message, attachment: attachmentByMessage.get(message.id) || null })), rating: rating[0] || null };
}

export async function getSupportAttachmentDownloadUrl(attachmentId: number, requester: { id: number; role: SupportRequesterRole }) {
  const db = await requireDb();
  const record = (await db.select({ storageKey: supportMessageAttachments.storageKey, originalName: supportMessageAttachments.originalName, ticketId: supportTickets.id, studentId: supportTickets.studentId }).from(supportMessageAttachments).innerJoin(supportMessages, eq(supportMessageAttachments.messageId, supportMessages.id)).innerJoin(supportTickets, eq(supportMessages.ticketId, supportTickets.id)).where(eq(supportMessageAttachments.id, attachmentId)).limit(1))[0];
  if (!record) throw new Error("Anexo não encontrado.");
  if (requester.role === "aluno" && record.studentId !== requester.id) throw new Error("Você não tem acesso a este anexo.");
  const url = await storageGetSignedUrl(record.storageKey);
  return { url, filename: record.originalName, ticketId: record.ticketId };
}

export async function sendSupportMessage(input: { ticketId: number; senderId: number; senderRole: "aluno" | "secretaria"; body?: string; attachment?: SupportAttachmentInput }) {
  const ticket = await assertSupportTicketAccess(input.ticketId, input.senderId, input.senderRole);
  if (ticket.status === "encerrado") throw new Error("Este chamado já foi encerrado pela Secretaria.");
  const body = input.body?.trim() || "";
  assertSupportMessageContent(body, Boolean(input.attachment));
  const db = await requireDb();
  const now = new Date();
  const message = await db.insert(supportMessages).values({ ticketId: ticket.id, senderId: input.senderId, body: body || null });
  if (input.attachment) await persistSupportAttachment(Number(message[0].insertId), input.attachment);
  if (input.senderRole === "secretaria") {
    await db.update(supportTickets).set({ status: "em_atendimento", assignedSecretaryId: input.senderId, firstResponseAt: ticket.firstResponseAt || now, lastMessageAt: now }).where(eq(supportTickets.id, ticket.id));
    await db.insert(userNotifications).values({ userId: ticket.studentId, type: "resposta_secretaria", title: "Secretaria respondeu seu chamado", message: ticket.subject, targetPath: "/portal/aluno/atendimento", entityType: "support_ticket", entityId: ticket.id });
  } else {
    await db.update(supportTickets).set({ lastMessageAt: now }).where(eq(supportTickets.id, ticket.id));
  }
  return { success: true } as const;
}

export async function closeSupportTicket(ticketId: number, secretaryId: number) {
  const ticket = await getSupportTicket(ticketId);
  if (!ticket) throw new Error("Chamado não encontrado.");
  if (ticket.status === "encerrado") throw new Error("Este chamado já está encerrado.");
  const db = await requireDb();
  const now = new Date();
  await db.update(supportTickets).set({ status: "encerrado", assignedSecretaryId: secretaryId, closedAt: now, lastMessageAt: now }).where(eq(supportTickets.id, ticket.id));
  return { success: true } as const;
}

export async function rateSupportTicket(input: { ticketId: number; studentId: number; score: number; comment?: string }) {
  const ticket = await assertSupportTicketAccess(input.ticketId, input.studentId, "aluno");
  if (ticket.status !== "encerrado") throw new Error("A avaliação ficará disponível após o encerramento pela Secretaria.");
  if (!Number.isInteger(input.score) || input.score < 0 || input.score > 5) throw new Error("Informe uma nota entre 0 e 5.");
  const db = await requireDb();
  await db.insert(supportRatings).values({ ticketId: ticket.id, studentId: input.studentId, score: input.score, comment: input.comment?.trim() || null }).onDuplicateKeyUpdate({ set: { score: input.score, comment: input.comment?.trim() || null } });
  return { success: true } as const;
}

export async function listClosedSupportTicketsForAdmin() {
  const db = await requireDb();
  return db.select({ id: supportTickets.id, protocol: supportTickets.protocol, subject: supportTickets.subject, studentId: supportTickets.studentId, studentName: users.name, registrationCode: studentProfiles.registrationCode, className: schoolClasses.name, openedAt: supportTickets.openedAt, firstResponseAt: supportTickets.firstResponseAt, closedAt: supportTickets.closedAt, ratingScore: supportRatings.score, ratingComment: supportRatings.comment, ratedAt: supportRatings.createdAt }).from(supportTickets).innerJoin(users, eq(supportTickets.studentId, users.id)).leftJoin(studentProfiles, eq(studentProfiles.userId, users.id)).leftJoin(schoolClasses, eq(supportTickets.classId, schoolClasses.id)).leftJoin(supportRatings, eq(supportRatings.ticketId, supportTickets.id)).where(eq(supportTickets.status, "encerrado")).orderBy(desc(supportTickets.closedAt));
}

export async function getSupportAdminMetrics() {
  const db = await requireDb();
  const [tickets, ratings] = await Promise.all([
    db.select({ status: supportTickets.status }).from(supportTickets),
    db.select({ score: supportRatings.score }).from(supportRatings),
  ]);
  const distribution = [0, 1, 2, 3, 4, 5].map(score => ({ score, count: ratings.filter(rating => rating.score === score).length }));
  const averageRating = ratings.length ? ratings.reduce((total, rating) => total + rating.score, 0) / ratings.length : null;
  return {
    total: tickets.length,
    open: tickets.filter(ticket => ticket.status === "aberto").length,
    inService: tickets.filter(ticket => ticket.status === "em_atendimento").length,
    closed: tickets.filter(ticket => ticket.status === "encerrado").length,
    ratingsCount: ratings.length,
    averageRating,
    distribution,
  };
}

export async function getClosedSupportHistorySnapshot() {
  const db = await requireDb();
  const tickets = await db.select({ id: supportTickets.id, protocol: supportTickets.protocol, subject: supportTickets.subject, category: supportTickets.category, studentName: users.name, registrationCode: studentProfiles.registrationCode, className: schoolClasses.name, openedAt: supportTickets.openedAt, closedAt: supportTickets.closedAt, ratingScore: supportRatings.score, ratingComment: supportRatings.comment }).from(supportTickets).innerJoin(users, eq(supportTickets.studentId, users.id)).leftJoin(studentProfiles, eq(studentProfiles.userId, users.id)).leftJoin(schoolClasses, eq(supportTickets.classId, schoolClasses.id)).leftJoin(supportRatings, eq(supportRatings.ticketId, supportTickets.id)).where(eq(supportTickets.status, "encerrado")).orderBy(desc(supportTickets.closedAt));
  const ticketIds = tickets.map(ticket => ticket.id);
  const messages = ticketIds.length ? await db.select({ ticketId: supportMessages.ticketId, senderName: users.name, senderRole: users.role, body: supportMessages.body, createdAt: supportMessages.createdAt }).from(supportMessages).innerJoin(users, eq(supportMessages.senderId, users.id)).where(inArray(supportMessages.ticketId, ticketIds)).orderBy(asc(supportMessages.createdAt)) : [];
  return { generatedAt: new Date(), tickets: tickets.map(ticket => ({ ...ticket, messages: messages.filter(message => message.ticketId === ticket.id).map(({ ticketId: _ticketId, ...message }) => message) })) };
}

export async function listSecretaryQuickReplies(includeInactive = true) {
  const db = await requireDb();
  const query = db.select({ id: supportQuickReplies.id, title: supportQuickReplies.title, content: supportQuickReplies.content, isActive: supportQuickReplies.isActive, createdAt: supportQuickReplies.createdAt, updatedAt: supportQuickReplies.updatedAt, createdByName: users.name }).from(supportQuickReplies).innerJoin(users, eq(supportQuickReplies.createdBy, users.id));
  return includeInactive ? query.orderBy(desc(supportQuickReplies.updatedAt)) : query.where(eq(supportQuickReplies.isActive, true)).orderBy(desc(supportQuickReplies.updatedAt));
}

export async function createSecretaryQuickReply(input: { title: string; content: string; secretaryId: number }) {
  const db = await requireDb();
  const result = await db.insert(supportQuickReplies).values({ title: input.title.trim(), content: input.content.trim(), createdBy: input.secretaryId, updatedBy: input.secretaryId });
  return { id: Number(result[0].insertId) };
}

export async function updateSecretaryQuickReply(input: { id: number; title: string; content: string; isActive: boolean; secretaryId: number }) {
  const db = await requireDb();
  const existing = (await db.select({ id: supportQuickReplies.id }).from(supportQuickReplies).where(eq(supportQuickReplies.id, input.id)).limit(1))[0];
  if (!existing) throw new Error("Resposta rápida não encontrada.");
  await db.update(supportQuickReplies).set({ title: input.title.trim(), content: input.content.trim(), isActive: input.isActive, updatedBy: input.secretaryId }).where(eq(supportQuickReplies.id, input.id));
  return { success: true } as const;
}

export async function deleteSecretaryQuickReply(id: number) {
  const db = await requireDb();
  const result = await db.delete(supportQuickReplies).where(eq(supportQuickReplies.id, id));
  if (!result[0].affectedRows) throw new Error("Resposta rápida não encontrada.");
  return { success: true } as const;
}

export async function createConversationExportRecord(input: { ticketId: number; exportedBy: number; snapshotHash: string; verificationCode: string }) {
  const db = await requireDb();
  await db.insert(conversationExports).values(input);
}

export async function getConversationExportByCode(verificationCode: string) {
  const db = await requireDb();
  return (await db.select().from(conversationExports).where(eq(conversationExports.verificationCode, verificationCode)).limit(1))[0];
}

export async function getConversationExportSnapshot(ticketId: number) {
  const db = await requireDb();
  const ticket = (await db.select({ id: supportTickets.id, protocol: supportTickets.protocol, subject: supportTickets.subject, status: supportTickets.status, studentName: users.name, registrationCode: studentProfiles.registrationCode, openedAt: supportTickets.openedAt, closedAt: supportTickets.closedAt, ratingScore: supportRatings.score, ratingComment: supportRatings.comment }).from(supportTickets).innerJoin(users, eq(supportTickets.studentId, users.id)).leftJoin(studentProfiles, eq(studentProfiles.userId, users.id)).leftJoin(supportRatings, eq(supportRatings.ticketId, supportTickets.id)).where(eq(supportTickets.id, ticketId)).limit(1))[0];
  if (!ticket || ticket.status !== "encerrado") throw new Error("Apenas conversas encerradas podem ser exportadas.");
  const messages = await db.select({ senderName: users.name, senderRole: users.role, body: supportMessages.body, createdAt: supportMessages.createdAt }).from(supportMessages).innerJoin(users, eq(supportMessages.senderId, users.id)).where(eq(supportMessages.ticketId, ticket.id)).orderBy(asc(supportMessages.createdAt));
  return { ...ticket, messages };
}

const toDocumentDate = (value: string | null) => value ? new Date(`${value}T12:00:00.000Z`) : null;

export async function createInstitutionalDocumentRecord(input: { protocol: string; snapshot: InstitutionalDocumentSnapshot; snapshotHash: string; verificationCode: string; createdBy: number }) {
  const db = await requireDb();
  const snapshotJson = JSON.stringify(input.snapshot);
  const result = await db.insert(institutionalDocuments).values({
    protocol: input.protocol,
    documentType: input.snapshot.documentType,
    title: input.snapshot.title,
    recipientName: input.snapshot.recipientName,
    guardianName: input.snapshot.guardianName,
    className: input.snapshot.className,
    issueDate: toDocumentDate(input.snapshot.issueDate)!,
    eventDate: toDocumentDate(input.snapshot.eventDate),
    place: input.snapshot.place,
    issuerName: input.snapshot.issuerName,
    subject: input.snapshot.subject,
    facts: input.snapshot.facts,
    legalBasis: input.snapshot.legalBasis,
    actionText: input.snapshot.actionText,
    startDate: toDocumentDate(input.snapshot.startDate),
    endInfo: input.snapshot.endInfo,
    notes: input.snapshot.notes,
    snapshotJson,
    snapshotHash: input.snapshotHash,
    verificationCode: input.verificationCode,
    createdBy: input.createdBy,
  });
  const id = Number(result[0].insertId);
  await db.insert(auditLogs).values({ actorId: input.createdBy, eventType: "institutional_document.issued", entityType: "institutional_document", entityId: id, metadataJson: JSON.stringify({ protocol: input.protocol, documentType: input.snapshot.documentType, snapshotHash: input.snapshotHash }) });
  return { id, protocol: input.protocol };
}

export async function listInstitutionalDocuments() {
  const db = await requireDb();
  return db.select({ id: institutionalDocuments.id, protocol: institutionalDocuments.protocol, documentType: institutionalDocuments.documentType, title: institutionalDocuments.title, recipientName: institutionalDocuments.recipientName, issueDate: institutionalDocuments.issueDate, issuerName: institutionalDocuments.issuerName, createdAt: institutionalDocuments.createdAt, createdByName: users.name }).from(institutionalDocuments).innerJoin(users, eq(institutionalDocuments.createdBy, users.id)).orderBy(desc(institutionalDocuments.createdAt));
}

export async function getInstitutionalDocumentForExport(id: number) {
  const db = await requireDb();
  const record = (await db.select({ id: institutionalDocuments.id, protocol: institutionalDocuments.protocol, snapshotJson: institutionalDocuments.snapshotJson, snapshotHash: institutionalDocuments.snapshotHash, verificationCode: institutionalDocuments.verificationCode }).from(institutionalDocuments).where(eq(institutionalDocuments.id, id)).limit(1))[0];
  if (!record) throw new Error("Documento institucional não encontrado.");
  return { ...record, snapshot: JSON.parse(record.snapshotJson) as InstitutionalDocumentSnapshot };
}

export async function getInstitutionalDocumentVerification(verificationCode: string) {
  const db = await requireDb();
  return (await db.select({ protocol: institutionalDocuments.protocol, title: institutionalDocuments.title, documentType: institutionalDocuments.documentType, snapshotHash: institutionalDocuments.snapshotHash, verificationCode: institutionalDocuments.verificationCode, createdAt: institutionalDocuments.createdAt }).from(institutionalDocuments).where(eq(institutionalDocuments.verificationCode, verificationCode)).limit(1))[0];
}
