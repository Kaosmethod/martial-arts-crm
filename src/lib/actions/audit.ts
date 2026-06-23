"use server";

import { prisma } from "@/lib/prisma";
import { getSudoContext } from "@/lib/sudo-context";

export async function logAction(action: string, details?: Record<string, unknown>) {
  const sudo = await getSudoContext();
  if (!sudo) return;

  await prisma.auditLog.create({
    data: {
      employeeId: sudo.employeeId,
      schoolId: sudo.schoolId,
      action,
      details: details ? JSON.stringify(details) : null,
    },
  });
}
