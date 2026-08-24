# Atualização acadêmica — desenho de preservação

## Garantia de dados existentes

A atualização parte do banco já preenchido, sem rotinas de limpeza, reset ou substituição de registros. Antes da migração foram confirmados seis perfis, uma matrícula, sete turmas, doze disciplinas, quatro notas e um material. As mudanças serão aditivas: novas colunas terão valores nulos ou padrões seguros e novas tabelas não modificam as relações existentes.

## Regras acadêmicas

As notas passam a ser apresentadas em quatro grupos fixos: **1º, 2º, 3º e 4º bimestre**. O campo histórico de período será mantido para não alterar notas já lançadas; novos lançamentos usarão seleção obrigatória de bimestre e incluirão observação opcional. A mesma chave de unicidade já existente continuará permitindo corrigir uma nota ao salvar novamente a mesma avaliação do mesmo aluno e bimestre.

## Materiais e lições

Materiais marcados como lição receberão prazo de entrega. Professores poderão excluir somente materiais de sua autoria; administradores manterão a gestão integral. O Gerador de lições e atividades produzirá um documento de imagem baixável no navegador a partir do modelo CEED, com seleção de turma e disciplina autorizada, nome do professor, título e até dez questões objetivas ou discursivas.

## Boletim verificável

O download discente será controlado por uma configuração acadêmica alterável apenas pela Administração. Quando liberado, o boletim será emitido em PDF com dados congelados, hash SHA-256, assinatura HMAC SHA-256 e código de verificação público. Esses mecanismos comprovam a integridade e a origem do documento; não representam uma garantia absoluta contra cópias externas ou uso indevido após o download.
