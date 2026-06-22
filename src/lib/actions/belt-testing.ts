"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

interface RankConfig {
  rank: string;
  label: string;
  monthsRequired: number;
  fee: number;
}

const BELT_CONFIGS: Record<string, RankConfig[]> = {
  "bjj": [
    { rank: "white", label: "White", monthsRequired: 0, fee: 0 },
    { rank: "blue", label: "Blue", monthsRequired: 6, fee: 150 },
    { rank: "purple", label: "Purple", monthsRequired: 12, fee: 200 },
    { rank: "brown", label: "Brown", monthsRequired: 18, fee: 250 },
    { rank: "black", label: "Black", monthsRequired: 24, fee: 500 },
  ],
  "muay-thai": [
    { rank: "white", label: "White", monthsRequired: 0, fee: 0 },
    { rank: "blue", label: "Blue", monthsRequired: 6, fee: 100 },
    { rank: "purple", label: "Purple", monthsRequired: 12, fee: 150 },
    { rank: "brown", label: "Brown", monthsRequired: 18, fee: 200 },
    { rank: "black", label: "Black", monthsRequired: 24, fee: 400 },
  ],
  "karate": [
    { rank: "white", label: "White", monthsRequired: 0, fee: 0 },
    { rank: "yellow", label: "Yellow", monthsRequired: 3, fee: 50 },
    { rank: "orange", label: "Orange", monthsRequired: 3, fee: 50 },
    { rank: "green", label: "Green", monthsRequired: 4, fee: 75 },
    { rank: "blue", label: "Blue", monthsRequired: 4, fee: 75 },
    { rank: "purple", label: "Purple", monthsRequired: 6, fee: 100 },
    { rank: "brown", label: "Brown", monthsRequired: 6, fee: 125 },
    { rank: "black", label: "Black", monthsRequired: 12, fee: 300 },
  ],
  "tkd": [
    { rank: "white", label: "White", monthsRequired: 0, fee: 0 },
    { rank: "yellow", label: "Yellow", monthsRequired: 3, fee: 60 },
    { rank: "green", label: "Green", monthsRequired: 3, fee: 60 },
    { rank: "blue", label: "Blue", monthsRequired: 4, fee: 80 },
    { rank: "red", label: "Red", monthsRequired: 4, fee: 80 },
    { rank: "black", label: "Black", monthsRequired: 6, fee: 250 },
  ],
  "judo": [
    { rank: "white", label: "White", monthsRequired: 0, fee: 0 },
    { rank: "yellow", label: "Yellow", monthsRequired: 4, fee: 75 },
    { rank: "orange", label: "Orange", monthsRequired: 6, fee: 100 },
    { rank: "green", label: "Green", monthsRequired: 8, fee: 125 },
    { rank: "blue", label: "Blue", monthsRequired: 10, fee: 150 },
    { rank: "brown", label: "Brown", monthsRequired: 12, fee: 200 },
    { rank: "black", label: "Black", monthsRequired: 18, fee: 400 },
  ],
};

export async function getBeltTestingConfig(discipline: string) {
  return BELT_CONFIGS[discipline] || BELT_CONFIGS["bjj"];
}

export async function getEligibleStudents(discipline: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  const configs = await getBeltTestingConfig(discipline);
  const rankOrder = configs.map((c) => c.rank);
  const now = new Date();

  const students = await prisma.student.findMany({
    where: { schoolId: session.user.schoolId, isActive: true },
    include: {
      beltHistory: {
        where: { discipline },
        orderBy: { promotedAt: "desc" },
        take: 1,
      },
    },
  });

  return students.filter((student) => {
    const currentRank = student.beltHistory[0];
    if (!currentRank) {
      const firstConfig = configs[0];
      if (!firstConfig || firstConfig.monthsRequired > 0) return false;
      const monthsSinceJoin =
        (now.getTime() - student.joinDate.getTime()) /
        (1000 * 60 * 60 * 24 * 30.44);
      return monthsSinceJoin >= firstConfig.monthsRequired;
    }

    const rankIndex = rankOrder.indexOf(currentRank.rank);
    if (rankIndex < 0 || rankIndex >= rankOrder.length - 1) return false;

    const nextConfig = configs[rankIndex + 1];
    const monthsAtRank =
      (now.getTime() - currentRank.promotedAt.getTime()) /
      (1000 * 60 * 60 * 24 * 30.44);
    return monthsAtRank >= nextConfig.monthsRequired;
  });
}

export async function triggerBeltTestInvoice(
  studentId: string,
  rank: string,
  fee: number
) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const invoice = await prisma.invoice.create({
    data: {
      studentId,
      amount: fee,
      description: `Belt testing fee - ${rank.charAt(0).toUpperCase() + rank.slice(1)}`,
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      invoiceType: "belt-testing",
    },
  });

  revalidatePath("/billing");
  return invoice;
}

export async function recordPromotion(
  studentId: string,
  rank: string,
  discipline: string,
  promotedBy: string,
  invoiceId?: string
) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const promotion = await prisma.beltProgression.create({
    data: { studentId, rank, discipline, promotedBy },
  });

  if (invoiceId) {
    await prisma.invoice.update({
      where: { id: invoiceId },
      data: { status: "paid", paidAt: new Date() },
    });
  }

  revalidatePath(`/students/${studentId}`);
  revalidatePath("/students");
  return promotion;
}
