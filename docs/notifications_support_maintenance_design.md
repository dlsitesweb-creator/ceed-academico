# Desenho técnico — notificações, atendimento e manutenção

## Preservação de dados

Esta atualização será exclusivamente aditiva. Nenhuma tabela acadêmica existente será removida ou terá registros apagados. O atendimento já existente continuará acessível; os novos campos de categoria e anexos aceitarão ausência de valor para preservar os chamados e mensagens anteriores.

## Notificações internas

A tabela `user_notifications` registrará uma notificação por destinatário. Ela conterá o tipo do evento (`nova_atividade`, `nova_nota`, `novo_material`, `resposta_secretaria`), título, resumo, rota de destino, referência opcional da entidade e data de leitura. A central será consultada por polling leve quando o portal estiver aberto, sem serviço externo em segundo plano.

Os eventos serão criados exclusivamente no servidor: ao publicar atividade, gravar nota, publicar material ou responder chamado da Secretaria. Destinatários serão determinados pelos vínculos de matrícula ou pelo aluno dono do chamado.

## Atendimento ampliado

`support_tickets` receberá uma categoria com valores `academico`, `financeiro`, `documentacao`, `acesso`, `pedagogico` e `outro`. `support_messages` passará a aceitar mensagem sem texto apenas quando acompanhada por anexo. A nova tabela `support_message_attachments` guardará somente chave S3, nome original, tipo MIME e tamanho; o arquivo ficará no armazenamento privado do projeto.

A Secretaria terá filtro por categoria e estado, busca textual por aluno, assunto e protocolo, indicador de mensagens não lidas e respostas rápidas de uso interno. As respostas rápidas são sugestões de texto para o campo de mensagem; não são enviadas automaticamente.

## Manutenção

`system_settings` manterá um único registro global com flag `maintenanceEnabled`, mensagem personalizada, data da alteração e administrador responsável. Quando ativa, uma barreira de servidor permitirá apenas administradores autenticados e os recursos administrativos de controle; visitantes, alunos, professores e Secretaria receberão a página pública de manutenção. A tela será explícita sobre indisponibilidade temporária, sem expor detalhes técnicos.

O painel administrativo permitirá ativar, desativar e editar a mensagem. A autorização do usuário foi registrada para ativar este modo durante futuras alterações que possam afetar o uso normal do portal; nesta implementação, o modo permanecerá desativado ao término da publicação.
