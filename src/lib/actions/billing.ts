"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const membershipTypeSchema = z.object({
  name: z.string().min(1),
  billingCycle: z.enum(["monthly", "annual", "per-visit"]),
  price: z.coerce.number().positive(),
  maxVisits: z.coerce.number().optional(),
});

const invoiceSchema = z.object({
  studentId: z.string().min(1),
  amount: z.coerce.number().positive(),
  description: z.string().min(1),
  dueDate: z.string().min(1),
});

export async function getMembershipTypes() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.membershipType.findMany({
    where: { schoolId: session.user.schoolId, isActive: true },
    include: { _count: { select: { memberships: true } } },
    orderBy: { name: "asc" },
  });
}

export async function createMembershipType(
  name: string,
  billingCycle: "monthly" | "annual" | "per-visit",
  price: number,
  maxVisits?: number
) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = membershipTypeSchema.parse({ name, billingCycle, price, maxVisits });

  const membershipType = await prisma.membershipType.create({
    data: {
      schoolId: session.user.schoolId,
      name: parsed.name,
      billingCycle: parsed.billingCycle,
      price: parsed.price,
      maxVisits: parsed.maxVisits || null,
    },
  });

  revalidatePath("/billing");
  return membershipType;
}

export async function getInvoices(skip = 0, take = 50) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.invoice.findMany({
    where: { student: { schoolId: session.user.schoolId } },
    include: {
      student: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: { createdAt: "desc" },
    skip,
    take,
  });
}

export async function createInvoice(
  studentId: string,
  amount: number,
  description: string,
  dueDate: string
) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = invoiceSchema.parse({ studentId, amount, description, dueDate });

  const invoice = await prisma.invoice.create({
    data: {
      studentId: parsed.studentId,
      amount: parsed.amount,
      description: parsed.description,
      dueDate: new Date(parsed.dueDate),
      invoiceType: "tuition",
      lineItems: {
        create: [{ label: parsed.description, amount: parsed.amount, quantity: 1 }],
      },
    },
  });

  // Auto-create journal entry
  const tuitionAccount = await prisma.chartOfAccount.findFirst({
    where: { schoolId: session.user.schoolId, accountNumber: "4010" },
  });
  const arAccount = await prisma.chartOfAccount.findFirst({
    where: { schoolId: session.user.schoolId, accountNumber: "1100" },
  });
  if (tuitionAccount && arAccount) {
    await prisma.journalEntry.create({
      data: {
        schoolId: session.user.schoolId,
        reference: `INV-${invoice.id}`,
        description: `Invoice: ${parsed.description}`,
        entryDate: new Date(),
        lines: {
          create: [
            { accountId: arAccount.id, amount: parsed.amount, type: "debit", description: "Tuition receivable" },
            { accountId: tuitionAccount.id, amount: parsed.amount, type: "credit", description: "Tuition revenue" },
          ],
        },
      },
    });
  }

  revalidatePath("/billing");
  return invoice;
}

export async function getBillingOverview() {
  const session = await auth();
  if (!session?.user?.schoolId) {
    return { totalRevenue: 0, openInvoices: 0, overdueCount: 0, activeMemberships: 0 };
  }

  // Auto-transition overdue invoices
  await prisma.invoice.updateMany({
    where: {
      student: { schoolId: session.user.schoolId },
      status: "pending",
      dueDate: { lt: new Date() },
    },
    data: { status: "overdue" },
  });

  const [revenueResult, openInvoices, overdueInvoices, activeMemberships] = await Promise.all([
    prisma.invoice.aggregate({
      where: { student: { schoolId: session.user.schoolId }, status: "paid" },
      _sum: { amount: true },
    }),
    prisma.invoice.count({
      where: { student: { schoolId: session.user.schoolId }, status: "pending" },
    }),
    prisma.invoice.count({
      where: { student: { schoolId: session.user.schoolId }, status: "overdue" },
    }),
    prisma.studentMembership.count({
      where: {
        student: { schoolId: session.user.schoolId },
        status: "active",
      },
    }),
  ]);

  return {
    totalRevenue: revenueResult._sum.amount || 0,
    openInvoices,
    overdueCount: overdueInvoices,
    activeMemberships,
  };
}
