"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sendAlertNotification } from "@/lib/notifications";

export async function getConversations() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];

  return prisma.conversation.findMany({
    where: { schoolId: session.user.schoolId },
    include: {
      student: { select: { id: true, firstName: true, lastName: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getConversationMessages(conversationId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const conv = await prisma.conversation.findFirst({
    where: { id: conversationId, schoolId: session.user.schoolId },
  });
  if (!conv) throw new Error("Conversation not found");

  return prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
  });
}

export async function sendStaffMessage(conversationId: string, content: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const conv = await prisma.conversation.findFirst({
    where: { id: conversationId, schoolId: session.user.schoolId },
  });
  if (!conv) throw new Error("Conversation not found");

  const msg = await prisma.message.create({
    data: {
      conversationId,
      senderType: "staff",
      senderName: session.user.name || "Staff",
      content,
    },
  });

  await prisma.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date(), status: "open" },
  });

  revalidatePath(`/marketing/messages`);
  return msg;
}

export async function sendStudentMessage(conversationId: string, studentId: string, content: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const conv = await prisma.conversation.findFirst({
    where: { id: conversationId, schoolId: session.user.schoolId },
  });
  if (!conv) throw new Error("Conversation not found");

  const msg = await prisma.message.create({
    data: {
      conversationId,
      senderType: "student",
      senderId: studentId,
      content,
    },
  });

  await prisma.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });

  return msg;
}

export async function createConversation(
  studentId: string,
  subject: string,
  message: string
) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const conv = await prisma.conversation.create({
    data: {
      schoolId: session.user.schoolId,
      studentId,
      subject,
      messages: {
        create: {
          senderType: "student",
          senderId: studentId,
          content: message,
        },
      },
    },
  });

  revalidatePath("/marketing/messages");
  return conv;
}

export async function closeConversation(conversationId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");

  const conv = await prisma.conversation.findFirst({
    where: { id: conversationId, schoolId: session.user.schoolId },
  });
  if (!conv) throw new Error("Conversation not found");

  await prisma.conversation.update({
    where: { id: conversationId },
    data: { status: "closed" },
  });

  revalidatePath("/marketing/messages");
}

export async function markMessagesRead(conversationId: string) {
  await prisma.message.updateMany({
    where: { conversationId, senderType: "student", readAt: null },
    data: { readAt: new Date() },
  });
}

export async function getUnreadConversationCount() {
  const session = await auth();
  if (!session?.user?.schoolId) return 0;

  const conversations = await prisma.conversation.findMany({
    where: { schoolId: session.user.schoolId, status: "open" },
    include: {
      messages: {
        where: { senderType: "student", readAt: null },
        select: { id: true },
      },
    },
  });

  return conversations.reduce((sum, c) => sum + c.messages.length, 0);
}

export async function getStudentConversations(studentId: string, schoolId: string) {
  return prisma.conversation.findMany({
    where: { studentId, schoolId },
    include: {
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { updatedAt: "desc" },
  });
}

const alertSchema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
  type: z.string().default("general"),
  priority: z.string().default("normal"),
  channel: z.string().default("in-app"),
  targetAudience: z.string().optional().or(z.literal("")),
});

export type AlertFormData = z.infer<typeof alertSchema>;

export async function getAlerts() {
  const session = await auth();
  if (!session?.user?.schoolId) return [];
  return prisma.alert.findMany({
    where: { schoolId: session.user.schoolId },
    orderBy: { createdAt: "desc" },
  });
}

export async function createAlert(data: AlertFormData) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");
  const parsed = alertSchema.parse(data);
  const alert = await prisma.alert.create({
    data: {
      schoolId: session.user.schoolId,
      title: parsed.title,
      content: parsed.content,
      type: parsed.type,
      priority: parsed.priority,
      channel: parsed.channel,
      targetAudience: parsed.targetAudience || null,
    },
  });

  if (parsed.channel === "email" || parsed.channel === "sms" || parsed.channel === "all") {
    let targetAudience: { allStudents?: boolean; disciplines?: string[]; ranks?: string[] } | undefined;
    if (parsed.targetAudience) {
      try {
        targetAudience = JSON.parse(parsed.targetAudience);
      } catch {
        targetAudience = { allStudents: true };
      }
    } else {
      targetAudience = { allStudents: true };
    }

    await sendAlertNotification({
      title: parsed.title,
      content: parsed.content,
      channel: parsed.channel,
      schoolId: session.user.schoolId,
      targetAudience,
    });
  }

  revalidatePath("/marketing/alerts");
  return alert;
}

export async function sendAlert(alertId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");
  const alert = await prisma.alert.update({
    where: { id: alertId },
    data: { sentAt: new Date() },
  });
  revalidatePath("/marketing");
  return alert;
}

export async function deleteAlert(alertId: string) {
  const session = await auth();
  if (!session?.user?.schoolId) throw new Error("Unauthorized");
  await prisma.alert.delete({ where: { id: alertId } });
  revalidatePath("/marketing/alerts");
}

export async function getStudentAlerts(studentId: string, schoolId: string) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: { beltHistory: { orderBy: { promotedAt: "desc" }, take: 1 } },
  });
  if (!student) return [];

  const alerts = await prisma.alert.findMany({
    where: { schoolId, sentAt: { not: null } },
    orderBy: { createdAt: "desc" },
  });

  return alerts.filter((a) => {
    if (!a.targetAudience) return true;
    try {
      const target = JSON.parse(a.targetAudience);
      if (target.allStudents) return true;
      if (target.ranks && student.beltHistory[0]) {
        return target.ranks.includes(student.beltHistory[0].rank);
      }
    } catch {
      return true;
    }
    return true;
  });
}
