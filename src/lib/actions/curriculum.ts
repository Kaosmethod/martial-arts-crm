"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const curriculumItemSchema = z.object({
  discipline: z.string().min(1),
  rank: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional().or(z.literal("")),
  category: z.string().optional().or(z.literal("")),
  sortOrder: z.coerce.number().int().optional(),
});

export type CurriculumFormData = z.infer<typeof curriculumItemSchema>;

export async function getCurriculumItems(discipline?: string, rank?: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  const where: Record<string, unknown> = { schoolId: session.user.schoolId };
  if (discipline) where.discipline = discipline;
  if (rank) where.rank = rank;

  return prisma.curriculumItem.findMany({
    where,
    include: { video: true, _count: { select: { progress: true } } },
    orderBy: [{ rank: "asc" }, { sortOrder: "asc" }],
  });
}

export async function createCurriculumItem(data: CurriculumFormData) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = curriculumItemSchema.parse(data);

  const item = await prisma.curriculumItem.create({
    data: {
      schoolId: session.user.schoolId,
      discipline: parsed.discipline,
      rank: parsed.rank,
      title: parsed.title,
      description: parsed.description || null,
      category: parsed.category || null,
      sortOrder: parsed.sortOrder ?? 0,
    },
  });

  revalidatePath("/settings/curriculum");
  return item;
}

export async function updateCurriculumItem(id: string, data: CurriculumFormData) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const existing = await prisma.curriculumItem.findFirst({
    where: { id, schoolId: session.user.schoolId },
  });
  if (!existing) throw new Error("Curriculum item not found");

  const parsed = curriculumItemSchema.parse(data);

  const updated = await prisma.curriculumItem.update({
    where: { id },
    data: {
      discipline: parsed.discipline,
      rank: parsed.rank,
      title: parsed.title,
      description: parsed.description || null,
      category: parsed.category || null,
      sortOrder: parsed.sortOrder ?? 0,
    },
  });

  revalidatePath("/settings/curriculum");
  return updated;
}

export async function deleteCurriculumItem(id: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const existing = await prisma.curriculumItem.findFirst({
    where: { id, schoolId: session.user.schoolId },
  });
  if (!existing) throw new Error("Curriculum item not found");

  await prisma.curriculumItem.delete({ where: { id } });
  revalidatePath("/settings/curriculum");
}

export async function getStudentProgress(studentId: string, discipline?: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  const student = await prisma.student.findFirst({
    where: { id: studentId, schoolId: session.user.schoolId },
  });
  if (!student) throw new Error("Student not found");

  const where: Record<string, unknown> = {
    studentId,
    item: { schoolId: session.user.schoolId },
  };
  if (discipline) (where.item as Record<string, unknown>).discipline = discipline;

  return prisma.studentCurriculumProgress.findMany({
    where: where as any,
    include: { item: { include: { video: true } } },
    orderBy: { completedAt: "desc" },
  });
}

export async function markItemCompleted(
  studentId: string,
  curriculumItemId: string,
  instructorNote?: string
) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const student = await prisma.student.findFirst({
    where: { id: studentId, schoolId: session.user.schoolId },
  });
  if (!student) throw new Error("Student not found");

  const item = await prisma.curriculumItem.findFirst({
    where: { id: curriculumItemId, schoolId: session.user.schoolId },
  });
  if (!item) throw new Error("Curriculum item not found");

  const progress = await prisma.studentCurriculumProgress.upsert({
    where: {
      studentId_curriculumItemId: { studentId, curriculumItemId },
    },
    update: {
      status: "completed",
      completedAt: new Date(),
      instructorNote: instructorNote || null,
    },
    create: {
      studentId,
      curriculumItemId,
      status: "completed",
      instructorNote: instructorNote || null,
    },
  });

  revalidatePath(`/students/${studentId}/curriculum`);
  return progress;
}

export async function getBeltCurriculum(discipline: string, rank: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.curriculumItem.findMany({
    where: {
      schoolId: session.user.schoolId,
      discipline,
      rank,
    },
    include: { video: true },
    orderBy: { sortOrder: "asc" },
  });
}
