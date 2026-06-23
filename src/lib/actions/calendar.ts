"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const createClassSchema = z.object({
  programId: z.string().min(1),
  date: z.string().min(1),
  endTime: z.string().min(1),
  instructorId: z.string().optional().or(z.literal("")),
  maxStudents: z.coerce.number().optional(),
  notes: z.string().optional().or(z.literal("")),
});

export type CreateClassInput = z.infer<typeof createClassSchema>;

export async function getCalendarClasses(startDate: Date, endDate: Date) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.class.findMany({
    where: {
      program: { schoolId: session.user.schoolId },
      date: { gte: startDate, lte: endDate },
      isCancelled: false,
    },
    include: {
      program: { select: { id: true, name: true, color: true, maxStudents: true } },
      instructor: { select: { id: true, name: true } },
      _count: { select: { attendance: true } },
    },
    orderBy: { date: "asc" },
  });
}

export async function createClassInstance(data: CreateClassInput) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = createClassSchema.parse(data);
  const cls = await prisma.class.create({
    data: {
      programId: parsed.programId,
      date: new Date(parsed.date),
      endTime: new Date(parsed.endTime),
      instructorId: parsed.instructorId || null,
      maxStudents: parsed.maxStudents || null,
      notes: parsed.notes || null,
    },
  });

  revalidatePath("/scheduling");
  return cls;
}

export async function cancelClass(classId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  await prisma.class.update({
    where: { id: classId },
    data: { isCancelled: true },
  });

  revalidatePath("/scheduling");
}

export async function getClassDetail(classId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  return prisma.class.findUnique({
    where: { id: classId },
    include: {
      program: true,
      instructor: { select: { id: true, name: true } },
      attendance: {
        include: {
          student: { select: { id: true, firstName: true, lastName: true } },
        },
      },
    },
  });
}

export async function updateClassMaxStudents(classId: string, maxStudents: number | null) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  await prisma.class.update({
    where: { id: classId },
    data: { maxStudents },
  });

  revalidatePath("/scheduling");
}

export async function getStudentsForCheckin() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.student.findMany({
    where: { schoolId: session.user.schoolId, isActive: true },
    select: { id: true, firstName: true, lastName: true },
    orderBy: { firstName: "asc" },
  });
}
