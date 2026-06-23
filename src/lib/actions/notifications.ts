"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { sendEmail, sendSms } from "@/lib/notifications";

export async function sendTestNotification(type: "email" | "sms") {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  if (type === "email") {
    if (!session.user.email) return { success: false };

    await sendEmail({
      to: session.user.email,
      subject: "Test notification from MAS",
      html: "<h2>Test Notification</h2><p>This is a test email from your martial arts school app.</p>",
      schoolId: session.user.schoolId,
    });
    return { success: true };
  }

  if (type === "sms") {
    const config = await prisma.notificationConfig.findUnique({
      where: { schoolId: session.user.schoolId },
      select: { twilioPhoneNumber: true },
    });

    if (!config?.twilioPhoneNumber) return { success: false };

    await sendSms({
      to: config.twilioPhoneNumber,
      body: "Test notification from MAS - This is a test SMS. Your Twilio setup is working!",
      schoolId: session.user.schoolId,
    });
    return { success: true };
  }

  return { success: false };
}
