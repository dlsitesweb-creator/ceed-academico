export function getBootstrapSecretStatus() {
  return {
    secretaryConfigured: Boolean(process.env.INITIAL_SECRETARY_USERNAME && process.env.INITIAL_SECRETARY_PASSWORD),
    conversationSigningConfigured: Boolean(process.env.CONVERSATION_SIGNING_SECRET),
  };
}
