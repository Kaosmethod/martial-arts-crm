import { getCurrentEmployee } from "@/lib/actions/employee";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import LogsViewer from "./logs-viewer";

export default async function LogsPage() {
  const session = await auth();
  if (!session?.user?.schoolId) redirect("/login");

  // Only school owner can view logs
  if (session.user.role !== "owner") {
    return <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">Access denied. Only school owners can view audit logs.</div>;
  }

  const logs = await prisma.auditLog.findMany({
    where: { schoolId: session.user.schoolId },
    include: { employee: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1a2e]">Activity Logs</h1>
        <p className="mt-1 text-sm text-gray-500">Trackable record of all employee actions in your school</p>
      </div>
      <LogsViewer logs={logs} />
    </div>
  );
}
