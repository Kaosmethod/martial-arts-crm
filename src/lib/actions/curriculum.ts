"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { SKILL_LEVELS } from "@/lib/curriculum-types";
import type { SkillLevel } from "@/lib/curriculum-types";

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
  revalidatePath("/curriculum");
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
  revalidatePath("/curriculum");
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
  revalidatePath("/curriculum");
}

export async function deleteAllCurriculumItems(discipline?: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");
  const where: Record<string, unknown> = { schoolId: session.user.schoolId };
  if (discipline) where.discipline = discipline;
  await prisma.curriculumItem.deleteMany({ where: where as any });
  revalidatePath("/curriculum");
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

export async function setSkillLevel(
  studentId: string,
  curriculumItemId: string,
  level: SkillLevel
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
  if (!SKILL_LEVELS.includes(level)) throw new Error("Invalid skill level");
  const progress = await prisma.studentCurriculumProgress.upsert({
    where: {
      studentId_curriculumItemId: { studentId, curriculumItemId },
    },
    update: { status: level, completedAt: new Date() },
    create: { studentId, curriculumItemId, status: level },
  });
  revalidatePath(`/students/${studentId}`);
  return progress;
}

export async function getBeltCurriculum(discipline: string, rank: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];
  return prisma.curriculumItem.findMany({
    where: { schoolId: session.user.schoolId, discipline, rank },
    include: { video: true },
    orderBy: { sortOrder: "asc" },
  });
}

const CURRICULUM_TEMPLATES: Record<string, Array<{ rank: string; items: Array<{ title: string; category: string; sortOrder: number }> }>> = {
  bjj: [
    { rank: "white", items: [
      { title: "Shrimp / Hip Escape", category: "technique", sortOrder: 1 },
      { title: "Forward Roll / Breakfall", category: "technique", sortOrder: 2 },
      { title: "Backward Roll", category: "technique", sortOrder: 3 },
      { title: "Closed Guard - Basic Posture", category: "technique", sortOrder: 4 },
      { title: "Mount - Basic Escape", category: "technique", sortOrder: 5 },
      { title: "Side Control - Basic Escape", category: "technique", sortOrder: 6 },
      { title: "Rear Naked Choke - Introduction", category: "technique", sortOrder: 7 },
      { title: "Armbar from Mount", category: "technique", sortOrder: 8 },
      { title: "Warm-up Drills", category: "requirement", sortOrder: 9 },
      { title: "20 Classes Minimum", category: "requirement", sortOrder: 10 },
    ]},
    { rank: "blue", items: [
      { title: "Guard Pass - Basic", category: "technique", sortOrder: 1 },
      { title: "Sweep from Closed Guard (Scissor)", category: "technique", sortOrder: 2 },
      { title: "Triangle from Guard", category: "technique", sortOrder: 3 },
      { title: "Kimura from Guard", category: "technique", sortOrder: 4 },
      { title: "Take Down - Double Leg", category: "technique", sortOrder: 5 },
      { title: "Mount - Maintain & Transition", category: "technique", sortOrder: 6 },
      { title: "Back Take - From Turtle", category: "technique", sortOrder: 7 },
      { title: "Omoplata", category: "technique", sortOrder: 8 },
      { title: "Sparring: 3 Rounds Min Per Class", category: "requirement", sortOrder: 9 },
      { title: "40 Classes Minimum", category: "requirement", sortOrder: 10 },
    ]},
    { rank: "purple", items: [
      { title: "Berimbolo", category: "technique", sortOrder: 1 },
      { title: "X-Guard Sweep", category: "technique", sortOrder: 2 },
      { title: "Single Leg X Sweep", category: "technique", sortOrder: 3 },
      { title: "Darce Choke", category: "technique", sortOrder: 4 },
      { title: "Anaconda Choke", category: "technique", sortOrder: 5 },
      { title: "Guard Pass - Advanced (Leg Drag)", category: "technique", sortOrder: 6 },
      { title: "Teaching Assistant: 10 Classes", category: "requirement", sortOrder: 7 },
      { title: "Competition: 1 Tournament Entry", category: "requirement", sortOrder: 8 },
    ]},
  ],
  karate: [
    { rank: "white", items: [
      { title: "Basic Stances (Zenkutsu-dachi, Kiba-dachi)", category: "technique", sortOrder: 1 },
      { title: "Basic Punches (Oi-zuki, Gyaku-zuki)", category: "technique", sortOrder: 2 },
      { title: "Basic Kicks (Mae-geri, Yoko-geri)", category: "technique", sortOrder: 3 },
      { title: "Kata - Heian Shodan (first half)", category: "technique", sortOrder: 4 },
      { title: "Basic Punch Defense (Age-uke)", category: "technique", sortOrder: 5 },
      { title: "Basic Kick Defense (Gedan-barai)", category: "technique", sortOrder: 6 },
      { title: "Dojo Etiquette & Bow", category: "requirement", sortOrder: 7 },
      { title: "15 Classes Minimum", category: "requirement", sortOrder: 8 },
    ]},
    { rank: "yellow", items: [
      { title: "Advanced Stances (Sanchin-dachi)", category: "technique", sortOrder: 1 },
      { title: "Ura-zuki & Mawashi-zuki", category: "technique", sortOrder: 2 },
      { title: "Kata - Heian Shodan (complete)", category: "technique", sortOrder: 3 },
      { title: "Kata - Heian Nidan", category: "technique", sortOrder: 4 },
      { title: "Counter-attack (Kizami-zuki)", category: "technique", sortOrder: 5 },
      { title: "3-Step Sparring", category: "technique", sortOrder: 6 },
      { title: "30 Classes Minimum", category: "requirement", sortOrder: 7 },
    ]},
  ],
};

export async function generateCurriculumFromTemplate(discipline: string, template: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const templateData = CURRICULUM_TEMPLATES[template];
  if (!templateData) throw new Error("Template not found");

  const schoolBelts = await prisma.schoolBelt.findMany({
    where: { schoolId: session.user.schoolId, discipline },
    orderBy: { sortOrder: "asc" },
  });

  let created = 0;
  for (const rankGroup of templateData) {
    const belt = schoolBelts.find((b) => b.name.toLowerCase() === rankGroup.rank);
    if (!belt) continue;
    for (const item of rankGroup.items) {
      await prisma.curriculumItem.create({
        data: {
          schoolId: session.user.schoolId,
          discipline,
          rank: rankGroup.rank,
          title: item.title,
          category: item.category,
          sortOrder: item.sortOrder,
        },
      });
      created++;
    }
  }

  revalidatePath("/curriculum");
  return { created, template: templateData };
}

export async function getAvailableTemplates(discipline: string) {
  return Object.keys(CURRICULUM_TEMPLATES).filter((t) => t === discipline);
}
