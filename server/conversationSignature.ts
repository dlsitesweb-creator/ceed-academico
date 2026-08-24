import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export function createSnapshotHash(snapshot: string) {
  return createHash("sha256").update(snapshot, "utf8").digest("hex");
}

export function createVerificationCode(snapshotHash: string, secret: string) {
  if (!secret) throw new Error("A assinatura verificável não está configurada.");
  const nonce = randomBytes(12).toString("hex");
  const signature = createHmac("sha256", secret).update(`${nonce}.${snapshotHash}`, "utf8").digest("hex");
  return `${nonce}.${signature}`;
}

export function verifyVerificationCode(snapshotHash: string, verificationCode: string, secret: string) {
  const [nonce, signature] = verificationCode.split(".");
  if (!nonce || !signature || !secret) return false;
  const expected = createHmac("sha256", secret).update(`${nonce}.${snapshotHash}`, "utf8").digest("hex");
  const candidate = Buffer.from(signature, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  return candidate.length === expectedBuffer.length && timingSafeEqual(candidate, expectedBuffer);
}
