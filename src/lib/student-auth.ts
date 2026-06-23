import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import crypto from "node:crypto";

const SESSION_COOKIE = "student_session";
const SECRET = process.env.NEXTAUTH_SECRET || "student-portal-secret-key";

function signToken(studentId: string): string {
  const hmac = crypto.createHmac("sha256", SECRET);
  hmac.update(studentId);
  return `${studentId}.${hmac.digest("hex")}`;
}

function verifyToken(token: string): string | null {
  const dot = token.lastIndexOf(".");
  if (dot === -1) return null;
  const studentId = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const hmac = crypto.createHmac("sha256", SECRET);
  hmac.update(studentId);
  const expected = hmac.digest("hex");
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected)) ? studentId : null;
}

export async function setStudentSession(studentId: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, signToken(studentId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24,
    path: "/",
  });
}

export async function getStudentSession() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  if (!raw) return null;

  const studentId = verifyToken(raw);
  if (!studentId) return null;

  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      beltHistory: { orderBy: { promotedAt: "desc" } },
    },
  });

  return student;
}

export async function clearStudentSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
