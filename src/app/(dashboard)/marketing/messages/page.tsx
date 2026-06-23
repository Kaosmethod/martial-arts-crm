import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import MessagesClient from "./messages-client";

export default async function MessagesPage() {
  const session = await auth();
  if (!session?.user?.schoolId) return <div>Unauthorized</div>;

  const conversations = await prisma.conversation.findMany({
    where: { schoolId: session.user.schoolId },
    include: {
      student: { select: { id: true, firstName: true, lastName: true } },
      messages: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return <MessagesClient conversations={conversations as any} />;
}
