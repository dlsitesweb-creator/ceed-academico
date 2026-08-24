import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, ArrowRight, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";
import { FormEvent, useState } from "react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";

const BRAND = "/manus-storage/ceed-brasao-oficial_02a91b4d.png";

export default function Login() {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const login = trpc.auth.login.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      setLocation("/portal");
    },
    onError: error => toast.error(error.message || "Não foi possível entrar no portal."),
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    await login.mutateAsync({ username, password });
  }

  return <main className="min-h-screen bg-[#071d42] p-4 text-[#102b56] sm:p-8"><div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-6xl overflow-hidden rounded-[2rem] bg-[#f8f8f5] shadow-2xl lg:grid-cols-[1.05fr_.95fr]">
    <section className="relative hidden overflow-hidden bg-[#0a2d63] p-12 text-white lg:block"><div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(37,103,194,.72),transparent_32%),linear-gradient(145deg,#061936_8%,#0a3673_100%)]" /><div className="relative flex h-full flex-col justify-between"><Link href="/" className="inline-flex items-center gap-3 text-sm font-semibold text-white/80 hover:text-white"><ArrowLeft className="h-4 w-4" /> Voltar ao site</Link><div><img src={BRAND} alt="Brasão oficial do CEED" className="mb-9 h-20 w-20 rounded-2xl object-cover shadow-lg" /><p className="text-xs font-bold uppercase tracking-[.24em] text-[#e5c36c]">Portal acadêmico</p><h1 className="mt-5 max-w-md font-display text-5xl leading-[.98]">Sua rotina escolar, em um único lugar.</h1><p className="mt-6 max-w-md text-base leading-7 text-[#d2e0f4]">Acesse notas, frequência, atividades, horários e comunicados com segurança.</p></div><div className="flex items-center gap-3 border-t border-white/15 pt-6 text-sm text-white/70"><ShieldCheck className="h-5 w-5 text-[#e5c36c]" /> Acesso protegido e individual</div></div></section>
    <section className="flex items-center justify-center p-7 sm:p-12"><div className="w-full max-w-sm"><Link href="/" className="mb-10 inline-flex items-center gap-3 lg:hidden"><img src={BRAND} alt="Brasão CEED" className="h-11 w-11 rounded-xl object-cover" /><span className="font-bold tracking-[.12em] text-[#09275a]">CEED</span></Link><p className="text-xs font-bold uppercase tracking-[.2em] text-[#a77925]">Acesso ao sistema</p><h2 className="mt-3 font-display text-4xl tracking-[-.04em] text-[#0a2d63]">Bem-vindo de volta.</h2><p className="mt-3 text-sm leading-6 text-[#63748b]">Informe seu usuário e sua senha para continuar.</p><form className="mt-9 grid gap-5" onSubmit={submit}><label className="grid gap-2 text-sm font-semibold text-[#26436a]">Usuário<div className="relative"><UserRound className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c8ea7]" /><Input autoComplete="username" value={username} onChange={event => setUsername(event.target.value)} className="h-12 border-[#d6dde7] bg-white pl-11" placeholder="Seu usuário" required /></div></label><label className="grid gap-2 text-sm font-semibold text-[#26436a]">Senha<div className="relative"><LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c8ea7]" /><Input autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} type="password" className="h-12 border-[#d6dde7] bg-white pl-11" placeholder="Sua senha" required /></div></label><Button disabled={login.isPending} className="mt-3 h-12 bg-[#0c3e9c] text-sm font-bold text-white hover:bg-[#072e77]">{login.isPending ? "Entrando..." : "Entrar no portal"}<ArrowRight className="ml-2 h-4 w-4" /></Button></form><p className="mt-8 text-center text-xs leading-5 text-[#7a899d]">Se precisar de acesso, fale com a secretaria do CEED.</p></div></section>
  </div></main>;
}
