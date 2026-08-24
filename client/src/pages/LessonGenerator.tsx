import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { Download, FilePenLine, Plus, Trash2 } from "lucide-react";
import { toPng } from "html-to-image";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";

const LOGO_URL = "/manus-storage/ceed-lesson-logo_563a0fa5.png";
const inputClass = "h-10 w-full rounded-xl border border-[#dce6f2] bg-white px-3 text-sm text-[#122446] shadow-sm outline-none transition placeholder:text-[#9aa5b6] focus:border-[#0c3e9c] focus:ring-2 focus:ring-[#0c3e9c]/15";

type LessonQuestion = {
  type: "objetiva" | "dissertativa";
  prompt: string;
  alternatives: [string, string, string, string];
};

const createQuestion = (): LessonQuestion => ({ type: "objetiva", prompt: "", alternatives: ["", "", "", ""] });

export default function LessonGenerator() {
  const { user } = useAuth();
  const { data: assignments } = trpc.teacher.assignments.useQuery();
  const previewRef = useRef<HTMLDivElement>(null);
  const [assignmentKey, setAssignmentKey] = useState("");
  const [teacherName, setTeacherName] = useState(user?.name || "");
  const [title, setTitle] = useState("Lição de casa");
  const [instructions, setInstructions] = useState("");
  const [questions, setQuestions] = useState<LessonQuestion[]>([createQuestion()]);
  const selectedAssignment = useMemo(() => assignments?.find(item => `${item.classId}:${item.subjectId}` === assignmentKey), [assignments, assignmentKey]);

  const updateQuestion = (index: number, patch: Partial<LessonQuestion>) => setQuestions(current => current.map((question, questionIndex) => questionIndex === index ? { ...question, ...patch } : question));
  const updateAlternative = (questionIndex: number, alternativeIndex: number, value: string) => setQuestions(current => current.map((question, index) => {
    if (index !== questionIndex) return question;
    const alternatives = [...question.alternatives] as LessonQuestion["alternatives"];
    alternatives[alternativeIndex] = value;
    return { ...question, alternatives };
  }));
  const download = async () => {
    if (!selectedAssignment) return toast.error("Selecione uma turma e disciplina autorizadas.");
    if (!teacherName.trim() || !title.trim()) return toast.error("Informe o nome do professor e o título da lição.");
    if (questions.some(question => !question.prompt.trim())) return toast.error("Preencha todas as questões antes de baixar a imagem.");
    if (!previewRef.current) return;
    try {
      const dataUrl = await toPng(previewRef.current, { cacheBust: true, pixelRatio: 2, backgroundColor: "#ffffff" });
      const anchor = document.createElement("a");
      anchor.download = `${title.trim().replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase() || "licao"}-ceed.png`;
      anchor.href = dataUrl;
      anchor.click();
      toast.success("Imagem da lição pronta para download.");
    } catch {
      toast.error("Não foi possível gerar a imagem agora. Tente novamente.");
    }
  };

  return <div>
    <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end"><div><p className="text-[.68rem] font-bold uppercase tracking-[.16em] text-[#6e7f96]">Portal do professor</p><h2 className="mt-2 font-display text-3xl tracking-[-.03em] text-[#122446]">Gerador de lições e atividades</h2><p className="mt-3 max-w-3xl text-sm leading-6 text-[#65758a]">Monte uma atividade no modelo CEED e baixe a imagem pronta para compartilhar. As turmas e disciplinas disponíveis são somente as autorizadas para a sua conta.</p></div><Badge className="w-fit border-0 bg-[#eaf2ff] text-[#0c3e9c]">Até 10 questões</Badge></div>
    <div className="grid gap-7 2xl:grid-cols-[.78fr_1.22fr]">
      <section className="rounded-2xl border border-[#dfe7f1] bg-white p-6 shadow-[0_8px_24px_rgba(18,61,123,.04)]">
        <div className="flex items-center gap-2"><FilePenLine className="h-4 w-4 text-[#0c3e9c]" /><h3 className="font-display text-xl text-[#122446]">Conteúdo da lição</h3></div>
        <div className="mt-5 grid gap-3"><Input className={inputClass} value={teacherName} onChange={event => setTeacherName(event.target.value)} placeholder="Nome do professor" /><select className={inputClass} value={assignmentKey} onChange={event => setAssignmentKey(event.target.value)}><option value="">Selecione turma e disciplina</option>{assignments?.map(item => <option key={item.id} value={`${item.classId}:${item.subjectId}`}>{item.className} · {item.subjectName}</option>)}</select><Input className={inputClass} value={title} onChange={event => setTitle(event.target.value)} placeholder="Título da lição" /><Textarea className="min-h-20 border-[#dce6f2]" value={instructions} onChange={event => setInstructions(event.target.value)} placeholder="Instruções gerais (opcional)" /></div>
        <div className="mt-7"><div className="flex items-center justify-between gap-3"><div><p className="font-bold text-[#183765]">Questões</p><p className="mt-1 text-xs text-[#718096]">Objetivas com quatro alternativas ou propostas discursivas.</p></div><Badge variant="outline" className="border-[#d8e2ef] text-[#52677f]">{questions.length}/10</Badge></div><div className="mt-4 grid gap-4">{questions.map((question, questionIndex) => <article className="rounded-xl border border-[#e4ebf4] p-4" key={questionIndex}><div className="flex items-center justify-between gap-2"><p className="text-sm font-bold text-[#183765]">Questão {questionIndex + 1}</p>{questions.length > 1 && <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setQuestions(current => current.filter((_, index) => index !== questionIndex))} aria-label="Remover questão"><Trash2 className="h-4 w-4" /></Button>}</div><select className={`${inputClass} mt-3`} value={question.type} onChange={event => updateQuestion(questionIndex, { type: event.target.value as LessonQuestion["type"] })}><option value="objetiva">Questão objetiva</option><option value="dissertativa">Proposta dissertativa</option></select><Textarea className="mt-3 min-h-20 border-[#dce6f2]" value={question.prompt} onChange={event => updateQuestion(questionIndex, { prompt: event.target.value })} placeholder={question.type === "dissertativa" ? "Ex.: Faça uma redação dissertativa-argumentativa sobre o tema..." : "Enunciado da questão"} />{question.type === "objetiva" && <div className="mt-3 grid gap-2">{question.alternatives.map((alternative, alternativeIndex) => <Input className={inputClass} key={alternativeIndex} value={alternative} onChange={event => updateAlternative(questionIndex, alternativeIndex, event.target.value)} placeholder={`${String.fromCharCode(65 + alternativeIndex)}. Alternativa`} />)}</div>}</article>)}</div>{questions.length < 10 && <Button type="button" variant="outline" className="mt-4 border-[#b7cbe8] text-[#0c3e9c]" onClick={() => setQuestions(current => [...current, createQuestion()])}><Plus className="mr-2 h-4 w-4" />Adicionar questão</Button>}</div>
        <Button className="mt-7 w-full bg-[#0c3e9c] text-white hover:bg-[#082e75]" onClick={() => void download()}><Download className="mr-2 h-4 w-4" />Baixar imagem da lição</Button>
      </section>
      <section className="overflow-auto rounded-2xl border border-[#dfe7f1] bg-[#edf4fc] p-5 shadow-[0_8px_24px_rgba(18,61,123,.04)]"><p className="mb-4 text-xs font-bold uppercase tracking-[.14em] text-[#52677f]">Pré-visualização do arquivo</p><div ref={previewRef} className="mx-auto min-h-[920px] max-w-[860px] bg-white px-12 py-10 text-[#122446] shadow-[0_18px_45px_rgba(18,61,123,.15)]"><header className="flex items-center justify-between gap-6 border-b-4 border-[#0c3e9c] pb-6"><img src={LOGO_URL} alt="Logotipo do CEED" crossOrigin="anonymous" className="h-14 w-auto max-w-[180px] object-contain" /><div className="text-right"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#0c3e9c]">Centro Educacional Estrela Dalva</p><h3 className="mt-2 font-display text-2xl">{title || "Lição de casa"}</h3></div></header><div className="mt-6 grid gap-2 rounded-xl bg-[#f2f7fd] p-4 text-sm sm:grid-cols-2"><p><strong>Professor(a):</strong> {teacherName || "____________________________"}</p><p><strong>Turma:</strong> {selectedAssignment?.className || "____________________________"}</p><p><strong>Disciplina:</strong> {selectedAssignment?.subjectName || "____________________________"}</p><p><strong>Data:</strong> ____/____/________</p></div>{instructions && <section className="mt-7 rounded-xl border border-[#dce6f2] p-4"><p className="text-xs font-bold uppercase tracking-[.14em] text-[#0c3e9c]">Orientações</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{instructions}</p></section>}<div className="mt-8 grid gap-6">{questions.map((question, index) => <article key={index}><p className="font-bold leading-6">{index + 1}. {question.prompt || "Digite o enunciado da questão."}</p>{question.type === "objetiva" ? <div className="mt-3 grid gap-2 text-sm">{question.alternatives.map((alternative, alternativeIndex) => <p key={alternativeIndex}>{String.fromCharCode(65 + alternativeIndex)}) {alternative || "Alternativa"}</p>)}</div> : <div className="mt-4 h-28 border-b border-dashed border-[#9baec7]" />}</article>)}</div><footer className="mt-12 border-t border-[#dce6f2] pt-4 text-center text-[10px] font-bold uppercase tracking-[.16em] text-[#607087]">CEED · Educação que forma para aprender, crescer e transformar.</footer></div></section>
    </div>
  </div>;
}
