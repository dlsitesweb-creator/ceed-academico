import { afterEach, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { createLocalUser, createSubject, createTeachingAssignment, getDb, getUserByUsername, listSubjects } from "./db";
import { subjects, teacherProfiles, teachingAssignments, users } from "../drizzle/schema";

const suffix = `assignment-persistence-${Date.now()}`;
const usernames = [`${suffix}-one`, `${suffix}-two`];
const subjectCode = `PERSIST-${Date.now()}`.slice(0, 32);

afterEach(async () => {
  const db = await getDb();
  if (!db) return;
  const temporaryUsers = await Promise.all(usernames.map(username => getUserByUsername(username)));
  const userIds = temporaryUsers.flatMap(user => user ? [user.id] : []);
  const temporarySubject = (await listSubjects()).find(subject => subject.code === subjectCode);
  if (temporarySubject) await db.delete(teachingAssignments).where(eq(teachingAssignments.subjectId, temporarySubject.id));
  if (userIds.length) await db.delete(teacherProfiles).where(inArray(teacherProfiles.userId, userIds));
  if (temporarySubject) await db.delete(subjects).where(eq(subjects.id, temporarySubject.id));
  if (userIds.length) await db.delete(users).where(inArray(users.id, userIds));
});

describe("persistência de atribuições docentes por disciplina", () => {
  it("impede que uma segunda conta de professor receba a mesma disciplina", async () => {
    const db = await getDb();
    if (!db) return;

    await createLocalUser({ username: usernames[0], password: "TestePersistencia2026!", name: "Professor de persistência 1", role: "professor" });
    await createLocalUser({ username: usernames[1], password: "TestePersistencia2026!", name: "Professor de persistência 2", role: "professor" });
    await createSubject({ name: "Disciplina de persistência temporária", code: subjectCode });

    const [teacherOne, teacherTwo] = await Promise.all(usernames.map(username => getUserByUsername(username)));
    const subject = (await listSubjects()).find(item => item.code === subjectCode);
    if (!teacherOne || !teacherTwo || !subject) throw new Error("Não foi possível preparar a validação de persistência.");

    await createTeachingAssignment({ teacherId: teacherOne.id, subjectId: subject.id });
    await expect(createTeachingAssignment({ teacherId: teacherTwo.id, subjectId: subject.id })).rejects.toThrow("já está atribuída");

    const persisted = await db.select({ teacherId: teachingAssignments.teacherId, subjectId: teachingAssignments.subjectId }).from(teachingAssignments).where(eq(teachingAssignments.subjectId, subject.id));
    expect(persisted).toEqual([{ teacherId: teacherOne.id, subjectId: subject.id }]);
  });
});
