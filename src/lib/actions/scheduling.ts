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

async function generateForDateCore(date: Date, schoolId: string) {
  const dayOfWeek = date.getDay();
  const templates = await prisma.classTemplate.findMany({
    where: {
      program: { schoolId },
      dayOfWeek,
    },
    include: { program: true },
  });

  let generated = 0;
  let skipped = 0;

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
      await prisma.class.create({
        data: {
          programId: template.programId,
          templateId: template.id,
          date: startDate,
          endTime: endDate,
          maxStudents: template.program.maxStudents || undefined,
        },
      });
      generated++;
    } else {
      skipped++;
    }
  }

  return { generated, skipped };
}

export async function generateClassesFromTemplates(date: Date) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const { generated } = await generateForDateCore(date, session.user.schoolId);

  revalidatePath("/scheduling");
  return [];
}

export async function generateClassesForDateRange(
  startDate: Date,
  endDate: Date,
  dayOfWeek: number[]
) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  let totalGenerated = 0;
  let totalSkipped = 0;
  const errors: string[] = [];

  const current = new Date(startDate);
  current.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  while (current <= end) {
    if (dayOfWeek.includes(current.getDay())) {
      try {
        const { generated, skipped } = await generateForDateCore(current, session.user.schoolId);
        totalGenerated += generated;
        totalSkipped += skipped;
      } catch (e) {
        errors.push(
          `${current.toISOString().split("T")[0]}: ${e instanceof Error ? e.message : String(e)}`
        );
      }
    }
    current.setDate(current.getDate() + 1);
  }

  revalidatePath("/scheduling");
  return { totalGenerated, totalSkipped, errors };
}

export async function recordAttendance(classId: string, studentId: string, status: string = "present") {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const attendance = await prisma.attendance.upsert({
    where: { classId_studentId: { classId, studentId } },
    create: { classId, studentId, status, checkInBy: session.user.id },
    update: { status, checkInBy: session.user.id, checkInAt: new Date() },
  });

  revalidatePath("/scheduling");
  revalidatePath(`/scheduling/attendance/${classId}`);
  revalidatePath("/scheduling/kiosk");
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

export async function getTodayClasses() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  return prisma.class.findMany({
    where: {
      program: { schoolId: session.user.schoolId },
      date: { gte: startOfDay, lt: endOfDay },
      isCancelled: false,
    },
    include: {
      program: true,
      instructor: { select: { id: true, name: true } },
      _count: { select: { attendance: true } },
      attendance: {
        select: { id: true, status: true },
      },
    },
    orderBy: { date: "asc" },
  });
}

export async function getClassWithAttendance(classId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return null;

  const cls = await prisma.class.findFirst({
    where: { id: classId, program: { schoolId: session.user.schoolId } },
    include: {
      program: true,
      instructor: { select: { id: true, name: true } },
      attendance: {
        include: {
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              beltHistory: { orderBy: { promotedAt: "desc" }, take: 1 },
            },
          },
        },
      },
    },
  });

  if (!cls) return null;

  const enrolledStudentIds = await prisma.studentProgram.findMany({
    where: { programId: cls.programId },
    select: { studentId: true },
  });

  const students = enrolledStudentIds.length > 0
    ? await prisma.student.findMany({
        where: {
          schoolId: session.user.schoolId,
          isActive: true,
          id: { in: enrolledStudentIds.map((e) => e.studentId) },
        },
        include: {
          beltHistory: { orderBy: { promotedAt: "desc" }, take: 1 },
        },
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      })
    : await prisma.student.findMany({
        where: { schoolId: session.user.schoolId, isActive: true },
        include: {
          beltHistory: { orderBy: { promotedAt: "desc" }, take: 1 },
        },
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      });

  return { class: cls, students };
}

export async function upsertAttendance(
  classId: string,
  studentId: string,
  status: string,
  notes?: string,
) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const attendance = await prisma.attendance.upsert({
    where: { classId_studentId: { classId, studentId } },
    create: { classId, studentId, status, notes: notes || null, checkInBy: session.user.id },
    update: { status, notes: notes ?? undefined, checkInBy: session.user.id, checkInAt: new Date() },
  });

  revalidatePath("/scheduling");
  revalidatePath(`/scheduling/attendance/${classId}`);
  revalidatePath("/scheduling/kiosk");
  return attendance;
}

export async function getRecentAttendance(limit: number = 10) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.attendance.findMany({
    where: { class: { program: { schoolId: session.user.schoolId } } },
    include: {
      student: { select: { id: true, firstName: true, lastName: true } },
      class: { select: { id: true, date: true, program: { select: { name: true } } } },
    },
    orderBy: { checkInAt: "desc" },
    take: limit,
  });
}
