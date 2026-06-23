"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const beltSchema = z.object({
  name: z.string().min(1),
  discipline: z.string().min(1),
  color: z.string().min(1),
  sortOrder: z.coerce.number().int().min(0),
});

export type BeltFormData = z.infer<typeof beltSchema>;

export async function getSchoolBelts(discipline?: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.schoolBelt.findMany({
    where: {
      schoolId: session.user.schoolId,
      ...(discipline ? { discipline } : {}),
    },
    orderBy: { sortOrder: "asc" },
  });
}

export async function upsertBelt(id: string | null, data: BeltFormData) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = beltSchema.parse(data);

  if (id) {
    const existing = await prisma.schoolBelt.findFirst({
      where: { id, schoolId: session.user.schoolId },
    });
    if (!existing) throw new Error("Belt not found");

    await prisma.schoolBelt.update({
      where: { id },
      data: {
        name: parsed.name,
        discipline: parsed.discipline,
        color: parsed.color,
        sortOrder: parsed.sortOrder,
      },
    });
  } else {
    await prisma.schoolBelt.create({
      data: {
        schoolId: session.user.schoolId,
        name: parsed.name,
        discipline: parsed.discipline,
        color: parsed.color,
        sortOrder: parsed.sortOrder,
      },
    });
  }

  revalidatePath("/settings/belts");
}

export async function deleteBelt(id: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const existing = await prisma.schoolBelt.findFirst({
    where: { id, schoolId: session.user.schoolId },
  });
  if (!existing) throw new Error("Belt not found");

  await prisma.schoolBelt.delete({ where: { id } });
  revalidatePath("/settings/belts");
}
