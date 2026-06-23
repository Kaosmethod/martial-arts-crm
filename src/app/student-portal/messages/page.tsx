import { redirect } from "next/navigation";
import { getStudentSession } from "@/lib/student-auth";
import { prisma } from "@/lib/prisma";
import StudentMessagesClient from "./messages-client";

export default async function StudentMessagesPage() {
  const session = await getStudentSession();
  if (!session) redirect("/student-portal/login");

  const conversations = await prisma.conversation.findMany({
    where: { studentId: session.id, schoolId: session.schoolId },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { updatedAt: "desc" },
  });

  const alerts = await prisma.alert.findMany({
    where: { schoolId: session.schoolId, sentAt: { not: null } },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return (
    <StudentMessagesClient
      conversations={conversations as any}
      alerts={alerts as any}
      studentId={session.id}
      schoolId={session.schoolId}
    />
  );
}
