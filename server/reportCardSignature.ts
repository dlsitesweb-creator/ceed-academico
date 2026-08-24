import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type ReportCardSnapshot = {
  classId: number;
  studentName: string;
  registrationCode: string | null;
  className: string;
  level: string;
  schoolYear: number;
  issuedAt: string;
  grades: Array<{ subjectName: string; assessmentName: string; term: string; score: string; maximumScore: string; notes: string | null }>;
};

export function createReportCardSnapshotHash(snapshot: string) {
  return createHash("sha256").update(snapshot, "utf8").digest("hex");
}

export function createReportCardVerificationCode(snapshotHash: string, secret: string) {
  if (!secret) throw new Error("A assinatura verificável ainda não foi configurada.");
  const nonce = randomBytes(12).toString("hex");
  const signature = createHmac("sha256", secret).update(`report-card.${nonce}.${snapshotHash}`, "utf8").digest("hex");
  return `${nonce}.${signature}`;
}

export function verifyReportCardVerificationCode(snapshotHash: string, verificationCode: string, secret: string) {
  const [nonce, signature] = verificationCode.split(".");
  if (!nonce || !signature || !secret) return false;
  const expected = createHmac("sha256", secret).update(`report-card.${nonce}.${snapshotHash}`, "utf8").digest("hex");
  const candidate = Buffer.from(signature, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  return candidate.length === expectedBuffer.length && timingSafeEqual(candidate, expectedBuffer);
}
