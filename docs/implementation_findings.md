# Registro de investigação — atualização de documentos e tutorial

## Imagens institucionais

Em 21 de agosto de 2026, a inspeção da página publicada identificou quatorze imagens carregadas com sucesso por URLs `/manus-storage/`. Todas estavam completas e possuíam dimensões naturais válidas, incluindo a fotografia da fachada (`1440 × 1920`). A próxima verificação deve se concentrar nas regras visuais de exibição, empilhamento, opacidade e carregamento percebido, pois a presença física dos arquivos foi confirmada no navegador de produção.

## Modelo enviado para a Central de Documentos

O modelo HTML anexado propõe uma área de trabalho com seleção de tipo documental, formulário estruturado, histórico de emissões e prévia A4. Os elementos a preservar na adaptação ao CEED são o cabeçalho institucional, identificação única, dados do destinatário, corpo textual, campos de assinatura, rodapé de verificação e saída em A4. A implementação do portal manterá esses princípios, mas acrescentará autorização por papel, persistência do histórico, PDF armazenado de modo seguro e assinatura HMAC verificável por código e QR code.

## Desenho de segurança da Central de Documentos

Cada emissão será imutável após a confirmação, com protocolo único, conteúdo congelado, hash SHA-256 e assinatura HMAC SHA-256 calculada exclusivamente no servidor. O PDF exibirá o código, o hash e um QR code que conduz a uma página pública de validação. A central estará disponível apenas para contas ativas de Administração e Secretaria; a consulta pública exporá somente o resultado da validade e metadados mínimos, nunca o conteúdo completo do documento. O mesmo segredo já protegido no ambiente será empregado com rotulagem específica de domínio para não reaproveitar a mesma assinatura entre tipos de registro.

Os modelos iniciais adaptados do anexo serão Advertência, Suspensão, Uso de imagem e voz, Ocorrência, Declaração institucional, Autorização de saída, Ata e Termo de compromisso. A Administração terá todos os modelos. A Secretaria poderá emitir os modelos administrativos e de atendimento autorizados, sem permissões de gestão acadêmica.

## Desenho do tutorial do aluno

O tutorial será apresentado apenas ao aluno no primeiro acesso ao portal e poderá ser reaberto a qualquer momento por um botão de ajuda. Ele destacará menu, painel, notas, frequência, atividades, materiais, comunicados, avaliações e canal da Secretaria. As transições usarão opacidade e transformação, com avanço por etapas, opção de pular e respeito à preferência de redução de movimento.

## Validação inicial da interface

A central foi aberta no portal administrativo em desenvolvimento com os oito modelos, campos documentais, painel de histórico e explicação da comprovação criptográfica visíveis. Não foram registrados erros no console do navegador. Nenhum documento demonstrativo foi emitido durante a validação, preservando a integridade do histórico institucional.

## Investigação visual da imagem principal

A foto principal apresenta carregamento completo, dimensões naturais de `1440 × 1920`, opacidade `1`, visibilidade ativa e área renderizada de aproximadamente `544 × 626` pixels. Como ela ainda não aparece na captura, a atualização passou a usar um componente que prioriza o carregamento e realiza uma nova tentativa com atualização de cache caso ocorra erro. A próxima validação confirmará a pintura no ambiente publicado depois do novo checkpoint.

## Validação no domínio publicado

Após a publicação de validação, a página inicial do domínio publicado exibiu a foto principal da fachada de forma perceptível no hero. A central de documentos foi revisada no portal administrativo com os oito modelos, formulário, histórico vazio seguro e explicação de assinatura HMAC. A autorização da Secretaria foi confirmada em teste automatizado do contrato, que aceita o acesso a modelos e bloqueia aluno e professor antes de qualquer consulta de dados.

A rota pública `/verificar-documento` também foi validada com um código inexistente, exibindo a resposta segura “Documento não validado” sem vazar detalhes internos ou dados institucionais.

A Secretaria foi autenticada no portal local e a rota `/portal/secretaria/documentos` foi revisada visualmente. O menu mostra a entrada “Documentos”, a central está acessível, os oito modelos e o formulário estão presentes, o emissor é identificado como Secretaria CEED e nenhum documento demonstrativo foi criado.

O tutorial do aluno foi montado em isolamento no navegador, sem acessar ou alterar informações acadêmicas. Com o estado de primeiro acesso, a abertura automática exibiu “Bem-vindo ao seu portal”; após o fechamento, o botão “Não sei usar o portal” permaneceu disponível. O acionamento manual reabriu o guia na primeira etapa, confirmando o fluxo de ajuda reentrante.

