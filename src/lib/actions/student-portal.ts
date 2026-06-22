"use server";

import { prisma } from "@/lib/prisma";
import { setStudentSession, clearStudentSession } from "@/lib/student-auth";

export async function studentLogin(formData: FormData) {
  const email = formData.get("email") as string;
  const phoneLast4 = formData.get("phoneLast4") as string;

  if (!email) throw new Error("Email is required");

  const student = await prisma.student.findFirst({ where: { email } });
  if (!student) throw new Error("No student found with that email.");

  if (student.phone && phoneLast4) {
    const last4 = student.phone.replace(/\D/g, "").slice(-4);
    if (last4 !== phoneLast4) throw new Error("Phone verification failed.");
  }

  await setStudentSession(student.id);
  return { success: true, studentId: student.id };
}

export async function studentLogout() {
  await clearStudentSession();
}
