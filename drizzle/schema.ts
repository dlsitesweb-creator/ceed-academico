import {
  boolean,
  date,
  decimal,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

export const roleValues = ["admin", "professor", "aluno", "secretaria"] as const;

/**
 * Contas locais do portal acadêmico. Senhas são persistidas apenas como hash criptográfico.
 */
export const users = mysqlTable(
  "users",
  {
    id: int("id").autoincrement().primaryKey(),
    openId: varchar("openId", { length: 64 }).notNull().unique(),
    username: varchar("username", { length: 64 }).unique(),
    passwordHash: varchar("passwordHash", { length: 255 }),
    name: text("name"),
    email: varchar("email", { length: 320 }),
    loginMethod: varchar("loginMethod", { length: 64 }),
    role: mysqlEnum("role", roleValues).default("aluno").notNull(),
    isActive: boolean("isActive").default(true).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
    lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
  },
  table => [uniqueIndex("users_email_unique").on(table.email), index("users_role_idx").on(table.role)],
);

/**
 * Pré-cadastros vinculam nome, e-mail e papel à primeira autenticação OAuth
 * do mesmo endereço. Dessa forma, a gestão de acesso não exige senha local.
 */
export const accessInvites = mysqlTable(
  "access_invites",
  {
    id: int("id").autoincrement().primaryKey(),
    fullName: varchar("fullName", { length: 180 }).notNull(),
    email: varchar("email", { length: 320 }).notNull(),
    role: mysqlEnum("role", ["professor", "aluno"]).notNull(),
    registrationCode: varchar("registrationCode", { length: 64 }),
    status: mysqlEnum("status", ["pendente", "vinculado", "revogado"]).default("pendente").notNull(),
    createdBy: int("createdBy").notNull().references(() => users.id),
    linkedUserId: int("linkedUserId").references(() => users.id),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [uniqueIndex("access_invites_email_unique").on(table.email), index("access_invites_status_idx").on(table.status)],
);

export const teacherProfiles = mysqlTable(
  "teacher_profiles",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().unique().references(() => users.id),
    employeeCode: varchar("employeeCode", { length: 64 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
);

export const studentProfiles = mysqlTable(
  "student_profiles",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().unique().references(() => users.id),
    registrationCode: varchar("registrationCode", { length: 64 }).notNull().unique(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
);

export const schoolClasses = mysqlTable(
  "school_classes",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 160 }).notNull(),
    level: varchar("level", { length: 120 }).notNull(),
    schoolYear: int("schoolYear").notNull(),
    scheduleText: text("scheduleText"),
    isActive: boolean("isActive").default(true).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("school_classes_year_idx").on(table.schoolYear)],
);

export const subjects = mysqlTable(
  "subjects",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 160 }).notNull(),
    code: varchar("code", { length: 32 }),
    description: text("description"),
    isActive: boolean("isActive").default(true).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [uniqueIndex("subjects_code_unique").on(table.code)],
);

export const teachingAssignments = mysqlTable(
  "teaching_assignments",
  {
    id: int("id").autoincrement().primaryKey(),
    teacherId: int("teacherId").notNull().references(() => users.id),
    subjectId: int("subjectId").notNull().references(() => subjects.id),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("teaching_assignment_unique").on(table.teacherId, table.subjectId),
    uniqueIndex("teaching_assignment_subject_unique").on(table.subjectId),
    index("teaching_assignment_teacher_idx").on(table.teacherId),
  ],
);

