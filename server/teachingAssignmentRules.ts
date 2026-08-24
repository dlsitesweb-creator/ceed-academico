export type TeachingAssignmentIdentity = { subjectId: number };
export type ExistingTeachingAssignment = TeachingAssignmentIdentity & { teacherName?: string | null };

export function assertTeachingAssignmentAvailable(candidate: TeachingAssignmentIdentity, existing: ExistingTeachingAssignment | undefined) {
  if (existing && existing.subjectId === candidate.subjectId) {
    throw new Error(`Esta disciplina já está atribuída a ${existing.teacherName || "outro professor"}. Remova a atribuição atual antes de definir um novo docente.`);
  }
}

export function assertTeacherScopeAssignment(exists: boolean) {
  if (!exists) throw new Error("Você não tem permissão para atuar nesta disciplina.");
}
