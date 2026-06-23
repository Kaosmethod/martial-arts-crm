import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import AlertsClient from "./alerts-client";

export default async function AlertsPage() {
  const session = await auth();
  if (!session?.user?.schoolId) return <div>Unauthorized</div>;

  const alerts = await prisma.alert.findMany({
    where: { schoolId: session.user.schoolId },
    orderBy: { createdAt: "desc" },
  });

  return <AlertsClient alerts={alerts as any} />;
}
