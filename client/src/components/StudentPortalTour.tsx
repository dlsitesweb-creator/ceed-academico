import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowLeft, ArrowRight, BookOpenCheck, CalendarCheck2, CheckCircle2, ClipboardCheck, GraduationCap, Megaphone, Menu, Sparkles, UsersRound } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { shouldShowStudentTour, STUDENT_TOUR_STORAGE_KEY } from "@/lib/studentTour";

const steps = [
  { icon: GraduationCap, title: "Bem-vindo ao seu portal", text: "Aqui você acompanha sua vida acadêmica em um espaço organizado, privado e acessível.", label: "Começar a conhecer" },
  { icon: Menu, title: "Use o menu de navegação", text: "No lado esquerdo ficam todos os caminhos do portal. No celular, toque no ícone de menu para abrir as opções.", label: "Menu" },
  { icon: BookOpenCheck, title: "Notas e frequência", text: "Consulte o boletim e o acompanhamento de presença sempre que a escola publicar novos registros.", label: "Acompanhamento" },
  { icon: ClipboardCheck, title: "Atividades e materiais", text: "Nesta área você encontra tarefas, arquivos enviados pelos professores e avaliações online disponíveis para sua turma.", label: "Estudos" },
  { icon: Megaphone, title: "Comunicados importantes", text: "Os avisos da escola aparecem apenas para os perfis e turmas autorizados. Verifique esta área regularmente.", label: "Avisos" },
  { icon: UsersRound, title: "Fale com a Secretaria", text: "Se precisar de ajuda, abra a área Secretaria para iniciar e acompanhar um atendimento pelo portal.", label: "Atendimento" },
  { icon: CheckCircle2, title: "Você já pode começar", text: "Este guia continua disponível quando precisar. Basta clicar em “Não sei usar o portal” no canto inferior direito.", label: "Pronto" },
] as const;

export default function StudentPortalTour() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [hasSeenTour, setHasSeenTour] = useState(true);
  const current = steps[step]!;
  const Icon = current.icon;

  useEffect(() => {
    const shouldShow = shouldShowStudentTour(localStorage.getItem(STUDENT_TOUR_STORAGE_KEY));
    setHasSeenTour(!shouldShow);
    if (shouldShow) {
      const timer = window.setTimeout(() => setOpen(true), 420);
      return () => window.clearTimeout(timer);
    }
  }, []);

  const finish = () => { localStorage.setItem(STUDENT_TOUR_STORAGE_KEY, "seen"); setHasSeenTour(true); setOpen(false); setStep(0); };
  const start = () => { setStep(0); setOpen(true); };
  const next = () => step === steps.length - 1 ? finish() : setStep(value => value + 1);

  return <>
    <Button type="button" onClick={start} className="fixed bottom-5 right-5 z-40 h-11 rounded-full bg-[#0c3e9c] px-4 text-xs font-bold text-white shadow-[0_12px_32px_rgba(9,50,123,.28)] transition hover:bg-[#082f78] focus-visible:ring-2 focus-visible:ring-[#9fc1f7]">
      <Sparkles className="mr-2 h-4 w-4" />Não sei usar o portal
    </Button>
    <Dialog open={open} onOpenChange={value => { if (!value) finish(); else setOpen(value); }}>
      <DialogContent className="max-w-lg overflow-hidden border-[#cddcf2] bg-white p-0 text-[#122446] shadow-2xl" aria-describedby="student-tour-description">
        <div className="relative overflow-hidden bg-[#082f78] px-7 pb-9 pt-8 text-white">
          <div className="absolute -right-12 -top-16 h-40 w-40 rounded-full bg-[#4f84d4]/40 blur-2xl" />
          <div className="relative flex items-center justify-between gap-4"><div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[.65rem] font-bold uppercase tracking-[.14em]"><Sparkles className="h-3.5 w-3.5" />Guia do aluno</div><span className="text-xs text-white/75">{step + 1} de {steps.length}</span></div>
          <div className="relative mt-7 flex gap-1.5">{steps.map((_, index) => <span key={index} className={`h-1.5 flex-1 rounded-full transition ${index <= step ? "bg-white" : "bg-white/20"}`} />)}</div>
        </div>
        <div className="p-7">
          <DialogHeader className="items-start text-left">
            <AnimatePresence mode="wait">
              <motion.div key={current.title} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -18 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}>
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#e9f2ff] text-[#0c3e9c]"><Icon className="h-6 w-6" /></div>
                <p className="mt-5 text-[.66rem] font-bold uppercase tracking-[.15em] text-[#5074a4]">{current.label}</p>
                <DialogTitle className="mt-2 font-display text-3xl tracking-[-.035em] text-[#0c285a]">{current.title}</DialogTitle>
                <DialogDescription id="student-tour-description" className="mt-4 text-sm leading-7 text-[#5d6f87]">{current.text}</DialogDescription>
              </motion.div>
            </AnimatePresence>
          </DialogHeader>
          <div className="mt-8 flex items-center justify-between gap-3"><Button type="button" variant="ghost" onClick={finish} className="text-[#53708f] hover:text-[#0c3e9c]">{hasSeenTour ? "Fechar guia" : "Pular por agora"}</Button><div className="flex gap-2">{step > 0 && <Button type="button" variant="outline" onClick={() => setStep(value => value - 1)} className="border-[#cbdcf2] text-[#0c3e9c]"><ArrowLeft className="mr-1 h-4 w-4" />Voltar</Button>}<Button type="button" onClick={next} className="bg-[#0c3e9c] text-white hover:bg-[#082f78]">{step === steps.length - 1 ? "Concluir" : "Avançar"}<ArrowRight className="ml-1 h-4 w-4" /></Button></div></div>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}
