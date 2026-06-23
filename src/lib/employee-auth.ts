import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

const EMPLOYEE_COOKIE = "employee_session";

export async function authenticateEmployee(email: string, password: string) {
  const employee = await prisma.employee.findUnique({ where: { email } });
  if (!employee || !employee.isActive) return null;

  const valid = await bcrypt.compare(password, employee.password);
  if (!valid) return null;

  return { id: employee.id, email: employee.email, name: employee.name };
}

export async function createEmployeeSession(employee: { id: string; email: string; name: string }) {
  const cookieStore = await cookies();
  const payload = Buffer.from(JSON.stringify(employee)).toString("base64");
  cookieStore.set(EMPLOYEE_COOKIE, payload, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 8, // 8 hours
    path: "/",
  });
}

export async function getEmployeeSession() {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(EMPLOYEE_COOKIE);
  if (!cookie) return null;

  try {
    const data = JSON.parse(Buffer.from(cookie.value, "base64").toString());
    const employee = await prisma.employee.findUnique({ where: { id: data.id } });
    if (!employee || !employee.isActive) return null;
    return { id: employee.id, email: employee.email, name: employee.name };
  } catch {
    return null;
  }
}

export async function destroyEmployeeSession() {
  const cookieStore = await cookies();
  cookieStore.delete(EMPLOYEE_COOKIE);
}
