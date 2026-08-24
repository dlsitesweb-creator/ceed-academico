import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import type { InstitutionalDocumentSnapshot } from "./institutionalDocumentTemplates";

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));
}

function ensureSpace(doc: PDFKit.PDFDocument, required = 80) {
  if (doc.y + required > 760) doc.addPage();
}

export async function createInstitutionalDocumentPdf(input: { protocol: string; snapshot: InstitutionalDocumentSnapshot; snapshotHash: string; verificationCode: string; verificationUrl: string }) {
  const qrCode = await QRCode.toBuffer(input.verificationUrl, { width: 180, margin: 1, errorCorrectionLevel: "M" });
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48, info: { Title: `${input.snapshot.title} — ${input.protocol}`, Author: "Centro Educacional Estrela Dalva", Subject: "Documento institucional verificável" } });
    const chunks: Buffer[] = [];
    doc.on("data", chunk => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    doc.on("error", reject);
    doc.on("end", () => resolve(Buffer.concat(chunks)));

    doc.fillColor("#0c285a").fontSize(17).text("CENTRO EDUCACIONAL ESTRELA DALVA", { align: "center" });
    doc.fillColor("#37629b").fontSize(8).text("DOCUMENTO INSTITUCIONAL VERIFICÁVEL", { align: "center", characterSpacing: 1.2 });
    doc.moveDown(.8).strokeColor("#a8bad1").moveTo(48, doc.y).lineTo(547, doc.y).stroke();
    doc.moveDown(.9);
    doc.fillColor("#122446").fontSize(14).text(input.snapshot.title.toUpperCase(), { align: "center" });
    doc.moveDown(.7);
    doc.fillColor("#52677f").fontSize(9).text(`Protocolo: ${input.protocol}  •  Emissão: ${formatDate(input.snapshot.issueDate)}`, { align: "center" });
    doc.moveDown(1.4);

    const cell = (label: string, value: string | null) => { doc.fillColor("#61738b").fontSize(7).text(label.toUpperCase()); doc.fillColor("#182f54").fontSize(10).text(value || "—"); };
    doc.rect(48, doc.y, 499, 68).strokeColor("#b7c6d8").stroke();
    const top = doc.y + 10;
    doc.y = top; doc.x = 60; cell("Interessado(a)", input.snapshot.recipientName);
    doc.x = 310; doc.y = top; cell("Responsável", input.snapshot.guardianName);
    doc.x = 60; doc.y = top + 34; cell("Turma / vínculo", input.snapshot.className);
    doc.x = 310; doc.y = top + 34; cell("Local", input.snapshot.place);
    doc.x = 48; doc.y = top + 69;

    const section = (title: string, content: string | null) => {
      if (!content) return;
      ensureSpace(doc, 88);
      doc.fillColor("#eaf1fa").rect(48, doc.y, 499, 20).fill();
      doc.fillColor("#0c285a").fontSize(8).text(title.toUpperCase(), 58, doc.y + 6, { characterSpacing: .5 });
      doc.y += 28;
      doc.fillColor("#263d5c").fontSize(10).text(content, 58, doc.y, { width: 479, lineGap: 3 });
      doc.y += 15;
    };
    section("Assunto", input.snapshot.subject);
    section("Registro e fundamentação", input.snapshot.facts);
    section("Base institucional", input.snapshot.legalBasis);
    section("Providência, condição ou autorização", input.snapshot.actionText);
    if (input.snapshot.eventDate || input.snapshot.startDate || input.snapshot.endInfo) section("Datas e condições", `Data do fato: ${formatDate(input.snapshot.eventDate)}\nInício: ${formatDate(input.snapshot.startDate)}\nInformações complementares: ${input.snapshot.endInfo || "—"}`);
    section("Observações", input.snapshot.notes);

    ensureSpace(doc, 150);
    doc.moveDown(.5).strokeColor("#b7c6d8").moveTo(48, doc.y).lineTo(547, doc.y).stroke();
    doc.moveDown(2.4);
    doc.fillColor("#52677f").fontSize(8).text("ASSINATURA DO EMISSOR", 72, doc.y, { width: 165, align: "center" });
    doc.text("CIÊNCIA DO INTERESSADO / RESPONSÁVEL", 330, doc.y - 10, { width: 165, align: "center" });
    doc.moveDown(.8);
    doc.strokeColor("#52677f").moveTo(72, doc.y).lineTo(237, doc.y).stroke();
    doc.moveTo(330, doc.y).lineTo(495, doc.y).stroke();
    doc.moveDown(2);

    ensureSpace(doc, 118);
    const verificationTop = doc.y;
    doc.rect(48, verificationTop, 499, 102).fillColor("#f3f7fc").fill();
    doc.fillColor("#0c285a").fontSize(10).text("VERIFICAÇÃO CRIPTOGRÁFICA", 60, verificationTop + 12);
    doc.fillColor("#52677f").fontSize(7).text("Este documento possui conteúdo congelado, hash SHA-256 e assinatura HMAC SHA-256 gerados no servidor do CEED. Use o QR code ou o endereço para consultar a validade do registro.", 60, verificationTop + 30, { width: 340, lineGap: 2 });
    doc.font("Courier").fillColor("#183765").fontSize(6.5).text(`Hash: ${input.snapshotHash}`, 60, verificationTop + 59, { width: 340 });
    doc.text(`Código: ${input.verificationCode}`, 60, verificationTop + 70, { width: 340 });
    doc.font("Helvetica").fillColor("#52677f").fontSize(6).text(input.verificationUrl, 60, verificationTop + 82, { width: 340 });
    doc.image(qrCode, 430, verificationTop + 10, { width: 82 });
    doc.end();
  });
}
