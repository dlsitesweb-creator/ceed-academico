export function hasLinkedDeletionRecords(rows: Array<unknown[]>): boolean {
  return rows.some(group => group.length > 0);
}

export function assertAccountDeletionAllowed(input: { username: string | null; role: string; protectedUsernames: string[]; activeAdminCount: number }) {
  if (input.username && input.protectedUsernames.includes(input.username)) throw new Error("Esta conta institucional protegida não pode ser excluída.");
  if (input.role === "admin" && input.activeAdminCount < 2) throw new Error("Não é possível excluir a última conta administrativa ativa.");
}

export function assertClassDeletionAllowed(rows: Array<unknown[]>) {
  if (hasLinkedDeletionRecords(rows)) throw new Error("Não é possível excluir uma turma com dados acadêmicos ou de atendimento vinculados. Desative-a para preservar o histórico.");
}
