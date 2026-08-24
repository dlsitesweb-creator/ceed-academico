import PDFDocument from "pdfkit";
import QRCode from "qrcode";

export type ConversationPdfSnapshot = {
  protocol: string;
  subject: string;
  studentName: string;
  registrationCode: string | null;
  openedAt: Date;
  closedAt: Date | null;
  ratingScore: number | null;
  ratingComment: string | null;
  messages: Array<{ senderName: string | null; senderRole: string; body: string | null; createdAt: Date }>;
};

function dateTime(value: Date | null) {
  return value ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(value) : "—";
}

export async function createConversationPdf(input: { snapshot: ConversationPdfSnapshot; snapshotHash: string; verificationCode: string; verificationUrl: string }) {
  const qrCode = await QRCode.toBuffer(input.verificationUrl, { width: 180, margin: 1, errorCorrectionLevel: "M" });
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48, info: { Title: `Ficha de atendimento ${input.snapshot.protocol}`, Author: "Centro Educacional Estrela Dalva" } });
    const chunks: Buffer[] = [];
    doc.on("data", chunk => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    doc.on("error", reject);
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.fillColor("#0c285a").fontSize(18).text("CENTRO EDUCACIONAL ESTRELA DALVA", { align: "center" });
    doc.fillColor("#a77925").fontSize(10).text("FICHA DE CONVERSA ENCERRADA — DOCUMENTO VERIFICÁVEL", { align: "center" });
    doc.moveDown(2);
    doc.fillColor("#122446").fontSize(13).text(`Protocolo: ${input.snapshot.protocol}`);
    doc.fontSize(10).fillColor("#52677f").text(`Aluno: ${input.snapshot.studentName}${input.snapshot.registrationCode ? ` · Matrícula: ${input.snapshot.registrationCode}` : ""}`);
    doc.text(`Assunto: ${input.snapshot.subject}`);
    doc.text(`Aberto em: ${dateTime(input.snapshot.openedAt)} · Encerrado em: ${dateTime(input.snapshot.closedAt)}`);
    doc.text(`Avaliação do aluno: ${input.snapshot.ratingScore === null ? "Não registrada" : `${input.snapshot.ratingScore}/5`}`);
    if (input.snapshot.ratingComment) doc.text(`Comentário: ${input.snapshot.ratingComment}`);
    doc.moveDown();
    doc.fillColor("#0c285a").fontSize(13).text("Histórico da conversa");
    doc.moveDown(.5);
    for (const message of input.snapshot.messages) {
      if (doc.y > 700) doc.addPage();
      doc.fillColor("#183765").fontSize(10).text(`${message.senderName || "Conta CEED"} (${message.senderRole}) · ${dateTime(message.createdAt)}`);
      doc.fillColor("#263d5c").fontSize(10).text(message.body || "[Mensagem com anexo]", { width: 490, lineGap: 2 });
      doc.moveDown(.65);
    }
    if (doc.y > 590) doc.addPage();
    doc.moveDown();
    doc.fillColor("#0c285a").fontSize(12).text("Verificação de autenticidade");
    doc.fillColor("#52677f").fontSize(8).text("Este PDF contém uma assinatura HMAC SHA-256 gerada no servidor. Use o QR code ou o endereço abaixo para consultar a validade do registro.", { width: 320, lineGap: 2 });
    doc.font("Courier").fontSize(7).fillColor("#183765").text(`Hash do registro: ${input.snapshotHash}`, { width: 320 });
    doc.text(`Código de verificação: ${input.verificationCode}`, { width: 320 });
    doc.font("Helvetica").fontSize(7).fillColor("#52677f").text(input.verificationUrl, { width: 320 });
    doc.image(qrCode, 365, doc.y - 70, { width: 120 });
    doc.end();
  });
}
