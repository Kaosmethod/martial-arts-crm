import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user?.schoolId) {
    return Response.json({ students: [] });
  }

  const students = await prisma.student.findMany({
    where: { schoolId: session.user.schoolId, isActive: true },
    select: { id: true, firstName: true, lastName: true },
    orderBy: { firstName: "asc" },
  });

  return Response.json({ students });
}
