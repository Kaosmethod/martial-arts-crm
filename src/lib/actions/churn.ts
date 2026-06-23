"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function runChurnDetection() {
  const session = await auth();
  if (!session?.user?.schoolId) {
    return { flagsCreated: 0, totalFlags: 0 };
  }

  const schoolId = session.user.schoolId;
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const activeStudents = await prisma.student.findMany({
    where: { schoolId, isActive: true },
    include: {
      beltHistory: { orderBy: { promotedAt: "desc" } },
      invoices: { where: { status: { in: ["pending", "overdue"] } } },
      atRiskFlags: {
        where: { dismissedAt: null, createdAt: { gte: thirtyDaysAgo } },
      },
    },
  });

  let flagsCreated = 0;

  for (const student of activeStudents) {
    const existingReasons = new Set(student.atRiskFlags.map((f) => f.reason));

    // Low attendance: less than 3 classes in last 30 days
    if (!existingReasons.has("low-attendance")) {
      const attendanceCount = await prisma.attendance.count({
        where: {
          studentId: student.id,
          checkInAt: { gte: thirtyDaysAgo },
          status: "present",
        },
      });

      if (attendanceCount < 3) {
        const gapDays = Math.max(30 - attendanceCount * 10, 0);
        const score = Math.min(100, Math.round(40 + gapDays * 2));
        await prisma.atRiskFlag.create({
          data: {
            studentId: student.id,
            schoolId,
            reason: "low-attendance",
            score,
            note: `Only ${attendanceCount} classes in last 30 days.`,
          },
        });
        flagsCreated++;
      }
    }

    // Missed belt: no promotion in > 2x expected time for current rank
    if (!existingReasons.has("missed-belt")) {
      const latestBelt = student.beltHistory[0];
      if (latestBelt) {
        const daysSincePromotion = Math.floor(
          (now.getTime() - latestBelt.promotedAt.getTime()) / (1000 * 60 * 60 * 24)
        );
        const expectedDays: Record<string, number> = {
          white: 60,
          blue: 180,
          purple: 365,
          brown: 365,
          black: 730,
        };
        const expected = expectedDays[latestBelt.rank] || 180;
        if (daysSincePromotion > expected * 2) {
          const score = Math.min(100, Math.round(50 + (daysSincePromotion / (expected * 2)) * 30));
          await prisma.atRiskFlag.create({
            data: {
              studentId: student.id,
              schoolId,
              reason: "missed-belt",
              score,
              note: `No promotion in ${daysSincePromotion} days (expected ~${expected} days for ${latestBelt.rank} belt).`,
            },
          });
          flagsCreated++;
        }
      }
    }

    // Unpaid invoice: past due > 14 days
    if (!existingReasons.has("unpaid-invoice")) {
      const overdueInvoices = student.invoices.filter(
        (inv) => inv.dueDate < fourteenDaysAgo
      );
      if (overdueInvoices.length > 0) {
        const totalDue = overdueInvoices.reduce((s, inv) => s + inv.amount, 0);
        const maxDaysOverdue = Math.max(
          ...overdueInvoices.map((inv) =>
            Math.floor((now.getTime() - inv.dueDate.getTime()) / (1000 * 60 * 60 * 24))
          )
        );
        const score = Math.min(100, Math.round(60 + maxDaysOverdue * 0.5));
        await prisma.atRiskFlag.create({
          data: {
            studentId: student.id,
            schoolId,
            reason: "unpaid-invoice",
            score,
            note: `$${totalDue.toFixed(2)} overdue for ${overdueInvoices.length} invoice(s), oldest is ${maxDaysOverdue} days past due.`,
          },
        });
        flagsCreated++;
      }
    }

    // Payment failure: any failed dunning attempt
    if (!existingReasons.has("payment-failure")) {
      const failedAttempts = await prisma.dunningAttempt.count({
        where: {
          invoice: { studentId: student.id },
          success: false,
        },
      });
      if (failedAttempts > 0) {
        await prisma.atRiskFlag.create({
          data: {
            studentId: student.id,
            schoolId,
            reason: "payment-failure",
            score: 85,
            note: `${failedAttempts} failed payment attempt(s).`,
          },
        });
        flagsCreated++;
      }
    }
  }

  const totalFlags = await prisma.atRiskFlag.count({
    where: { schoolId, dismissedAt: null },
  });

  revalidatePath("/students/at-risk");
  return { flagsCreated, totalFlags };
}

export async function getAtRiskStudents() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.atRiskFlag.findMany({
    where: { schoolId: session.user.schoolId, dismissedAt: null },
    include: {
      student: {
        select: { id: true, firstName: true, lastName: true, email: true, phone: true },
      },
    },
    orderBy: { score: "desc" },
  });
}

export async function dismissFlag(flagId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const flag = await prisma.atRiskFlag.findFirst({
    where: { id: flagId, schoolId: session.user.schoolId },
  });
  if (!flag) throw new Error("Flag not found");

  const updated = await prisma.atRiskFlag.update({
    where: { id: flagId },
    data: { dismissedAt: new Date() },
  });

  revalidatePath("/students/at-risk");
  return updated;
}

export async function getChurnSummary() {
  const session = await auth();
  if (!session?.user?.schoolId) {
    return { total: 0, byReason: [] };
  }

  const schoolId = session.user.schoolId;
  const total = await prisma.atRiskFlag.count({
    where: { schoolId, dismissedAt: null },
  });

  const byReasonRaw = await prisma.atRiskFlag.groupBy({
    by: ["reason"],
    where: { schoolId, dismissedAt: null },
    _count: { id: true },
    _avg: { score: true },
  });

  const byReason = byReasonRaw.map((r) => ({
    reason: r.reason,
    count: r._count.id,
    avgScore: Math.round(r._avg.score || 0),
  }));

  return { total, byReason };
}
