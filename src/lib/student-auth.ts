import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE = "student_session";

export async function setStudentSession(studentId: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, studentId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24,
    path: "/",
  });
}

export async function getStudentSession() {
  const cookieStore = await cookies();
  const studentId = cookieStore.get(SESSION_COOKIE)?.value;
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
