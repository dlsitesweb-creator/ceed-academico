import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Construction, ShieldCheck } from "lucide-react";

export default function SystemMaintenanceGate({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { data } = trpc.maintenance.status.useQuery(undefined, { refetchInterval: 20_000 });

  if (data?.enabled && user?.role !== "admin") {
    return <main className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_top,#164996_0%,#071d42_58%,#03122d_100%)] px-5 text-white"><section className="w-full max-w-2xl rounded-[2rem] border border-white/15 bg-white/8 p-8 text-center shadow-2xl backdrop-blur sm:p-12"><span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-white/15 bg-white/10 text-[#bcd5ff]"><Construction className="h-8 w-8" strokeWidth={1.5} /></span><p className="mt-7 text-xs font-bold uppercase tracking-[.18em] text-[#bcd5ff]">Centro Educacional Estrela Dalva</p><h1 className="mt-3 font-display text-4xl tracking-[-.04em] sm:text-5xl">Sistema em manutenção</h1><p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-white/80 sm:text-base">{data.message}</p><div className="mt-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white/85"><ShieldCheck className="h-4 w-4 text-[#bcd5ff]" />Acesso temporariamente indisponível</div></section></main>;
  }

  return <>{children}</>;
}
