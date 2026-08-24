import PDFDocument from "pdfkit";

export type ClosedSupportHistorySnapshot = {
  generatedAt: Date;
  tickets: Array<{
    protocol: string;
    subject: string;
    category: string;
    studentName: string | null;
    registrationCode: string | null;
    className: string | null;
    openedAt: Date;
    closedAt: Date | null;
    ratingScore: number | null;
    ratingComment: string | null;
    messages: Array<{ senderName: string | null; senderRole: string; body: string | null; createdAt: Date }>;
  }>;
};

function dateTime(value: Date | null) {
  return value ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(value) : "—";
}

function ensureSpace(doc: PDFKit.PDFDocument, minimum: number) {
  if (doc.y > 792 - minimum) doc.addPage();
}

export function createClosedSupportHistoryPdf(snapshot: ClosedSupportHistorySnapshot) {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 46, info: { Title: "Histórico consolidado de chamados encerrados", Author: "Centro Educacional Estrela Dalva" } });
    const chunks: Buffer[] = [];
    doc.on("data", chunk => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    doc.on("error", reject);
    doc.on("end", () => resolve(Buffer.concat(chunks)));

    doc.fillColor("#0c285a").fontSize(18).text("CENTRO EDUCACIONAL ESTRELA DALVA", { align: "center" });
    doc.fillColor("#52677f").fontSize(10).text("HISTÓRICO CONSOLIDADO DE CHAMADOS ENCERRADOS — CONTROLE INTERNO", { align: "center" });
    doc.moveDown(1.5);
    doc.fillColor("#122446").fontSize(10).text(`Gerado em: ${dateTime(snapshot.generatedAt)}`);
    doc.text(`Quantidade de chamados encerrados: ${snapshot.tickets.length}`);
    doc.fillColor("#52677f").fontSize(8).text("Documento interno de controle. O acesso, o armazenamento e o compartilhamento devem observar as regras de privacidade da instituição.", { lineGap: 2 });
    doc.moveDown(1.5);

    if (!snapshot.tickets.length) {
      doc.fillColor("#52677f").fontSize(11).text("Não há chamados encerrados para incluir neste histórico.");
    }

    for (let index = 0; index < snapshot.tickets.length; index += 1) {
      const ticket = snapshot.tickets[index];
      ensureSpace(doc, 120);
      if (index > 0) doc.moveDown(1);
      doc.fillColor("#0c285a").fontSize(13).text(`${index + 1}. ${ticket.protocol} — ${ticket.subject}`);
      doc.fillColor("#183765").fontSize(9).text(`Aluno: ${ticket.studentName || "Aluno não identificado"}${ticket.registrationCode ? ` · Matrícula: ${ticket.registrationCode}` : ""}`);
      doc.text(`Turma: ${ticket.className || "Não informada"} · Categoria: ${ticket.category}`);
      doc.text(`Aberto em: ${dateTime(ticket.openedAt)} · Encerrado em: ${dateTime(ticket.closedAt)}`);
      doc.text(`Avaliação: ${ticket.ratingScore === null ? "Não registrada" : `${ticket.ratingScore}/5`}${ticket.ratingComment ? ` · ${ticket.ratingComment}` : ""}`);
      doc.moveDown(.5);
      doc.fillColor("#52677f").fontSize(8).text("Histórico da conversa");
      for (const message of ticket.messages) {
        ensureSpace(doc, 56);
        doc.fillColor("#183765").fontSize(8).text(`${message.senderName || "Conta CEED"} (${message.senderRole}) · ${dateTime(message.createdAt)}`);
        doc.fillColor("#263d5c").fontSize(9).text(message.body || "[Mensagem com anexo]", { width: 490, lineGap: 2 });
        doc.moveDown(.35);
      }
    }

    doc.end();
  });
}
