import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import type { ReportCardSnapshot } from "./reportCardSignature";

const BIMESTRES = ["1º Bimestre", "2º Bimestre", "3º Bimestre", "4º Bimestre"];

function formatIssueDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(value));
}

export async function createReportCardPdf(input: { protocol: string; snapshot: ReportCardSnapshot; snapshotHash: string; verificationCode: string; verificationUrl: string }) {
  const qrCode = await QRCode.toBuffer(input.verificationUrl, { width: 180, margin: 1, errorCorrectionLevel: "M" });
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48, info: { Title: `Boletim acadêmico — ${input.protocol}`, Author: "Centro Educacional Estrela Dalva", Subject: "Boletim acadêmico verificável" } });
    const chunks: Buffer[] = [];
    doc.on("data", chunk => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    doc.on("error", reject);
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.fillColor("#0c285a").fontSize(17).text("CENTRO EDUCACIONAL ESTRELA DALVA", { align: "center" });
    doc.fillColor("#37629b").fontSize(8).text("BOLETIM ACADÊMICO VERIFICÁVEL", { align: "center", characterSpacing: 1.2 });
    doc.moveDown(.8).strokeColor("#a8bad1").moveTo(48, doc.y).lineTo(547, doc.y).stroke();
    doc.moveDown(.9);
    doc.fillColor("#122446").fontSize(15).text("BOLETIM DO ALUNO", { align: "center" });
    doc.moveDown(.5);
    doc.fillColor("#52677f").fontSize(8).text(`Protocolo: ${input.protocol}  •  Emissão: ${formatIssueDate(input.snapshot.issuedAt)}`, { align: "center" });
    doc.moveDown(1.2);
    doc.rect(48, doc.y, 499, 68).strokeColor("#b7c6d8").stroke();
    const top = doc.y + 10;
    const cell = (label: string, value: string) => { doc.fillColor("#61738b").fontSize(7).text(label.toUpperCase()); doc.fillColor("#182f54").fontSize(10).text(value || "—"); };
    doc.y = top; doc.x = 60; cell("Aluno(a)", input.snapshot.studentName);
    doc.x = 310; doc.y = top; cell("Matrícula", input.snapshot.registrationCode || "—");
    doc.x = 60; doc.y = top + 34; cell("Turma", input.snapshot.className);
    doc.x = 310; doc.y = top + 34; cell("Ano letivo", String(input.snapshot.schoolYear));
    doc.x = 48; doc.y = top + 79;
    for (const term of BIMESTRES) {
      const rows = input.snapshot.grades.filter(grade => grade.term.trim().toLocaleLowerCase("pt-BR") === term.toLocaleLowerCase("pt-BR"));
      if (doc.y + 78 + rows.length * 20 > 660) doc.addPage();
      doc.fillColor("#eaf1fa").rect(48, doc.y, 499, 20).fill();
      doc.fillColor("#0c285a").fontSize(9).text(term.toUpperCase(), 58, doc.y + 6, { characterSpacing: .4 });
      doc.y += 28;
      if (!rows.length) { doc.fillColor("#65758a").fontSize(9).text("Nenhuma nota lançada neste bimestre.", 58, doc.y); doc.y += 20; continue; }
      doc.fillColor("#61738b").fontSize(7).text("DISCIPLINA", 58, doc.y); doc.text("AVALIAÇÃO", 225, doc.y); doc.text("NOTA", 420, doc.y); doc.y += 14;
      for (const row of rows) { doc.fillColor("#263d5c").fontSize(9).text(row.subjectName, 58, doc.y, { width: 155 }); doc.text(row.assessmentName, 225, doc.y, { width: 180 }); doc.fillColor("#0c285a").font("Helvetica-Bold").text(`${Number(row.score).toFixed(1)} / ${Number(row.maximumScore).toFixed(1)}`, 420, doc.y); doc.font("Helvetica"); doc.y += 18; }
      doc.y += 10;
    }
    if (doc.y + 130 > 760) doc.addPage();
    const verificationTop = doc.y + 8;
    doc.rect(48, verificationTop, 499, 102).fillColor("#f3f7fc").fill();
    doc.fillColor("#0c285a").fontSize(10).text("VERIFICAÇÃO CRIPTOGRÁFICA", 60, verificationTop + 12);
    doc.fillColor("#52677f").fontSize(7).text("Este boletim possui dados congelados, hash SHA-256 e assinatura HMAC SHA-256 gerados no servidor do CEED. Use o QR code ou o endereço para consultar a validade do registro.", 60, verificationTop + 30, { width: 340, lineGap: 2 });
    doc.font("Courier").fillColor("#183765").fontSize(6.5).text(`Hash: ${input.snapshotHash}`, 60, verificationTop + 59, { width: 340 });
    doc.text(`Código: ${input.verificationCode}`, 60, verificationTop + 70, { width: 340 });
    doc.font("Helvetica").fillColor("#52677f").fontSize(6).text(input.verificationUrl, 60, verificationTop + 82, { width: 340 });
    doc.image(qrCode, 430, verificationTop + 10, { width: 82 });
    doc.end();
  });
}
