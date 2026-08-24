import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { AlertTriangle, ShieldCheck, Wrench } from "lucide-react";
import { FormEvent, useState } from "react";
import { toast } from "sonner";

const textareaClass = "min-h-32 w-full rounded-xl border border-[#dce6f2] bg-white px-3 py-3 text-sm leading-6 text-[#122446] shadow-sm outline-none transition placeholder:text-[#9aa5b6] focus:border-[#0c3e9c] focus:ring-2 focus:ring-[#0c3e9c]/15";

export default function AdminMaintenance() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.maintenance.status.useQuery();
  const [message, setMessage] = useState("");
  const update = trpc.maintenance.update.useMutation({
    onSuccess: result => {
      utils.maintenance.status.invalidate();
      setMessage(result.message);
      toast.success(result.enabled ? "Modo de manutenção ativado." : "Modo de manutenção desativado.");
    },
    onError: error => toast.error(error.message),
  });
  const currentMessage = message || data?.message || "";
  const save = (event: FormEvent<HTMLFormElement>, enabled: boolean) => {
    event.preventDefault();
    if (enabled && !window.confirm("Ativar a manutenção? Alunos, professores e Secretaria terão o acesso temporariamente bloqueado.")) return;
    update.mutate({ enabled, message: currentMessage || undefined });
  };

  return <section><div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-[.68rem] font-bold uppercase tracking-[.16em] text-[#6e7f96]">Administração CEED</p><h2 className="mt-2 font-display text-3xl tracking-[-.03em] text-[#122446]">Manutenção do sistema</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-[#65758a]">Use este controle quando uma atualização exigir indisponibilidade temporária. A Administração mantém o acesso para acompanhar e desativar o modo.</p></div><Badge className={`w-fit border-0 ${data?.enabled ? "bg-[#fff0eb] text-[#a2442d]" : "bg-[#e6f4eb] text-[#27613d]"}`}>{isLoading ? "Verificando…" : data?.enabled ? "Manutenção ativa" : "Sistema disponível"}</Badge></div><div className="grid gap-6 xl:grid-cols-[.85fr_1.15fr]"><article className="rounded-2xl border border-[#dfe7f1] bg-white p-6 shadow-[0_8px_24px_rgba(18,61,123,.04)]"><span className={`grid h-12 w-12 place-items-center rounded-xl ${data?.enabled ? "bg-[#fff0eb] text-[#b8573d]" : "bg-[#eaf2ff] text-[#0c3e9c]"}`}><Wrench className="h-5 w-5" /></span><h3 className="mt-6 font-display text-2xl text-[#122446]">Estado atual</h3><p className="mt-3 text-sm leading-6 text-[#65758a]">{data?.enabled ? "A página de manutenção está sendo exibida aos visitantes e os perfis não administrativos estão bloqueados no servidor." : "O portal está disponível normalmente para todos os perfis ativos."}</p><div className="mt-6 rounded-xl bg-[#f6f9fd] p-4 text-sm leading-6 text-[#52677f]"><ShieldCheck className="mb-2 h-4 w-4 text-[#0c3e9c]" />Apenas administradores podem alterar este controle.</div></article><form className="rounded-2xl border border-[#dfe7f1] bg-white p-6 shadow-[0_8px_24px_rgba(18,61,123,.04)]" onSubmit={event => save(event, true)}><div className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-[#0c3e9c]" /><h3 className="font-display text-xl text-[#122446]">Mensagem para a comunidade</h3></div><p className="mt-3 text-sm leading-6 text-[#65758a]">Explique de forma breve a indisponibilidade. Não inclua senhas, detalhes técnicos ou informações pessoais.</p><Textarea className={`mt-5 ${textareaClass}`} value={currentMessage} onChange={event => setMessage(event.target.value)} maxLength={1000} placeholder="Estamos realizando uma atualização programada. Tente novamente em alguns instantes." /><p className="mt-2 text-right text-xs text-[#7a8798]">{currentMessage.length}/1000</p><div className="mt-5 flex flex-wrap gap-3"><Button disabled={update.isPending} className="bg-[#0c285a] text-white hover:bg-[#173d79]">{update.isPending ? "Salvando…" : "Ativar manutenção"}</Button><Button type="button" variant="outline" disabled={update.isPending || !data?.enabled} className="border-[#bcd1e8] text-[#0c3e9c]" onClick={() => update.mutate({ enabled: false, message: currentMessage || undefined })}>Desativar manutenção</Button></div></form></div></section>;
}
