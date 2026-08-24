import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { Download, FileText, MessageSquareText } from "lucide-react";
import { toast } from "sonner";

function downloadPdf(base64: string, filename: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function AdminSupportHistory() {
  const { data: tickets, isLoading } = trpc.support.adminClosedTickets.useQuery();
  const exportHistory = trpc.support.exportClosedHistoryPdf.useMutation({
    onSuccess: result => { downloadPdf(result.pdfBase64, result.filename); toast.success(`${result.count} chamado(s) exportado(s) para controle interno.`); },
    onError: error => toast.error(error.message),
  });
  return <section><div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-[.68rem] font-bold uppercase tracking-[.16em] text-[#6e7f96]">Controle interno</p><h2 className="mt-2 font-display text-3xl tracking-[-.03em] text-[#122446]">Histórico de atendimentos</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-[#65758a]">Exporte em um único PDF todas as conversas encerradas, com protocolo, aluno, categoria, avaliação e mensagens registradas.</p></div><Button className="bg-[#0c285a] text-white" disabled={exportHistory.isPending} onClick={() => exportHistory.mutate()}><Download className="mr-2 h-4 w-4" />{exportHistory.isPending ? "Gerando PDF…" : "Exportar histórico em PDF"}</Button></div><div className="grid gap-6 xl:grid-cols-[.6fr_1.4fr]"><article className="rounded-2xl border border-[#dfe7f1] bg-white p-6 shadow-[0_8px_24px_rgba(18,61,123,.04)]"><span className="grid h-12 w-12 place-items-center rounded-xl bg-[#eaf2ff] text-[#0c3e9c]"><FileText className="h-5 w-5" /></span><p className="mt-6 text-sm font-semibold text-[#65758a]">Chamados encerrados</p><p className="mt-2 text-4xl font-extrabold text-[#122446]">{tickets?.length ?? "—"}</p><p className="mt-4 text-sm leading-6 text-[#65758a]">O arquivo é gerado sob demanda e reúne somente registros finalizados, para apoio à gestão interna.</p></article><section className="rounded-2xl border border-[#dfe7f1] bg-white p-6 shadow-[0_8px_24px_rgba(18,61,123,.04)]"><div className="flex items-center gap-2"><MessageSquareText className="h-4 w-4 text-[#0c3e9c]" /><h3 className="font-display text-xl text-[#122446]">Prévia dos registros incluídos</h3></div><div className="mt-5 divide-y divide-[#edf1f6]">{isLoading ? <p className="py-8 text-sm text-[#718198]">Carregando histórico…</p> : tickets?.length ? tickets.map(ticket => <div className="flex flex-wrap items-center justify-between gap-4 py-4" key={ticket.id}><div><p className="font-bold text-[#183765]">{ticket.protocol} · {ticket.subject}</p><p className="mt-1 text-xs text-[#718198]">{ticket.studentName || "Aluno não identificado"}{ticket.registrationCode ? ` · ${ticket.registrationCode}` : ""}</p></div><Badge variant="outline" className="border-[#dce6f2] text-[#52677f]">{ticket.ratingScore === null ? "Sem avaliação" : `${ticket.ratingScore}/5`}</Badge></div>) : <div className="grid min-h-36 place-items-center text-center"><p className="max-w-sm text-sm leading-6 text-[#718198]">Ainda não há chamados encerrados para incluir no PDF consolidado.</p></div>}</div></section></div></section>;
}
