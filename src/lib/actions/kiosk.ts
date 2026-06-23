"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { checkForDropInCharge, acknowledgeDropInCharge } from "./drop-in-billing";
import { recordAttendance } from "./scheduling";

export async function quickCreateStudent(data: {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
}) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const existing = await prisma.student.findFirst({
    where: { phone: data.phone, schoolId: session.user.schoolId },
  });
  if (existing) return existing;

  const student = await prisma.student.create({
    data: {
      schoolId: session.user.schoolId,
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      email: data.email || null,
      isActive: true,
      joinDate: new Date(),
    },
  });

  revalidatePath("/scheduling/kiosk");
  return student;
}

export async function checkInWalkin(classId: string, studentId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const cls = await prisma.class.findUnique({
    where: { id: classId },
    select: { programId: true },
  });
  if (!cls) throw new Error("Class not found");

  await prisma.studentProgram.upsert({
    where: { studentId_programId: { studentId, programId: cls.programId } },
    create: { studentId, programId: cls.programId },
    update: {},
  });

  const dropInCharge = await checkForDropInCharge(studentId, classId);

  const attendance = await recordAttendance(classId, studentId, "present");

  if (dropInCharge?.isDropIn && attendance?.id) {
    await acknowledgeDropInCharge(studentId, classId, attendance.id);
  }

  revalidatePath("/scheduling/kiosk");
  return { attendance, dropInCharge };
}
