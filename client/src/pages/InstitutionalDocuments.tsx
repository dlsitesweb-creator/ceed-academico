import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { Download, FileCheck2, FileSignature, LoaderCircle, ShieldCheck } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

const fieldClass = "h-10 w-full rounded-xl border border-[#d7e4f2] bg-white px-3 text-sm text-[#122446] shadow-sm outline-none transition placeholder:text-[#98a9bf] focus:border-[#0c3e9c] focus:ring-2 focus:ring-[#0c3e9c]/15";
const documentTypes = ["advertencia", "suspensao", "uso_imagem", "ocorrencia", "declaracao", "autorizacao_saida", "ata", "compromisso"] as const;

function savePdf(result: { filename: string; pdfBase64: string }) {
  const bytes = Uint8Array.from(atob(result.pdfBase64), char => char.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url; link.download = result.filename; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function InstitutionalDocuments() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const { data: templates } = trpc.documents.templates.useQuery();
  const { data: documents, isLoading } = trpc.documents.list.useQuery();
  const [documentType, setDocumentType] = useState<(typeof documentTypes)[number]>("declaracao");
  const [caseCode, setCaseCode] = useState("");
  const template = useMemo(() => templates?.find(item => item.value === documentType), [templates, documentType]);
  const selectedCase = useMemo(() => template?.scenarios.find(item => item.value === caseCode), [template, caseCode]);
  const issue = trpc.documents.issue.useMutation({ onSuccess: result => { savePdf(result); toast.success("Documento emitido, assinado e baixado em PDF."); utils.documents.list.invalidate(); }, onError: error => toast.error(error.message) });
  const download = trpc.documents.download.useMutation({ onSuccess: result => savePdf(result), onError: error => toast.error(error.message) });
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => { if (!templates?.some(item => item.value === documentType)) setDocumentType("declaracao"); }, [templates, documentType]);
  useEffect(() => { setCaseCode(template?.scenarios[0]?.value || ""); }, [documentType, template?.scenarios]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    issue.mutate({
      documentType, caseCode,
      recipientName: String(form.get("recipientName")), guardianName: String(form.get("guardianName") || "") || undefined,
      className: String(form.get("className") || "") || undefined, issueDate: String(form.get("issueDate")), eventDate: String(form.get("eventDate") || "") || undefined,
      place: String(form.get("place") || "") || undefined, issuerName: String(form.get("issuerName")), subject: String(form.get("subject") || ""),
      facts: String(form.get("facts") || ""), legalBasis: String(form.get("legalBasis") || ""),
      actionText: String(form.get("actionText") || ""), startDate: String(form.get("startDate") || "") || undefined,
      endInfo: String(form.get("endInfo") || "") || undefined, notes: String(form.get("notes") || "") || undefined,
    });
  };

  return <>
    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-[.68rem] font-bold uppercase tracking-[.16em] text-[#6e7f96]">Emissão institucional</p><h2 className="mt-2 font-display text-3xl tracking-[-.03em] text-[#122446]">Central de documentos</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-[#65758a]">Emita documentos administrativos com protocolo, conteúdo congelado e PDF verificável por QR code.</p></div><Badge className="w-fit border-0 bg-[#e9f2ff] text-[#0c3e9c]"><ShieldCheck className="mr-1 h-3.5 w-3.5" />Acesso autorizado</Badge></div>
    <div className="grid gap-6 xl:grid-cols-[.9fr_1.1fr]">
      <section className="rounded-2xl border border-[#dce6f2] bg-white p-6 shadow-[0_12px_28px_rgba(12,40,90,.04)]"><div className="flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eaf2ff] text-[#0c3e9c]"><FileSignature className="h-5 w-5" /></span><div><p className="text-xs font-bold uppercase tracking-[.14em] text-[#0c3e9c]">Novo documento</p><h3 className="mt-1 font-display text-xl text-[#0c285a]">Escolha o modelo</h3></div></div>
        <div className="mt-5 grid grid-cols-2 gap-2">{templates?.map(item => <button type="button" key={item.value} onClick={() => setDocumentType(item.value as typeof documentType)} className={`rounded-xl border p-3 text-left transition ${documentType === item.value ? "border-[#0c3e9c] bg-[#edf5ff] shadow-sm" : "border-[#dce6f2] bg-[#fbfdff] hover:border-[#9fc1f7]"}`}><strong className="block text-xs text-[#183765]">{item.label}</strong><span className="mt-1 block text-[.65rem] text-[#718198]">{item.description}</span></button>)}</div>
        <form key={documentType} className="mt-6 grid gap-3" onSubmit={submit}>
          <label className="text-xs font-bold text-[#52677f]">Tipo de documento<select className={`${fieldClass} mt-1 cursor-pointer`} value={documentType} onChange={event => setDocumentType(event.target.value as typeof documentType)}>{templates?.map(item => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label>
          <label className="text-xs font-bold text-[#52677f]">Caso escolar selecionado<select required className={`${fieldClass} mt-1 cursor-pointer`} value={caseCode} onChange={event => setCaseCode(event.target.value)}>{template?.scenarios.map(item => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label>
          {selectedCase && <div className="rounded-xl border border-[#cfe0f5] bg-[#f4f8fe] px-4 py-3 text-xs leading-5 text-[#526f91]"><strong className="text-[#183765]">Contexto selecionado:</strong> {selectedCase.brief}</div>}
          <div className="grid gap-3 sm:grid-cols-2"><Input className={fieldClass} name="recipientName" required placeholder="Aluno(a) ou interessado(a)" /><Input className={fieldClass} name="guardianName" placeholder="Responsável, se aplicável" /><Input className={fieldClass} name="className" placeholder="Turma ou vínculo" /><Input className={fieldClass} name="place" defaultValue="Rio de Janeiro/RJ" placeholder="Local de emissão" /><label className="text-xs font-bold text-[#52677f]">Data de emissão<Input className={`${fieldClass} mt-1`} type="date" name="issueDate" defaultValue={today} required /></label><label className="text-xs font-bold text-[#52677f]">Data do fato, se aplicável<Input className={`${fieldClass} mt-1`} type="date" name="eventDate" /></label></div>
          <Input className={fieldClass} name="issuerName" required defaultValue={user?.name || ""} placeholder="Nome completo e função do emissor" />
          <Input className={fieldClass} name="subject" required minLength={3} placeholder="Assunto principal (obrigatório)" />
          <Textarea className="min-h-24 border-[#d7e4f2]" name="facts" required minLength={20} placeholder="Descreva objetivamente o caso (obrigatório)" />
          <Textarea className="min-h-20 border-[#d7e4f2]" name="legalBasis" required minLength={5} placeholder="Base institucional, regimento ou procedimento (obrigatório)" />
          <Textarea className="min-h-20 border-[#d7e4f2]" name="actionText" required minLength={5} placeholder="Providência, condição ou autorização (obrigatório)" />
          <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold text-[#52677f]">Início, se aplicável<Input className={`${fieldClass} mt-1`} type="date" name="startDate" /></label><Input className={fieldClass} name="endInfo" placeholder="Data, horário ou condição final" /></div>
          <Textarea className="min-h-16 border-[#d7e4f2]" name="notes" placeholder="Observações adicionais" />
          <Button disabled={issue.isPending || !caseCode} className="mt-2 h-11 bg-[#0c3e9c] font-bold text-white hover:bg-[#082f78]">{issue.isPending ? <><LoaderCircle className="mr-2 h-4 w-4 animate-spin" />Emitindo…</> : <><FileCheck2 className="mr-2 h-4 w-4" />Emitir e baixar PDF verificável</>}</Button>
        </form>
      </section>
      <section className="rounded-2xl border border-[#dce6f2] bg-white p-6 shadow-[0_12px_28px_rgba(12,40,90,.04)]"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-[#0c3e9c]">Histórico protegido</p><h3 className="mt-1 font-display text-xl text-[#0c285a]">Documentos emitidos</h3></div><Badge variant="outline" className="border-[#ceddf1] text-[#4f6c8e]">{documents?.length ?? 0} registros</Badge></div><div className="mt-5 divide-y divide-[#e9eff7]">{isLoading ? <div className="grid h-40 place-items-center text-sm text-[#718198]"><LoaderCircle className="mr-2 inline h-4 w-4 animate-spin" />Carregando documentos…</div> : documents?.length ? documents.map(document => <article key={document.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="truncate text-sm font-bold text-[#183765]">{document.title}</p><p className="mt-1 text-xs text-[#65758a]">{document.protocol} · {document.recipientName} · Emitido por {document.createdByName || "CEED"}</p><p className="mt-1 text-[.68rem] text-[#8a99aa]">{new Date(document.createdAt).toLocaleString("pt-BR")}</p></div><Button variant="outline" size="sm" disabled={download.isPending} onClick={() => download.mutate({ id: document.id })} className="shrink-0 border-[#cbdcf2] text-[#0c3e9c]"><Download className="mr-1 h-3.5 w-3.5" />PDF</Button></article>) : <div className="grid min-h-40 place-items-center rounded-xl border border-dashed border-[#d7e4f2] p-6 text-center"><div><FileSignature className="mx-auto h-7 w-7 text-[#80a4d2]" /><p className="mt-3 text-sm font-bold text-[#274776]">Nenhum documento emitido</p><p className="mt-1 text-xs leading-5 text-[#718198]">Os documentos gerados aparecerão aqui com protocolo e download seguro.</p></div></div>}</div>
        <div className="mt-6 rounded-xl border border-[#cfe0f5] bg-[#f4f8fe] p-4"><div className="flex gap-3"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0c3e9c]" /><p className="text-xs leading-5 text-[#526f91]"><strong className="text-[#183765]">Comprovação de autenticidade.</strong> Cada PDF registra um hash SHA-256, assinatura HMAC SHA-256 e QR code. Alterações posteriores não preservam a validação original.</p></div></div>
      </section>
    </div>
  </>;
}
