# Verificação visual inicial

Em 16 de agosto de 2026, a página institucional foi verificada em desktop com a paleta azul-marinho e dourado, navegação, hero e seções responsivas renderizadas. O endereço `/portal` foi validado com uma sessão administrativa existente: o painel exibiu métricas persistidas, menu por papel e estados vazios sem dados acadêmicos fictícios.

As subrotas administrativas de pessoas, turmas e comunicados também foram abertas diretamente. Após ajustar a rota curinga do portal, elas passaram a renderizar formulários conectados aos procedimentos tRPC e os respectivos estados vazios; o destaque do menu lateral foi corrigido para refletir a página ativa.

A página institucional com galeria transparente para imagens autorizadas e o formulário administrativo de horários também foram verificados. A tela de horários exibe os seletores de turma, disciplina, professor, dia e intervalo, com estado vazio para a grade ainda não preenchida.

Na validação final, a página pública e a tela administrativa de disciplinas renderizaram corretamente após a reinicialização do servidor. A navegação lateral destacou a rota ativa, e os testes de tipagem e Vitest concluíram sem falhas.

As autorizações por papel foram exercitadas pela suíte Vitest antes de atingir consultas de dados: aluno e professor são bloqueados nas ações administrativas, aluno é bloqueado em lançamentos docentes e contas inativas não passam por procedimentos protegidos. A verificação visual ocorreu na sessão administrativa disponível; a separação para professor e aluno depende de respectivas contas OAuth autorizadas pela administração.

Na atualização institucional de agosto de 2026, os visuais gerados por IA da página inicial foram substituídos pelas fotografias reais enviadas para fachada, acervo, sala, área infantil, quadra e recepção do CEED. A página foi conferida em desktop e mobile. O seletor de idiomas PT/EN/ES possui botões rotulados, estado selecionado, foco de teclado e anúncio acessível, favorecendo o uso por TalkBack e outros leitores de tela.

Após completar os textos públicos em inglês e espanhol — incluindo Sobre, Proposta, Ensino, Galeria, Diferenciais, Contato e rodapé — a página inicial foi novamente renderizada em desktop e mobile. A estrutura se manteve responsiva, sem imagens geradas por IA, e as fotografias enviadas permanecem como únicos visuais de ambiente escolar.

Na revisão de autenticação local, a tela `/login` foi renderizada em desktop com campos próprios de usuário e senha, sem chamada visual ao OAuth. A página administrativa de pessoas também foi aberta, apresentando o formulário de criação de contas locais, listagem de usuários, ativação/desativação e redefinição de senha.

O endpoint local de login foi exercitado com a conta administrativa inicial e retornou sessão válida de administrador; em seguida, a sessão autenticada consultou `auth.me` com sucesso. A verificação final de tipos e a suíte Vitest concluíram sem erros, incluindo login, sessão, permissão e gestão administrativa de contas locais.

Com as referências visuais recebidas, o cabeçalho ganhou uma faixa de acessibilidade e idiomas, navegação branca e CTAs azuis. O hero passou a usar dois painéis: narrativa editorial em azul-marinho e fotografia real da fachada, com cartão do portal. A composição foi conferida em desktop e mobile, preservando legibilidade, os controles de idiomas e o acesso por teclado.

Na rodada final de verificação visual, a home exibiu de forma consistente a sequência de superfícies azuladas claras, títulos editoriais, cartões leves e fotografias reais. A rota protegida do portal também foi aberta sem sessão e apresentou exclusivamente a chamada para o login local — sem qualquer opção de autenticação Manus OAuth.

Após o refinamento completo das seções, a home foi renderizada novamente em desktop e mobile. As etapas de ensino receberam cartões com imagens reais, a galeria e os diferenciais passaram a usar superfícies azuladas claras e as quebras responsivas mantiveram a leitura em coluna única no celular.

As seções de Tecnologia/Aprendizagem e Contato foram então uniformizadas com fundos azulados claros, cápsulas editoriais, cartões brancos e imagens reais. A página completa foi novamente revisada em desktop e mobile, sem recortes indevidos, sobreposição de elementos ou perda de legibilidade.

Na correção de contas locais, foi identificado que um e-mail já existente no cadastro provocava uma falha de inserção com detalhes internos do banco. O fluxo agora converte com segurança uma conta anterior sem credenciais locais, e mensagens não técnicas são devolvidas em conflitos ou falhas. O login administrativo local foi exercitado após reinicialização, com sessão válida, e a suíte completa concluiu com 18 testes aprovados.