Na revisão posterior, a foto principal foi confirmada pelo navegador com carregamento completo, dimensões naturais de 1440×1920 e URL versionada. A captura visual atual mostrou a fachada renderizada na área principal. O componente de imagens agora acrescenta uma versão de cache à origem e preserva uma tentativa de recuperação em caso de erro de rede.

Na Central de documentos do perfil Secretaria, os oito modelos e os casos escolares selecionáveis estão visíveis. A tentativa de emitir sem os campos obrigatórios preenchidos permaneceu no formulário e não criou registro nem iniciou download, confirmando a validação nativa anterior à chamada de emissão.

O acesso local de Darlan foi validado com a credencial autorizada. O portal abriu como Administração e apresentou o estado limpo esperado: zero alunos, professores, turmas e avisos acadêmicos cadastrados.

A nova área administrativa de Atribuições docentes foi revisada visualmente no estado vazio após a limpeza. Ela mostra a regra de uma combinação exclusiva de turma e disciplina, os controles para criar vínculos e o estado de ausência de atribuições, sem expor acesso a disciplinas sem vínculo.

O rodapé foi validado no navegador: o pseudo-elemento renderiza em bloco, com 285×113,97 px, e usa a URL permanente `/manus-storage/dl-web-selo_c0450fe1.png`. A Home não contém mais o botão ou rótulos de modo escuro, e o contexto legado foi removido. A cobertura automatizada passou a verificar também o bloqueio de atuação docente fora da combinação de turma e disciplina atribuídas.

A área revisada de Atribuições docentes foi validada no navegador. O formulário ativo apresenta exclusivamente os campos `teacherId` e `subjectId`, sem seletor de turma; a inspeção DOM confirmou dois controles de seleção no fluxo de criação.

Após a migração, o banco foi revisado depois de um reinício do servidor e permaneceu com três contas, zero professores, zero turmas, zero disciplinas e zero atribuições. A interface administrativa confirma o mesmo estado e preserva apenas os seletores de professor e disciplina.

O contrato administrativo passou a ser testado para criação e remoção de atribuições somente por disciplina, descartando qualquer campo de turma. Uma validação transacional no banco confirmou que uma segunda atribuição para a mesma disciplina é bloqueada pela restrição única; a transação foi revertida e o estado persistido continuou com três contas, zero disciplinas e zero atribuições.

Na validação integrada temporária, foi criado um professor, uma disciplina e uma turma. A atribuição foi concluída usando somente professor e disciplina, e o portal do professor exibiu exatamente uma turma com a única disciplina autorizada. Os registros temporários serão removidos ao encerrar o ciclo de validação.

O vínculo temporário foi removido pelo botão administrativo, que confirmou que o professor perdeu o acesso à disciplina. Durante esse fluxo, foi corrigido o reset assíncrono do formulário de atribuição. Em seguida, professor, disciplina, turma e perfil temporários foram excluídos; a verificação final confirmou novamente três contas, zero perfis docentes, zero disciplinas, zero turmas e zero atribuições.

O ciclo foi repetido depois da correção do reset: a atribuição foi criada sem qualquer erro visual, removida no painel administrativo e confirmada no portal do professor como zero atribuições. O contrato administrativo cobre agora também o conflito de disciplina já atribuída com resposta BAD_REQUEST segura. Os registros temporários da segunda validação foram removidos e a suíte final aprovou 52 testes.

Foi adicionado e executado um teste de persistência real, sem mocks, que cria duas contas docentes e uma disciplina temporárias, grava a primeira atribuição, confirma o bloqueio da segunda e verifica o único vínculo persistido. A limpeza automática do teste foi confirmada por consulta posterior: três contas, zero perfis docentes, zero disciplinas, zero turmas e zero atribuições. A suíte passou a contar 53 testes.

Na ampliação acadêmica posterior, nenhuma rotina de reset foi executada. A contagem foi preservada antes e depois da migração: seis contas, um perfil discente, sete turmas, doze disciplinas, uma matrícula, quatro notas e um material. A migração 0009 foi exclusivamente aditiva, com observação de notas, prazo de materiais, configurações acadêmicas e emissões de boletim verificáveis.

