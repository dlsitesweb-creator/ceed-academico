import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShieldCheck } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function AdminReportCards() {
  const utils = trpc.useUtils();
  const { data: settings, isLoading } = trpc.admin.reportCardSettings.useQuery();
  const update = trpc.admin.setReportCardDownloadEnabled.useMutation({
    onSuccess: data => { toast.success(data?.reportCardDownloadEnabled ? "Download de boletins liberado para os alunos." : "Download de boletins bloqueado para os alunos."); utils.admin.reportCardSettings.invalidate(); },
    onError: error => toast.error(error.message),
  });
  const enabled = Boolean(settings?.reportCardDownloadEnabled);
  return <div><div className="mb-8"><p className="text-[.68rem] font-bold uppercase tracking-[.16em] text-[#6e7f96]">Administração CEED</p><h2 className="mt-2 font-display text-3xl tracking-[-.03em] text-[#122446]">Boletins acadêmicos</h2><p className="mt-3 max-w-3xl text-sm leading-6 text-[#65758a]">Controle a disponibilidade do download no portal do aluno. Cada arquivo emitido recebe protocolo, hash SHA-256, assinatura HMAC SHA-256 e QR code de verificação.</p></div><section className="max-w-3xl rounded-2xl border border-[#dfe7f1] bg-white p-6 shadow-[0_8px_24px_rgba(18,61,123,.04)]"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start"><div className="flex gap-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#eaf2ff] text-[#0c3e9c]"><ShieldCheck className="h-5 w-5" /></span><div><h3 className="font-display text-xl text-[#122446]">Liberar download de boletins</h3><p className="mt-2 max-w-xl text-sm leading-6 text-[#65758a]">Quando liberado, cada aluno com matrícula ativa poderá baixar somente o próprio boletim. Quando bloqueado, nenhum novo arquivo poderá ser emitido pelo portal.</p></div></div><Badge className={enabled ? "w-fit border-0 bg-[#e6f4eb] text-[#27613d]" : "w-fit border-0 bg-[#f1f4f8] text-[#52677f]"}>{isLoading ? "Carregando" : enabled ? "Liberado" : "Bloqueado"}</Badge></div><div className="mt-6 border-t border-[#edf1f6] pt-5"><Button disabled={isLoading || update.isPending} className={enabled ? "bg-[#6b2432] text-white hover:bg-[#531b27]" : "bg-[#0c3e9c] text-white hover:bg-[#082e75]"} onClick={() => update.mutate({ enabled: !enabled })}>{update.isPending ? "Atualizando…" : enabled ? "Bloquear download de boletins" : "Liberar download de boletins"}</Button></div></section></div>;
}
