"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export async function getFamilyGroups() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.family.findMany({
    where: { schoolId: session.user.schoolId },
    include: {
      _count: { select: { members: true } },
      members: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: { name: "asc" },
  });
}

const familySchema = z.object({
  name: z.string().min(1),
  siblingDiscount: z.coerce.number().min(0).max(100).optional(),
});

export async function createFamilyGroup(
  name: string,
  siblingDiscount?: number
) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = familySchema.parse({ name, siblingDiscount });

  const family = await prisma.family.create({
    data: {
      schoolId: session.user.schoolId,
      name: parsed.name,
      siblingDiscount: parsed.siblingDiscount ? parsed.siblingDiscount / 100 : null,
    },
  });

  revalidatePath("/families");
  return family;
}

export async function addStudentToFamily(studentId: string, familyId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const student = await prisma.student.findFirst({
    where: { id: studentId, schoolId: session.user.schoolId },
  });
  if (!student) throw new Error("Student not found");

  const family = await prisma.family.findFirst({
    where: { id: familyId, schoolId: session.user.schoolId },
  });
  if (!family) throw new Error("Family not found");

  const updated = await prisma.student.update({
    where: { id: studentId },
    data: { familyId },
  });

  revalidatePath("/families");
  revalidatePath(`/students/${studentId}`);
  return updated;
}

export async function removeStudentFromFamily(studentId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const student = await prisma.student.findFirst({
    where: { id: studentId, schoolId: session.user.schoolId },
  });
  if (!student) throw new Error("Student not found");

  const updated = await prisma.student.update({
    where: { id: studentId },
    data: { familyId: null },
  });

  revalidatePath("/families");
  revalidatePath(`/students/${studentId}`);
  return updated;
}

export async function updateSiblingDiscount(familyId: string, discountPercent: number) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const family = await prisma.family.findFirst({
    where: { id: familyId, schoolId: session.user.schoolId },
  });
  if (!family) throw new Error("Family not found");

  const updated = await prisma.family.update({
    where: { id: familyId },
    data: { siblingDiscount: discountPercent / 100 },
  });

  revalidatePath("/families");
  return updated;
}

export async function calculateFamilyInvoice(familyId: string, billingPeriod: "monthly" | "annual") {
  const session = await auth();
  if (!session?.user?.schoolId) {
    return { members: [], subtotal: 0, discount: 0, total: 0 };
  }

  const family = await prisma.family.findFirst({
    where: { id: familyId, schoolId: session.user.schoolId },
    include: {
      members: {
        include: {
          memberships: {
            where: { status: "active" },
            include: { membershipType: true },
          },
        },
      },
    },
  });
  if (!family) {
    return { members: [], subtotal: 0, discount: 0, total: 0 };
  }

  const membersWithPricing = family.members.map((m, index) => {
    const activeMembership = m.memberships[0];
    const basePrice = activeMembership?.membershipType.price || 0;
    const isFirst = index === 0;
    const discount = family.siblingDiscount && !isFirst ? family.siblingDiscount : 0;
    const effectivePrice = basePrice * (1 - discount);
    return {
      studentId: m.id,
      name: `${m.firstName} ${m.lastName}`,
      planName: activeMembership?.membershipType.name || "No active plan",
      basePrice,
      discountPercent: discount * 100,
      effectivePrice,
    };
  });

  const subtotal = membersWithPricing.reduce((s, m) => s + m.basePrice, 0);
  const total = membersWithPricing.reduce((s, m) => s + m.effectivePrice, 0);
  const discount = subtotal - total;

  return { members: membersWithPricing, subtotal, discount, total };
}
