import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { CheckCircle2, ShieldAlert, ShieldCheck } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { useLocation } from "wouter";

export default function VerifyReportCard() {
  const [location] = useLocation();
  const initialCode = useMemo(() => new URLSearchParams(location.split("?")[1] || "").get("codigo") || "", [location]);
  const [code, setCode] = useState(initialCode);
  const [submittedCode, setSubmittedCode] = useState(initialCode);
  const result = trpc.reportCards.verify.useQuery({ code: submittedCode || "código-inválido-para-consulta" }, { enabled: Boolean(submittedCode) });
  const submit = (event: FormEvent) => { event.preventDefault(); setSubmittedCode(code.trim()); };
  return <main className="min-h-screen bg-[#f4f8fd] px-5 py-12 text-[#122446]"><div className="mx-auto max-w-2xl"><a href="/" className="text-xs font-bold uppercase tracking-[.16em] text-[#0c3e9c]">Centro Educacional Estrela Dalva</a><section className="mt-6 rounded-3xl border border-[#dfe7f1] bg-white p-7 shadow-[0_18px_50px_rgba(18,61,123,.08)]"><div className="flex items-start gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#eaf2ff] text-[#0c3e9c]"><ShieldCheck className="h-6 w-6" /></span><div><p className="text-xs font-bold uppercase tracking-[.14em] text-[#6e7f96]">Consulta pública</p><h1 className="mt-2 font-display text-3xl tracking-[-.03em]">Verificar boletim</h1><p className="mt-3 text-sm leading-6 text-[#65758a]">Informe o código presente no QR code ou no rodapé do boletim para conferir a assinatura do registro.</p></div></div><form className="mt-7 flex flex-col gap-3 sm:flex-row" onSubmit={submit}><Input className="h-11 border-[#cfdceb]" value={code} onChange={event => setCode(event.target.value)} placeholder="Cole o código de verificação" /><Button className="h-11 bg-[#0c3e9c] text-white hover:bg-[#082e75]">Verificar</Button></form>{result.isFetching && <p className="mt-6 text-sm text-[#65758a]">Consultando registro…</p>}{result.data && <div className={result.data.valid ? "mt-7 rounded-2xl border border-[#b9dfc4] bg-[#f2fbf4] p-5" : "mt-7 rounded-2xl border border-[#f0c7c0] bg-[#fff6f4] p-5"}>{result.data.valid ? <div className="flex gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#277040]" /><div><p className="font-bold text-[#225e36]">Boletim válido</p><p className="mt-2 text-sm leading-6 text-[#315c41]">Registro emitido pelo CEED para <strong>{result.data.studentName}</strong>, turma <strong>{result.data.className}</strong>.</p><p className="mt-2 text-xs text-[#527461]">Protocolo: {result.data.protocol}</p></div></div> : <div className="flex gap-3"><ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#a54736]" /><div><p className="font-bold text-[#923c2c]">Não foi possível validar o boletim</p><p className="mt-2 text-sm text-[#874c42]">{result.data.reason}</p></div></div>}</div>}</section></div></main>;
}
