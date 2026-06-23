import { prisma } from "@/lib/prisma";

export type SendEmailParams = {
  to: string;
  subject: string;
  html: string;
  from?: string;
};

export type SendSmsParams = {
  to: string;
  body: string;
  from?: string;
};

async function getConfig(schoolId: string) {
  return prisma.notificationConfig.findUnique({ where: { schoolId } });
}

async function sendViaResend(params: SendEmailParams, apiKey: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: params.from || "noreply@mas.app",
      to: params.to,
      subject: params.subject,
      html: params.html,
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    console.error(`[RESEND] Error: ${err}`);
    return { success: false as const, messageId: undefined };
  }
  const data = await res.json();
  return { success: true as const, messageId: data.id as string };
}

async function sendViaTwilio(params: SendSmsParams, accountSid: string, authToken: string, fromNumber: string) {
  const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const body = new URLSearchParams({
    To: params.to,
    From: params.from || fromNumber,
    Body: params.body,
  });
  const res = await fetch(twilioUrl, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });
  if (!res.ok) {
    const err = await res.text();
    console.error(`[TWILIO] Error: ${err}`);
    return { success: false as const, messageId: undefined };
  }
  const data = await res.json();
  return { success: true as const, messageId: data.sid as string };
}

export async function sendEmail(params: SendEmailParams & { schoolId?: string }): Promise<{ success: boolean; messageId?: string }> {
  let apiKey = process.env.RESEND_API_KEY;
  let from = params.from || "noreply@mas.app";

  if (!apiKey && params.schoolId) {
    const config = await getConfig(params.schoolId);
    if (config?.resendApiKey) {
      apiKey = config.resendApiKey;
      from = config.fromEmail || from;
    }
  }

  if (apiKey) {
    return sendViaResend({ ...params, from }, apiKey);
  }

  console.log(`[EMAIL] To: ${params.to}, Subject: ${params.subject}`);
  return { success: true, messageId: `mock-${Date.now()}` };
}

export async function sendSms(params: SendSmsParams & { schoolId?: string }): Promise<{ success: boolean; messageId?: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const phoneNumber = process.env.TWILIO_PHONE_NUMBER;
  let sid = accountSid;
  let token = authToken;
  let fromNum = params.from || phoneNumber || "";

  if ((!sid || !token) && params.schoolId) {
    const config = await getConfig(params.schoolId);
    if (config?.twilioAccountSid && config?.twilioAuthToken) {
      sid = config.twilioAccountSid;
      token = config.twilioAuthToken;
      fromNum = config.twilioPhoneNumber || fromNum;
    }
  }

  if (sid && token && fromNum) {
    return sendViaTwilio(params, sid, token, fromNum);
  }

  console.log(`[SMS] To: ${params.to}, Body: ${params.body}`);
  return { success: true, messageId: `mock-${Date.now()}` };
}

export async function sendCampaign(campaignId: string, studentIds?: string[]): Promise<void> {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: { school: true },
  });
  if (!campaign) {
    console.error(`[CAMPAIGN] Campaign ${campaignId} not found`);
    return;
  }

  const whereStudentIds = studentIds?.length
    ? { id: { in: studentIds }, schoolId: campaign.schoolId }
    : { schoolId: campaign.schoolId };

  const students = await prisma.student.findMany({
    where: { ...whereStudentIds, isActive: true },
  });

  const channel = campaign.channel;

  for (const student of students) {
    let logEntry: { type: string; metadata?: string };

    if (channel === "email" || channel === "both") {
      if (student.email) {
        const result = await sendEmail({
          to: student.email,
          subject: campaign.subject || campaign.name,
          html: campaign.content || "",
          schoolId: campaign.schoolId,
        });
        logEntry = {
          type: result.success ? "sent" : "failed",
          metadata: JSON.stringify({ channel: "email", messageId: result.messageId }),
        };
        await prisma.campaignLog.create({
          data: {
            campaignId: campaign.id,
            studentId: student.id,
            type: logEntry.type,
            metadata: logEntry.metadata,
          },
        });
      }
    }

    if (channel === "sms" || channel === "both") {
      if (student.phone) {
        const result = await sendSms({
          to: student.phone,
          body: campaign.content || campaign.name,
          schoolId: campaign.schoolId,
        });
        logEntry = {
          type: result.success ? "sent" : "failed",
          metadata: JSON.stringify({ channel: "sms", messageId: result.messageId }),
        };
        await prisma.campaignLog.create({
          data: {
            campaignId: campaign.id,
            studentId: student.id,
            type: logEntry.type,
            metadata: logEntry.metadata,
          },
        });
      }
    }
  }

  await prisma.campaign.update({
    where: { id: campaign.id },
    data: { status: "completed", sentAt: new Date() },
  });

  console.log(`[CAMPAIGN] Campaign ${campaignId} sent to ${students.length} students`);
}

export async function sendAlertNotification(alert: {
  title: string;
  content: string;
  channel: string;
  studentEmail?: string;
  studentPhone?: string;
  schoolId?: string;
  targetAudience?: { allStudents?: boolean; disciplines?: string[]; ranks?: string[] };
}): Promise<void> {
  const schoolId = alert.schoolId;

  if (alert.targetAudience?.allStudents && schoolId) {
    const students = await prisma.student.findMany({
      where: { schoolId, isActive: true },
      select: { id: true, email: true, phone: true },
    });

    for (const student of students) {
      if (alert.channel === "email" || alert.channel === "all") {
        if (student.email) {
          await sendEmail({
            to: student.email,
            subject: alert.title,
            html: `<h2>${alert.title}</h2><p>${alert.content}</p>`,
            schoolId,
          });
        }
      }
      if (alert.channel === "sms" || alert.channel === "all") {
        if (student.phone) {
          await sendSms({
            to: student.phone,
            body: `${alert.title}: ${alert.content}`,
            schoolId,
          });
        }
      }
    }
    return;
  }

  if (alert.channel === "email" || alert.channel === "all") {
    if (alert.studentEmail) {
      await sendEmail({
        to: alert.studentEmail,
        subject: alert.title,
        html: `<h2>${alert.title}</h2><p>${alert.content}</p>`,
        schoolId,
      });
    }
  }
  if (alert.channel === "sms" || alert.channel === "all") {
    if (alert.studentPhone) {
      await sendSms({
        to: alert.studentPhone,
        body: `${alert.title}: ${alert.content}`,
        schoolId,
      });
    }
  }
}
