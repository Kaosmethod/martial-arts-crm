import { prisma } from "@/lib/prisma";
import { decrypt } from "@/lib/crypto";

async function attemptProcessorPayment(
  processor: { id: string; provider: string; config: string },
  invoice: { id: string; amount: number; description: string | null },
): Promise<boolean> {
  try {
    const config: Record<string, string> = JSON.parse(decrypt(processor.config));

    if (processor.provider === "stripe") {
      const { secretKey } = config;
      if (!secretKey) return false;

      const resp = await fetch("https://api.stripe.com/v1/payment_intents", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          amount: String(Math.round(invoice.amount * 100)),
          currency: "usd",
          "metadata[invoiceId]": invoice.id,
          description: invoice.description || "Tuition",
          confirm: "true",
        }),
      });

      return resp.ok;
    }

    if (processor.provider === "paypal") {
      const { clientId, secret } = config;
      if (!clientId || !secret) return false;

      const auth = Buffer.from(`${clientId}:${secret}`).toString("base64");

      const resp = await fetch("https://api-m.paypal.com/v2/checkout/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          intent: "CAPTURE",
          purchase_units: [
            {
              reference_id: invoice.id,
              description: invoice.description || "Tuition",
              amount: {
                currency_code: "USD",
                value: invoice.amount.toFixed(2),
              },
            },
          ],
        }),
      });

      if (!resp.ok) return false;

      return false;
    }

    return false;
  } catch {
    return false;
  }
}

export async function runAutoBilling(options?: { schoolId?: string }) {
  const where: Record<string, unknown> = {
    status: "active",
    autoBill: true,
  };

  if (options?.schoolId) {
    where.student = { schoolId: options.schoolId };
  }

  const agreements = await prisma.billingAgreement.findMany({
    where,
    include: {
      student: true,
      membershipType: true,
    },
  });

  const today = new Date();
  const currentDay = today.getDate();
  const results: Array<{
    agreementId: string;
    studentId: string;
    invoiceId?: string;
    paymentSuccess: boolean;
    error?: string;
  }> = [];

  for (const agreement of agreements) {
    try {
      if (agreement.membershipType.billingCycle === "per-visit") {
        continue;
      }

      let shouldBill = false;

      if (agreement.membershipType.billingCycle === "monthly") {
        shouldBill = agreement.billingDay === currentDay;
      } else if (agreement.membershipType.billingCycle === "annual") {
        const agreeDate = new Date(agreement.agreeDate);
        shouldBill =
          agreeDate.getDate() === currentDay &&
          agreeDate.getMonth() === today.getMonth();
      }

      if (!shouldBill) continue;

      const existingInvoice = await prisma.invoice.findFirst({
        where: {
          studentId: agreement.studentId,
          invoiceType: "tuition",
          createdAt: {
            gte: new Date(today.getFullYear(), today.getMonth(), 1),
          },
        },
      });

      if (existingInvoice) {
        results.push({
          agreementId: agreement.id,
          studentId: agreement.studentId,
          invoiceId: existingInvoice.id,
          paymentSuccess: false,
          error: "invoice already exists for this period",
        });
        continue;
      }

      const dueDate = new Date(today);
      if (agreement.membershipType.billingCycle === "monthly") {
        dueDate.setDate(agreement.billingDay || 1);
      } else {
        dueDate.setFullYear(dueDate.getFullYear() + 1);
      }

      const invoice = await prisma.invoice.create({
        data: {
          studentId: agreement.studentId,
          amount: agreement.membershipType.price,
          description: `${agreement.membershipType.name} - ${agreement.membershipType.billingCycle} billing`,
          dueDate,
          invoiceType: "tuition",
          lineItems: {
            create: [
              {
                label: agreement.membershipType.name,
                amount: agreement.membershipType.price,
                quantity: 1,
              },
            ],
          },
        },
      });

      const processor = await prisma.paymentProcessor.findUnique({
        where: { schoolId: agreement.student.schoolId },
      });

      let paymentSuccess = false;
      if (processor && processor.isActive && agreement.autoBill) {
        paymentSuccess = await attemptProcessorPayment(processor, invoice);
      }

      if (paymentSuccess) {
        await prisma.payment.create({
          data: {
            invoiceId: invoice.id,
            amount: invoice.amount,
            method: processor!.provider as "paypal" | "stripe" | "cash" | "check" | "manual",
            processorId: processor!.id,
            status: "completed",
          },
        });

        await prisma.invoice.update({
          where: { id: invoice.id },
          data: { status: "paid", paidAt: new Date() },
        });
      }

      results.push({
        agreementId: agreement.id,
        studentId: agreement.studentId,
        invoiceId: invoice.id,
        paymentSuccess,
      });
    } catch (err) {
      results.push({
        agreementId: agreement.id,
        studentId: agreement.studentId,
        paymentSuccess: false,
        error: String(err),
      });
    }
  }

  return results;
}
