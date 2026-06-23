"use server";

import { prisma } from "@/lib/prisma";
import { getStudentSession } from "@/lib/student-auth";
import { revalidatePath } from "next/cache";

export async function signUp(classId: string) {
  const session = await getStudentSession();
  if (!session) throw new Error("Unauthorized");

  const existing = await prisma.attendance.findUnique({
    where: { classId_studentId: { classId, studentId: session.id } },
  });
  if (existing) throw new Error("Already registered for this class");

  const cls = await prisma.class.findUnique({
    where: { id: classId },
    include: {
      program: { select: { maxStudents: true } },
      _count: { select: { attendance: true } },
    },
  });
  if (!cls) throw new Error("Class not found");

  const maxStudents = cls.maxStudents ?? cls.program.maxStudents;
  if (maxStudents !== null && cls._count.attendance >= maxStudents) {
    throw new Error("Class is full");
  }

  const attendance = await prisma.attendance.create({
    data: { classId, studentId: session.id, status: "registered" },
  });

  revalidatePath("/student-portal/classes");
  return attendance;
}

export async function cancelSignUp(classId: string) {
  const session = await getStudentSession();
  if (!session) throw new Error("Unauthorized");

  await prisma.attendance.delete({
    where: { classId_studentId: { classId, studentId: session.id } },
  });

  revalidatePath("/student-portal/classes");
}

export async function joinWaitlist(classId: string) {
  const session = await getStudentSession();
  if (!session) throw new Error("Unauthorized");

  const existing = await prisma.waitlistEntry.findFirst({
    where: { classId, studentId: session.id, response: null },
  });
  if (existing) throw new Error("Already on the waitlist");

  const attendance = await prisma.attendance.findUnique({
    where: { classId_studentId: { classId, studentId: session.id } },
  });
  if (attendance) throw new Error("Already registered for this class");

  const entry = await prisma.waitlistEntry.create({
    data: { classId, studentId: session.id },
  });

  revalidatePath("/student-portal/classes");
  return entry;
}

export async function leaveWaitlist(classId: string) {
  const session = await getStudentSession();
  if (!session) throw new Error("Unauthorized");

  await prisma.waitlistEntry.deleteMany({
    where: { classId, studentId: session.id, response: null },
  });

  revalidatePath("/student-portal/classes");
}

export type StudentClassInfo = Awaited<ReturnType<typeof getStudentClasses>>[number];

export async function getStudentClasses() {
  const session = await getStudentSession();
  if (!session) return [];

  const studentPrograms = await prisma.studentProgram.findMany({
    where: { studentId: session.id },
    select: { programId: true },
  });
  const programIds = studentPrograms.map((sp) => sp.programId);

  const now = new Date();
  const classes = await prisma.class.findMany({
    where: {
      programId: { in: programIds },
      date: { gte: now },
      isCancelled: false,
    },
    include: {
      program: { select: { id: true, name: true, color: true, maxStudents: true } },
      instructor: { select: { id: true, name: true } },
      _count: { select: { attendance: true, waitlist: true } },
    },
    orderBy: { date: "asc" },
  });

  const classIds = classes.map((c) => c.id);

  const [myAttendance, myWaitlists] = await Promise.all([
    prisma.attendance.findMany({
      where: { classId: { in: classIds }, studentId: session.id },
      select: { classId: true },
    }),
    prisma.waitlistEntry.findMany({
      where: { classId: { in: classIds }, studentId: session.id, response: null },
      select: { classId: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const registeredClassIds = new Set(myAttendance.map((a) => a.classId));
  const waitlistedClassIds = new Set(myWaitlists.map((w) => w.classId));

  const classesWithInfo = await Promise.all(
    classes.map(async (cls) => {
      const maxStudents = cls.maxStudents ?? cls.program.maxStudents;
      const attendanceCount = cls._count.attendance;
      const isFull = maxStudents !== null && attendanceCount >= maxStudents;

      let waitlistPosition: number | null = null;
      if (waitlistedClassIds.has(cls.id)) {
        const allWaitlistEntries = await prisma.waitlistEntry.findMany({
          where: { classId: cls.id, response: null },
          select: { id: true, studentId: true, createdAt: true },
          orderBy: { createdAt: "asc" },
        });
        const idx = allWaitlistEntries.findIndex((e) => e.studentId === session.id);
        waitlistPosition = idx !== -1 ? idx + 1 : null;
      }

      return {
        ...cls,
        maxStudents,
        attendanceCount,
        waitlistCount: cls._count.waitlist,
        isFull,
        isRegistered: registeredClassIds.has(cls.id),
        isWaitlisted: waitlistedClassIds.has(cls.id),
        waitlistPosition,
      };
    })
  );

  return classesWithInfo;
}
