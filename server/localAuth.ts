import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);

export function getInitialAdminUsername() {
  return process.env.INITIAL_ADMIN_USERNAME?.trim().toLowerCase() || "";
}

export function getInitialAdminPassword() {
  return process.env.INITIAL_ADMIN_PASSWORD || "";
}

export function getInitialSecretaryUsername() {
  return process.env.INITIAL_SECRETARY_USERNAME?.trim().toLowerCase() || "";
}

export function getInitialSecretaryPassword() {
  return process.env.INITIAL_SECRETARY_PASSWORD || "";
}

export function verifyInitialAdminCredentials(username: string, password: string) {
  const expectedUsername = Buffer.from(getInitialAdminUsername());
  const candidateUsername = Buffer.from(username.trim().toLowerCase());
  const expectedPassword = Buffer.from(getInitialAdminPassword());
  const candidatePassword = Buffer.from(password);
  if (!expectedUsername.length || !expectedPassword.length || expectedUsername.length !== candidateUsername.length || expectedPassword.length !== candidatePassword.length) return false;
  return timingSafeEqual(expectedUsername, candidateUsername) && timingSafeEqual(expectedPassword, candidatePassword);
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = await scrypt(password, salt, 64) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, storedHash: string) {
  const [salt, stored] = storedHash.split(":");
  if (!salt || !stored) return false;
  const derived = await scrypt(password, salt, 64) as Buffer;
  const expected = Buffer.from(stored, "hex");
  return expected.length === derived.length && timingSafeEqual(expected, derived);
}
