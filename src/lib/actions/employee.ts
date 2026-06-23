"use server";

import { prisma } from "@/lib/prisma";
import { authenticateEmployee, createEmployeeSession, getEmployeeSession, destroyEmployeeSession } from "@/lib/employee-auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function loginEmployee(email: string, password: string) {
  const employee = await authenticateEmployee(email, password);
  if (!employee) throw new Error("Invalid email or password");

  await createEmployeeSession(employee);
  redirect("/admin");
}

export async function logoutEmployee() {
  await destroyEmployeeSession();
  redirect("/employee/login");
}

export async function getCurrentEmployee() {
  return getEmployeeSession();
}

export async function searchSchools(query: string) {
  const employee = await getEmployeeSession();
  if (!employee) return [];

  return prisma.school.findMany({
    where: {
      OR: [
        { name: { contains: query } },
        { slug: { contains: query } },
      ],
    },
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { students: true, users: true } },
    },
    take: 10,
  });
}

export async function sudoAccess(schoolId: string) {
  const employee = await getEmployeeSession();
  if (!employee) throw new Error("Unauthorized");

  const school = await prisma.school.findUnique({
    where: { id: schoolId },
    include: { ghostUser: true },
  });
  if (!school) throw new Error("School not found");

  // Create or ensure ghost user
  let ghostUser = school.ghostUser;
  if (!ghostUser) {
    ghostUser = await prisma.user.create({
      data: {
        name: `${school.name} (Ghost)`,
        email: `ghost-${school.slug}@mas.internal`,
        role: "owner",
        schoolId: school.id,
      },
    });
    await prisma.school.update({
      where: { id: school.id },
      data: { ghostUserId: ghostUser.id },
    });
  }

  // Log the sudo access
  await prisma.auditLog.create({
    data: {
      employeeId: employee.id,
      schoolId: school.id,
      schoolName: school.name,
      action: "sudo_access",
      details: JSON.stringify({ ghostUserId: ghostUser.id, timestamp: new Date().toISOString() }),
    },
  });

  // Redirect to the admin dashboard with a sudo token
  redirect(`/admin/sudo/${Buffer.from(`${schoolId}:${ghostUser.id}`).toString("base64")}`);
}

export async function getAuditLogs(limit = 50) {
  const employee = await getEmployeeSession();
  if (!employee) return [];

  return prisma.auditLog.findMany({
    where: { employeeId: employee.id },
    include: { employee: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
