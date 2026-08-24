export type AcademicRole = "admin" | "professor" | "aluno" | "secretaria";
export type AnnouncementTargetRole = "todos" | "professor" | "aluno";

export function validateGradeValues(score: number, maximumScore: number) {
  if (score < 0 || maximumScore <= 0 || score > maximumScore) {
    throw new Error("Informe uma nota válida entre zero e o valor máximo da avaliação.");
  }
}

export function validateAttendanceRoster(permittedStudentIds: number[], submittedStudentIds: number[]) {
  const permitted = new Set(permittedStudentIds);
  if (submittedStudentIds.some(id => !permitted.has(id))) {
    throw new Error("A frequência contém um aluno que não pertence à turma selecionada.");
  }
}

export function validateEnrollmentCandidate(role: AcademicRole, isActive: boolean) {
  if (role !== "aluno" || !isActive) {
    throw new Error("O aluno informado não está disponível para matrícula.");
  }
}

export function isAnnouncementTargetedToRole(targetRole: AnnouncementTargetRole, role: AcademicRole) {
  return (role === "professor" || role === "aluno") && (targetRole === "todos" || targetRole === role);
}

export function isAnnouncementVisibleForClasses(targetClassId: number | null, recipientClassIds: number[]) {
  return targetClassId === null || recipientClassIds.includes(targetClassId);
}
