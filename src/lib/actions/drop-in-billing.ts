"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function getDropInPrice(schoolId: string) {
  const dropInType = await prisma.membershipType.findFirst({
    where: { schoolId, billingCycle: "per-visit", isActive: true },
  });
  return dropInType?.price ?? 25;
}

export async function checkForDropInCharge(studentId: string, classId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return null;

  const [student, classData] = await Promise.all([
    prisma.student.findUnique({
      where: { id: studentId },
      include: {
        billingAgreement: {
          include: { membershipType: true },
        },
        memberships: {
          where: { status: "active" },
          include: { membershipType: true },
        },
      },
    }),
    prisma.class.findUnique({
      where: { id: classId },
      include: { program: true },
    }),
  ]);

  if (!student || !classData) return null;

  // Check if student has active membership that covers this class
  const activeMembership = student.memberships[0];
  if (!activeMembership) {
    // No membership at all — it's a drop-in
    const price = await getDropInPrice(session.user.schoolId);
    return { isDropIn: true, price, reason: "No active membership" };
  }

  // If membership is "per-visit" (drop-in pass), not a chargeable drop-in
  if (activeMembership.membershipType.billingCycle === "per-visit") {
    return { isDropIn: false, price: 0, reason: "Per-visit membership" };
  }

  // Check if membership type has maxVisits limit
  if (activeMembership.membershipType.maxVisits) {
    // Count visits this billing period
    const periodStart = new Date();
    if (activeMembership.membershipType.billingCycle === "monthly") {
      periodStart.setDate(1);
    } else {
      periodStart.setFullYear(periodStart.getFullYear(), 0, 1);
    }

    const visitCount = await prisma.attendance.count({
      where: {
        studentId,
        status: "present",
        checkInAt: { gte: periodStart },
      },
    });

    if (visitCount >= activeMembership.membershipType.maxVisits) {
      const price = await getDropInPrice(session.user.schoolId);
      return { isDropIn: true, price, reason: `Over ${activeMembership.membershipType.maxVisits} visit limit` };
    }
  }

  return { isDropIn: false, price: 0, reason: "Covered by membership" };
}

export async function acknowledgeDropInCharge(studentId: string, classId: string, attendanceId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  // Check if drop-in charge already exists
  const existing = await prisma.dropInCharge.findFirst({
    where: { studentId, classId, attendanceId },
  });
  if (existing) return existing;

  const result = await checkForDropInCharge(studentId, classId);
  if (!result || !result.isDropIn) throw new Error("No drop-in charge needed");

  const charge = await prisma.dropInCharge.create({
    data: {
      studentId,
      classId,
      attendanceId,
      amount: result.price,
      acknowledged: true,
    },
  });

  revalidatePath("/scheduling/kiosk");
  return charge;
}

export async function getPendingDropInCharges(studentId: string) {
  return prisma.dropInCharge.findMany({
    where: { studentId, invoiced: false },
    include: { class: { include: { program: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function batchInvoiceDropInCharges() {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const pendingCharges = await prisma.dropInCharge.findMany({
    where: {
      class: { program: { schoolId: session.user.schoolId } },
      invoiced: false,
      acknowledged: true,
    },
    include: { student: true, class: { include: { program: true } } },
  });

  // Group by student
  const byStudent: Record<string, typeof pendingCharges> = {};
  for (const charge of pendingCharges) {
    if (!byStudent[charge.studentId]) byStudent[charge.studentId] = [];
    byStudent[charge.studentId].push(charge);
  }

  const dropInAccount = await prisma.chartOfAccount.findFirst({
    where: { schoolId: session.user.schoolId, accountNumber: "4030" },
  });
  const arAccount = await prisma.chartOfAccount.findFirst({
    where: { schoolId: session.user.schoolId, accountNumber: "1100" },
  });

  for (const [studentId, charges] of Object.entries(byStudent)) {
    const totalAmount = charges.reduce((s, c) => s + c.amount, 0);
    const student = charges[0].student;

    const invoice = await prisma.invoice.create({
      data: {
        studentId,
        amount: totalAmount,
        description: `Drop-in classes (${charges.length} visit${charges.length > 1 ? "s" : ""})`,
        dueDate: new Date(),
        invoiceType: "drop-in",
        lineItems: {
          create: charges.map((c) => ({
            label: `Drop-in: ${c.class.program?.name || "Class"} (${c.class.date.toLocaleDateString()})`,
            amount: c.amount,
            quantity: 1,
          })),
        },
      },
    });

    // Mark charges as invoiced
    await prisma.dropInCharge.updateMany({
      where: { id: { in: charges.map((c) => c.id) } },
      data: { invoiced: true },
    });

    if (dropInAccount && arAccount) {
      await prisma.journalEntry.create({
        data: {
          schoolId: session.user.schoolId,
          reference: `DROPIN-INV-${invoice.id}`,
          description: `Drop-in charges - ${student.firstName} ${student.lastName}`,
          entryDate: new Date(),
          lines: {
            create: [
              { accountId: arAccount.id, amount: totalAmount, type: "debit", description: "Drop-in fees receivable" },
              { accountId: dropInAccount.id, amount: totalAmount, type: "credit", description: "Drop-in revenue" },
            ],
          },
        },
      });
    }
  }

  revalidatePath("/billing");
  return { invoiced: pendingCharges.length, students: Object.keys(byStudent).length };
}
