import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";

export default function VerifyDocument() {
  const code = new URLSearchParams(window.location.search).get("codigo") || "";
  const verification = trpc.documents.verify.useQuery({ code }, { enabled: Boolean(code) });
  const valid = verification.data?.valid;
  return <main className="grid min-h-screen place-items-center bg-[#071d42] p-5"><section className="w-full max-w-xl rounded-3xl bg-white p-8 text-center shadow-2xl"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#37629b]">Centro Educacional Estrela Dalva</p><h1 className="mt-3 font-display text-3xl text-[#0c285a]">Verificação de documento</h1>{verification.isLoading ? <p className="mt-6 text-sm text-[#65758a]">Validando assinatura criptográfica…</p> : !code ? <><Badge className="mt-6 border-0 bg-[#fbe2dc] text-[#a2442d]">Código ausente</Badge><p className="mt-4 text-sm leading-6 text-[#65758a]">Use o QR code ou o link completo informado no documento PDF para realizar a verificação.</p></> : valid ? <><Badge className="mt-6 border-0 bg-[#e4f1e7] text-[#27613d]">Documento autêntico</Badge><p className="mt-4 text-sm leading-6 text-[#52677f]">A assinatura HMAC SHA-256 foi validada com sucesso. O documento <strong>{verification.data?.title}</strong>, protocolo <strong>{verification.data?.protocol}</strong>, corresponde a uma emissão registrada pelo CEED em {verification.data?.issuedAt ? new Date(verification.data.issuedAt).toLocaleString("pt-BR") : "data indisponível"}.</p></> : <><Badge className="mt-6 border-0 bg-[#fbe2dc] text-[#a2442d]">Documento não validado</Badge><p className="mt-4 text-sm leading-6 text-[#65758a]">{verification.data?.reason || "Não foi possível validar este código de verificação."}</p></>}<Link href="/"><Button variant="outline" className="mt-7 border-[#cbdcf2] text-[#26436a]">Voltar ao site</Button></Link></section></main>;
}
