"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const configSchema = z.object({
  provider: z.enum(["resend", "sendgrid"]).optional(),
  resendApiKey: z.string().optional().or(z.literal("")),
  twilioAccountSid: z.string().optional().or(z.literal("")),
  twilioAuthToken: z.string().optional().or(z.literal("")),
  twilioPhoneNumber: z.string().optional().or(z.literal("")),
  fromEmail: z.string().email().optional().or(z.literal("")),
});

export async function getNotificationConfig() {
  const session = await auth();
  if (!session?.user?.schoolId) return null;

  return prisma.notificationConfig.findUnique({
    where: { schoolId: session.user.schoolId },
  });
}

export async function upsertNotificationConfig(data: z.infer<typeof configSchema>) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const parsed = configSchema.parse(data);

  const config = await prisma.notificationConfig.upsert({
    where: { schoolId: session.user.schoolId },
    create: {
      schoolId: session.user.schoolId,
      provider: parsed.provider || "resend",
      resendApiKey: parsed.resendApiKey || null,
      twilioAccountSid: parsed.twilioAccountSid || null,
      twilioAuthToken: parsed.twilioAuthToken || null,
      twilioPhoneNumber: parsed.twilioPhoneNumber || null,
      fromEmail: parsed.fromEmail || "noreply@mas.app",
    },
    update: {
      ...(parsed.provider !== undefined && { provider: parsed.provider }),
      ...(parsed.resendApiKey !== undefined && { resendApiKey: parsed.resendApiKey || null }),
      ...(parsed.twilioAccountSid !== undefined && { twilioAccountSid: parsed.twilioAccountSid || null }),
      ...(parsed.twilioAuthToken !== undefined && { twilioAuthToken: parsed.twilioAuthToken || null }),
      ...(parsed.twilioPhoneNumber !== undefined && { twilioPhoneNumber: parsed.twilioPhoneNumber || null }),
      ...(parsed.fromEmail !== undefined && { fromEmail: parsed.fromEmail || "noreply@mas.app" }),
    },
  });

  revalidatePath("/settings/notifications");
  return config;
}
