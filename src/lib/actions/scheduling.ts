"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const programSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional().or(z.literal("")),
  color: z.string().optional().or(z.literal("")),
  maxStudents: z.coerce.number().optional(),
  skillLevel: z.string().optional().or(z.literal("")),
});

const templateSchema = z.object({
  programId: z.string().min(1),
  name: z.string().optional().or(z.literal("")),
  dayOfWeek: z.coerce.number().min(0).max(6),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
});

export async function getPrograms() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.program.findMany({
    where: { schoolId: session.user.schoolId, isActive: true },
    include: {
      classTemplates: { orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] },
      _count: { select: { classes: true } },
    },
    orderBy: { name: "asc" },
  });
}

export async function createProgram(data: z.infer<typeof programSchema>) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = programSchema.parse(data);
  const program = await prisma.program.create({
    data: {
      schoolId: session.user.schoolId,
      name: parsed.name,
      description: parsed.description || null,
      color: parsed.color || null,
      maxStudents: parsed.maxStudents || null,
      skillLevel: parsed.skillLevel || null,
    },
  });

  revalidatePath("/scheduling");
  return program;
}

export async function createClassTemplate(data: z.infer<typeof templateSchema>) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = templateSchema.parse(data);
  const template = await prisma.classTemplate.create({
    data: {
      programId: parsed.programId,
      name: parsed.name || null,
      dayOfWeek: parsed.dayOfWeek,
      startTime: parsed.startTime,
      endTime: parsed.endTime,
    },
  });

  revalidatePath("/scheduling");
  return template;
}

export async function getUpcomingClasses(programId?: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  const startOfWeek = new Date();
  startOfWeek.setHours(0, 0, 0, 0);
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(endOfWeek.getDate() + 7);

  return prisma.class.findMany({
    where: {
      program: { schoolId: session.user.schoolId },
      date: { gte: startOfWeek, lt: endOfWeek },
      isCancelled: false,
      ...(programId ? { programId } : {}),
    },
    include: {
      program: true,
      instructor: { select: { name: true } },
      _count: { select: { attendance: true } },
    },
    orderBy: { date: "asc" },
  });
}

export async function generateClassesFromTemplates(date: Date) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const dayOfWeek = date.getDay();
  const templates = await prisma.classTemplate.findMany({
    where: {
      program: { schoolId: session.user.schoolId },
      dayOfWeek,
    },
    include: { program: true },
  });

  const results = [];
  for (const template of templates) {
    const [startHour, startMin] = template.startTime.split(":").map(Number);
    const [endHour, endMin] = template.endTime.split(":").map(Number);

    const startDate = new Date(date);
    startDate.setHours(startHour, startMin, 0, 0);

    const endDate = new Date(date);
    endDate.setHours(endHour, endMin, 0, 0);

    const existing = await prisma.class.findFirst({
      where: {
        programId: template.programId,
        templateId: template.id,
        date: startDate,
      },
    });

    if (!existing) {
      const cls = await prisma.class.create({
        data: {
          programId: template.programId,
          templateId: template.id,
          date: startDate,
          endTime: endDate,
          maxStudents: template.program.maxStudents || undefined,
        },
      });
      results.push(cls);
    }
  }

  revalidatePath("/scheduling");
  return results;
}

export async function recordAttendance(classId: string, studentId: string, status: string = "present") {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const attendance = await prisma.attendance.create({
    data: {
      classId,
      studentId,
      status,
      checkInBy: session.user.id,
    },
  });

  revalidatePath("/scheduling");
  return attendance;
}

export async function getClassAttendance(classId: string) {
  return prisma.attendance.findMany({
    where: { classId },
    include: {
      student: { select: { id: true, firstName: true, lastName: true } },
    },
  });
}
