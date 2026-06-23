"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { sendEmail, sendSms } from "@/lib/notifications";

export async function sendDunningNotification(invoiceId: string): Promise<{ success: boolean; method: string }> {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { student: true, dunningAttempts: { orderBy: { attemptNumber: "desc" } } },
  });
  if (!invoice || !invoice.student) throw new Error("Invoice not found");

  const rule = await prisma.dunningRule.findFirst({
    where: { schoolId: session.user.schoolId, isActive: true },
  });

  const attemptCount = invoice.dunningAttempts.length;
  const method = rule && attemptCount % 2 === 0 ? "email" : "sms";
  let success = false;

  if (method === "email" && invoice.student.email) {
    const result = await sendEmail({
      to: invoice.student.email,
      subject: "Payment Reminder — Overdue Invoice",
      html: `<h2>Payment Reminder</h2><p>Invoice #${invoice.id} for $${invoice.amount.toFixed(2)} is overdue. Please arrange payment as soon as possible.</p>`,
      schoolId: session.user.schoolId,
    });
    success = result.success;
  } else if (method === "sms" && invoice.student.phone) {
    const result = await sendSms({
      to: invoice.student.phone,
      body: `Friendly reminder: Invoice #${invoice.id} for $${invoice.amount.toFixed(2)} is overdue. Please pay at your earliest convenience.`,
      schoolId: session.user.schoolId,
    });
    success = result.success;
  }

  await prisma.dunningAttempt.create({
    data: {
      invoiceId: invoice.id,
      attemptNumber: attemptCount + 1,
      method,
      success,
      responseData: JSON.stringify({ attemptedAt: new Date().toISOString() }),
    },
  });

  return { success, method };
}
