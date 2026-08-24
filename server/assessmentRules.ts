export type AssessmentQuestionForScoring = {
  id: number;
  questionType: "multipla_escolha" | "resposta_curta" | "dissertativa";
  answerKey: string | null;
  weight: number;
};

export function calculateAttemptDeadline(startedAt: Date, closesAt: Date, durationMinutes: number) {
  if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 360) {
    throw new Error("O tempo da avaliação deve estar entre 1 e 360 minutos.");
  }
  if (startedAt >= closesAt) throw new Error("O período desta avaliação já foi encerrado.");
  const durationDeadline = new Date(startedAt.getTime() + durationMinutes * 60_000);
  return durationDeadline < closesAt ? durationDeadline : closesAt;
}

export function isAttemptExpired(deadlineAt: Date, now = new Date()) {
  return now.getTime() >= deadlineAt.getTime();
}

function normalized(value: string | null | undefined) {
  return value?.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR") || "";
}

export function scoreAutomaticAnswers(questions: AssessmentQuestionForScoring[], answers: Map<number, string>) {
  let score = 0;
  const correctness = new Map<number, boolean | null>();
  for (const question of questions) {
    if (question.questionType !== "multipla_escolha") {
      correctness.set(question.id, null);
      continue;
    }
    const correct = normalized(answers.get(question.id)) === normalized(question.answerKey);
    correctness.set(question.id, correct);
    if (correct) score += question.weight;
  }
  return { score, correctness };
}
