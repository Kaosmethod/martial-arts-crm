"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function getOnboardingStatus(schoolId?: string) {
  if (!schoolId) {
    const session = await auth();
    schoolId = session?.user?.schoolId ?? undefined;
  }
  if (!schoolId) {
    return {
      completed: false,
      steps: { branding: false, belts: false, curriculum: false, programs: false, schedule: false },
      schoolName: "",
    };
  }

  const [school, branding, beltCount, curriculumCount, programCount, classTemplateCount] = await Promise.all([
    prisma.school.findUnique({ where: { id: schoolId }, select: { name: true, onboardingCompleted: true } }),
    prisma.schoolBranding.findUnique({ where: { schoolId } }),
    prisma.schoolBelt.count({ where: { schoolId } }),
    prisma.curriculumItem.count({ where: { schoolId } }),
    prisma.program.count({ where: { schoolId } }),
    prisma.classTemplate.count({ where: { program: { schoolId } } }),
  ]);

  const steps = {
    branding: branding?.logoUrl != null,
    belts: beltCount > 0,
    curriculum: curriculumCount > 0,
    programs: programCount > 0,
    schedule: classTemplateCount > 0,
  };

  return {
    completed: Object.values(steps).every(Boolean) || school?.onboardingCompleted === true,
    steps,
    schoolName: school?.name || "",
    onboardingCompleted: school?.onboardingCompleted ?? false,
  };
}

export async function completeOnboarding() {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");
  const schoolId: string = session.user.schoolId;

  await prisma.school.update({
    where: { id: schoolId },
    data: { onboardingCompleted: true },
  });

  revalidatePath("/onboarding");
  revalidatePath("/");
  redirect("/");
}

export async function saveBrandingStep(data: {
  logoUrl?: string;
  schoolName?: string;
  primaryColor?: string;
  accentColor?: string;
}) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");
  const schoolId: string = session.user.schoolId;

  if (data.schoolName) {
    await prisma.school.update({
      where: { id: schoolId },
      data: { name: data.schoolName },
    });
  }

  const { schoolName: _, ...brandingData } = data;
  const hasBrandingFields = brandingData.logoUrl || brandingData.primaryColor || brandingData.accentColor;
  if (hasBrandingFields) {
    await prisma.schoolBranding.upsert({
      where: { schoolId },
      update: brandingData,
      create: { schoolId, ...brandingData },
    });
  }

  revalidatePath("/onboarding");
  return { success: true };
}

export async function saveBeltsStep(data: {
  disciplines: string[];
  belts: Array<{ discipline: string; name: string; color: string; sortOrder: number }>;
}) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

    const schoolId = session.user.schoolId!;
    if (data.belts.length > 0) {
      const disciplines = [...new Set(data.belts.map((b) => b.discipline))];
      await prisma.schoolBelt.deleteMany({
        where: { schoolId, discipline: { in: disciplines } },
      });
      await prisma.schoolBelt.createMany({
        data: data.belts.map((b) => ({
          schoolId,
          discipline: b.discipline,
          name: b.name,
          color: b.color,
          sortOrder: b.sortOrder,
        })),
      });
    }

  revalidatePath("/onboarding");
  return { success: true };
}

export async function getDisciplinesWithBelts() {
  const session = await auth();
  const schoolId = session?.user?.schoolId;
  if (!schoolId) return [];
  const belts = await prisma.schoolBelt.findMany({
    where: { schoolId },
    distinct: ["discipline"],
    select: { discipline: true },
  });
  return belts.map((b) => b.discipline);
}

export async function generateCurriculumForDiscipline(discipline: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const { generateCurriculumFromTemplate } = await import("@/lib/actions/curriculum");
  return generateCurriculumFromTemplate(discipline, discipline);
}

export async function saveProgramsStep(data: {
  programs: Array<{
    name: string;
    description?: string;
    color?: string;
    skillLevel?: string;
    classTemplates: Array<{ dayOfWeek: number; startTime: string; endTime: string }>;
  }>;
}) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");
  const schoolId: string = session.user.schoolId;

  for (const p of data.programs) {
    const program = await prisma.program.create({
      data: {
        schoolId,
        name: p.name,
        description: p.description || null,
        color: p.color || null,
        skillLevel: p.skillLevel || null,
      },
    });

    if (p.classTemplates.length > 0) {
      await prisma.classTemplate.createMany({
        data: p.classTemplates.map((t) => ({
          programId: program.id,
          dayOfWeek: t.dayOfWeek,
          startTime: t.startTime,
          endTime: t.endTime,
        })),
      });
    }
  }

  revalidatePath("/onboarding");
  return { success: true };
}
