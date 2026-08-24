import type { institutionalDocumentTypes } from "../drizzle/schema";

export type InstitutionalDocumentType = (typeof institutionalDocumentTypes)[number];

export type InstitutionalDocumentDraft = {
  documentType: InstitutionalDocumentType;
  caseCode: string;
  recipientName: string;
  guardianName?: string;
  className?: string;
  issueDate: string;
  eventDate?: string;
  place?: string;
  issuerName: string;
  subject?: string;
  facts?: string;
  legalBasis?: string;
  actionText?: string;
  startDate?: string;
  endInfo?: string;
  notes?: string;
};

export type InstitutionalDocumentSnapshot = Required<Pick<InstitutionalDocumentDraft, "documentType" | "recipientName" | "issueDate" | "issuerName">> & {
  version: 1;
  title: string;
  caseCode: string;
  caseLabel: string;
  guardianName: string | null;
  className: string | null;
  eventDate: string | null;
  place: string | null;
  subject: string;
  facts: string;
  legalBasis: string | null;
  actionText: string | null;
  startDate: string | null;
  endInfo: string | null;
  notes: string | null;
};

export type InstitutionalDocumentScenario = { value: string; label: string; brief: string };
type InstitutionalTemplate = { label: string; description: string; title: string; scenarios: InstitutionalDocumentScenario[] };

export const institutionalDocumentTemplates: Record<InstitutionalDocumentType, InstitutionalTemplate> = {
  advertencia: { label: "Advertência", description: "Registro disciplinar", title: "Termo de Advertência Disciplinar", scenarios: [{ value: "conduta", label: "Conduta inadequada", brief: "Registro de comportamento incompatível com as regras de convivência." }, { value: "desrespeito", label: "Desrespeito à comunidade escolar", brief: "Registro de desrespeito a estudante, profissional ou visitante." }, { value: "descumprimento", label: "Descumprimento de orientação", brief: "Registro de orientação institucional não cumprida." }] },
  suspensao: { label: "Suspensão", description: "Medida disciplinar", title: "Termo de Suspensão Disciplinar", scenarios: [{ value: "reincidencia", label: "Reincidência disciplinar", brief: "Aplicável quando houver reincidência em conduta já orientada." }, { value: "agressao", label: "Agressão ou ameaça", brief: "Registro de situação que exige medida protetiva e disciplinar." }, { value: "risco", label: "Risco à segurança", brief: "Registro de ato que compromete a segurança da comunidade escolar." }] },
  uso_imagem: { label: "Uso de imagem", description: "Imagem e voz", title: "Termo de Autorização de Uso de Imagem e Voz", scenarios: [{ value: "eventos", label: "Eventos e projetos", brief: "Fotos e vídeos de eventos, projetos e atividades pedagógicas." }, { value: "comunicacao", label: "Comunicação institucional", brief: "Uso em canais institucionais e materiais de comunicação do CEED." }, { value: "sem-autorizacao", label: "Não autorizar divulgação", brief: "Registro expresso de não autorização de divulgação pública." }] },
  ocorrencia: { label: "Ocorrência", description: "Registro do fato", title: "Registro de Ocorrência Escolar", scenarios: [{ value: "convivencia", label: "Convivência escolar", brief: "Fato relacionado à convivência entre estudantes." }, { value: "pedagogica", label: "Acompanhamento pedagógico", brief: "Fato relacionado ao acompanhamento de atividades e aprendizagem." }, { value: "patrimonio", label: "Patrimônio ou segurança", brief: "Fato relacionado a patrimônio, acesso ou segurança." }] },
  declaracao: { label: "Declaração", description: "Institucional", title: "Declaração Institucional", scenarios: [{ value: "matricula", label: "Matrícula e vínculo", brief: "Declaração de vínculo ou matrícula na instituição." }, { value: "frequencia", label: "Frequência", brief: "Declaração de frequência em período informado." }, { value: "participacao", label: "Participação em atividade", brief: "Declaração de participação em atividade, projeto ou evento." }] },
  autorizacao_saida: { label: "Saída", description: "Autorização", title: "Autorização de Saída do Aluno", scenarios: [{ value: "responsavel", label: "Saída com responsável", brief: "Autorização para saída acompanhada por responsável." }, { value: "terceiro", label: "Saída com pessoa autorizada", brief: "Autorização para saída com terceiro identificado." }, { value: "atividade", label: "Saída para atividade externa", brief: "Autorização para deslocamento relacionado a atividade escolar." }] },
  ata: { label: "Ata", description: "Reunião administrativa", title: "Ata de Reunião Administrativa", scenarios: [{ value: "responsaveis", label: "Reunião com responsáveis", brief: "Registro de pauta e decisões com responsáveis." }, { value: "pedagogica", label: "Reunião pedagógica", brief: "Registro de planejamento e encaminhamentos pedagógicos." }, { value: "administrativa", label: "Reunião administrativa", brief: "Registro de deliberações e responsáveis por ações administrativas." }] },
  compromisso: { label: "Compromisso", description: "Ciência e compromisso", title: "Termo de Ciência e Compromisso", scenarios: [{ value: "regimento", label: "Ciência do regimento", brief: "Ciência e compromisso com as regras institucionais." }, { value: "recuperacao", label: "Plano de recuperação", brief: "Compromisso com plano de acompanhamento e recuperação." }, { value: "convivencia", label: "Compromisso de convivência", brief: "Compromisso com regras de convivência e acompanhamento." }] },
};

const clean = (value: string | undefined) => value?.trim() || null;

export function createInstitutionalDocumentSnapshot(input: InstitutionalDocumentDraft): InstitutionalDocumentSnapshot {
  const template = institutionalDocumentTemplates[input.documentType];
  const scenario = template.scenarios.find(item => item.value === input.caseCode);
  if (!scenario) throw new Error("Selecione um caso escolar válido para o documento.");
  return {
    version: 1,
    documentType: input.documentType,
    title: template.title,
    caseCode: scenario.value,
    caseLabel: scenario.label,
    recipientName: input.recipientName.trim(),
    guardianName: clean(input.guardianName),
    className: clean(input.className),
    issueDate: input.issueDate,
    eventDate: clean(input.eventDate),
    place: clean(input.place),
    issuerName: input.issuerName.trim(),
    subject: input.subject!.trim(),
    facts: `${scenario.brief}\n\n${input.facts!.trim()}`,
    legalBasis: input.legalBasis!.trim(),
    actionText: input.actionText!.trim(),
    startDate: clean(input.startDate),
    endInfo: clean(input.endInfo),
    notes: clean(input.notes),
  };
}
