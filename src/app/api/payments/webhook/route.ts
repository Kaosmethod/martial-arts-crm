import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { decrypt } from "@/lib/crypto";

async function triggerDunning(invoiceId: string, schoolId: string) {
  const rules = await prisma.dunningRule.findMany({
    where: { schoolId, isActive: true },
    orderBy: { waitDays: "asc" },
  });
  if (rules.length === 0) return;

  const rule = rules[0];
  const attemptCount = await prisma.dunningAttempt.count({
    where: { invoiceId },
  });
  if (attemptCount >= rule.maxAttempts) return;

  await prisma.dunningAttempt.create({
    data: {
      invoiceId,
      attemptNumber: attemptCount + 1,
      method: "auto-retry",
      success: false,
      responseData: JSON.stringify({ reason: "payment_failed" }),
    },
  });
}

function verifyStripeSignature(
  payload: string,
  sigHeader: string,
  secret: string,
): boolean {
  try {
    const parts = sigHeader.split(",");
    let timestamp = "";
    let signature = "";

    for (const part of parts) {
      const [key, ...vals] = part.split("=");
      const value = vals.join("=");
      if (key.trim() === "t") timestamp = value;
      if (key.trim() === "v1") signature = value;
    }

    if (!timestamp || !signature) return false;

    const signedPayload = `${timestamp}.${payload}`;
    const expected = crypto
      .createHmac("sha256", secret)
      .update(signedPayload)
      .digest("hex");

    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.text();
    const signature = request.headers.get("stripe-signature");

    let event: any;
    try {
      event = JSON.parse(body);
    } catch {
      return Response.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const eventType = event.type;
    const metadata = event.data?.object?.metadata || {};
    const invoiceId = metadata.invoiceId;

    if (!invoiceId) {
      return Response.json({ error: "No invoice ID in metadata" }, { status: 400 });
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { student: true },
    });

    if (!invoice) {
      return Response.json({ error: "Invoice not found" }, { status: 404 });
    }

    const schoolId = invoice.student.schoolId;

    const processor = await prisma.paymentProcessor.findUnique({
      where: { schoolId },
    });

    if (!processor) {
      return Response.json({ error: "No payment processor configured" }, { status: 400 });
    }

    let config: Record<string, string>;
    try {
      config = JSON.parse(decrypt(processor.config));
    } catch {
      return Response.json({ error: "Invalid processor configuration" }, { status: 500 });
    }

    if (processor.provider === "stripe") {
      const webhookSecret = config.webhookSecret;
      if (!webhookSecret) {
        return Response.json({ error: "Webhook secret not configured" }, { status: 400 });
      }

      if (!signature) {
        return Response.json({ error: "Missing stripe-signature header" }, { status: 400 });
      }

      if (!verifyStripeSignature(body, signature, webhookSecret)) {
        return Response.json({ error: "Invalid signature" }, { status: 401 });
      }

      if (eventType === "checkout.session.completed") {
        const session = event.data.object;

        await prisma.payment.create({
          data: {
            invoiceId,
            amount: invoice.amount,
            method: "stripe",
            processorId: processor.id,
            transactionId: session.id,
            status: "completed",
          },
        });

        await prisma.invoice.update({
          where: { id: invoiceId },
          data: { status: "paid", paidAt: new Date() },
        });
      } else if (eventType === "checkout.session.expired") {
        await prisma.invoice.update({
          where: { id: invoiceId },
          data: { status: "overdue" },
        });

        await triggerDunning(invoiceId, schoolId);
      }
    } else if (processor.provider === "paypal") {
      if (
        eventType === "PAYMENT.CAPTURE.COMPLETED" ||
        eventType === "CHECKOUT.ORDER.APPROVED"
      ) {
        const resource = event.resource || {};
        const transactionId =
          resource.id ||
          resource.purchase_units?.[0]?.payments?.captures?.[0]?.id ||
          event.id;

        const existing = await prisma.payment.findFirst({
          where: { invoiceId, transactionId },
        });

        if (!existing) {
          await prisma.payment.create({
            data: {
              invoiceId,
              amount: invoice.amount,
              method: "paypal",
              processorId: processor.id,
              transactionId,
              status: "completed",
            },
          });

          await prisma.invoice.update({
            where: { id: invoiceId },
            data: { status: "paid", paidAt: new Date() },
          });
        }
      }
    }

    return Response.json({ received: true });
  } catch (err) {
    console.error("Webhook error:", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
