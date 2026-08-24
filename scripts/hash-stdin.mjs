import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const password = Buffer.concat(chunks).toString("utf8").trimEnd();
if (!password) throw new Error("Senha ausente.");
const salt = randomBytes(16).toString("hex");
const derived = await scrypt(password, salt, 64);
process.stdout.write(`${salt}:${derived.toString("hex")}`);
