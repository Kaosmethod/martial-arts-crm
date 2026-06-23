import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getEmployeeSession } from "@/lib/employee-auth";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const schoolId = searchParams.get("schoolId");

  if (!schoolId) {
    return NextResponse.json({ error: "schoolId required" }, { status: 400 });
  }

  const employee = await getEmployeeSession();
  if (!employee) {
    return NextResponse.redirect(new URL("/employee/login", request.url));
  }

  const school = await prisma.school.findUnique({
    where: { id: schoolId },
    include: { ghostUser: true },
  });
  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  // Create ghost user if needed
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

  // Log the action
  await prisma.auditLog.create({
    data: {
      employeeId: employee.id,
      schoolId: school.id,
      schoolName: school.name,
      action: "sudo_access",
      details: JSON.stringify({
        ghostUserId: ghostUser.id,
        timestamp: new Date().toISOString(),
        userAgent: request.headers.get("user-agent") || undefined,
      }),
      ipAddress: request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || undefined,
    },
  });

  // Create a signed sudo cookie with employee info
  const sudoToken = Buffer.from(
    JSON.stringify({
      schoolId: school.id,
      ghostUserId: ghostUser.id,
      employeeId: employee.id,
      employeeName: employee.name,
      employeeEmail: employee.email,
      ts: Date.now(),
    })
  ).toString("base64");

  const response = NextResponse.redirect(new URL("/", request.url));

  // Set sudo cookie — middleware checks this to set school context
  response.cookies.set("sudo_token", sudoToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60, // 1 hour
    path: "/",
  });

  return response;
}