Foram incluídas matrícula também para Administração; notas por 1º, 2º, 3º e 4º bimestre por meio de seleções; correção segura de lançamento; horários editáveis por Administração e Secretaria; prazo obrigatório para lições publicadas por professores; exclusão de materiais pela autoria; e o Gerador de lições e atividades com o logotipo oficial fornecido. O boletim acadêmico passou a ter liberação administrativa explícita e, quando emitido, recebe um snapshot congelado, hash SHA-256, assinatura HMAC SHA-256, protocolo e consulta pública por QR code. A validação final aprovou 58 testes em 19 arquivos e a checagem de tipos sem erros.

Em limpeza posterior autorizada, foram removidos todos os alunos e professores, juntamente com matrículas, perfis, notas, frequência, materiais, atividades, avaliações e demais vínculos dependentes. As sete turmas existentes foram preservadas, sem exclusão ou desativação. A verificação final confirmou duas contas administrativas e uma conta de Secretaria, zero alunos, zero professores, zero matrículas, zero perfis acadêmicos, zero notas e zero materiais docentes.

O rodapé institucional foi atualizado com o endereço completo, telefone, dependência privada, Código INEP 33504229 e modalidades de Educação Infantil, Ensino Fundamental I e II, Ensino Médio e EJA no turno da tarde. A revisão visual confirmou leitura adequada em desktop e celular. A checagem de tipos e a suíte automatizada concluíram sem erros, com 58 testes aprovados; os registros recentes do navegador e da rede não apontaram falhas ativas.

Na revisão responsiva, a página institucional, o login, a consulta pública de boletim e a proteção do portal foram verificados em celular de 375 × 812 e tablet de 768 × 1024 pixels. Os fluxos mantiveram hierarquia, campos clicáveis, botões legíveis e ausência de transbordamento horizontal. A página institucional reorganizou cartões e informações de rodapé em coluna no celular e em duas colunas no tablet; login e consultas mantiveram formulários acessíveis em largura reduzida.

Foram adicionadas proteções globais contra transbordamento horizontal, limites de largura para mídias e tamanho mínimo de 16 pixels nos campos móveis, prevenindo o zoom automático de navegadores móveis. O redimensionador lateral do portal interno passou a aparecer somente a partir de telas médias, preservando o toque e o menu móvel. Uma segunda revisão confirmou os principais caminhos em celular, tablet e notebook, sem corte visível de conteúdo, sobreposição de campos ou quebra de navegação nas telas verificadas.

Na ampliação de atendimento e continuidade operacional, a migração 0010 foi aplicada de forma aditiva: anexos de mensagens são armazenados exclusivamente no S3, categorias foram adicionadas a chamados, notificações internas passaram a ser persistidas por usuário e o estado global de manutenção foi configurado. A central passou a exibir anexos, respostas rápidas para a Secretaria, busca por aluno, assunto ou protocolo, filtros por categoria e contadores de mensagens não lidas. Foram incluídas notificações para nova atividade, nova nota, novo material publicado e resposta da Secretaria.

O modo de manutenção foi ativado temporariamente em ambiente de desenvolvimento com uma mensagem de validação. A página pública de indisponibilidade foi exibida corretamente tanto na página institucional quanto no login; após o teste, o modo foi desativado e a página pública foi restaurada. A Administração permanece isenta da barreira de manutenção no servidor para permitir o controle do estado. A implementação encerra com manutenção desativada.

Foi adicionada a migração 0011, exclusivamente aditiva, para respostas rápidas gerenciadas pela Secretaria. O novo painel permite cadastrar, editar, ativar, desativar e excluir textos reutilizáveis; somente registros ativos aparecem no compositor de respostas do atendimento. A Administração ganhou uma área de histórico consolidado que gera um PDF interno com todos os chamados encerrados, seus protocolos, metadados, avaliações e mensagens. A verificação após a migração confirmou três contas, zero chamados, zero mensagens e zero respostas rápidas, sem alteração de registros existentes. A suíte final aprovou 66 testes em 21 arquivos, além da checagem de tipos sem erros.

Após um timeout de implantação, o build de produção foi reproduzido com sucesso em aproximadamente oito segundos e a inicialização em modo de produção respondeu normalmente em uma porta isolada. A análise não encontrou arquivos grandes versionados nem artefatos de mídia no projeto. Foi adicionado `.dockerignore` para excluir dependências locais, artefatos de build, metadados, logs e documentos internos do contexto de implantação, reduzindo o contexto estimado para cerca de 2,7 MB sem alterar funcionalidades ou dados.
