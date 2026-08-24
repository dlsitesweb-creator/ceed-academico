import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { FormEvent } from "react";
import { toast } from "sonner";

const selectClass = "h-10 w-full cursor-pointer rounded-xl border border-[#dce6f2] bg-white px-3 text-sm text-[#122446] shadow-sm outline-none transition focus:border-[#0c3e9c] focus:ring-2 focus:ring-[#0c3e9c]/15";

export default function AdminEnrollments() {
  const utils = trpc.useUtils();
  const { data: accounts, isLoading: accountsLoading } = trpc.admin.users.useQuery();
  const { data: classes, isLoading: classesLoading } = trpc.admin.classes.useQuery();
  const { data: enrollments, isLoading: enrollmentsLoading } = trpc.admin.enrollments.useQuery();
  const create = trpc.admin.createEnrollment.useMutation({
    onSuccess: () => {
      toast.success("Matrícula registrada com sucesso.");
      utils.admin.enrollments.invalidate();
    },
    onError: error => toast.error(error.message),
  });

  const students = accounts?.registered.filter(person => person.role === "aluno" && person.isActive) ?? [];
  const activeClasses = classes?.filter(item => item.isActive) ?? [];
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    create.mutate({ studentId: Number(form.get("studentId")), classId: Number(form.get("classId")) });
  };

  return <div>
    <div className="mb-8"><p className="text-[.68rem] font-bold uppercase tracking-[.16em] text-[#6e7f96]">Administração CEED</p><h2 className="mt-2 font-display text-3xl tracking-[-.03em] text-[#122446]">Matrículas em turmas</h2><p className="mt-3 max-w-3xl text-sm leading-6 text-[#65758a]">A Administração também pode lançar alunos em turmas. A operação preserva os vínculos já existentes e aceita somente alunos ativos em turmas ativas.</p></div>
    <div className="grid gap-6 xl:grid-cols-[.72fr_1.28fr]">
      <section className="rounded-2xl border border-[#dfe7f1] bg-white p-6 shadow-[0_8px_24px_rgba(18,61,123,.04)]">
        <p className="text-xs font-bold uppercase tracking-[.14em] text-[#0c3e9c]">Novo vínculo</p>
        <h3 className="mt-2 font-display text-xl text-[#122446]">Lançar aluno em turma</h3>
        <form className="mt-6 grid gap-3" onSubmit={submit}>
          <select required className={selectClass} name="studentId" defaultValue="" disabled={accountsLoading}><option value="" disabled>Selecione um aluno ativo</option>{students.map(student => <option key={student.id} value={student.id}>{student.name || "Aluno sem nome"} · {student.username || "sem usuário"}</option>)}</select>
          <select required className={selectClass} name="classId" defaultValue="" disabled={classesLoading}><option value="" disabled>Selecione uma turma ativa</option>{activeClasses.map(item => <option key={item.id} value={item.id}>{item.name} · {item.level}</option>)}</select>
          <Button disabled={create.isPending || !students.length || !activeClasses.length} className="mt-2 bg-[#0c3e9c] text-white hover:bg-[#082e75]">{create.isPending ? "Registrando…" : "Registrar matrícula"}</Button>
        </form>
      </section>
      <section className="rounded-2xl border border-[#dfe7f1] bg-white p-6 shadow-[0_8px_24px_rgba(18,61,123,.04)]">
        <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-[#6e7f96]">Vínculos atuais</p><h3 className="mt-2 font-display text-xl text-[#122446]">Matrículas registradas</h3></div><Badge className="border-0 bg-[#eaf2ff] text-[#0c3e9c]">{enrollments?.length ?? 0} vínculos</Badge></div>
        {enrollmentsLoading ? <div className="mt-6 h-36 animate-pulse rounded-xl bg-[#edf3fb]" /> : <div className="mt-5 divide-y divide-[#edf1f6]">{enrollments?.length ? enrollments.map(item => <div key={item.id} className="flex items-center justify-between gap-3 py-4"><div><p className="font-bold text-[#183765]">{item.studentName}</p><p className="mt-1 text-xs text-[#65758a]">{item.className}{item.registrationCode ? ` · ${item.registrationCode}` : ""}</p></div><Badge variant="outline" className="border-[#d8e2ef] text-[#52677f]">{item.status}</Badge></div>) : <p className="py-10 text-center text-sm text-[#65758a]">Nenhuma matrícula registrada.</p>}</div>}
      </section>
    </div>
  </div>;
}
