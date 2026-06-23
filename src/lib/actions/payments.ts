"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { encrypt, decrypt } from "@/lib/crypto";

const processorSchema = z.object({
  provider: z.enum(["paypal", "stripe", "custom"]),
  config: z.string().min(1), // JSON string
});

const paymentSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.coerce.number().positive(),
  method: z.enum(["paypal", "stripe", "cash", "check", "manual"]),
  processorId: z.string().optional(),
  transactionId: z.string().optional(),
  status: z.enum(["completed", "pending", "failed", "refunded"]).default("completed"),
});

const billingAgreementSchema = z.object({
  studentId: z.string().min(1),
  membershipTypeId: z.string().min(1),
  billingDay: z.coerce.number().min(1).max(31).optional(),
  autoBill: z.boolean().default(true),
});

export async function getPaymentProcessor() {
  const session = await auth();
  if (!session?.user?.schoolId) return null;

  const processor = await prisma.paymentProcessor.findUnique({
    where: { schoolId: session.user.schoolId },
  });

  if (!processor) return null;

  // Decrypt the config for display
  try {
    return { ...processor, config: decrypt(processor.config) };
  } catch {
    // If decryption fails, it might be old unencrypted data
    return processor;
  }
}

export async function upsertPaymentProcessor(data: z.infer<typeof processorSchema>) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = processorSchema.parse(data);
  const encryptedConfig = encrypt(parsed.config);

  const processor = await prisma.paymentProcessor.upsert({
    where: { schoolId: session.user.schoolId },
    update: { provider: parsed.provider, config: encryptedConfig },
    create: { schoolId: session.user.schoolId, provider: parsed.provider, config: encryptedConfig },
  });

  revalidatePath("/billing/processors");
  return processor;
}

export async function getPayments(invoiceId?: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  const where: any = { invoice: { student: { schoolId: session.user.schoolId } } };
  if (invoiceId) where.invoiceId = invoiceId;

  return prisma.payment.findMany({
    where,
    include: {
      invoice: {
        include: { student: { select: { id: true, firstName: true, lastName: true } } },
      },
    },
    orderBy: { paidAt: "desc" },
  });
}

export async function recordPayment(data: z.infer<typeof paymentSchema>) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = paymentSchema.parse(data);
  const payment = await prisma.payment.create({
    data: {
      invoiceId: parsed.invoiceId,
      amount: parsed.amount,
      method: parsed.method,
      processorId: parsed.processorId,
      transactionId: parsed.transactionId,
      status: parsed.status,
    },
  });

  if (parsed.status === "completed") {
    await prisma.invoice.update({
      where: { id: parsed.invoiceId },
      data: { status: "paid", paidAt: new Date() },
    });

    // Auto-create journal entry for the payment
    const invoice = await prisma.invoice.findUnique({
      where: { id: parsed.invoiceId },
      include: { student: true },
    });
    if (invoice) {
      const cashAccount = await prisma.chartOfAccount.findFirst({
        where: { schoolId: session.user.schoolId, accountNumber: "1010" },
      });
      const arAccount = await prisma.chartOfAccount.findFirst({
        where: { schoolId: session.user.schoolId, accountNumber: "1100" },
      });
      if (cashAccount && arAccount) {
        await prisma.journalEntry.create({
          data: {
            schoolId: session.user.schoolId,
            reference: `PAY-${payment.id}`,
            description: `Payment received - ${invoice.student.firstName} ${invoice.student.lastName} - ${invoice.description || "Invoice"}`,
            entryDate: new Date(),
            lines: {
              create: [
                { accountId: cashAccount.id, amount: parsed.amount, type: "debit", description: "Payment received" },
                { accountId: arAccount.id, amount: parsed.amount, type: "credit", description: "Invoice paid" },
              ],
            },
          },
        });
      }
    }

    revalidatePath("/billing");
  }

  revalidatePath("/billing");
  return payment;
}

export async function getBillingAgreements() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.billingAgreement.findMany({
    where: { student: { schoolId: session.user.schoolId } },
    include: {
      student: { select: { id: true, firstName: true, lastName: true } },
      membershipType: { select: { id: true, name: true, price: true, billingCycle: true } },
    },
    orderBy: [{ status: "asc" }, { student: { firstName: "asc" } }],
  });
}

export async function createBillingAgreement(data: z.infer<typeof billingAgreementSchema>) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = billingAgreementSchema.parse(data);
  const agreement = await prisma.billingAgreement.create({
    data: {
      studentId: parsed.studentId,
      membershipTypeId: parsed.membershipTypeId,
      billingDay: parsed.billingDay ?? null,
      autoBill: parsed.autoBill,
    },
  });

  // Create auto invoice if auto-billing is enabled
  if (parsed.autoBill) {
    const membershipType = await prisma.membershipType.findUnique({
      where: { id: parsed.membershipTypeId },
    });
    if (membershipType && membershipType.billingCycle !== "per-visit") {
      const dueDate = new Date();
      if (membershipType.billingCycle === "monthly") {
        dueDate.setDate(parsed.billingDay || 1);
      } else {
        dueDate.setFullYear(dueDate.getFullYear() + 1);
      }

      await prisma.invoice.create({
        data: {
          studentId: parsed.studentId,
          amount: membershipType.price,
          description: `${membershipType.name} - ${membershipType.billingCycle} billing`,
          dueDate,
          invoiceType: "tuition",
          lineItems: {
            create: [{ label: membershipType.name, amount: membershipType.price, quantity: 1 }],
          },
        },
      });

      // Auto-create journal entry for revenue recognition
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
            reference: `INV-AGREEMENT-${agreement.id}`,
            description: `Auto invoice - ${membershipType.name}`,
            entryDate: new Date(),
            lines: {
              create: [
                { accountId: arAccount.id, amount: membershipType.price, type: "debit", description: "Tuition receivable" },
                { accountId: tuitionAccount.id, amount: membershipType.price, type: "credit", description: "Tuition revenue" },
              ],
            },
          },
        });
      }
    }
  }

  revalidatePath("/billing/agreements");
  return agreement;
}

export async function updateBillingAgreementStatus(id: string, status: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const agreement = await prisma.billingAgreement.update({
    where: { id },
    data: { status },
  });

  revalidatePath("/billing/agreements");
  return agreement;
}

export async function getStudentsForBilling() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.student.findMany({
    where: { schoolId: session.user.schoolId, isActive: true },
    select: { id: true, firstName: true, lastName: true },
    orderBy: [{ firstName: "asc" }],
  });
}
