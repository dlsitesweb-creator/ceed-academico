export function assertSupportMessageContent(body: string | null | undefined, hasAttachment: boolean) {
  if (!body?.trim() && !hasAttachment) throw new Error("Escreva uma mensagem ou selecione um anexo.");
}
