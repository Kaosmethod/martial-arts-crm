"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sendEmail, sendSms } from "@/lib/notifications";

const dunningRuleSchema = z.object({
  name: z.string().optional(),
  isActive: z.boolean().optional(),
  waitDays: z.coerce.number().min(0).optional(),
  maxAttempts: z.coerce.number().min(1).optional(),
  retryIntervalDays: z.coerce.number().min(1).optional(),
  sendSmsReminder: z.boolean().optional(),
  sendEmailReminder: z.boolean().optional(),
});

export async function getDunningRules() {
  const session = await auth();
  if (!session?.user?.schoolId) return null;

  return prisma.dunningRule.findFirst({
    where: { schoolId: session.user.schoolId },
  });
}

export async function upsertDunningRule(data: z.infer<typeof dunningRuleSchema>) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = dunningRuleSchema.parse(data);

  const existing = await prisma.dunningRule.findFirst({
    where: { schoolId: session.user.schoolId },
  });

  const rule = existing
    ? await prisma.dunningRule.update({
        where: { id: existing.id },
        data: parsed,
      })
    : await prisma.dunningRule.create({
        data: {
          schoolId: session.user.schoolId,
          name: parsed.name || "Default Dunning",
          isActive: parsed.isActive ?? true,
          waitDays: parsed.waitDays ?? 3,
          maxAttempts: parsed.maxAttempts ?? 4,
          retryIntervalDays: parsed.retryIntervalDays ?? 3,
          sendSmsReminder: parsed.sendSmsReminder ?? true,
          sendEmailReminder: parsed.sendEmailReminder ?? true,
        },
      });

  revalidatePath("/settings/dunning");
  return rule;
}

export async function runDunningCycle() {
  const session = await auth();
  if (!session?.user?.schoolId) {
    return { attemptsCreated: 0, invoicesOverdue: 0, flagsCreated: 0 };
  }

  const rule = await prisma.dunningRule.findFirst({
    where: { schoolId: session.user.schoolId, isActive: true },
  });
  if (!rule) {
    return { attemptsCreated: 0, invoicesOverdue: 0, flagsCreated: 0 };
  }

  const overdueInvoices = await prisma.invoice.findMany({
    where: {
      student: { schoolId: session.user.schoolId },
      status: { in: ["pending", "overdue"] },
      dueDate: { lt: new Date() },
    },
    include: {
      dunningAttempts: { orderBy: { attemptNumber: "desc" } },
      student: true,
    },
  });

  let attemptsCreated = 0;
  let invoicesOverdue = 0;
  let flagsCreated = 0;

  for (const invoice of overdueInvoices) {
    const lastAttempt = invoice.dunningAttempts[0];
    const attemptCount = invoice.dunningAttempts.length;
    const daysSinceDue = Math.floor(
      (Date.now() - invoice.dueDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (attemptCount === 0) {
      if (daysSinceDue < rule.waitDays) continue;

      await prisma.dunningAttempt.create({
        data: {
          invoiceId: invoice.id,
          attemptNumber: 1,
          method: rule.sendSmsReminder ? "sms" : "email",
          success: false,
        },
      });
      attemptsCreated++;

      if (rule.sendEmailReminder && invoice.student.email) {
        await sendEmail({
          to: invoice.student.email,
          subject: `Payment Reminder - Invoice #${invoice.id}`,
          html: `<p>Dear ${invoice.student.firstName},</p><p>This is a reminder that invoice #${invoice.id} is now overdue. Please make your payment as soon as possible.</p>`,
          schoolId: session.user.schoolId,
        });
      }
      if (rule.sendSmsReminder && invoice.student.phone) {
        await sendSms({
          to: invoice.student.phone,
          body: `Payment Reminder: Invoice #${invoice.id} is overdue. Please pay as soon as possible.`,
          schoolId: session.user.schoolId,
        });
      }
    } else if (attemptCount < rule.maxAttempts) {
      if (!lastAttempt) continue;
      const daysSinceLastAttempt = Math.floor(
        (Date.now() - lastAttempt.attemptedAt.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysSinceLastAttempt < rule.retryIntervalDays) continue;

      await prisma.dunningAttempt.create({
        data: {
          invoiceId: invoice.id,
          attemptNumber: attemptCount + 1,
          method: attemptCount % 2 === 0 ? "email" : "sms",
          success: false,
        },
      });
      attemptsCreated++;

      if (rule.sendEmailReminder && invoice.student.email) {
        await sendEmail({
          to: invoice.student.email,
          subject: `Payment Reminder - Invoice #${invoice.id}`,
          html: `<p>Dear ${invoice.student.firstName},</p><p>This is follow-up reminder that invoice #${invoice.id} is overdue. Please make your payment to avoid service interruption.</p>`,
          schoolId: session.user.schoolId,
        });
      }
      if (rule.sendSmsReminder && invoice.student.phone) {
        await sendSms({
          to: invoice.student.phone,
          body: `Reminder: Invoice #${invoice.id} is still overdue. Please pay now to avoid service interruption.`,
          schoolId: session.user.schoolId,
        });
      }
    }

    if (attemptCount >= rule.maxAttempts - 1) {
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: { status: "overdue" },
      });
      invoicesOverdue++;

      const existingFlag = await prisma.atRiskFlag.findFirst({
        where: {
          studentId: invoice.studentId,
          schoolId: session.user.schoolId,
          reason: "payment-failure",
          dismissedAt: null,
        },
      });
      if (!existingFlag) {
        await prisma.atRiskFlag.create({
          data: {
            studentId: invoice.studentId,
            schoolId: session.user.schoolId,
            reason: "payment-failure",
            score: 80,
            note: `Invoice #${invoice.id} overdue after ${rule.maxAttempts} dunning attempts.`,
          },
        });
        flagsCreated++;
      }
    }
  }

  return { attemptsCreated, invoicesOverdue, flagsCreated };
}

export async function getDunningHistory(invoiceId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.dunningAttempt.findMany({
    where: {
      invoiceId,
      invoice: { student: { schoolId: session.user.schoolId } },
    },
    orderBy: { attemptNumber: "asc" },
  });
}
