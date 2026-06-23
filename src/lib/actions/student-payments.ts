"use server";

import { prisma } from "@/lib/prisma";
import { getStudentSession } from "@/lib/student-auth";
import { revalidatePath } from "next/cache";

export async function getStudentInvoices() {
  const session = await getStudentSession();
  if (!session) return [];

  return prisma.invoice.findMany({
    where: { studentId: session.id },
    include: { lineItems: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getStudentMembershipInfo() {
  const session = await getStudentSession();
  if (!session) return null;

  const [memberships, agreement] = await Promise.all([
    prisma.studentMembership.findMany({
      where: { studentId: session.id },
      include: { membershipType: true },
      orderBy: { startDate: "desc" },
    }),
    prisma.billingAgreement.findUnique({
      where: { studentId: session.id },
      include: { membershipType: true },
    }),
  ]);

  return { memberships, agreement };
}

export async function studentMakePayment(invoiceId: string) {
  const session = await getStudentSession();
  if (!session) throw new Error("Not authenticated");

  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId, studentId: session.id },
  });

  if (!invoice) throw new Error("Invoice not found");
  if (invoice.status === "paid") throw new Error("Invoice already paid");

  const payment = await prisma.payment.create({
    data: {
      invoiceId,
      amount: invoice.amount,
      method: "manual",
      status: "pending",
    },
  });

  revalidatePath("/student-portal/payments");
  return payment;
}
