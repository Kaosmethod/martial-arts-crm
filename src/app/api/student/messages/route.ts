import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import crypto from "node:crypto";

const SECRET = process.env.NEXTAUTH_SECRET || "student-portal-secret-key";

function verifyToken(token: string): string | null {
  const dot = token.lastIndexOf(".");
  if (dot === -1) return null;
  const studentId = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const hmac = crypto.createHmac("sha256", SECRET);
  hmac.update(studentId);
  const expected = hmac.digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected)) ? studentId : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const raw = cookieStore.get("student_session")?.value;
  if (!raw) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const studentId = verifyToken(raw);
  if (!studentId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { id: true, firstName: true, lastName: true, schoolId: true },
  });
  if (!student) return Response.json({ error: "Student not found" }, { status: 404 });

  const body = await request.json();

  if (body.action === "create") {
    const conv = await prisma.conversation.create({
      data: {
        schoolId: student.schoolId,
        studentId,
        subject: body.subject || "New Message",
        messages: {
          create: {
            senderType: "student",
            senderId: studentId,
            content: body.content,
          },
        },
      },
      include: { messages: true },
    });
    return Response.json({ conversation: conv });
  }

  const { conversationId, content } = body;
  if (!conversationId || !content) {
    return Response.json({ error: "conversationId and content required" }, { status: 400 });
  }

  const conv = await prisma.conversation.findFirst({
    where: { id: conversationId, studentId, schoolId: student.schoolId },
  });
  if (!conv) return Response.json({ error: "Conversation not found" }, { status: 404 });

  const message = await prisma.message.create({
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

  return Response.json({ message });
}
