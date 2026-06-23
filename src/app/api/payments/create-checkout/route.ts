import { prisma } from "@/lib/prisma";
import { decrypt } from "@/lib/crypto";

export async function POST(request: Request) {
  try {
    const { studentId, invoiceId, schoolId } = await request.json();

    if (!studentId || !invoiceId || !schoolId) {
      return Response.json({ error: "Missing required fields" }, { status: 400 });
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId, studentId },
    });

    if (!invoice) {
      return Response.json({ error: "Invoice not found" }, { status: 404 });
    }

    if (invoice.status === "paid") {
      return Response.json({ error: "Invoice already paid" }, { status: 400 });
    }

    const processor = await prisma.paymentProcessor.findUnique({
      where: { schoolId },
    });

    if (!processor || !processor.isActive) {
      return Response.json({ error: "No payment processor configured" }, { status: 400 });
    }

    let config: Record<string, string>;
    try {
      config = JSON.parse(decrypt(processor.config));
    } catch {
      return Response.json({ error: "Invalid processor configuration" }, { status: 500 });
    }

    const origin = process.env.NEXT_PUBLIC_URL || "http://localhost:3000";
    const successUrl = `${origin}/student-portal/payments?success=true`;
    const cancelUrl = `${origin}/student-portal/payments?cancelled=true`;

    if (processor.provider === "stripe") {
      const { secretKey } = config;
      if (!secretKey) {
        return Response.json({ error: "Stripe secret key not configured" }, { status: 400 });
      }

      const resp = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          mode: "payment",
          success_url: successUrl,
          cancel_url: cancelUrl,
          "line_items[0][price_data][currency]": "usd",
          "line_items[0][price_data][product_data][name]": invoice.description || "Tuition",
          "line_items[0][price_data][unit_amount]": String(Math.round(invoice.amount * 100)),
          "line_items[0][quantity]": "1",
          "metadata[invoiceId]": invoiceId,
          "metadata[studentId]": studentId,
          "metadata[schoolId]": schoolId,
        }),
      });

      const session = await resp.json();
      if (!resp.ok) {
        return Response.json(
          { error: session.error?.message || "Failed to create Stripe session" },
          { status: 500 },
        );
      }

      return Response.json({ url: session.url, sessionId: session.id });
    }

    if (processor.provider === "paypal") {
      const { clientId, secret } = config;
      if (!clientId || !secret) {
        return Response.json({ error: "PayPal credentials not configured" }, { status: 400 });
      }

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
              reference_id: invoiceId,
              description: invoice.description || "Tuition",
              amount: {
                currency_code: "USD",
                value: invoice.amount.toFixed(2),
              },
            },
          ],
          payment_source: {
            paypal: {
              experience_context: {
                return_url: successUrl,
                cancel_url: cancelUrl,
              },
            },
          },
        }),
      });

      const order = await resp.json();
      if (!resp.ok) {
        return Response.json(
          { error: order.message || "Failed to create PayPal order" },
          { status: 500 },
        );
      }

      const approvalUrl = order.links?.find(
        (l: { rel: string }) => l.rel === "payer-action",
      )?.href;

      return Response.json({ url: approvalUrl, orderId: order.id });
    }

    return Response.json({ error: "Unsupported payment processor" }, { status: 400 });
  } catch (err) {
    console.error("Create checkout error:", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