export const classSchedules = mysqlTable(
  "class_schedules",
  {
    id: int("id").autoincrement().primaryKey(),
    classId: int("classId").notNull().references(() => schoolClasses.id),
    subjectId: int("subjectId").notNull().references(() => subjects.id),
    teacherId: int("teacherId").references(() => users.id),
    weekday: mysqlEnum("weekday", ["segunda", "terca", "quarta", "quinta", "sexta", "sabado"]).notNull(),
    startsAt: varchar("startsAt", { length: 5 }).notNull(),
    endsAt: varchar("endsAt", { length: 5 }).notNull(),
    room: varchar("room", { length: 100 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("class_schedules_class_idx").on(table.classId), index("class_schedules_teacher_idx").on(table.teacherId)],
);

export const enrollments = mysqlTable(
  "enrollments",
  {
    id: int("id").autoincrement().primaryKey(),
    studentId: int("studentId").notNull().references(() => users.id),
    classId: int("classId").notNull().references(() => schoolClasses.id),
    status: mysqlEnum("status", ["ativa", "inativa", "concluida"]).default("ativa").notNull(),
    enrolledAt: timestamp("enrolledAt").defaultNow().notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    uniqueIndex("enrollment_student_class_unique").on(table.studentId, table.classId),
    index("enrollment_class_idx").on(table.classId),
  ],
);

export const activities = mysqlTable(
  "activities",
  {
    id: int("id").autoincrement().primaryKey(),
    title: varchar("title", { length: 180 }).notNull(),
    description: text("description").notNull(),
    classId: int("classId").notNull().references(() => schoolClasses.id),
    subjectId: int("subjectId").notNull().references(() => subjects.id),
    teacherId: int("teacherId").notNull().references(() => users.id),
    dueAt: timestamp("dueAt"),
    materialUrl: varchar("materialUrl", { length: 2048 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("activities_class_idx").on(table.classId), index("activities_teacher_idx").on(table.teacherId)],
);

export const grades = mysqlTable(
  "grades",
  {
    id: int("id").autoincrement().primaryKey(),
    studentId: int("studentId").notNull().references(() => users.id),
    classId: int("classId").notNull().references(() => schoolClasses.id),
    subjectId: int("subjectId").notNull().references(() => subjects.id),
    activityId: int("activityId").references(() => activities.id),
    teacherId: int("teacherId").notNull().references(() => users.id),
    assessmentName: varchar("assessmentName", { length: 160 }).notNull(),
    term: varchar("term", { length: 48 }).notNull(),
    score: decimal("score", { precision: 5, scale: 2 }).notNull(),
    maximumScore: decimal("maximumScore", { precision: 5, scale: 2 }).default("10.00").notNull(),
    notes: varchar("notes", { length: 500 }),
    recordedAt: timestamp("recordedAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    uniqueIndex("grade_student_assessment_unique").on(table.studentId, table.classId, table.subjectId, table.assessmentName, table.term),
    index("grades_student_idx").on(table.studentId),
    index("grades_class_subject_idx").on(table.classId, table.subjectId),
  ],
);

export const attendance = mysqlTable(
  "attendance",
  {
    id: int("id").autoincrement().primaryKey(),
    studentId: int("studentId").notNull().references(() => users.id),
    classId: int("classId").notNull().references(() => schoolClasses.id),
    subjectId: int("subjectId").references(() => subjects.id),
    recordedBy: int("recordedBy").notNull().references(() => users.id),
    attendanceDate: date("attendanceDate").notNull(),
    status: mysqlEnum("status", ["presente", "ausente"]).notNull(),
    notes: varchar("notes", { length: 500 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    uniqueIndex("attendance_student_class_subject_date_unique").on(table.studentId, table.classId, table.subjectId, table.attendanceDate),
    index("attendance_student_idx").on(table.studentId),
  ],
);

export const announcements = mysqlTable(
  "announcements",
  {
    id: int("id").autoincrement().primaryKey(),
    title: varchar("title", { length: 180 }).notNull(),
    content: text("content").notNull(),
    authorId: int("authorId").notNull().references(() => users.id),
    targetRole: mysqlEnum("targetRole", ["todos", "professor", "aluno"]).default("todos").notNull(),
    targetClassId: int("targetClassId").references(() => schoolClasses.id),
    priority: mysqlEnum("priority", ["normal", "importante"]).default("normal").notNull(),
    isPublished: boolean("isPublished").default(false).notNull(),
    publishedAt: timestamp("publishedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("announcements_published_idx").on(table.isPublished, table.publishedAt)],
);

export const announcementReads = mysqlTable(
  "announcement_reads",
  {
    id: int("id").autoincrement().primaryKey(),
    announcementId: int("announcementId").notNull().references(() => announcements.id),
    userId: int("userId").notNull().references(() => users.id),
    readAt: timestamp("readAt").defaultNow().notNull(),
  },
  table => [uniqueIndex("announcement_read_unique").on(table.announcementId, table.userId)],
);

export const classMaterials = mysqlTable(
  "class_materials",
  {
    id: int("id").autoincrement().primaryKey(),
    title: varchar("title", { length: 180 }).notNull(),
    description: text("description"),
    classId: int("classId").notNull().references(() => schoolClasses.id),
    subjectId: int("subjectId").references(() => subjects.id),
    authorId: int("authorId").notNull().references(() => users.id),
    category: mysqlEnum("category", ["licao", "atividade", "comunicado", "apoio", "outro"]).default("outro").notNull(),
    storageKey: varchar("storageKey", { length: 512 }).notNull(),
    originalName: varchar("originalName", { length: 255 }).notNull(),
    mimeType: varchar("mimeType", { length: 180 }).notNull(),
    fileSize: int("fileSize").notNull(),
    dueAt: timestamp("dueAt"),
    isPublished: boolean("isPublished").default(false).notNull(),
    publishedAt: timestamp("publishedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("class_materials_class_idx").on(table.classId, table.isPublished), index("class_materials_author_idx").on(table.authorId)],
);

/** Configurações acadêmicas globais, controladas exclusivamente pela Administração. */
export const academicSettings = mysqlTable("academic_settings", {
  id: int("id").primaryKey(),
  reportCardDownloadEnabled: boolean("reportCardDownloadEnabled").default(false).notNull(),
  updatedBy: int("updatedBy").references(() => users.id),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Emissões congeladas de boletim, protegidas por hash e assinatura para verificação pública. */
export const reportCardExports = mysqlTable(
  "report_card_exports",
  {
    id: int("id").autoincrement().primaryKey(),
    protocol: varchar("protocol", { length: 48 }).notNull().unique(),
    studentId: int("studentId").notNull().references(() => users.id),
    classId: int("classId").notNull().references(() => schoolClasses.id),
    snapshotJson: text("snapshotJson").notNull(),
    snapshotHash: varchar("snapshotHash", { length: 128 }).notNull(),
    verificationCode: varchar("verificationCode", { length: 128 }).notNull().unique(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("report_card_exports_student_idx").on(table.studentId, table.createdAt), index("report_card_exports_class_idx").on(table.classId)],
);

export const onlineAssessments = mysqlTable(
  "online_assessments",
  {
    id: int("id").autoincrement().primaryKey(),
    title: varchar("title", { length: 180 }).notNull(),
    instructions: text("instructions").notNull(),
    classId: int("classId").notNull().references(() => schoolClasses.id),
    subjectId: int("subjectId").notNull().references(() => subjects.id),
    authorId: int("authorId").notNull().references(() => users.id),
    opensAt: timestamp("opensAt").notNull(),
    closesAt: timestamp("closesAt").notNull(),
    durationMinutes: int("durationMinutes").notNull(),
    maximumScore: decimal("maximumScore", { precision: 6, scale: 2 }).default("10.00").notNull(),
    isPublished: boolean("isPublished").default(false).notNull(),
    publishedAt: timestamp("publishedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("online_assessments_class_idx").on(table.classId, table.isPublished), index("online_assessments_author_idx").on(table.authorId)],
);

export const onlineAssessmentQuestions = mysqlTable(
  "online_assessment_questions",
  {
    id: int("id").autoincrement().primaryKey(),
    assessmentId: int("assessmentId").notNull().references(() => onlineAssessments.id),
    questionType: mysqlEnum("questionType", ["multipla_escolha", "resposta_curta", "dissertativa"]).notNull(),
    prompt: text("prompt").notNull(),
    optionsJson: text("optionsJson"),
    answerKey: text("answerKey"),
    weight: decimal("weight", { precision: 6, scale: 2 }).default("1.00").notNull(),
    position: int("position").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [uniqueIndex("online_question_position_unique").on(table.assessmentId, table.position)],
);

export const onlineAssessmentAttempts = mysqlTable(
  "online_assessment_attempts",
  {
    id: int("id").autoincrement().primaryKey(),
    assessmentId: int("assessmentId").notNull().references(() => onlineAssessments.id),
    studentId: int("studentId").notNull().references(() => users.id),
    classId: int("classId").notNull().references(() => schoolClasses.id),
    startedAt: timestamp("startedAt").notNull(),
    deadlineAt: timestamp("deadlineAt").notNull(),
    submittedAt: timestamp("submittedAt"),
    status: mysqlEnum("status", ["em_andamento", "enviada", "expirada", "corrigida"]).default("em_andamento").notNull(),
    automaticScore: decimal("automaticScore", { precision: 6, scale: 2 }),
    manualScore: decimal("manualScore", { precision: 6, scale: 2 }),
    finalScore: decimal("finalScore", { precision: 6, scale: 2 }),
    reviewedBy: int("reviewedBy").references(() => users.id),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [uniqueIndex("online_attempt_student_assessment_unique").on(table.assessmentId, table.studentId), index("online_attempt_student_idx").on(table.studentId, table.status)],
);

export const onlineAssessmentAnswers = mysqlTable(
  "online_assessment_answers",
  {
    id: int("id").autoincrement().primaryKey(),
    attemptId: int("attemptId").notNull().references(() => onlineAssessmentAttempts.id),
    questionId: int("questionId").notNull().references(() => onlineAssessmentQuestions.id),
    answerText: text("answerText"),
    automaticCorrect: boolean("automaticCorrect"),
    manualScore: decimal("manualScore", { precision: 6, scale: 2 }),
    feedback: text("feedback"),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [uniqueIndex("online_answer_attempt_question_unique").on(table.attemptId, table.questionId)],
);

export const supportTickets = mysqlTable(
  "support_tickets",
  {
    id: int("id").autoincrement().primaryKey(),
    protocol: varchar("protocol", { length: 32 }).notNull().unique(),
    studentId: int("studentId").notNull().references(() => users.id),
    classId: int("classId").references(() => schoolClasses.id),
    subject: varchar("subject", { length: 180 }).notNull(),
    category: mysqlEnum("category", ["academico", "financeiro", "documentacao", "acesso", "pedagogico", "outro"]).default("outro").notNull(),
    status: mysqlEnum("status", ["aberto", "em_atendimento", "encerrado"]).default("aberto").notNull(),
    assignedSecretaryId: int("assignedSecretaryId").references(() => users.id),
    openedAt: timestamp("openedAt").defaultNow().notNull(),
    firstResponseAt: timestamp("firstResponseAt"),
    lastMessageAt: timestamp("lastMessageAt").defaultNow().notNull(),
    closedAt: timestamp("closedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("support_tickets_student_idx").on(table.studentId, table.status), index("support_tickets_secretary_idx").on(table.assignedSecretaryId, table.status), index("support_tickets_category_idx").on(table.category, table.status)],
);

export const supportMessages = mysqlTable(
  "support_messages",
  {
    id: int("id").autoincrement().primaryKey(),
    ticketId: int("ticketId").notNull().references(() => supportTickets.id),
    senderId: int("senderId").notNull().references(() => users.id),
    body: text("body"),
    readAt: timestamp("readAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("support_messages_ticket_idx").on(table.ticketId, table.createdAt)],
);

/** Metadados de anexos privados enviados em um chamado; o conteúdo permanece no armazenamento S3. */
export const supportMessageAttachments = mysqlTable(
  "support_message_attachments",
  {
    id: int("id").autoincrement().primaryKey(),
    messageId: int("messageId").notNull().references(() => supportMessages.id),
    storageKey: varchar("storageKey", { length: 512 }).notNull(),
    originalName: varchar("originalName", { length: 255 }).notNull(),
    mimeType: varchar("mimeType", { length: 180 }).notNull(),
    fileSize: int("fileSize").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("support_message_attachments_message_idx").on(table.messageId)],
);

/** Respostas reutilizáveis, criadas e administradas pela Secretaria para agilizar o atendimento. */
export const supportQuickReplies = mysqlTable(
  "support_quick_replies",
  {
    id: int("id").autoincrement().primaryKey(),
    title: varchar("title", { length: 120 }).notNull(),
    content: varchar("content", { length: 1200 }).notNull(),
    isActive: boolean("isActive").default(true).notNull(),
    createdBy: int("createdBy").notNull().references(() => users.id),
    updatedBy: int("updatedBy").references(() => users.id),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("support_quick_replies_active_idx").on(table.isActive), index("support_quick_replies_creator_idx").on(table.createdBy)],
);

/** Avisos internos por destinatário, gerados apenas por eventos autorizados no servidor. */
export const userNotifications = mysqlTable(
  "user_notifications",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id),
    type: mysqlEnum("type", ["nova_atividade", "nova_nota", "novo_material", "resposta_secretaria"]).notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    message: varchar("message", { length: 500 }).notNull(),
    targetPath: varchar("targetPath", { length: 512 }),
    entityType: varchar("entityType", { length: 120 }),
    entityId: int("entityId"),
    readAt: timestamp("readAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("user_notifications_user_read_idx").on(table.userId, table.readAt, table.createdAt)],
);

/** Estado global de manutenção. O registro de chave 1 é controlado somente pela Administração. */
export const systemSettings = mysqlTable("system_settings", {
  id: int("id").primaryKey(),
  maintenanceEnabled: boolean("maintenanceEnabled").default(false).notNull(),
  maintenanceMessage: varchar("maintenanceMessage", { length: 1000 }),
  updatedBy: int("updatedBy").references(() => users.id),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const supportRatings = mysqlTable(
  "support_ratings",
  {
    id: int("id").autoincrement().primaryKey(),
    ticketId: int("ticketId").notNull().unique().references(() => supportTickets.id),
    studentId: int("studentId").notNull().references(() => users.id),
    score: int("score").notNull(),
    comment: text("comment"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("support_ratings_score_idx").on(table.score)],
);

export const conversationExports = mysqlTable(
  "conversation_exports",
  {
    id: int("id").autoincrement().primaryKey(),
    ticketId: int("ticketId").notNull().references(() => supportTickets.id),
    exportedBy: int("exportedBy").notNull().references(() => users.id),
    snapshotHash: varchar("snapshotHash", { length: 128 }).notNull(),
    verificationCode: varchar("verificationCode", { length: 128 }).notNull().unique(),
    exportedAt: timestamp("exportedAt").defaultNow().notNull(),
  },
  table => [index("conversation_exports_ticket_idx").on(table.ticketId)],
);

export const institutionalDocumentTypes = ["advertencia", "suspensao", "uso_imagem", "ocorrencia", "declaracao", "autorizacao_saida", "ata", "compromisso"] as const;

/**
 * Documentos administrativos emitidos de forma imutável. O conteúdo textual é
 * congelado como snapshot e protegido por hash SHA-256 e assinatura HMAC.
 */
export const institutionalDocuments = mysqlTable(
  "institutional_documents",
  {
    id: int("id").autoincrement().primaryKey(),
    protocol: varchar("protocol", { length: 48 }).notNull().unique(),
    documentType: mysqlEnum("documentType", institutionalDocumentTypes).notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    recipientName: varchar("recipientName", { length: 240 }).notNull(),
    guardianName: varchar("guardianName", { length: 240 }),
    className: varchar("className", { length: 180 }),
    issueDate: date("issueDate").notNull(),
    eventDate: date("eventDate"),
    place: varchar("place", { length: 180 }),
    issuerName: varchar("issuerName", { length: 240 }).notNull(),
    subject: varchar("subject", { length: 240 }).notNull(),
    facts: text("facts").notNull(),
    legalBasis: text("legalBasis"),
    actionText: text("actionText"),
    startDate: date("startDate"),
    endInfo: varchar("endInfo", { length: 240 }),
    notes: text("notes"),
    snapshotJson: text("snapshotJson").notNull(),
    snapshotHash: varchar("snapshotHash", { length: 128 }).notNull(),
    verificationCode: varchar("verificationCode", { length: 128 }).notNull().unique(),
    createdBy: int("createdBy").notNull().references(() => users.id),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("institutional_documents_created_idx").on(table.createdAt), index("institutional_documents_creator_idx").on(table.createdBy)],
);

export const auditLogs = mysqlTable(
  "audit_logs",
  {
    id: int("id").autoincrement().primaryKey(),
    actorId: int("actorId").references(() => users.id),
    eventType: varchar("eventType", { length: 120 }).notNull(),
    entityType: varchar("entityType", { length: 120 }).notNull(),
    entityId: int("entityId"),
    metadataJson: text("metadataJson"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("audit_logs_entity_idx").on(table.entityType, table.entityId), index("audit_logs_actor_idx").on(table.actorId, table.createdAt)],
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type SchoolClass = typeof schoolClasses.$inferSelect;
export type Subject = typeof subjects.$inferSelect;
