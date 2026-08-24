export type ExistingEmailAccount = {
  username: string | null;
  passwordHash: string | null;
} | undefined;

export function resolveLocalAccountAction(existingEmailAccount: ExistingEmailAccount): "create" | "convert" {
  if (!existingEmailAccount) return "create";
  if (existingEmailAccount.username || existingEmailAccount.passwordHash) {
    throw new Error("Este e-mail já está associado a outra conta local. Use outro e-mail ou redefina a senha da conta existente.");
  }
  return "convert";
}
