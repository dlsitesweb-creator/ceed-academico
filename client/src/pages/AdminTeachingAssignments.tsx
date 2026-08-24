import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { Link2Off, Plus, ShieldCheck } from "lucide-react";
import { FormEvent } from "react";
import { toast } from "sonner";

const selectClass = "h-10 w-full rounded-xl border border-[#dce6f2] bg-white px-3 text-sm text-[#122446] shadow-sm outline-none transition focus:border-[#0c3e9c] focus:ring-2 focus:ring-[#0c3e9c]/15";

export default function AdminTeachingAssignments() {
  const utils = trpc.useUtils();
  const { data: usersData } = trpc.admin.users.useQuery();
  const { data: subjects } = trpc.admin.subjects.useQuery();
  const { data: assignments, isLoading } = trpc.admin.assignments.useQuery();
  const create = trpc.admin.createAssignment.useMutation({ onSuccess: () => { toast.success("Disciplina atribuída ao professor."); utils.admin.assignments.invalidate(); }, onError: error => toast.error(error.message) });
  const remove = trpc.admin.deleteAssignment.useMutation({ onSuccess: () => { toast.success("Atribuição removida. O professor não terá mais acesso a esta disciplina."); utils.admin.assignments.invalidate(); }, onError: error => toast.error(error.message) });
  const teachers = usersData?.registered.filter(person => person.role === "professor" && person.isActive) ?? [];

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    create.mutate({ teacherId: Number(form.get("teacherId")), subjectId: Number(form.get("subjectId")) }, { onSuccess: () => formElement.reset() });
  };

  return <><div className="mb-8"><p className="text-[.68rem] font-bold uppercase tracking-[.16em] text-[#6e7f96]">Organização acadêmica</p><h2 className="mt-2 font-display text-3xl tracking-[-.03em] text-[#122446]">Atribuições docentes</h2><p className="mt-3 max-w-3xl text-sm leading-6 text-[#65758a]">Um professor pode receber várias disciplinas. Cada <strong>disciplina</strong> pertence a apenas um professor ativo; remova o vínculo antes de corrigir uma atribuição.</p></div>
    <div className="grid gap-6 xl:grid-cols-[.75fr_1.25fr]"><section className="rounded-2xl border border-[#dce6f2] bg-white p-6"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eaf2ff] text-[#0c3e9c]"><Plus className="h-5 w-5" /></span><div><h3 className="font-display text-xl text-[#0c285a]">Nova atribuição</h3><p className="mt-1 text-xs text-[#65758a]">Escolha o professor e a disciplina.</p></div></div><form className="mt-6 grid gap-3" onSubmit={submit}><select required className={selectClass} name="teacherId" defaultValue=""><option value="" disabled>Selecione um professor</option>{teachers.map(teacher => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select><select required className={selectClass} name="subjectId" defaultValue=""><option value="" disabled>Selecione uma disciplina</option>{subjects?.filter(item => item.isActive).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select><Button disabled={create.isPending || !teachers.length} className="mt-2 bg-[#0c3e9c] text-white hover:bg-[#082f78]">Atribuir disciplina</Button></form><div className="mt-5 rounded-xl border border-[#cfe0f5] bg-[#f4f8fe] p-4 text-xs leading-5 text-[#526f91]"><ShieldCheck className="mr-2 inline h-4 w-4 text-[#0c3e9c]" />O portal do professor verifica a disciplina no servidor antes de liberar turmas, notas, frequência, materiais e avaliações.</div></section>
      <section className="rounded-2xl border border-[#dce6f2] bg-white p-6"><div className="flex items-center justify-between gap-3"><div><h3 className="font-display text-xl text-[#0c285a]">Disciplinas atribuídas</h3><p className="mt-1 text-xs text-[#65758a]">Remova uma atribuição em caso de definição incorreta.</p></div><Badge variant="outline" className="border-[#cfe0f5] text-[#4f6c8e]">{assignments?.length ?? 0} vínculos</Badge></div><div className="mt-5 divide-y divide-[#e9eff7]">{isLoading ? <p className="py-8 text-sm text-[#65758a]">Carregando atribuições…</p> : assignments?.length ? assignments.map(item => <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="font-bold text-[#183765]">{item.teacherName}</p><p className="mt-1 text-xs text-[#65758a]">{item.subjectName}</p></div><Button variant="outline" size="sm" disabled={remove.isPending} onClick={() => remove.mutate({ id: item.id })} className="border-destructive/35 text-destructive hover:bg-destructive hover:text-white"><Link2Off className="mr-1 h-3.5 w-3.5" />Retirar</Button></article>) : <div className="rounded-xl border border-dashed border-[#d7e4f2] p-8 text-center"><p className="font-bold text-[#274776]">Nenhuma disciplina atribuída</p><p className="mt-2 text-xs text-[#718198]">Crie disciplinas e professores para registrar os vínculos.</p></div>}</div></section></div>
  </>;
}
